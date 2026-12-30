/** 宿主世代兼容回归（真实 engine，不 mock startEngine）：无 `sessionStatus` 的旧世代不激活（不订阅、不发声、不抛错）；两代都缺状态面时 fail-open。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'

interface ListStateLike {
  ids: string[]
  byId: Record<string, unknown>
}

function observableOf<T>(read: () => T): {
  getSnapshot: () => T
  subscribe: (fn: () => void) => () => void
  emit: () => void
} {
  const listeners = new Set<() => void>()
  return {
    getSnapshot: read,
    subscribe: (fn: () => void) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    emit: () => {
      for (const fn of [...listeners]) fn()
    },
  }
}

function fakeSlots(): {
  spec: (slot: string) => unknown
  inject: (slot: string, callback?: () => (() => void) | void) => () => void
  register: (options: Record<string, unknown>) => () => void
} {
  return {
    spec: () => undefined,
    inject: (_slot, callback) => {
      const disposer = callback?.()
      return typeof disposer === 'function' ? disposer : () => {}
    },
    register: () => () => {},
  }
}

function fakeLocale(): {
  register: (ns: string, table: unknown) => () => void
  getLocale: () => { active: string; locales: unknown[]; revision: number }
  subscribe: (fn: () => void) => () => void
} {
  const listeners = new Set<() => void>()
  return {
    register: () => () => {},
    getLocale: () => ({ active: 'en', locales: [], revision: 0 }),
    subscribe: (fn: () => void) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}

function fakeConfigForms(value: Record<string, unknown>): {
  get: () => unknown
} {
  return {
    get: () => ({
      getSnapshot: () => ({
        status: 'ready' as const,
        value,
        base: undefined,
        user: undefined,
        revision: 1,
        writable: true,
        mode: 'host' as const,
      }),
      subscribe: () => () => {},
      set: async () => {},
      unset: async () => {},
    }),
  }
}

/** fake sessions：引擎只在成帧时读 list 快照，不订阅列表；`reads` / `subscribes` 计数用于断言「不启动引擎就完全不碰会话列表」。 */
function fakeSessions(state: ListStateLike): {
  list: { getSnapshot: () => ListStateLike; subscribe: () => () => void }
  reads: () => number
  subscribes: () => number
} {
  let reads = 0
  let subscribes = 0
  return {
    list: {
      getSnapshot: () => {
        reads += 1
        return state
      },
      subscribe: () => {
        subscribes += 1
        return () => {}
      },
    },
    reads: () => reads,
    subscribes: () => subscribes,
  }
}

interface SessionStatusUi {
  impl: {
    sessionStatus: { getSnapshot: () => ReadonlyMap<string, unknown>; subscribe: (fn: () => void) => () => void }
  }
  emit: () => void
}

function fakeSessionStatusUi(status: Map<string, unknown>): SessionStatusUi & { off: ReturnType<typeof vi.fn> } {
  const source = observableOf<ReadonlyMap<string, unknown>>(() => status)
  const off = vi.fn()
  return {
    impl: {
      sessionStatus: {
        getSnapshot: source.getSnapshot,
        subscribe: (fn: () => void) => {
          const inner = source.subscribe(fn)
          return () => {
            off()
            inner()
          }
        },
      },
    },
    emit: source.emit,
    off,
  }
}

function fakePendingInteractionsUi(pending: Map<string, unknown>): { impl: Record<string, unknown>; emit: () => void } {
  const source = observableOf<ReadonlyMap<string, unknown>>(() => pending)
  return {
    impl: { pendingInteractions: { getSnapshot: source.getSnapshot, subscribe: source.subscribe } },
    emit: source.emit,
  }
}

/** 在真实 cordis 树上装配插件（真实 engine）。 */
async function mountPlugin(
  opts: {
    uiSession?: Record<string, unknown>
    settingsValue?: Record<string, unknown>
    list?: ListStateLike
    sessions?: Record<string, unknown>
  } = {},
): Promise<{ root: Context; fiber: ReturnType<Context['plugin']> }> {
  const root = new Context()
  const client = await import('../../../src/client/index.ts')
  await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', fakeSlots()) })
  await root.plugin({ name: 'fake-locale', inject: [], apply: (ctx: Context) => ctx.provide('locale', fakeLocale()) })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', opts.sessions ?? fakeSessions(opts.list ?? { ids: [], byId: {} })),
  })
  await root.plugin({
    name: 'fake-ui-session',
    inject: [],
    apply: (ctx: Context) => {
      const ui = opts.uiSession ?? {}
      ctx.provide('uiSession', ui)
      const status = (ui as { sessionStatus?: unknown }).sessionStatus
      if (status !== undefined) ctx.provide('uiSession:sessionStatus', status)
    },
  })
  await root.plugin({
    name: 'fake-settings',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', fakeConfigForms(opts.settingsValue ?? {})),
  })
  const fiber = root.plugin({
    name: 'ui-session-notification',
    inject: [...client.inject],
    apply: (ctx: Context) => client.apply(ctx),
  })
  return { root, fiber }
}

class FakeAudioContext {
  currentTime = 0
  state = 'running'
  destination = { connect: () => undefined }
  createGain(): unknown {
    return { gain: { value: 0 }, connect: () => undefined }
  }
  createBufferSource(): unknown {
    return { buffer: null, connect: () => undefined, start: () => undefined }
  }
  decodeAudioData = async (_bytes: ArrayBuffer): Promise<{ duration: number }> => ({ duration: 1 })
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

function stubVoiceFetch(): string[] {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      calls.push(String(input))
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }
    }),
  )
  vi.stubGlobal('AudioContext', FakeAudioContext)
  return calls
}

describe('宿主世代兼容（alpha.2 sessionStatus / alpha.1 pendingInteractions）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('A1 alpha.2 形态: 只有 sessionStatus 时 apply 成功激活（旧代码在此抛 TypeError）', async () => {
    const ui = fakeSessionStatusUi(
      new Map<string, unknown>([
        ['main-1', { running: false, pendingInteraction: undefined, completionUnread: false }],
      ]),
    )
    const { root, fiber } = await mountPlugin({ uiSession: ui.impl })
    await expect(fiber).resolves.toBeDefined()
    await root.fiber.dispose()
  })

  it('A2 alpha.2 形态: status.pendingInteraction 驱动 question 即时发声（首快照只基线）', async () => {
    const calls = stubVoiceFetch()
    const status = new Map<string, unknown>([
      [
        'main-1',
        {
          running: false,
          pendingInteraction: { sessionId: 'main-1', kind: 'question', key: 'question:1' },
          completionUnread: false,
        },
      ],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountPlugin({
      uiSession: ui.impl,
      settingsValue: { volume: 80, question: { enabled: true, sound: 'voice' } },
      list: { ids: ['main-1'], byId: { 'main-1': { id: 'main-1', running: false } } },
    })
    await fiber
    await flushAsync()
    expect(calls).toHaveLength(0)
    // key 换新 = 新请求 → 即时发声（question 通道不经树空闲 gate）。
    status.set('main-1', {
      running: false,
      pendingInteraction: { sessionId: 'main-1', kind: 'question', key: 'question:2' },
      completionUnread: false,
    })
    ui.emit()
    await flushAsync()
    expect(calls).toHaveLength(1)
    expect(calls[0]).toContain('/dsh-session-notification/voice?kind=question&lang=en')
    await root.fiber.dispose()
  })

  it('A2b alpha.2 形态: subagent 行的 pending 静默（origin 三态在 status 通道同样成立）', async () => {
    const calls = stubVoiceFetch()
    const status = new Map<string, unknown>([
      [
        'sub-1',
        {
          running: false,
          pendingInteraction: { sessionId: 'sub-1', kind: 'approval', key: 'approval:1' },
          completionUnread: false,
        },
      ],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountPlugin({
      uiSession: ui.impl,
      settingsValue: { volume: 80, approval: { enabled: true, sound: 'voice' } },
      list: {
        ids: ['main-1'],
        byId: {
          'main-1': { id: 'main-1', running: false },
          'sub-1': { id: 'sub-1', running: false, origin: 'subagent' },
        },
      },
    })
    await fiber
    status.set('sub-1', {
      running: false,
      pendingInteraction: { sessionId: 'sub-1', kind: 'approval', key: 'approval:2' },
      completionUnread: false,
    })
    ui.emit()
    await flushAsync()
    expect(calls).toHaveLength(0)
    await root.fiber.dispose()
  })

  it('A3 无状态面: uiSession 缺 sessionStatus → 不抛错、不启动引擎、不碰会话列表', async () => {
    const sessions = fakeSessions({ ids: [], byId: {} })
    const { root, fiber } = await mountPlugin({ uiSession: {}, sessions })
    await expect(fiber).resolves.toBeDefined()
    expect(sessions.reads()).toBe(0)
    expect(sessions.subscribes()).toBe(0)
    await root.fiber.dispose()
  })

  it('A4 旧世代只有 pendingInteractions: 不激活、无订阅、无发声（需求 6.1）', async () => {
    const calls = stubVoiceFetch()
    // 旧宿主形态：只有独立的 pendingInteractions 快照（无 sessionStatus）。
    const pending = new Map<string, unknown>([['p1', { sessionId: 'main-1', kind: 'approval', key: 'approval:1' }]])
    const ui = fakePendingInteractionsUi(pending)
    const sessions = fakeSessions({ ids: ['main-1'], byId: { 'main-1': { id: 'main-1', running: false } } })
    const { root, fiber } = await mountPlugin({
      uiSession: ui.impl,
      sessions,
      settingsValue: { volume: 80, approval: { enabled: true, sound: 'voice' } },
    })
    await expect(fiber).resolves.toBeDefined()
    pending.set('p1', { sessionId: 'main-1', kind: 'approval', key: 'approval:2' })
    ui.emit()
    await flushAsync()
    expect(calls).toHaveLength(0)
    expect(sessions.reads()).toBe(0)
    expect(sessions.subscribes()).toBe(0)
    await root.fiber.dispose()
  })

  it('A6 订阅建立原子性: 首帧构建抛错 → 解绑状态表订阅后再抛', async () => {
    const ui = fakeSessionStatusUi(new Map<string, unknown>())
    const sessions = {
      list: {
        getSnapshot: (): ListStateLike => {
          throw new Error('list exploded')
        },
        subscribe: () => () => {},
      },
    }
    const { root, fiber } = await mountPlugin({ uiSession: ui.impl, sessions })
    await expect(fiber).rejects.toThrow('list exploded')
    expect(ui.off).toHaveBeenCalledTimes(1)
    await root.fiber.dispose()
  })
})
