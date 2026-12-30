/**
 * 宿主组合根装配与生命周期：一次装配把信号源、判定引擎、分派器、播放集线器、系统通知适配器与事件流路由接通，volatile 配置变更驱动重算，卸载释放全部资源。
 *
 * @module dsh-session-notification/tests/host/routes/host-entry
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Context } from '@deepseek-ai/cordis'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { SETTLE_MS } from '../../../src/shared/reminder-types.ts'
import type { Config, ConfigValues } from '../../../src/shared/types/index.ts'
import { EVENTS_ENDPOINT_PATH } from '../../../src/host/routes/events.ts'
import { VOICE_ENDPOINT_PATH } from '../../../src/host/routes/voice.ts'

const TRUSTED_HOST = '127.0.0.1:57371'

interface CapturedRoute {
  kind: string
  path: string
  handler: (req: unknown, res: unknown) => void
}

type Listener = (...args: unknown[]) => void

/** 宿主装配替身：记录路由注册、事件订阅与 effect 释放，`unload` 模拟 fiber 卸载。 */
function makeHost(options: { webServer?: boolean } = {}) {
  const routes: CapturedRoute[] = []
  const listeners = new Map<string, Set<Listener>>()
  const disposers: Array<() => void> = []
  const context = new Context()
  const ctx = Object.assign(context, {
    webServer:
      options.webServer === false
        ? undefined
        : {
            register(route: CapturedRoute) {
              routes.push(route)
              return () => {
                const index = routes.indexOf(route)
                if (index >= 0) routes.splice(index, 1)
              }
            },
          },
    on(event: string, listener: Listener) {
      const set = listeners.get(event) ?? new Set<Listener>()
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
    logger: { warn() {} },
  })

  const env = {
    ctx: ctx as unknown as Context,
    routes,
    /** 已注册路由的路径序列。 */
    paths: () => routes.map((route) => route.path),
    /** 取指定路径的路由（未注册时抛错，避免断言落在 undefined 上）。 */
    route(path: string): CapturedRoute {
      const found = routes.find((route) => route.path === path)
      if (found === undefined) throw new Error(`路由未注册：${path}`)
      return found
    },
    emit(event: string, ...args: unknown[]): void {
      for (const listener of [...(listeners.get(event) ?? [])]) listener(...args)
    },
    listenerCount(event: string): number {
      return listeners.get(event)?.size ?? 0
    },
    unload(): void {
      for (const dispose of disposers.splice(0).reverse()) dispose()
      listeners.clear()
    },
  }
  return env
}

/** volatile 配置替身：`values` 可变，取值经 `.get()` 现取（与 schema 面同形）。 */
function makeConfig(values: ConfigValues) {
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

/** 记录型响应替身：记下事件流写入块，可主动触发关闭 / 错误事件。 */
function makeConnection() {
  const writes: string[] = []
  const listeners = new Map<string, Listener[]>()
  let ended = false
  const res = {
    writeHead: () => res,
    flushHeaders() {},
    write(chunk: string) {
      writes.push(chunk)
      return true
    },
    end() {
      ended = true
    },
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
    ended: () => ended,
    close() {
      for (const listener of listeners.get('close') ?? []) listener()
    },
  }
}

/** 事件流请求：路径带 role，来源 loopback。 */
function makeRequest(role: 'play' | 'notify'): IncomingMessage {
  return {
    method: 'GET',
    url: `${EVENTS_ENDPOINT_PATH}?role=${role}`,
    headers: { host: TRUSTED_HOST },
    socket: { localAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
}

/** 经已注册的事件流路由建一条连接：帧必须落在装配注入的共享集线器上。 */
function connect(env: ReturnType<typeof makeHost>, role: 'play' | 'notify') {
  const connection = makeConnection()
  env.route(EVENTS_ENDPOINT_PATH).handler(makeRequest(role), connection.res)
  return connection
}

/** 从写入块里挑出指定类型的帧（心跳 `ping` 与其它事件不计入）。 */
function framesOf(writes: readonly string[], type: 'play' | 'notify'): unknown[] {
  const prefix = `event: ${type}\n`
  return writes
    .filter((chunk) => chunk.startsWith(prefix))
    .map((chunk) => JSON.parse(chunk.slice(chunk.indexOf('data: ') + 'data: '.length)) as unknown)
}

/** 宿主 agent 状态事件载荷：会话头为空即主会话来源。 */
function agentStatus(sessionId: string, status: 'running' | 'idle') {
  return { status, agent: { session: { id: sessionId, header: {} } } }
}

/** 让装配期发起的首帧快照微任务落地。 */
async function flush(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('宿主组合根：装配后组件连通', () => {
  it('一次装配即注册语音与事件流两条路由', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()

    expect(env.paths()).toEqual([VOICE_ENDPOINT_PATH, EVENTS_ENDPOINT_PATH])
  })

  it('一次完成事件经判定引擎与共享集线器投到播放与通知各一条连接', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')

    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('agent/status', agentStatus('main-1', 'idle'))
    vi.advanceTimersByTime(SETTLE_MS)

    expect(framesOf(play.writes, 'play')).toHaveLength(1)
    expect(framesOf(notify.writes, 'notify')).toHaveLength(1)
  })

  it('关闭完成事件开关后同一完成信号不再产出任何帧', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    const values: ConfigValues = { ...CONFIG_DEFAULTS, completed: { enabled: false } }
    mod.apply(env.ctx, makeConfig(values))
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')

    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('agent/status', agentStatus('main-1', 'idle'))
    vi.advanceTimersByTime(SETTLE_MS)

    expect(framesOf(play.writes, 'play')).toEqual([])
    expect(framesOf(notify.writes, 'notify')).toEqual([])
  })
})

describe('宿主组合根：配置变更重算', () => {
  it('触发 volatile 配置变更后未处理重复提醒按新间隔到期', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    const values: ConfigValues = { ...CONFIG_DEFAULTS, repeatIntervalMinutes: 30 }
    mod.apply(env.ctx, makeConfig(values))
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')

    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('session/event', { id: 'main-1', header: {} }, { type: 'approval/asked', data: { id: 'req-1' } })
    expect(framesOf(play.writes, 'play')).toHaveLength(1)

    values.repeatIntervalMinutes = 5
    env.emit('loader/volatile-update')
    vi.advanceTimersByTime(5 * 60_000)

    expect(framesOf(play.writes, 'play')).toHaveLength(2)
    expect(framesOf(notify.writes, 'notify')).toHaveLength(2)
  })
})

describe('宿主组合根：重入与卸载', () => {
  it('卸载后重新装配只有一套路由与一套订阅', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    const config = makeConfig({ ...CONFIG_DEFAULTS })
    mod.apply(env.ctx, config)
    await flush()
    env.unload()
    expect(env.paths()).toEqual([])

    mod.apply(env.ctx, config)
    await flush()

    expect(env.paths()).toEqual([VOICE_ENDPOINT_PATH, EVENTS_ENDPOINT_PATH])
    expect(env.listenerCount('session/event')).toBe(1)
    expect(env.listenerCount('agent/status')).toBe(1)
    expect(env.listenerCount('loader/volatile-update')).toBe(1)
  })

  it('重新装配后一次完成事件只产出一帧播放', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    const config = makeConfig({ ...CONFIG_DEFAULTS })
    mod.apply(env.ctx, config)
    await flush()
    env.unload()
    mod.apply(env.ctx, config)
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')

    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('agent/status', agentStatus('main-1', 'idle'))
    vi.advanceTimersByTime(SETTLE_MS)

    expect(framesOf(play.writes, 'play')).toHaveLength(1)
    expect(framesOf(notify.writes, 'notify')).toHaveLength(1)
  })

  it('卸载摘除路由、清空订阅并关闭事件流连接', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')

    env.unload()

    expect(env.paths()).toEqual([])
    expect(env.listenerCount('session/event')).toBe(0)
    expect(env.listenerCount('agent/status')).toBe(0)
    expect(env.listenerCount('loader/volatile-update')).toBe(0)
    expect(play.ended()).toBe(true)
    expect(notify.ended()).toBe(true)
  })

  it('卸载后推进时钟不再产生帧', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    const play = connect(env, 'play')
    const notify = connect(env, 'notify')
    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('agent/status', agentStatus('main-1', 'idle'))
    const beforePlay = play.writes.length

    env.unload()
    vi.advanceTimersByTime(10 * 60_000)

    expect(play.writes).toHaveLength(beforePlay)
    expect(framesOf(notify.writes, 'notify')).toEqual([])
  })

  it('卸载后 volatile 配置变更不再驱动已释放的引擎', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    const values: ConfigValues = { ...CONFIG_DEFAULTS, repeatIntervalMinutes: 30 }
    mod.apply(env.ctx, makeConfig(values))
    await flush()
    const play = connect(env, 'play')
    env.emit('agent/status', agentStatus('main-1', 'running'))
    env.emit('session/event', { id: 'main-1', header: {} }, { type: 'approval/asked', data: { id: 'req-1' } })
    env.unload()
    const before = play.writes.length

    values.repeatIntervalMinutes = 5
    env.emit('loader/volatile-update')
    vi.advanceTimersByTime(5 * 60_000)

    expect(play.writes).toHaveLength(before)
  })
})

describe('宿主组合根：缺可选宿主服务时静默降级', () => {
  it('宿主缺少 webServer 时静默跳过路由且装配不抛错', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost({ webServer: false })

    expect(() => {
      mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    }).not.toThrow()
    await flush()

    expect(env.paths()).toEqual([])
    expect(env.listenerCount('session/event')).toBe(1)
    expect(env.listenerCount('agent/status')).toBe(1)
  })

  it('缺少 webServer 时卸载同样释放全部订阅', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost({ webServer: false })
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()

    env.unload()

    expect(env.listenerCount('session/event')).toBe(0)
    expect(env.listenerCount('agent/status')).toBe(0)
  })

  it('会话与任务服务缺失时推进完成信号不抛错', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeHost()
    mod.apply(env.ctx, makeConfig({ ...CONFIG_DEFAULTS }))
    await flush()
    connect(env, 'play')
    connect(env, 'notify')

    expect(() => {
      env.emit('agent/status', agentStatus('main-1', 'running'))
      env.emit('agent/status', agentStatus('main-1', 'idle'))
      vi.advanceTimersByTime(SETTLE_MS)
    }).not.toThrow()
  })
})
