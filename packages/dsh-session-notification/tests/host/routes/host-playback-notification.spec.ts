/**
 * 端到端集成：多页面同时在线时同一提醒只响一次；页面全部关闭后系统提醒转宿主原生通道并可点击回会话；无原生通知能力时声音照常。
 * 同时覆盖当前会话完成时的提示音与标题通知、等待后稳定期/唤醒取消/超时后新任务与标题正文的端到端一致性。
 *
 * 同时串联真实信号源、判定引擎、分派器、事件流路由与客户端通知桥，验证回合结束原因从宿主事件到客户端正文与原生正文，
 * 以及中止静默、挂起收敛、旧帧兼容与既有门禁不回归。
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
import {
  BACKGROUND_WAIT_TIMEOUT_MS,
  NOTIFICATION_BODIES,
  NOTIFICATION_TITLE,
  POST_WAIT_SETTLE_MS,
  SETTLE_MS,
  TREE_SETTLE_MS,
  type ReminderFrame,
  type TurnEndKind,
} from '../../../src/shared/reminder-types.ts'
import { eventKinds, type EventKind } from '../../../src/shared/sound.ts'
import type { Config, ConfigValues } from '../../../src/shared/types/index.ts'
import {
  createPlaybackHub,
  createReminderDispatcher,
  type PlaybackHub,
} from '../../../src/host/behaviors/dispatcher.ts'
import { createReminderEngine, type TimerPort } from '../../../src/host/behaviors/reminder-engine.ts'
import { createSessionTitleLookup } from '../../../src/host/behaviors/session-title.ts'
import { createHostSignalSource, type HostSignalSourceContext } from '../../../src/host/behaviors/signal-source.ts'
import {
  createNativeNotifier,
  createSystemNotifier,
  type ElectronNotificationInstance,
  type NativeNotifierPort,
  type NavigationPort,
  type SessionTitleResolver,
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

/** 组合根可选宿主服务：标题读取只读取 `sessions` 与 `sessionTitle`。 */
interface HostOptions {
  readonly sessions?: unknown
  readonly sessionTitle?: unknown
}

/** 标题服务替身配置：可指定原始标题、模拟会话查找或标题读取抛错。 */
interface TitleServiceOptions {
  readonly title?: string
  readonly sessionThrows?: boolean
  readonly titleThrows?: boolean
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

function makeHost(options: HostOptions = {}): HostEnv {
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
    get(name: string) {
      if (name === 'sessions') return options.sessions
      if (name === 'sessionTitle') return options.sessionTitle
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
function agentStatus(sessionId: string, status: 'running' | 'idle', header: Record<string, unknown> = {}) {
  return { status, agent: { session: { id: sessionId, header } } }
}

/** 子代理状态事件载荷：父会话指向主会话根，来源标记为子代理。 */
function subagentStatus(sessionId: string, status: 'running' | 'idle') {
  return agentStatus(sessionId, status, { parentSession: 'main-1', origin: 'subagent' })
}

/** 后台任务事件：归属会话缺省回退到事件所属的主会话。 */
function emitJob(env: HostEnv, type: 'job/registered' | 'job/settled', jobId: string, sessionId = 'main-1'): void {
  env.emit('session/event', { id: sessionId, header: {} }, { type, data: { jobId } })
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

/** 装配真实组合根并让首帧快照落地；可选注入标题服务。 */
async function applyHost(options: HostOptions = {}): Promise<HostEnv> {
  const mod = await import('../../../src/host/index.ts')
  const env = makeHost(options)
  mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
  await flush()
  return env
}

/** 可观测的标题服务替身：记录按会话与快照读取次数，可模拟读取抛错或指定原始标题。 */
function makeTitleServices(options: TitleServiceOptions = {}) {
  const session = { id: 'main-1' }
  const getSession = vi.fn((sessionId: string) => {
    if (options.sessionThrows === true) throw new Error('sessions.get failed')
    return sessionId === session.id ? session : undefined
  })
  const getTitle = vi.fn((target: unknown) => {
    if (options.titleThrows === true) throw new Error('sessionTitle.get failed')
    return target === session ? { title: options.title ?? '修复登录流程' } : undefined
  })
  return {
    sessions: { get: getSession },
    sessionTitle: { get: getTitle },
    getSession,
    getTitle,
  }
}

/** 用与组合根相同的标题查询上下文包装标题服务替身。 */
function titleLookupOf(titles: ReturnType<typeof makeTitleServices>) {
  return createSessionTitleLookup({
    get(name: string) {
      if (name === 'sessions') return titles.sessions
      if (name === 'sessionTitle') return titles.sessionTitle
      return undefined
    },
  })
}

/** 合成宿主运行栈：真实集线器、分派器、引擎与系统通知通道，原生端口由用例注入。 */
interface Runtime {
  readonly hub: PlaybackHub
  complete(sessionId?: string): void
  dispose(): void
}

function composeRuntime(options: {
  readonly native: NativeNotifierPort
  readonly config?: ConfigValues
  readonly resolveSessionTitle?: SessionTitleResolver
}): Runtime {
  const config: ConfigValues = options.config ?? { ...CONFIG_DEFAULTS }
  const hub = createPlaybackHub()
  const notifier = createSystemNotifier({
    hub,
    native: options.native,
    ...(options.resolveSessionTitle === undefined ? {} : { resolveSessionTitle: options.resolveSessionTitle }),
  })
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

describe('端到端：当前会话完成时的提示音与标题通知', () => {
  interface TitleCase {
    readonly label: string
    readonly titleOptions: TitleServiceOptions | undefined
    readonly expectedBody: string
  }

  const TITLE_CASES: readonly TitleCase[] = [
    {
      label: '有标题',
      titleOptions: { title: '  修复\n登录流程  ' },
      expectedBody: '会话「修复 登录流程」已完成',
    },
    { label: '标题服务缺失', titleOptions: undefined, expectedBody: '会话已完成' },
    { label: '空标题', titleOptions: { title: '' }, expectedBody: '会话已完成' },
    { label: '标题读取抛错', titleOptions: { titleThrows: true }, expectedBody: '会话已完成' },
    { label: '会话查找抛错', titleOptions: { sessionThrows: true }, expectedBody: '会话已完成' },
  ]

  it.each(TITLE_CASES)(
    '$label时正在查看的主会话完成仍同时响铃并投递对应正文',
    async ({ titleOptions, expectedBody }) => {
      const titles = titleOptions === undefined ? undefined : makeTitleServices(titleOptions)
      const env = await applyHost(
        titles === undefined ? {} : { sessions: titles.sessions, sessionTitle: titles.sessionTitle },
      )
      const handler = env.route(EVENTS_ENDPOINT_PATH).handler
      const sounds: SoundRecord[] = []
      const page = openPage({ handler, label: 'current-page', sounds })

      try {
        emitCompletion(env)

        expect(sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
        expect(FakeNotification.created).toHaveLength(1)
        expect(FakeNotification.created[0]?.title).toBe('DeepSeek Harness')
        expect(FakeNotification.created[0]?.options.body).toBe(expectedBody)
        if (titles !== undefined) {
          expect(titles.getSession).toHaveBeenCalledTimes(1)
          expect(titles.getSession).toHaveBeenCalledWith('main-1')
          if (titleOptions?.sessionThrows === true) {
            expect(titles.getTitle).not.toHaveBeenCalled()
          } else {
            expect(titles.getTitle).toHaveBeenCalledTimes(1)
          }
        }

        vi.advanceTimersByTime(5_000)
        expect(sounds).toHaveLength(1)
        expect(FakeNotification.created).toHaveLength(1)
      } finally {
        page.close()
        env.unload()
      }
      expect(vi.getTimerCount()).toBe(0)
    },
  )
})

describe('端到端：宿主标题到原生通知回退', () => {
  it('无通知连接时原生通知携带同一会话标题与正文且声音照常', () => {
    const titles = makeTitleServices({ title: '  修复\n登录流程  ' })
    const lookup = titleLookupOf(titles)
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native, resolveSessionTitle: (sessionId) => lookup.resolve(sessionId) })
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'play-only', sounds, withNotification: false })

    try {
      runtime.complete()

      expect(sounds).toEqual([{ page: 'play-only', kind: 'completed', volume: 80 }])
      expect(FakeElectronNotification.instances).toHaveLength(1)
      expect(FakeElectronNotification.instances[0]?.shown).toBe(true)
      expect(FakeElectronNotification.instances[0]?.options).toEqual({
        title: 'DeepSeek Harness',
        body: '会话「修复 登录流程」已完成',
      })
      expect(FakeNotification.created).toHaveLength(0)
      expect(titles.getSession).toHaveBeenCalledTimes(1)
      expect(titles.getTitle).toHaveBeenCalledTimes(1)

      FakeElectronNotification.instances[0]?.click()
      expect(navigation.opened).toEqual(['main-1'])

      vi.advanceTimersByTime(5_000)
      expect(sounds).toHaveLength(1)
      expect(FakeElectronNotification.instances).toHaveLength(1)
    } finally {
      page.close()
      runtime.dispose()
    }
    expect(vi.getTimerCount()).toBe(0)
  })

  it('标题服务读取抛错时原生通知回落固定文案且声音照常', () => {
    const titles = makeTitleServices({ titleThrows: true })
    const lookup = titleLookupOf(titles)
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeRuntime({ native, resolveSessionTitle: (sessionId) => lookup.resolve(sessionId) })
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'play-only', sounds, withNotification: false })

    try {
      expect(() => runtime.complete()).not.toThrow()

      expect(sounds).toEqual([{ page: 'play-only', kind: 'completed', volume: 80 }])
      expect(FakeElectronNotification.instances).toHaveLength(1)
      expect(FakeElectronNotification.instances[0]?.options).toEqual({
        title: 'DeepSeek Harness',
        body: '会话已完成',
      })
      expect(titles.getSession).toHaveBeenCalledTimes(1)
      expect(titles.getTitle).toHaveBeenCalledTimes(1)

      vi.advanceTimersByTime(5_000)
      expect(sounds).toHaveLength(1)
      expect(FakeElectronNotification.instances).toHaveLength(1)
    } finally {
      page.close()
      runtime.dispose()
    }
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('端到端：等待后稳定期、唤醒取消与超时后新任务', () => {
  async function openWaitingHarness() {
    const titles = makeTitleServices({ title: '修复登录流程' })
    const env = await applyHost({ sessions: titles.sessions, sessionTitle: titles.sessionTitle })
    const handler = env.route(EVENTS_ENDPOINT_PATH).handler
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'current-page', sounds })
    return {
      env,
      titles,
      sounds,
      close(): void {
        page.close()
        env.unload()
      },
    }
  }

  it('主会话结束时有运行中子代理则等待，子代理结束后经 1200ms 后稳定期只提醒一次', async () => {
    const harness = await openWaitingHarness()
    try {
      harness.env.emit('agent/status', subagentStatus('sub-1', 'running'))
      harness.env.emit('agent/status', agentStatus('main-1', 'running'))
      harness.env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(TREE_SETTLE_MS)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      harness.env.emit('agent/status', subagentStatus('sub-1', 'idle'))
      vi.advanceTimersByTime(POST_WAIT_SETTLE_MS - 1)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      vi.advanceTimersByTime(1)
      expect(harness.sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
      expect(FakeNotification.created).toHaveLength(1)
      expect(FakeNotification.created[0]?.title).toBe('DeepSeek Harness')
      expect(FakeNotification.created[0]?.options.body).toBe('会话「修复登录流程」已完成')
      expect(harness.titles.getSession).toHaveBeenCalledTimes(1)
      expect(harness.titles.getTitle).toHaveBeenCalledTimes(1)

      vi.advanceTimersByTime(5_000)
      expect(harness.sounds).toHaveLength(1)
      expect(FakeNotification.created).toHaveLength(1)
    } finally {
      harness.close()
    }
    expect(vi.getTimerCount()).toBe(0)
  })

  it('后稳定期内主会话唤醒取消本轮完成提醒，再次空闲后只提醒一次', async () => {
    const harness = await openWaitingHarness()
    try {
      harness.env.emit('agent/status', subagentStatus('sub-1', 'running'))
      harness.env.emit('agent/status', agentStatus('main-1', 'running'))
      harness.env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(TREE_SETTLE_MS)
      harness.env.emit('agent/status', subagentStatus('sub-1', 'idle'))
      vi.advanceTimersByTime(600)
      harness.env.emit('agent/status', agentStatus('main-1', 'running'))

      vi.advanceTimersByTime(2_000)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      harness.env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(TREE_SETTLE_MS - 1)
      expect(harness.sounds).toHaveLength(0)
      vi.advanceTimersByTime(1)

      expect(harness.sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
      expect(FakeNotification.created).toHaveLength(1)
      expect(FakeNotification.created[0]?.title).toBe('DeepSeek Harness')
      expect(FakeNotification.created[0]?.options.body).toBe('会话「修复登录流程」已完成')

      vi.advanceTimersByTime(5_000)
      expect(harness.sounds).toHaveLength(1)
      expect(FakeNotification.created).toHaveLength(1)
    } finally {
      harness.close()
    }
    expect(vi.getTimerCount()).toBe(0)
  })

  it('后台任务结算后经 1200ms 后稳定期只提醒一次且通知带标题', async () => {
    const harness = await openWaitingHarness()
    try {
      harness.env.emit('agent/status', agentStatus('main-1', 'running'))
      emitJob(harness.env, 'job/registered', 'job-1')
      harness.env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(SETTLE_MS)
      vi.advanceTimersByTime(1_000)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      emitJob(harness.env, 'job/settled', 'job-1')
      vi.advanceTimersByTime(POST_WAIT_SETTLE_MS - 1)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      vi.advanceTimersByTime(1)
      expect(harness.sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
      expect(FakeNotification.created).toHaveLength(1)
      expect(FakeNotification.created[0]?.title).toBe('DeepSeek Harness')
      expect(FakeNotification.created[0]?.options.body).toBe('会话「修复登录流程」已完成')

      vi.advanceTimersByTime(5_000)
      expect(harness.sounds).toHaveLength(1)
      expect(FakeNotification.created).toHaveLength(1)
    } finally {
      harness.close()
    }
    expect(vi.getTimerCount()).toBe(0)
  })

  it('后台任务超时只发一次，超时后新注册任务仍被等待并最终只提醒一次', async () => {
    const harness = await openWaitingHarness()
    try {
      harness.env.emit('agent/status', agentStatus('main-1', 'running'))
      emitJob(harness.env, 'job/registered', 'job-1')
      harness.env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(SETTLE_MS)
      vi.advanceTimersByTime(BACKGROUND_WAIT_TIMEOUT_MS)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      vi.advanceTimersByTime(400)
      emitJob(harness.env, 'job/registered', 'job-2')
      vi.advanceTimersByTime(800)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      vi.advanceTimersByTime(5_000)
      expect(harness.sounds).toHaveLength(0)
      expect(FakeNotification.created).toHaveLength(0)

      emitJob(harness.env, 'job/settled', 'job-2')
      vi.advanceTimersByTime(POST_WAIT_SETTLE_MS - 1)
      expect(harness.sounds).toHaveLength(0)
      vi.advanceTimersByTime(1)

      expect(harness.sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
      expect(FakeNotification.created).toHaveLength(1)
      expect(FakeNotification.created[0]?.title).toBe('DeepSeek Harness')
      expect(FakeNotification.created[0]?.options.body).toBe('会话「修复登录流程」已完成')

      emitJob(harness.env, 'job/settled', 'job-1')
      vi.advanceTimersByTime(BACKGROUND_WAIT_TIMEOUT_MS)
      expect(harness.sounds).toHaveLength(1)
      expect(FakeNotification.created).toHaveLength(1)
    } finally {
      harness.close()
    }
    expect(vi.getTimerCount()).toBe(0)
  })
})

/** 从写入块里挑出指定类型的帧（心跳与其它事件不计入），保留原始字段以断言帧形状。 */
function framesOf(writes: readonly string[], type: 'play' | 'notify'): Array<Record<string, unknown>> {
  const prefix = `event: ${type}\n`
  return writes
    .filter((chunk) => chunk.startsWith(prefix))
    .map((chunk) => JSON.parse(chunk.slice(chunk.indexOf('data: ') + 'data: '.length)) as Record<string, unknown>)
}

/** 原始事件流连接：直接读路由写出的帧，不经客户端桥。 */
function connectRaw(handler: (req: IncomingMessage, res: ServerResponse) => void, role: 'play' | 'notify') {
  const connection = makeConnection(() => {})
  handler(makeRequest(role), connection.res)
  return {
    frames(type: 'play' | 'notify') {
      return framesOf(connection.writes, type)
    },
    close(): void {
      connection.close()
    },
  }
}

/** 宿主回合结束事件：`kind` 缺省表示旧宿主只报结束、不带原因。 */
function hostTurnEnd(env: HostEnv, sessionId: string, kind?: TurnEndKind): void {
  const data = kind === undefined ? {} : { reason: { kind } }
  env.emit('session/event', { id: sessionId, header: {} }, { type: 'turn/end', data })
}

/** 原生通知端口替身：只记录投递入参；正文由原生通道用例经真实适配器覆盖。 */
function makeNativeRecorder() {
  const received: Array<{ sessionId: string; kind: EventKind; reason?: TurnEndKind; sessionTitle?: string }> = []
  const port: NativeNotifierPort = {
    isAvailable: () => true,
    notify(input) {
      received.push(input)
      return true
    },
  }
  return { port, received }
}

/** 旧客户端正文解析：只按 kind 取既有完成文案，忽略原因等新字段（模拟未升级的通知桥）。 */
function legacyClientBody(frame: Record<string, unknown>): string | undefined {
  const kind = frame.kind
  if (typeof kind !== 'string' || !(eventKinds as readonly string[]).includes(kind)) return undefined
  return NOTIFICATION_BODIES[kind as EventKind]
}

/** 真实信号源装配：宿主事件经 `createHostSignalSource` 归一后进入引擎，其余组件与 `composeRuntime` 同形。 */
function composeSignalRuntime(
  env: HostEnv,
  options: { readonly native: NativeNotifierPort; readonly config?: ConfigValues },
) {
  const config: ConfigValues = options.config ?? { ...CONFIG_DEFAULTS }
  const hub = createPlaybackHub()
  const notifier = createSystemNotifier({ hub, native: options.native })
  const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => config.volume })
  const engine = createReminderEngine({
    timers: SYSTEM_TIMERS,
    emit: (decision) => dispatcher.dispatch(decision),
    readConfig: () => config,
  })
  const source = createHostSignalSource(env.ctx as unknown as HostSignalSourceContext)
  const stop = source.subscribe((signal) => engine.ingest(signal))
  const ready = source.snapshot().then((snapshot) => {
    engine.ingest(snapshot)
  })

  const run = (sessionId = 'main-1'): void => {
    env.emit('agent/status', agentStatus(sessionId, 'running'))
  }
  const idle = (sessionId = 'main-1', windowMs = SETTLE_MS): void => {
    env.emit('agent/status', agentStatus(sessionId, 'idle'))
    vi.advanceTimersByTime(windowMs)
  }
  const turnEnd = (sessionId: string, kind?: TurnEndKind): void => {
    hostTurnEnd(env, sessionId, kind)
  }

  return {
    hub,
    config,
    ready: () => ready,
    run,
    idle,
    turnEnd,
    /** 一轮对话：主会话开跑 → 带原因的回合结束 → 空闲停稳并推进稳定窗口。 */
    complete(kind?: TurnEndKind, sessionId = 'main-1'): void {
      run(sessionId)
      turnEnd(sessionId, kind)
      idle(sessionId)
    },
    dispose() {
      stop()
      source.dispose()
      engine.dispose()
      dispatcher.dispose()
      notifier.dispose()
      hub.dispose()
    },
  }
}

/** 完成类通知的固定正文期望值：文案由需求固定，用例直接写死以便契约变动即红。 */
type OutcomeBodies = readonly (readonly [TurnEndKind | undefined, string])[]

describe('原因链路：宿主回合结束到客户端与原生通知', () => {
  const OUTCOMES: OutcomeBodies = [
    ['completed', '会话已完成'],
    ['error', '会话出错'],
    ['blocked', '会话被阻塞'],
    ['unknown', '会话已完成'],
    [undefined, '会话已完成'],
  ]

  it('成功、出错、阻塞、其他与缺原因各自给出对应正文，完成播放照常一次', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'page-1', sounds })

    for (const [kind] of OUTCOMES) runtime.complete(kind)

    expect(sounds.map((sound) => sound.kind)).toEqual(OUTCOMES.map(() => 'completed'))
    expect(FakeNotification.created.map((created) => created.options.body)).toEqual(OUTCOMES.map(([, body]) => body))
    expect(FakeNotification.created.every((created) => created.title === NOTIFICATION_TITLE)).toBe(true)

    page.close()
    runtime.dispose()
  })

  it('通知帧携带归一原因，播放帧保持旧形状', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const play = connectRaw(handler, 'play')
    const notify = connectRaw(handler, 'notify')

    for (const [kind] of OUTCOMES) runtime.complete(kind)

    // 缺原因的回合由信号源归 `unknown`，因此宿主路径的帧总带原因；旧宿主无原因帧由「兼容降级」覆盖
    expect(notify.frames('notify').map((frame) => frame.reason)).toEqual([
      'completed',
      'error',
      'blocked',
      'unknown',
      'unknown',
    ])
    for (const frame of play.frames('play')) {
      expect(frame).not.toHaveProperty('reason')
      expect(Object.keys(frame).sort()).toEqual(['kind', 'occurrenceId', 'type', 'volume'])
    }

    play.close()
    notify.close()
    runtime.dispose()
  })

  it('无页面时原生回退通道按同一原因给出与客户端一致的正文与固定标题', async () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeSignalRuntime(makeHost(), { native })
    await runtime.ready()

    for (const [kind] of OUTCOMES) runtime.complete(kind)

    expect(FakeElectronNotification.instances.map((instance) => instance.options.body)).toEqual(
      OUTCOMES.map(([, body]) => body),
    )
    expect(FakeElectronNotification.instances.every((instance) => instance.options.title === NOTIFICATION_TITLE)).toBe(
      true,
    )
    expect(FakeElectronNotification.instances.every((instance) => instance.shown)).toBe(true)

    runtime.dispose()
  })

  it('中止停稳不产生播放或通知帧、不弹通知也不触发原生通知，事后不补发', async () => {
    const navigation = makeNavigation()
    const native = createNativeNotifier({
      navigation: navigation.port,
      electronNotification: FakeElectronNotification,
    })
    const runtime = composeSignalRuntime(makeHost(), { native })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const play = connectRaw(handler, 'play')
    const notify = connectRaw(handler, 'notify')

    runtime.complete('aborted')
    vi.advanceTimersByTime(60_000)

    expect(play.frames('play')).toEqual([])
    expect(notify.frames('notify')).toEqual([])
    expect(FakeNotification.created).toEqual([])
    expect(FakeElectronNotification.instances).toEqual([])

    // 中止之后的下一段正常结束仍只提醒一次：既没有延迟补发，也没有把原因带给下一段
    runtime.complete('error')
    expect(notify.frames('notify')).toHaveLength(1)
    expect(notify.frames('notify')[0]?.reason).toBe('error')
    expect(FakeElectronNotification.instances).toHaveLength(0)

    // 客户端连接关闭后原生回退拿到同原因正文，证明中止段没有遗留帧
    notify.close()
    runtime.complete('blocked')
    expect(FakeElectronNotification.instances).toHaveLength(1)
    expect(FakeElectronNotification.instances[0]?.options.body).toBe('会话被阻塞')

    play.close()
    notify.close()
    runtime.dispose()
  })
})

describe('挂起重复提醒按终态原因收敛', () => {
  /** 建一套真实信号源链路并让主会话挂起一条待授权请求，返回播放帧读取面。 */
  async function armPending() {
    const env = makeHost()
    const runtime = composeSignalRuntime(env, {
      native: makeNativeRecorder().port,
      config: { ...CONFIG_DEFAULTS, repeatIntervalMinutes: 5 },
    })
    await runtime.ready()
    const play = connectRaw(createEventsHandler({ hub: runtime.hub }), 'play')
    runtime.run()
    env.emit('session/event', { id: 'main-1', header: {} }, { type: 'approval/asked', data: { id: 'req-1' } })
    return { env, runtime, play }
  }

  it('出错、阻塞与中止到达时立即停止该会话挂起的重复提醒', async () => {
    for (const kind of ['error', 'blocked', 'aborted'] as const) {
      const { runtime, play } = await armPending()
      expect(play.frames('play')).toHaveLength(1)

      vi.advanceTimersByTime(5 * 60_000)
      expect(play.frames('play')).toHaveLength(2)

      runtime.turnEnd('main-1', kind)
      vi.advanceTimersByTime(5 * 60_000)
      expect(play.frames('play'), `原因 ${kind} 后仍在重复提醒`).toHaveLength(2)

      play.close()
      runtime.dispose()
    }
  })

  it('成功与其他原因不清除仍有效的挂起请求，重复按原节拍照常继续', async () => {
    for (const kind of ['completed', 'unknown'] as const) {
      const { runtime, play } = await armPending()

      vi.advanceTimersByTime(5 * 60_000)
      expect(play.frames('play')).toHaveLength(2)

      runtime.turnEnd('main-1', kind)
      vi.advanceTimersByTime(5 * 60_000)
      expect(play.frames('play'), `原因 ${kind} 误清了挂起请求`).toHaveLength(3)

      play.close()
      runtime.dispose()
    }
  })
})

describe('兼容降级', () => {
  it('缺原因的旧形状通知帧在新客户端仍按完成文案显示且不丢帧', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const page = openPage({ handler, label: 'page-1', sounds: [], withPlay: false })

    const legacyFrame: ReminderFrame = {
      type: 'notify',
      occurrenceId: 'occ-legacy-1',
      sessionId: 'main-1',
      kind: 'completed',
    }
    expect(runtime.hub.send(legacyFrame)).toBe(true)

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0]?.options.body).toBe('会话已完成')

    page.close()
    runtime.dispose()
  })

  it('带原因的新帧在只认旧形状的消费路径上仍显示完成文案，新客户端显示原因文案', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const legacyNotify = connectRaw(handler, 'notify')

    runtime.complete('error')

    const [frame] = legacyNotify.frames('notify')
    expect(frame).toMatchObject({ kind: 'completed', reason: 'error' })
    expect(legacyClientBody(frame ?? {})).toBe('会话已完成')
    legacyNotify.close()

    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'page-1', sounds })
    runtime.complete('error')

    expect(FakeNotification.created.map((created) => created.options.body)).toEqual(['会话出错'])

    page.close()
    runtime.dispose()
  })

  it('原因取值无法识别时只忽略该字段并按完成文案显示，不丢帧', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const page = openPage({ handler, label: 'page-1', sounds: [], withPlay: false })

    const unreadable: ReminderFrame = {
      type: 'notify',
      occurrenceId: 'occ-unreadable-1',
      sessionId: 'main-1',
      kind: 'completed',
      reason: 'interrupted',
    } as unknown as ReminderFrame
    expect(runtime.hub.send(unreadable)).toBe(true)

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0]?.options.body).toBe('会话已完成')

    page.close()
    runtime.dispose()
  })
})

describe('原因链路不触碰宿主状态投影与既有门禁', () => {
  it('判定与呈现不读取也不修改宿主完成未读与失败标记', async () => {
    const session = { id: 'main-1', header: {}, completionUnread: true, completionFailed: true }
    const env = makeHost({ sessions: { list: () => [session] } })
    const runtime = composeSignalRuntime(env, { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'page-1', sounds })

    runtime.complete('error')

    expect(sounds).toHaveLength(1)
    expect(FakeNotification.created[0]?.options.body).toBe('会话出错')
    // 只读投影：提醒前后标记原样不动
    expect(session).toEqual({ id: 'main-1', header: {}, completionUnread: true, completionFailed: true })

    page.close()
    runtime.dispose()
  })

  it('静音时段、完成事件开关与系统提醒开关在带原因后仍拦截输出', async () => {
    const quiet = composeSignalRuntime(makeHost(), {
      native: makeNativeRecorder().port,
      config: { ...CONFIG_DEFAULTS, quietHours: '00:00-23:59' },
    })
    await quiet.ready()
    const quietSounds: SoundRecord[] = []
    const quietPage = openPage({
      handler: createEventsHandler({ hub: quiet.hub }),
      label: 'quiet',
      sounds: quietSounds,
    })
    quiet.complete('error')
    expect(quietSounds).toEqual([])
    expect(FakeNotification.created).toHaveLength(0)
    quietPage.close()
    quiet.dispose()

    const disabled = composeSignalRuntime(makeHost(), {
      native: makeNativeRecorder().port,
      config: { ...CONFIG_DEFAULTS, completed: { enabled: false } },
    })
    await disabled.ready()
    const disabledSounds: SoundRecord[] = []
    const disabledPage = openPage({
      handler: createEventsHandler({ hub: disabled.hub }),
      label: 'disabled',
      sounds: disabledSounds,
    })
    disabled.complete('blocked')
    expect(disabledSounds).toEqual([])
    expect(FakeNotification.created).toHaveLength(0)
    disabledPage.close()
    disabled.dispose()

    const silent = composeSignalRuntime(makeHost(), {
      native: makeNativeRecorder().port,
      config: { ...CONFIG_DEFAULTS, systemNotification: false },
    })
    await silent.ready()
    const silentSounds: SoundRecord[] = []
    const silentPage = openPage({
      handler: createEventsHandler({ hub: silent.hub }),
      label: 'silent',
      sounds: silentSounds,
    })
    silent.complete('error')
    expect(silentSounds.map((sound) => sound.kind)).toEqual(['completed'])
    expect(FakeNotification.created).toHaveLength(0)
    expect(FakeElectronNotification.instances).toHaveLength(0)
    silentPage.close()
    silent.dispose()
  })

  it('等待子 Agent 期间不提前提醒，子 Agent 空闲后按主会话原因发出', async () => {
    const env = makeHost()
    const runtime = composeSignalRuntime(env, { native: makeNativeRecorder().port })
    await runtime.ready()
    const sounds: SoundRecord[] = []
    const page = openPage({ handler: createEventsHandler({ hub: runtime.hub }), label: 'page-1', sounds })

    runtime.run()
    env.emit('agent/status', subagentStatus('sub-1', 'running'))
    runtime.turnEnd('main-1', 'error')
    runtime.idle('main-1', TREE_SETTLE_MS)

    expect(sounds).toEqual([])
    expect(FakeNotification.created).toEqual([])

    env.emit('agent/status', subagentStatus('sub-1', 'idle'))
    vi.advanceTimersByTime(POST_WAIT_SETTLE_MS)

    expect(sounds.map((sound) => sound.kind)).toEqual(['completed'])
    expect(FakeNotification.created.map((created) => created.options.body)).toEqual(['会话出错'])

    page.close()
    runtime.dispose()
  })

  it('等待后台任务期间不提前提醒，任务结束按主会话原因发出', async () => {
    const env = makeHost()
    const runtime = composeSignalRuntime(env, { native: makeNativeRecorder().port })
    await runtime.ready()
    const sounds: SoundRecord[] = []
    const page = openPage({ handler: createEventsHandler({ hub: runtime.hub }), label: 'page-1', sounds })

    runtime.run()
    env.emit('session/event', { id: 'main-1', header: {} }, { type: 'job/registered', data: { jobId: 'j-1' } })
    runtime.turnEnd('main-1', 'blocked')
    runtime.idle('main-1')

    expect(sounds).toEqual([])
    expect(FakeNotification.created).toEqual([])

    env.emit('session/event', { id: 'main-1', header: {} }, { type: 'job/settled', data: { jobId: 'j-1' } })
    vi.advanceTimersByTime(POST_WAIT_SETTLE_MS)

    expect(sounds.map((sound) => sound.kind)).toEqual(['completed'])
    expect(FakeNotification.created.map((created) => created.options.body)).toEqual(['会话被阻塞'])

    page.close()
    runtime.dispose()
  })

  it('多页面单播与 occurrenceId 去重带原因后不回归', async () => {
    const runtime = composeSignalRuntime(makeHost(), { native: makeNativeRecorder().port })
    await runtime.ready()
    const handler = createEventsHandler({ hub: runtime.hub })
    const sounds: SoundRecord[] = []
    const first = openPage({ handler, label: 'page-1', sounds })
    const second = openPage({ handler, label: 'page-2', sounds })

    runtime.complete('error')

    expect(sounds.map((sound) => sound.page)).toEqual(['page-1'])
    expect(FakeNotification.created.map((created) => created.options.body)).toEqual(['会话出错'])

    const duplicate: ReminderFrame = {
      type: 'notify',
      occurrenceId: 'occ-dup-1',
      sessionId: 'main-1',
      kind: 'completed',
      reason: 'error',
    }
    expect(runtime.hub.send(duplicate)).toBe(true)
    expect(runtime.hub.send(duplicate)).toBe(true)
    expect(FakeNotification.created).toHaveLength(2)

    first.close()
    second.close()
    runtime.dispose()
  })
})

describe('端到端：会话标题与回合原因同时生效', () => {
  it('出错结束后通知正文同时包含规范化标题与原因文案', async () => {
    const titles = makeTitleServices({ title: '  修复\n登录流程  ' })
    const env = await applyHost({ sessions: titles.sessions, sessionTitle: titles.sessionTitle })
    const handler = env.route(EVENTS_ENDPOINT_PATH).handler
    const sounds: SoundRecord[] = []
    const page = openPage({ handler, label: 'current-page', sounds })

    try {
      env.emit('agent/status', agentStatus('main-1', 'running'))
      env.emit('session/event', { id: 'main-1', header: {} }, { type: 'turn/end', data: { reason: { kind: 'error' } } })
      env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(SETTLE_MS)

      expect(sounds).toEqual([{ page: 'current-page', kind: 'completed', volume: 80 }])
      expect(FakeNotification.created).toHaveLength(1)
      expect(FakeNotification.created[0]?.title).toBe(NOTIFICATION_TITLE)
      expect(FakeNotification.created[0]?.options.body).toBe('会话「修复 登录流程」出错')
    } finally {
      page.close()
      env.unload()
    }
    expect(vi.getTimerCount()).toBe(0)
  })
})
