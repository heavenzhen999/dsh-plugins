/**
 * 活跃会话追踪器单测：只订阅一次 `session/event`、有效 id 覆盖更新、空/非法 id 忽略、
 * 无事件返回 `undefined`，且 handler 只读取 `session.id`、不触碰事件载荷；纯内存替身。
 *
 * @module dsh-cost-panel/tests/host/behaviors/install
 */
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  installActiveSessionTracker,
  type ActiveSessionTracker,
  type ActiveSessionTrackerContext,
} from '../../../src/host/behaviors/install.ts'

type Handler = (session: { id?: unknown }, event: unknown) => void

interface HostHarness {
  ctx: ActiveSessionTrackerContext
  calls: Array<{ event: string; handler: Handler }>
  emit(session: { id?: unknown }, event?: unknown): void
}

function makeCtx(onImpl: (event: 'session/event', handler: Handler) => unknown = () => undefined): HostHarness {
  const calls: HostHarness['calls'] = []
  const ctx: ActiveSessionTrackerContext = {
    on(event, handler) {
      calls.push({ event, handler })
      return onImpl(event, handler)
    },
  }
  return {
    ctx,
    calls,
    emit(session, event = {}) {
      for (const call of calls) call.handler(session, event)
    },
  }
}

const INVALID_SESSIONS: ReadonlyArray<{ id?: unknown }> = [
  { id: '' },
  {},
  { id: undefined },
  { id: null },
  { id: 42 },
  { id: true },
  { id: {} },
  { id: ['session-x'] },
]

describe('installActiveSessionTracker · 订阅契约', () => {
  it('订阅 session/event 恰好一次；无事件时 activeSessionId() 返回 undefined', () => {
    const host = makeCtx()
    const tracker = installActiveSessionTracker(host.ctx)

    expect(host.calls).toHaveLength(1)
    expect(host.calls[0]?.event).toBe('session/event')
    expect(typeof host.calls[0]?.handler).toBe('function')
    expect(tracker.activeSessionId()).toBeUndefined()
    expect(Object.keys(tracker)).toEqual(['activeSessionId'])
  })

  it('上下文与返回值符合 ActiveSessionTrackerContext / ActiveSessionTracker 接口', () => {
    const host = makeCtx()
    const tracker: ActiveSessionTracker = installActiveSessionTracker(host.ctx)

    expectTypeOf<ActiveSessionTrackerContext['on']>().parameters.toEqualTypeOf<
      ['session/event', (session: { id?: unknown }, event: unknown) => void]
    >()
    expectTypeOf<ActiveSessionTrackerContext['on']>().returns.toEqualTypeOf<unknown>()
    expectTypeOf(tracker.activeSessionId).toEqualTypeOf<() => string | undefined>()
  })

  it('宿主 on 同步返回 disposer 或 Promise 均可装配，后续事件照常更新', async () => {
    const syncHost = makeCtx(() => () => {})
    const syncTracker = installActiveSessionTracker(syncHost.ctx)
    syncHost.emit({ id: 'sync-session' })
    expect(syncTracker.activeSessionId()).toBe('sync-session')

    const asyncHost = makeCtx(() => Promise.resolve(() => {}))
    const asyncTracker = installActiveSessionTracker(asyncHost.ctx)
    await Promise.resolve()
    asyncHost.emit({ id: 'async-session' })
    expect(asyncTracker.activeSessionId()).toBe('async-session')
  })

  it('订阅失败不抛给装配，追踪器保持无活跃会话', () => {
    const host = makeCtx(() => {
      throw new Error('session/event 不可订阅')
    })
    const trackers: ActiveSessionTracker[] = []
    expect(() => {
      trackers.push(installActiveSessionTracker(host.ctx))
    }).not.toThrow()
    expect(trackers).toHaveLength(1)
    expect(trackers[0]?.activeSessionId()).toBeUndefined()
  })
})

describe('installActiveSessionTracker · 活跃 id 更新', () => {
  it('有效非空字符串 id 按事件到达顺序覆盖为最新', () => {
    const host = makeCtx()
    const tracker = installActiveSessionTracker(host.ctx)

    host.emit({ id: 'session-a' })
    expect(tracker.activeSessionId()).toBe('session-a')
    host.emit({ id: 'session-b' })
    expect(tracker.activeSessionId()).toBe('session-b')
    host.emit({ id: 'session-c' })
    expect(tracker.activeSessionId()).toBe('session-c')
    expect(host.calls).toHaveLength(1)
  })

  it('空字符串、缺失与非字符串 id 被忽略并保留上一次有效 id', () => {
    const host = makeCtx()
    const tracker = installActiveSessionTracker(host.ctx)

    for (const session of INVALID_SESSIONS) host.emit(session)
    expect(tracker.activeSessionId()).toBeUndefined()

    host.emit({ id: 'session-valid' })
    for (const session of INVALID_SESSIONS) host.emit(session)
    expect(tracker.activeSessionId()).toBe('session-valid')
  })

  it('session 为 null 或 undefined 时忽略且不抛错', () => {
    const host = makeCtx()
    const tracker = installActiveSessionTracker(host.ctx)

    expect(() => {
      host.emit(null as unknown as { id?: unknown })
      host.emit(undefined as unknown as { id?: unknown })
    }).not.toThrow()
    expect(tracker.activeSessionId()).toBeUndefined()

    host.emit({ id: 'session-valid' })
    expect(() => {
      host.emit(null as unknown as { id?: unknown })
      host.emit(undefined as unknown as { id?: unknown })
    }).not.toThrow()
    expect(tracker.activeSessionId()).toBe('session-valid')
  })

  it('handler 只读取 session.id，不触碰事件载荷与会话其它字段', () => {
    const host = makeCtx()
    const tracker = installActiveSessionTracker(host.ctx)

    const session = new Proxy(
      { id: 'session-a' },
      {
        get(target, prop, receiver) {
          if (prop === 'id') return Reflect.get(target, prop, receiver)
          throw new Error(`不应读取 session.${String(prop)}`)
        },
      },
    )
    const event = new Proxy(
      {},
      {
        get(_target, prop) {
          throw new Error(`不应读取 event.${String(prop)}`)
        },
        has() {
          throw new Error('不应探测 event 属性')
        },
        ownKeys() {
          throw new Error('不应遍历 event')
        },
      },
    )

    expect(() => host.emit(session, event)).not.toThrow()
    expect(tracker.activeSessionId()).toBe('session-a')
  })
})
