/**
 * 端到端集成：多页面同时在线时同一提醒只响一次；页面全部关闭后系统提醒转宿主原生通道并可点击回会话；无原生通知能力时声音照常。
 *
 * 宿主侧用真实组合根、事件流路由、判定引擎、分派器与系统通知通道，客户端侧用真实播放桥与通知桥；
 * 只有 HTTP 长连接与平台通知两处以内存替身替换。
 *
 * @module dsh-session-notification/tests/host/routes/host-playback-notification
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Context } from '@deepseek-ai/cordis'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { NOTIFICATION_BODIES, SETTLE_MS } from '../../../src/shared/reminder-types.ts'
import type { EventKind } from '../../../src/shared/sound.ts'
import type { Config, ConfigValues } from '../../../src/shared/types/index.ts'
import {
  createPlaybackHub,
  createReminderDispatcher,
  type PlaybackHub,
} from '../../../src/host/behaviors/dispatcher.ts'
import { createReminderEngine, type TimerPort } from '../../../src/host/behaviors/reminder-engine.ts'
import {
  createNativeNotifier,
  createSystemNotifier,
  type ElectronNotificationInstance,
  type NativeNotifierPort,
  type NavigationPort,
} from '../../../src/host/behaviors/system-notifier.ts'
import { createEventsHandler, EVENTS_ENDPOINT_PATH } from '../../../src/host/routes/events.ts'
import { createNotificationBridge, type NotificationLike } from '../../../src/client/behaviors/notification-bridge.ts'
import { createPlaybackBridge } from '../../../src/client/behaviors/playback-bridge.ts'

const TRUSTED_HOST = '127.0.0.1:57371'

type Listener = () => void

/** 一条被播放的提醒：记录是哪个页面响的，用于断言单响。 */
interface SoundRecord {
  readonly page: string
  readonly kind: EventKind
  readonly volume: number
}

interface CapturedRoute {
  kind: string
  path: string
  handler: (req: IncomingMessage, res: ServerResponse) => void
}

/** 宿主装配替身：记录路由注册与事件订阅，`unload` 模拟 fiber 卸载。 */
interface HostEnv {
  readonly ctx: Context
  route(path: string): CapturedRoute
  emit(event: string, ...args: unknown[]): void
  unload(): void
}

/** 浏览器通知替身：静态权限面模拟 `Notification.permission`，记录构造入参与点击回调。 */
class FakeNotification implements NotificationLike {
  static permission: NotificationPermission = 'granted'
  static created: FakeNotification[] = []

  onclick: ((event: Event) => void) | null = null

  constructor(
    readonly title: string,
    readonly options: NotificationOptions,
  ) {
    FakeNotification.created.push(this)
  }
}

/** 平台原生通知替身：静态能力探测、记录展示与点击监听，`click` 触发宿主点击回调。 */
class FakeElectronNotification implements ElectronNotificationInstance {
  static instances: FakeElectronNotification[] = []

  shown = false
  private readonly clicks: Array<() => void> = []

  static isSupported(): boolean {
    return true
  }

  constructor(readonly options: { title: string; body: string }) {
    FakeElectronNotification.instances.push(this)
  }

  show(): void {
    this.shown = true
  }

  on(event: 'click', listener: () => void): void {
    if (event === 'click') this.clicks.push(listener)
  }

  click(): void {
    for (const listener of this.clicks) listener()
  }
}

/** 引擎计时端口：与组合根同形，落在全局定时器上（用例由假时钟推进）。 */
const SYSTEM_TIMERS: TimerPort = {
  now: () => Date.now(),
  setTimer(callback, delayMs) {
    return setTimeout(callback, delayMs)
  },
  clearTimer(handle) {
    clearTimeout(handle as ReturnType<typeof setTimeout>)
  },
}

/** volatile 配置替身：`values` 可变，取值经 `.get()` 现取（与 schema 面同形）。 */
function makeConfig(values: ConfigValues): Config {
  return {
    volume: { get: () => values.volume },
    completed: { enabled: { get: () => values.completed.enabled } },
    question: { enabled: { get: () => values.question.enabled } },
    approval: { enabled: { get: () => values.approval.enabled } },
    waitForBackground: { get: () => values.waitForBackground },
    waitForSubagents: { get: () => values.waitForSubagents },
    repeatIntervalMinutes: { get: () => values.repeatIntervalMinutes },
    systemNotification: { get: () => values.systemNotification },
    quietHours: { get: () => values.quietHours },
  } as unknown as Config
}

function makeHost(): HostEnv {
  const routes: CapturedRoute[] = []
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  const disposers: Array<() => void> = []
  const ctx = Object.assign(new Context(), {
    webServer: {
      register(route: CapturedRoute) {
        routes.push(route)
        return () => {
          const index = routes.indexOf(route)
          if (index >= 0) routes.splice(index, 1)
        }
      },
    },
    on(event: string, listener: (...args: unknown[]) => void) {
      const set = listeners.get(event) ?? new Set<(...args: unknown[]) => void>()
      set.add(listener)
      listeners.set(event, set)
      return () => {
        set.delete(listener)
      }
    },
    effect(fn: () => () => void) {
      const disposer = fn()
      disposers.push(disposer)
      return disposer
    },
    get() {
      return undefined
    },
  })

  return {
    ctx: ctx as unknown as Context,
    route(path) {
      const found = routes.find((route) => route.path === path)
      if (found === undefined) throw new Error(`路由未注册：${path}`)
      return found
    },
    emit(event, ...args) {
      for (const listener of [...(listeners.get(event) ?? [])]) listener(...args)
    },
    unload() {
      for (const dispose of disposers.splice(0).reverse()) dispose()
      listeners.clear()
    },
  }
}

/** 记录型响应替身：写入块交给「浏览器连接」，可按需触发关闭（对应页面关标签）。 */
function makeConnection(onChunk: (chunk: string) => void) {
  const listeners = new Map<string, Listener[]>()
  const writes: string[] = []
  const res = {
    writeHead() {
      return res
    },
    flushHeaders() {},
    write(chunk: string) {
      writes.push(chunk)
      onChunk(chunk)
      return true
    },
    end() {},
    on(event: string, listener: Listener) {
      const list = listeners.get(event) ?? []
      list.push(listener)
      listeners.set(event, list)
      return res
    },
    off() {
      return res
    },
  }
  return {
    res: res as unknown as ServerResponse,
    writes,
    close(): void {
      for (const listener of listeners.get('close') ?? []) listener()
    },
  }
}

/** 事件流请求：路径带 role，来源 loopback。 */
function makeRequest(role: string): IncomingMessage {
  return {
    method: 'GET',
    url: `${EVENTS_ENDPOINT_PATH}?role=${role}`,
    headers: { host: TRUSTED_HOST },
    socket: { localAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
}

/** 从桥构造的连接地址里取角色：真实桥用共享角色常量拼地址，路由据此登记。 */
function roleOf(url: string): string {
  const role = new URL(url, 'http://localhost').searchParams.get('role')
  if (role === null) throw new Error(`事件流地址缺 role：${url}`)
  return role
}

/** 把路由写出的 SSE 块还原成事件：`event:` 行决定事件名，`data:` 行原样作为载荷。 */
function deliverChunk(listeners: Map<string, Array<(event: Event) => void>>, chunk: string): void {
  for (const block of chunk.split('\n\n')) {
    const type = /^event: (.+)$/m.exec(block)?.[1]
    const data = /^data: (.*)$/m.exec(block)?.[1]
    if (type === undefined || data === undefined) continue
    for (const listener of listeners.get(type) ?? []) {
      listener(Object.assign(new Event(type), { data }))
    }
  }
}

/** 一条页面级连接：真实路由处理器开流，写入块回灌给桥，`close` 等同关闭页面。 */
function createWireSource(handler: (req: IncomingMessage, res: ServerResponse) => void, role: string) {
  const listeners = new Map<string, Array<(event: Event) => void>>()
  const connection = makeConnection((chunk) => deliverChunk(listeners, chunk))
  handler(makeRequest(role), connection.res)

  return {
    addEventListener(type: string, listener: (event: Event) => void): void {
      const list = listeners.get(type) ?? []
      list.push(listener)
      listeners.set(type, list)
    },
    close(): void {
      connection.close()
    },
  }
}

/** 页面装配面：连接的处理器、页面标识与播放/打开会话的记录点。 */
interface PageOptions {
  readonly handler: (req: IncomingMessage, res: ServerResponse) => void
  readonly label: string
  readonly sounds: SoundRecord[]
  readonly play?: (kind: EventKind, volume: number) => void
  readonly openSession?: (sessionId: string) => void
  readonly withPlay?: boolean
  readonly withNotification?: boolean
}

/** 打开一个页面：真实播放桥与真实通知桥各建一条角色连接，卸载时两条一起关。 */
function openPage(options: PageOptions) {
  const factory = (url: string) => createWireSource(options.handler, roleOf(url))

  const play =
    options.withPlay === false
      ? undefined
      : createPlaybackBridge({
          eventSourceFactory: factory,
          play:
            options.play ??
            ((kind, volume) => {
              options.sounds.push({ page: options.label, kind, volume })
            }),
        })
  play?.start()

  const notification =
    options.withNotification === false
      ? undefined
      : createNotificationBridge({
          eventSourceFactory: factory,
          ...(options.openSession === undefined ? {} : { openSession: options.openSession }),
        })
  notification?.start()

  return {
    close(): void {
      play?.dispose()
      notification?.dispose()
    },
  }
}

/** 宿主 agent 状态事件载荷：会话头为空即主会话来源。 */
function agentStatus(sessionId: string, status: 'running' | 'idle') {
  return { status, agent: { session: { id: sessionId, header: {} } } }
}

/** 走一次「主会话开跑 → 空闲」并推进稳定窗口：组合根据此产出一次完成提醒。 */
function emitCompletion(env: HostEnv, sessionId = 'main-1'): void {
  env.emit('agent/status', agentStatus(sessionId, 'running'))
  env.emit('agent/status', agentStatus(sessionId, 'idle'))
  vi.advanceTimersByTime(SETTLE_MS)
}

/** 让装配期发起的首帧快照微任务落地。 */
async function flush(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

/** 合成宿主运行栈：真实集线器、分派器、引擎与系统通知通道，原生端口由用例注入。 */
interface Runtime {
  readonly hub: PlaybackHub
  complete(sessionId?: string): void
  dispose(): void
}

function composeRuntime(options: { readonly native: NativeNotifierPort; readonly config?: ConfigValues }): Runtime {
  const config: ConfigValues = options.config ?? { ...CONFIG_DEFAULTS }
  const hub = createPlaybackHub()
  const notifier = createSystemNotifier({ hub, native: options.native })
  const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => config.volume })
  const engine = createReminderEngine({
    timers: SYSTEM_TIMERS,
    emit: (decision) => dispatcher.dispatch(decision),
    readConfig: () => config,
  })

  return {
    hub,
    complete(sessionId = 'main-1') {
      engine.ingest({ type: 'snapshot', sessions: [], jobsAvailable: false })
      engine.ingest({ type: 'activity', sessionId, running: true, origin: 'main' })
      engine.ingest({ type: 'activity', sessionId, running: false, origin: 'main' })
      vi.advanceTimersByTime(SETTLE_MS)
    },
    dispose() {
      engine.dispose()
      dispatcher.dispose()
      notifier.dispose()
      hub.dispose()
    },
  }
}

type NavigationOutcome = boolean | 'throw' | 'reject'

/** 会话导航替身：记录打开过的会话标识，按用例给定结果返回成功、失败或异常。 */
function makeNavigation(outcome: NavigationOutcome = true) {
  const opened: string[] = []
  const port: NavigationPort = {
    openSession(sessionId: string): boolean | Promise<boolean> {
      opened.push(sessionId)
      if (outcome === 'throw') throw new Error('会话已不存在')
      if (outcome === 'reject') return Promise.reject(new Error('会话已不存在'))
      return outcome
    },
  }
  return { port, opened }
}

beforeEach(() => {
  vi.useFakeTimers()
  FakeNotification.permission = 'granted'
  FakeNotification.created = []
  FakeElectronNotification.instances = []
  vi.stubGlobal('Notification', FakeNotification)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('多页面同时在线：同一提醒只响一次', () => {
  it('两个页面各开播放与通知两条连接时，一次完成提醒只在一个页面响一次、只弹一条通知', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const handler = env.route(EVENTS_ENDPOINT_PATH).handler
    const sounds: SoundRecord[] = []
    const opened: string[] = []
    const first = openPage({ handler, label: 'page-1', sounds, openSession: (id) => opened.push(id) })
    const second = openPage({ handler, label: 'page-2', sounds, openSession: (id) => opened.push(id) })

    emitCompletion(env)

    expect(sounds.map((sound) => sound.page)).toEqual(['page-1'])
    expect(sounds[0]?.kind).toBe('completed')
    expect(FakeNotification.created).toHaveLength(1)

    FakeNotification.created[0]?.onclick?.(new Event('click'))
    expect(opened).toEqual(['main-1'])

    first.close()
    second.close()
    env.unload()
  })

  it('先到的页面关闭后，同一角色的事件由剩余页面接住且仍只响一次', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const handler = env.route(EVENTS_ENDPOINT_PATH).handler
    const sounds: SoundRecord[] = []
    const first = openPage({ handler, label: 'page-1', sounds })
    const second = openPage({ handler, label: 'page-2', sounds })

    emitCompletion(env)
    first.close()
    emitCompletion(env)

    expect(sounds.map((sound) => sound.page)).toEqual(['page-1', 'page-2'])
    expect(FakeNotification.created).toHaveLength(2)

    second.close()
    env.unload()
  })

  it('播放帧与通知帧各按角色投递，只开播放连接的页面不弹通知', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const handler = env.route(EVENTS_ENDPOINT_PATH).handler
    const sounds: SoundRecord[] = []
    const playOnly = openPage({ handler, label: 'play-only', sounds, withNotification: false })
    const notifyOnly = openPage({ handler, label: 'notify-only', sounds, withPlay: false })

    emitCompletion(env)

    expect(sounds.map((sound) => sound.page)).toEqual(['play-only'])
    expect(FakeNotification.created).toHaveLength(1)

    playOnly.close()
    notifyOnly.close()
    env.unload()
  })
})

describe('页面全部关闭后的系统提醒', () => {
  it('有页面时通知走客户端通知桥，页面关闭后改走宿主原生通知', () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native })
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'page-1', sounds })

    runtime.complete()
    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeElectronNotification.instances).toHaveLength(0)

    page.close()
    runtime.complete()

    expect(FakeElectronNotification.instances).toHaveLength(1)
    const delivered = FakeElectronNotification.instances[0]
    expect(delivered?.shown).toBe(true)
    expect(delivered?.options.body).toBe(NOTIFICATION_BODIES.completed)

    runtime.dispose()
  })

  it('点击原生通知把对应会话标识交给导航端口', () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native })

    runtime.complete()

    FakeElectronNotification.instances[0]?.click()
    expect(navigation.opened).toEqual(['main-1'])

    runtime.dispose()
  })

  it('会话已不存在时点击被忽略且不抛错', () => {
    const navigation = makeNavigation(false)
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native })

    runtime.complete()

    const delivered = FakeElectronNotification.instances[0]
    expect(delivered).toBeDefined()
    expect(() => delivered?.click()).not.toThrow()
    expect(navigation.opened).toEqual(['main-1'])

    runtime.dispose()
  })

  it('导航抛错或返回拒绝的 Promise 时点击被忽略且不产生未处理拒绝', async () => {
    for (const outcome of ['throw', 'reject'] as const) {
      FakeElectronNotification.instances = []
      const navigation = makeNavigation(outcome)
      const native = createNativeNotifier({
        navigation: navigation.port,
        electronNotification: FakeElectronNotification,
      })
      const runtime = composeRuntime({ native })

      runtime.complete()

      const delivered = FakeElectronNotification.instances[0]
      expect(delivered).toBeDefined()
      expect(() => delivered?.click()).not.toThrow()
      expect(navigation.opened).toEqual(['main-1'])
      await Promise.resolve()
      await Promise.resolve()
      runtime.dispose()
    }
  })
})

describe('降级路径', () => {
  it('宿主没有原生通知能力时不抛错，声音照常播放', () => {
    const navigation = makeNavigation()
    const run = vi.fn(() => true)
    const native = createNativeNotifier(
      { navigation: navigation.port, electronNotification: null },
      { platform: 'linux', commandExists: () => false, run },
    )
    const runtime = composeRuntime({ native })
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'play-only', sounds, withNotification: false })

    expect(native.isAvailable()).toBe(false)
    expect(() => runtime.complete()).not.toThrow()

    expect(sounds).toHaveLength(1)
    expect(run).not.toHaveBeenCalled()
    expect(FakeElectronNotification.instances).toHaveLength(0)

    page.close()
    runtime.dispose()
  })

  it('播放实现抛错时不外抛，系统通知照常送达', () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native })
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({
      handler,
      label: 'broken-audio',
      sounds,
      play: () => {
        throw new Error('音频不可播放')
      },
    })

    expect(() => runtime.complete()).not.toThrow()
    expect(sounds).toHaveLength(0)
    expect(FakeNotification.created).toHaveLength(1)

    page.close()
    runtime.dispose()
  })

  it('无页面且系统提醒关闭时既不投递原生通知也不抛错', () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native, config: { ...CONFIG_DEFAULTS, systemNotification: false } })

    expect(() => runtime.complete()).not.toThrow()

    expect(FakeElectronNotification.instances).toHaveLength(0)
    expect(navigation.opened).toEqual([])

    runtime.dispose()
  })
})
