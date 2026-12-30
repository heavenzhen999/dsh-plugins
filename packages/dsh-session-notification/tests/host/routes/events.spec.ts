/**
 * 事件流路由：按 role 白名单登记连接，播放帧与通知帧只投给对应角色；断开按角色清理，心跳按期写入，非法来源/角色/方法就地拒绝。
 *
 * @module dsh-session-notification/tests/host/routes/events
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createPlaybackHub } from '../../../src/host/behaviors/dispatcher.ts'
import { EVENTS_ENDPOINT_PATH, createEventsHandler } from '../../../src/host/routes/events.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { ReminderFrame } from '../../../src/shared/reminder-types.ts'

const TRUSTED_HOST = '127.0.0.1:57371'

const PLAY_FRAME: ReminderFrame = { type: 'play', occurrenceId: 'occ-play', kind: 'completed', volume: 0.6 }
const NOTIFY_FRAME: ReminderFrame = {
  type: 'notify',
  occurrenceId: 'occ-notify',
  sessionId: 'session-1',
  kind: 'approval',
}

function frameChunk(frame: ReminderFrame): string {
  return `event: ${frame.type}\ndata: ${JSON.stringify(frame)}\n\n`
}

interface FakeRequestOptions {
  readonly method?: string
  readonly role?: string | null
  readonly host?: string
  readonly headers?: Record<string, string>
}

/** 最小请求面：只提供信任围栏与 URL 解析真正读到的字段。 */
function makeRequest(opts: FakeRequestOptions = {}): IncomingMessage {
  const role = opts.role === undefined ? 'play' : opts.role
  return {
    method: opts.method ?? 'GET',
    url: role === null ? EVENTS_ENDPOINT_PATH : `${EVENTS_ENDPOINT_PATH}?role=${role}`,
    headers: { host: opts.host ?? TRUSTED_HOST, ...opts.headers },
    socket: { localAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
}

/** 记录型响应替身：记下头与写入块，可主动触发连接关闭事件。 */
function makeConnection() {
  const writes: string[] = []
  const listeners = new Map<string, Array<() => void>>()
  let status: number | undefined
  let headers: Record<string, string> | undefined
  let ended = false
  const res = {
    writeHead(code: number, head?: Record<string, string>) {
      status = code
      headers = head
      return res
    },
    flushHeaders() {},
    write(chunk: string) {
      writes.push(chunk)
      return true
    },
    end(chunk?: unknown) {
      ended = true
      if (typeof chunk === 'string') writes.push(chunk)
    },
    on(event: string, listener: () => void) {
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
    status: () => status,
    headers: () => headers,
    ended: () => ended,
    close() {
      for (const listener of listeners.get('close') ?? []) listener()
    },
    fail() {
      for (const listener of listeners.get('error') ?? []) listener()
    },
  }
}

/** 错误信封体：JSON 写出的那一个块解析回来。 */
function envelopeOf(writes: readonly string[]): { error: { code: string } } | undefined {
  const text = writes.find((chunk) => chunk.startsWith('{'))
  return text === undefined ? undefined : (JSON.parse(text) as { error: { code: string } })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('事件流路由：按角色登记与单播', () => {
  it('role=play 连接登记为播放连接并写出事件流响应头', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ role: 'play' }), connection.res)

    expect(connection.status()).toBe(200)
    expect(connection.headers()?.['content-type']).toContain('text/event-stream')
    expect(hub.hasSink('play')).toBe(true)
    expect(hub.hasSink('notify')).toBe(false)
  })

  it('两个 role=play 连接只收到一份播放帧', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const first = makeConnection()
    const second = makeConnection()
    handler(makeRequest({ role: 'play' }), first.res)
    handler(makeRequest({ role: 'play' }), second.res)

    expect(hub.send(PLAY_FRAME)).toBe(true)

    expect(first.writes).toEqual([frameChunk(PLAY_FRAME)])
    expect(second.writes).toEqual([])
  })

  it('通知帧不会投给只有播放连接的页面，返回未投递', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const play = makeConnection()
    handler(makeRequest({ role: 'play' }), play.res)

    expect(hub.send(NOTIFY_FRAME)).toBe(false)

    expect(play.writes).toEqual([])
  })

  it('通知帧投给 role=notify 连接而不落到播放连接', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const play = makeConnection()
    const notify = makeConnection()
    handler(makeRequest({ role: 'play' }), play.res)
    handler(makeRequest({ role: 'notify' }), notify.res)

    expect(hub.send(NOTIFY_FRAME)).toBe(true)

    expect(notify.writes).toEqual([frameChunk(NOTIFY_FRAME)])
    expect(play.writes).toEqual([])
  })

  it('连接错误同样按角色从集线器注销', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()
    handler(makeRequest({ role: 'notify' }), connection.res)
    expect(hub.hasSink('notify')).toBe(true)

    connection.fail()

    expect(hub.hasSink('notify')).toBe(false)
  })

  it('连接关闭后按角色从集线器注销', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()
    handler(makeRequest({ role: 'notify' }), connection.res)
    expect(hub.hasSink('notify')).toBe(true)

    connection.close()

    expect(hub.hasSink('notify')).toBe(false)
    expect(hub.send(NOTIFY_FRAME)).toBe(false)
  })
})

describe('事件流路由：集线器由组合根注入', () => {
  it('经 makeRoutes 装配的连接登记进注入的集线器，帧能到达该连接', () => {
    const hub = createPlaybackHub()
    const route = makeRoutes({ events: { hub } }).routes.find((item) => item.path === EVENTS_ENDPOINT_PATH)
    if (route === undefined) throw new Error('事件流路由未进路由清单')
    const connection = makeConnection()

    route.handler(makeRequest({ role: 'play' }), connection.res)

    expect(hub.hasSink('play')).toBe(true)
    expect(hub.send(PLAY_FRAME)).toBe(true)
    expect(connection.writes).toEqual([frameChunk(PLAY_FRAME)])
  })
})

describe('事件流路由：拒绝面', () => {
  it('非法 role 返回 400 错误信封且不登记连接', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ role: 'audio' }), connection.res)

    expect(connection.status()).toBe(400)
    expect(envelopeOf(connection.writes)?.error.code).toBe('role')
    expect(hub.hasSink('play')).toBe(false)
    expect(hub.hasSink('notify')).toBe(false)
  })

  it('缺少 role 参数返回 400 错误信封', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ role: null }), connection.res)

    expect(connection.status()).toBe(400)
    expect(envelopeOf(connection.writes)?.error.code).toBe('role')
  })

  it('非 GET/HEAD 返回 405 与 Allow 头', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ method: 'POST', role: 'play' }), connection.res)

    expect(connection.status()).toBe(405)
    expect(connection.headers()).toEqual({ Allow: 'GET, HEAD' })
    expect(hub.hasSink('play')).toBe(false)
  })

  it('不可信来源返回 403 错误信封且不登记连接', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ role: 'play', host: 'evil.example.com' }), connection.res)

    expect(connection.status()).toBe(403)
    expect(envelopeOf(connection.writes)?.error.code).toBe('untrusted')
    expect(hub.hasSink('play')).toBe(false)
  })

  it('跨站标记的来源同样返回 403', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ role: 'notify', headers: { 'sec-fetch-site': 'cross-site' } }), connection.res)

    expect(connection.status()).toBe(403)
    expect(hub.hasSink('notify')).toBe(false)
  })
})

describe('事件流路由：HEAD 与心跳', () => {
  it('HEAD 返回 200 与事件流头，不登记连接也不开流', () => {
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()

    handler(makeRequest({ method: 'HEAD', role: 'play' }), connection.res)

    expect(connection.status()).toBe(200)
    expect(connection.headers()?.['content-type']).toContain('text/event-stream')
    expect(connection.ended()).toBe(true)
    expect(connection.writes).toEqual([])
    expect(hub.hasSink('play')).toBe(false)
  })

  it('心跳按间隔写入 ping 事件，连接关闭后停止', () => {
    vi.useFakeTimers()
    const hub = createPlaybackHub()
    const handler = createEventsHandler({ hub })
    const connection = makeConnection()
    handler(makeRequest({ role: 'play' }), connection.res)

    vi.advanceTimersByTime(15_000)
    expect(connection.writes).toEqual(['event: ping\ndata: {}\n\n'])

    connection.close()
    vi.advanceTimersByTime(30_000)
    expect(connection.writes).toEqual(['event: ping\ndata: {}\n\n'])
  })
})
