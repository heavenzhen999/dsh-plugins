/** 装配级测试替身（tests/stubs）：在真实 cordis 树上挂 client 半区 `apply`，替身只裁在宿主服务边界（slots / locale / sessions / uiSession / configForms），**不 mock** engine / status-frame / sounds。 */
import { Context } from '@deepseek-ai/cordis'
import { vi } from 'vitest'

/** 会话列表状态面（engine 只读 `byId` 全量；`ids` 仅作形状完整）。 */
export interface ListStateLike {
  ids: string[]
  byId: Record<string, unknown>
}

/** 可手动触发订阅回调的 HostObservable 替身。 */
export function observableOf<T>(read: () => T): {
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

/** fake slots：apply 只用到 spec / inject / register 三面。 */
export function fakeSlots(): {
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

/** fake locale：apply 只用到 register / getLocale / subscribe。 */
export function fakeLocale(active: 'en' | 'zh' = 'en'): {
  register: (ns: string, table: unknown) => () => void
  getLocale: () => { active: string; locales: unknown[]; revision: number }
  subscribe: (fn: () => void) => () => void
} {
  const listeners = new Set<() => void>()
  return {
    register: () => () => {},
    getLocale: () => ({ active, locales: [], revision: 0 }),
    subscribe: (fn: () => void) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}

/** fake configForms：get 返回固定快照 scope（value 即 settings 值面）。 */
export function fakeConfigForms(value: Record<string, unknown>): { get: () => unknown } {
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

/** fake sessions：引擎只在成帧时读 list 快照（仅补 `origin`），**不订阅**列表；`reads` / `subscribes` 计数用于断言「不启动引擎就完全不碰会话列表」。 */
export function fakeSessions(state: ListStateLike): {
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

/** sessionStatus 形态的 uiSession 替身（每会话一行 status）。 */
export interface SessionStatusUi {
  impl: {
    sessionStatus: {
      getSnapshot: () => ReadonlyMap<string, unknown>
      subscribe: (fn: () => void) => () => void
    }
  }
  emit: () => void
  /** 状态表订阅解绑次数（订阅原子性回归）。 */
  off: ReturnType<typeof vi.fn>
}

/** 构造 sessionStatus 形态的 uiSession 服务替身。 */
export function fakeSessionStatusUi(status: Map<string, unknown>): SessionStatusUi {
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

/** 装配参数：缺省即「宿主提供全部服务，状态面/列表由用例给出」。 */
export interface MountOptions {
  /** uiSession 服务替身；缺省提供空对象（= 宿主无状态面，需求 6.1 fail-open）。 */
  uiSession?: Record<string, unknown>
  settingsValue?: Record<string, unknown>
  /** 会话列表快照（缺省空表）。 */
  list?: ListStateLike
  sessions?: Record<string, unknown>
}

/** 在真实 cordis 树上装配 client 半区（真实 `apply`）；`await fiber` 即装配完成。 */
export async function mountClientPlugin(
  opts: MountOptions = {},
): Promise<{ root: Context; fiber: ReturnType<Context['plugin']> }> {
  const root = new Context()
  const client = await import('../../src/client/index.ts')
  await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', fakeSlots()) })
  await root.plugin({
    name: 'fake-locale',
    inject: [],
    apply: (ctx: Context) => ctx.provide('locale', fakeLocale()),
  })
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

/** 让播放链 / 订阅回调的微任务与宏任务落定（两级 await 覆盖嵌套 fire-and-forget）。 */
export async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await new Promise((resolve) => setTimeout(resolve, 0))
}

/** 未捕获异常跟踪器：用例结束后断言「静默路径零未捕获异常 / 零未处理 rejection」；必须在 afterEach 里 `dispose()`，否则监听器跨用例累积。 */
export function trackUncaught(): { errors: unknown[]; dispose: () => void } {
  const errors: unknown[] = []
  const onRejection = (reason: unknown): void => {
    errors.push(reason)
  }
  const onException = (error: unknown): void => {
    errors.push(error)
  }
  process.on('unhandledRejection', onRejection)
  process.on('uncaughtException', onException)
  return {
    errors,
    dispose: () => {
      process.off('unhandledRejection', onRejection)
      process.off('uncaughtException', onException)
    },
  }
}
