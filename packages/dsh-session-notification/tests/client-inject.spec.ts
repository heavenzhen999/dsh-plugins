/** client inject 契约 + cordis 注入守卫回归：fake ctx 直接挂属性会命中 Reflect.has 提前返回、暴露不了守卫，故用真实 cordis Context 复现（提供方 `ctx.provide`、消费方 `ctx.plugin`）；环境 node。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context, Service } from '@deepseek-ai/cordis'
import type { EngineDeps, StatusRow } from '../src/client/behaviors/engine.ts'
import { PLUGINS_BUNDLE_CONFIG_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'

const PACKAGE_NAME = '@heavenzhen999/dsh-session-notification'
const LOCAL_NS = 'heavenzhen999-dsh-session-notification'
import { en, zh } from '../src/client/i18n/index.ts'

/** engine 替身：只截获 `startEngine` 收到的 deps（真实引擎语义由 engine.spec.ts 覆盖）。 */
const engineMock = vi.hoisted(() => {
  const state: { deps?: EngineDeps; stops: number } = { stops: 0 }
  return {
    state,
    // 替身按引擎契约记账：stop 时解绑本次注入的 statusSubscribe 订阅。
    startEngine: (deps: EngineDeps): (() => void) => {
      const offs: (() => void)[] = []
      const handle: EngineDeps = {
        ...deps,
        statusSubscribe: (fn) => {
          const off = deps.statusSubscribe(fn)
          offs.push(off)
          return off
        },
      }
      state.deps = handle
      return () => {
        state.stops += 1
        for (const off of offs.splice(0)) off()
      }
    },
  }
})

vi.mock('../src/client/behaviors/engine.ts', () => ({ startEngine: engineMock.startEngine }))

/** fake slots：捕获 slot 注入/注册调用；`spec` 是槽声明探测的读面——切到按包配置槽后注册器不应读它。 */
function fakeSlots(): {
  impl: {
    spec: (slot: string) => unknown
    inject: (slot: string, callback?: () => (() => void) | void) => () => void
    register: (options: Record<string, unknown>) => () => void
  }
  injectCalls: string[]
  specCalls: string[]
  registrations: Record<string, unknown>[]
} {
  const injectCalls: string[] = []
  const specCalls: string[] = []
  const registrations: Record<string, unknown>[] = []
  return {
    impl: {
      spec: (slot: string) => {
        specCalls.push(slot)
        return undefined
      },
      // 真实 slots.inject 在槽就绪后调用回调并保留其 disposer；替身立即调用，使注册 options 可被断言。
      inject: (slot: string, callback?: () => (() => void) | void) => {
        injectCalls.push(slot)
        const disposer = callback?.()
        return typeof disposer === 'function' ? disposer : () => {}
      },
      register: (options: Record<string, unknown>) => {
        registrations.push(options)
        return () => {}
      },
    },
    injectCalls,
    specCalls,
    registrations,
  }
}

/** fake configForms：`value` 是 settings 命名空间的解析快照，运行期仍可能带着 schema 已删的孤儿键（旧 `sound`）。 */
function fakeConfigForms(value: unknown = {}): { get: () => unknown } {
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

/** 一次写入记录（迁移与设置卡共用通道：mutate 的 op 或 set 的字段）。 */
interface FakeWrite {
  op: 'set' | 'unset'
  path: readonly string[]
  value?: unknown
}

interface FakeScopeFace {
  getSnapshot: () => Record<string, unknown>
  subscribe: (fn: () => void) => () => void
  mutate: (ops: readonly FakeWrite[]) => Promise<boolean>
  set: (field: string, value: unknown) => Promise<boolean>
  unset: (field: string) => Promise<boolean>
}

/** fake settings scope：`mutate`（批量 op）是设置卡与旧值迁移共用的写入通道，`set` / `unset` 是单段回落通道，三者都真改本地快照并广播。 */
function fakeScope(initial: Record<string, unknown>): {
  scope: FakeScopeFace
  writes: FakeWrite[]
  value: () => Record<string, unknown>
} {
  const state: Record<string, unknown> = structuredClone(initial)
  const listeners = new Set<() => void>()
  const writes: FakeWrite[] = []
  const emit = (): void => {
    for (const fn of [...listeners]) fn()
  }
  const apply = (ops: readonly FakeWrite[]): void => {
    for (const op of ops) {
      const [head, leaf] = op.path
      if (head === undefined) continue
      const prev = state[head]
      const row: Record<string, unknown> =
        typeof prev === 'object' && prev !== null ? { ...(prev as Record<string, unknown>) } : {}
      if (leaf === undefined) {
        if (op.op === 'unset') delete state[head]
        else state[head] = op.value
        continue
      }
      if (op.op === 'unset') delete row[leaf]
      else row[leaf] = op.value
      state[head] = row
    }
  }
  const scope: FakeScopeFace = {
    getSnapshot: () => ({
      status: 'ready' as const,
      value: state,
      base: undefined,
      user: undefined,
      revision: 1,
      writable: true,
      mode: 'host' as const,
    }),
    subscribe: (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    mutate: async (ops) => {
      writes.push(...ops)
      apply(ops)
      emit()
      return true
    },
    set: async (field, value) => {
      writes.push({ op: 'set', path: [field], value })
      apply([{ op: 'set', path: [field], value }])
      emit()
      return true
    },
    unset: async (field) => {
      writes.push({ op: 'unset', path: [field] })
      apply([{ op: 'unset', path: [field] }])
      emit()
      return true
    },
  }
  return { scope, writes, value: () => state }
}

/** fake locale 服务：提供 apply 用到的 register + getLocale/subscribe，并可切换 active 语言。 */
function fakeLocale(initial: 'zh' | 'en' = 'en'): {
  impl: {
    register: (ns: string, table: { zh?: Readonly<Record<string, string>> }) => () => void
    bind: (ns: string) => (key: string) => string
    getLocale: () => { active: string; locales: unknown[]; revision: number }
    subscribe: (fn: () => void) => () => void
  }
  setActive: (next: 'zh' | 'en') => void
  /** 已注册的各 NS zh 字典。 */
  registered: () => Array<{ ns: string; zh: Readonly<Record<string, string>> }>
} {
  let active: 'zh' | 'en' = initial
  let revision = 0
  const listeners = new Set<() => void>()
  // 字典按 NS 留存：`bind(ns)` 查该 NS 的 zh 后回落 key 原文（与平台 locale.bind 同形）。
  const dicts = new Map<string, Readonly<Record<string, string>>>()
  return {
    impl: {
      register: (ns: string, table: { zh?: Readonly<Record<string, string>> }) => {
        dicts.set(ns, table.zh ?? {})
        return () => {}
      },
      bind: (ns: string) => (key: string) => dicts.get(ns)?.[key] ?? key,
      getLocale: () => ({ active, locales: [], revision }),
      subscribe: (fn: () => void) => {
        listeners.add(fn)
        return () => {
          listeners.delete(fn)
        }
      },
    },
    registered: () => [...dicts.entries()].map(([ns, zh]) => ({ ns, zh })),
    setActive: (next: 'zh' | 'en') => {
      active = next
      revision += 1
      for (const fn of [...listeners]) fn()
    },
  }
}

interface ListStateLike {
  ids: string[]
  byId: Record<string, unknown>
}

/** fake 可观察快照：记录订阅者，使订阅 / 触发 / 解绑三类断言落在同一份假 deps 上。 */
function fakeObservable<T>(read: () => T): {
  handle: { getSnapshot: () => T; subscribe: (fn: () => void) => () => void }
  emit: () => void
  liveSubscribers: () => number
} {
  const listeners = new Set<() => void>()
  /** 快照按副本发布：返回同一可变实例会让「缓存引用」与「每次现读」不可区分。 */
  const snapshot = (): T => {
    const value = read()
    if (value instanceof Map) return new Map(value) as unknown as T
    if (typeof value === 'object' && value !== null) return { ...value } as unknown as T
    return value
  }
  return {
    handle: {
      getSnapshot: snapshot,
      subscribe: (fn: () => void) => {
        listeners.add(fn)
        return () => {
          listeners.delete(fn)
        }
      },
    },
    emit: () => {
      for (const fn of [...listeners]) fn()
    },
    liveSubscribers: () => listeners.size,
  }
}

/** fake sessions：装配成帧时读 list 快照并订阅列表变化；`subscribeThrows` 让列表侧订阅在建立时抛错。 */
function fakeSessions(
  state: ListStateLike = { ids: [], byId: {} },
  opts: { subscribeThrows?: boolean } = {},
): {
  list: { getSnapshot: () => ListStateLike; subscribe: (fn: () => void) => () => void }
  emit: () => void
  liveSubscribers: () => number
} {
  const observable = fakeObservable(() => state)
  return {
    list: {
      getSnapshot: observable.handle.getSnapshot,
      subscribe: (fn: () => void) => {
        if (opts.subscribeThrows === true) throw new Error('list subscribe failed')
        return observable.handle.subscribe(fn)
      },
    },
    emit: observable.emit,
    liveSubscribers: observable.liveSubscribers,
  }
}

/** fake uiSession：只有 sessionStatus（旧世代 pendingInteractions 面不再声明）。 */
function fakeSessionStatus(status: Map<string, unknown> = new Map()): {
  sessionStatus: { getSnapshot: () => Map<string, unknown>; subscribe: (fn: () => void) => () => void }
  emit: () => void
  liveSubscribers: () => number
} {
  const observable = fakeObservable(() => status)
  return {
    sessionStatus: observable.handle,
    emit: observable.emit,
    liveSubscribers: observable.liveSubscribers,
  }
}

/** 在真实 cordis 树上挂载：提供方 fiber 先激活，再挂我们的 apply；各面可单独关闭或注入。 */
async function mountPlugin(
  declaredInject: readonly string[],
  provideSettings: boolean,
  opts: {
    list?: ListStateLike
    status?: Map<string, unknown>
    locale?: 'zh' | 'en'
    config?: Record<string, unknown>
    scope?: unknown
    statusSourceMissing?: boolean
    /** 0.3.0-rc.1 形态：sessionStatus 是独立子服务 `uiSession.sessionStatus`，不在 uiSession 对象上。 */
    nestedStatusService?: boolean
    listSubscribeThrows?: boolean
  } = {},
): Promise<{
  root: Context
  slots: ReturnType<typeof fakeSlots>
  locale: ReturnType<typeof fakeLocale>
  sessions: ReturnType<typeof fakeSessions>
  uiSession: ReturnType<typeof fakeSessionStatus>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const slots = fakeSlots()
  const locale = fakeLocale(opts.locale ?? 'en')
  const sessions = fakeSessions(opts.list, { subscribeThrows: opts.listSubscribeThrows === true })
  const uiSession = fakeSessionStatus(opts.status)
  await root.plugin({
    name: 'fake-slots',
    inject: [],
    apply: (ctx: Context) => ctx.provide('slots', slots.impl),
  })
  await root.plugin({
    name: 'fake-locale',
    inject: [],
    apply: (ctx: Context) => ctx.provide('locale', locale.impl),
  })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', sessions),
  })
  await root.plugin({
    name: 'fake-ui-session',
    inject: [],
    apply: (ctx: Context) => {
      if (opts.nestedStatusService === true && opts.statusSourceMissing !== true) {
        // 0.3.0-rc.1 形态：uiSession 是带 tracker 的 Service，子服务按 `uiSession.sessionStatus` 解析。
        new (class extends Service {
          constructor() {
            super(ctx, 'uiSession')
          }
        })()
        ctx.provide('uiSession.sessionStatus', uiSession.sessionStatus)
        return
      }
      ctx.provide('uiSession', opts.statusSourceMissing === true ? {} : uiSession)
      if (opts.statusSourceMissing !== true) {
        ctx.provide('uiSession.sessionStatus', uiSession.sessionStatus)
      }
    },
  })
  if (provideSettings) {
    await root.plugin({
      name: 'fake-settings',
      inject: [],
      apply: (ctx: Context) =>
        ctx.provide('configForms', opts.scope === undefined ? fakeConfigForms(opts.config) : { get: () => opts.scope }),
    })
  }
  const client = await import('../src/client/index.ts')
  const fiber = root.plugin({
    name: 'ui-dsh-session-notification',
    inject: [...declaredInject],
    apply: (ctx: Context) => client.apply(ctx),
  })
  return { root, slots, locale, sessions, uiSession, fiber }
}

/** 最小假 AudioContext（播放链要能建起来）。 */
class FakeAudioContext {
  currentTime = 0
  state = 'running'
  destination = { connect: () => undefined }
  createGain(): unknown {
    return { gain: { value: 0 }, connect: () => undefined }
  }
  createDynamicsCompressor(): unknown {
    return {
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
      connect: () => undefined,
    }
  }
  createBufferSource(): unknown {
    return { buffer: null, connect: () => undefined, start: () => undefined }
  }
  decodeAudioData = async (_bytes: ArrayBuffer): Promise<{ duration: number }> => ({ duration: 1 })
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('05 · client inject 契约与守卫（G1–G6）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('G1 正向: inject 数组含 configForms/uiSession 且精确覆盖 apply 访问的全部服务', async () => {
    const client = await import('../src/client/index.ts')
    expect(client.inject).toEqual([
      'slots',
      'locale',
      'sessions',
      'configForms',
      'uiSession',
      'uiSession.sessionStatus',
    ])
  })

  it('G1b 正向: 声明 configForms 且服务已提供 → 经按包配置槽注册，聚合子槽与宿主 Tab 席位零注册', async () => {
    const client = await import('../src/client/index.ts')
    const { root, slots, fiber } = await mountPlugin(client.inject, true)
    await fiber
    // 切槽后不再协商宿主席位：`slots.spec` 零调用（旧聚合链的读面）。
    expect(slots.specCalls).toHaveLength(0)
    // 唯一一条注册：按包配置槽，key = 包名，注册项不带排序字段。
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(slots.registrations).toHaveLength(1)
    const page = slots.registrations[0]!
    expect(page.name).toBe(PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(page.key).toBe(PACKAGE_NAME)
    // 命名空间写成字面量：引用同一个 NS 常量断言等于自证（常量漂移测不出来）。
    expect(page.locale).toBe('heavenzhen999-dsh-session-notification')
    expect(page.order).toBeUndefined()
    expect(page.id).toBeUndefined()
    // bundle 槽不传宿主 form：注册项不带 inject 缝（注入面映射在注册器里完成）。
    expect(page.inject).toBeUndefined()
    await root.fiber.dispose()
  })

  it('G1c fail-open: 客户端表面缺 configForms（宿主裁剪 ui-settings）→ 不注册、不抛错', async () => {
    const client = await import('../src/client/index.ts')
    const slots = fakeSlots()
    const locale = fakeLocale()
    // 宿主结构面用真实构造器：apply 入参就是 cordis `Context`，手写字面量补不齐成员。
    const ctx = Object.assign(new Context(), {
      effect: (fn: () => unknown) => {
        const disposer = fn()
        return typeof disposer === 'function' ? disposer : () => {}
      },
      locale: locale.impl,
      slots: slots.impl,
      sessions: fakeSessions(),
    })
    expect(() => {
      client.apply(ctx)
    }).not.toThrow()
    expect(slots.specCalls).toHaveLength(0)
    expect(slots.injectCalls).toHaveLength(0)
    expect(slots.registrations).toHaveLength(0)
  })

  it('G1d 需求 4.1: 宿主 uiSession 无 sessionStatus → 判定引擎不启动、不订阅、不抛错', async () => {
    // 引擎启动是唯一可观测量：engine 替身记下 startEngine 收到的 deps。
    engineMock.state.deps = undefined
    const { root, slots, fiber, sessions } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      { statusSourceMissing: true },
    )
    await fiber
    expect(engineMock.state.deps).toBeUndefined()
    // 早退发生在接线之前：两个快照一个都不订阅。
    expect(sessions.liveSubscribers()).toBe(0)
    // 必需子服务缺席时 Cordis 不执行 apply：配置页也不注册，但没有未处理异常。
    expect(slots.registrations).toHaveLength(0)
    await root.fiber.dispose()

    // 对照分支：同一装配在状态面可用时确实会启动引擎，证明上面的断言不是空转。
    engineMock.state.deps = undefined
    const control = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
    )
    await control.fiber
    expect(engineMock.state.deps).toBeDefined()
    await control.root.fiber.dispose()
  })

  it('G1e 需求 4.5/5.5: 0.3.0-rc.1 形态 — sessionStatus 为独立子服务时引擎仍启动并订阅', async () => {
    engineMock.state.deps = undefined
    const { root, fiber, uiSession, sessions } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        nestedStatusService: true,
        status: new Map<string, unknown>([['main-1', { running: true }]]),
        list: { ids: ['main-1'], byId: { 'main-1': { id: 'main-1', running: true } } },
      },
    )
    await fiber
    const deps = engineMock.state.deps as EngineDeps | undefined
    expect(deps).toBeDefined()
    const off = deps!.statusSubscribe(() => {})
    expect(uiSession.liveSubscribers()).toBe(1)
    expect(sessions.liveSubscribers()).toBe(1)
    off()
    await root.fiber.dispose()
    expect(uiSession.liveSubscribers()).toBe(0)
    expect(sessions.liveSubscribers()).toBe(0)
  })

  it('G2 负向: inject 缺 configForms → 复现线上事故（cannot get property ... without inject）', async () => {
    const client = await import('../src/client/index.ts')
    const buggy = client.inject.filter((name) => name !== 'configForms')
    const { root, slots, fiber } = await mountPlugin(buggy, true)
    await expect(fiber).rejects.toThrow('cannot get property "configForms" without inject')
    expect(slots.injectCalls).toHaveLength(0)
    await root.fiber.dispose()
  })

  it('G3 locales: zh/en 键集完全一致（新增键成对）', () => {
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(zhKeys).toEqual(enKeys)
  })

  it('G3b 契约: 本包只注册自己的 NS 字典，不再代注册共享 Tab 的 NS（聚合席位随切槽解除）', async () => {
    const client = await import('../src/client/index.ts')
    const { root, locale, fiber } = await mountPlugin(client.inject, true)
    await fiber
    const registered = locale.registered().map((entry) => entry.ns)
    expect(registered).toContain(LOCAL_NS)
    await root.fiber.dispose()
  })

  it('G4 C-FRAME: 帧含状态表全部会话行，列表行只补 origin 与父标识', async () => {
    const status = new Map<string, unknown>([
      ['root', { running: true }],
      ['sub-1', { running: false, pendingInteraction: { sessionId: 'sub-1', kind: 'question', key: 'q1' } }],
    ])
    const { root, fiber } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        status,
        list: {
          ids: ['root'],
          byId: {
            root: { id: 'root', running: true },
            'breadcrumb-1': { id: 'breadcrumb-1', running: false, origin: 'subagent', parentId: 'root' },
          },
        },
      },
    )
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()
    const frames: StatusRow[][] = []
    const off = deps!.statusSubscribe((rows) => {
      frames.push([...rows])
    })
    // 首帧立即回调（帧来源是状态表，不是会话列表）。
    expect(frames).toHaveLength(1)
    const rows = [...frames[0]!].sort((a, b) => a.sessionId.localeCompare(b.sessionId))
    expect(rows).toEqual([
      { sessionId: 'root', running: true, origin: 'main' },
      { sessionId: 'sub-1', running: false, pendingKind: 'question', pendingKey: 'q1', origin: 'unknown' },
    ])
    off()
    await root.fiber.dispose()
  })

  it('G4b 需求 2.1: 仅在会话列表变化时也重新成帧并交给判定（列表订阅已注册）', async () => {
    const status = new Map<string, unknown>([
      ['root', { running: true }],
      ['sub-1', { running: false }],
    ])
    const list: ListStateLike = { ids: ['root'], byId: { root: { id: 'root' } } }
    const { root, fiber, sessions } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        status,
        list,
      },
    )
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()
    const frames: StatusRow[][] = []
    const off = deps!.statusSubscribe((rows) => {
      frames.push([...rows])
    })
    expect(sessions.liveSubscribers()).toBe(1)
    expect(frames).toHaveLength(1)
    expect(frames[0]!.find((row) => row.sessionId === 'sub-1')?.parentId).toBeUndefined()
    // 父行晚于子行出现；同时改状态行内容（false → running + 挂起授权）而**不**发状态侧通知。
    list.ids.push('sub-1')
    list.byId['sub-1'] = { id: 'sub-1', origin: 'subagent', parentId: 'root' }
    status.set('sub-1', { running: true, pendingInteraction: { sessionId: 'sub-1', kind: 'approval', key: 'a-1' } })
    sessions.emit()
    // 列表侧变化独立触发一次成帧与判定；第 2 帧必须现读状态快照（缓存实现会露馅），故逐字段断言刚变的内容。
    expect(frames).toHaveLength(2)
    expect(frames[1]!.find((row) => row.sessionId === 'sub-1')).toEqual({
      sessionId: 'sub-1',
      running: true,
      pendingKind: 'approval',
      pendingKey: 'a-1',
      parentId: 'root',
      origin: 'subagent',
    })
    off()
    await root.fiber.dispose()
  })

  it('G4c 生命周期: 卸载时解绑两个快照订阅并停止判定面', async () => {
    engineMock.state.stops = 0
    const { root, fiber, sessions, uiSession } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        status: new Map<string, unknown>([['root', { running: true }]]),
        list: { ids: ['root'], byId: { root: { id: 'root' } } },
      },
    )
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()
    deps!.statusSubscribe(() => {})
    expect(sessions.liveSubscribers()).toBe(1)
    expect(uiSession.liveSubscribers()).toBe(1)
    await root.fiber.dispose()
    // disposer 解绑两个订阅，并调用引擎 stop（stop 由替身按契约解绑其持有的订阅）。
    expect(sessions.liveSubscribers()).toBe(0)
    expect(uiSession.liveSubscribers()).toBe(0)
    expect(engineMock.state.stops).toBe(1)
  })

  it('G4d 订阅原子性: 列表订阅建立失败 → 已建好的状态订阅一并解绑、错误原样抛出', async () => {
    const { root, fiber, uiSession, sessions } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        status: new Map<string, unknown>([['root', { running: true }]]),
        list: { ids: ['root'], byId: { root: { id: 'root' } } },
        listSubscribeThrows: true,
      },
    )
    // 本文件 mock 了 startEngine，订阅建立不在 apply 期发生，故「列表订阅抛错 → fiber reject」不可观测（恒 resolved）。
    // 这里直接驱动 apply 交出的真实 deps 适配器，覆盖「状态侧先订阅成功、列表侧再抛错」这一顺序：错误必须原样抛出，且已建好的状态订阅不得残留。
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()
    expect(() => deps!.statusSubscribe(() => {})).toThrow('list subscribe failed')
    expect(uiSession.liveSubscribers()).toBe(0)
    expect(sessions.liveSubscribers()).toBe(0)
    await root.fiber.dispose()
  })

  it('G5 帧含状态表全部会话行：子代理行与列表缺失行都入帧，父标识透传', async () => {
    const status = new Map<string, unknown>([
      ['sub-1', { running: false, pendingInteraction: { sessionId: 'sub-1', kind: 'approval', key: 'approval:1' } }],
      ['main-1', { running: false, pendingInteraction: { sessionId: 'main-1', kind: 'question', key: 'question:1' } }],
      [
        'ghost-1',
        { running: false, pendingInteraction: { sessionId: 'ghost-1', kind: 'plan-review', key: 'plan-review:1' } },
      ],
    ])
    const { root, fiber } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      {
        status,
        list: {
          ids: ['main-1'],
          byId: {
            'main-1': { id: 'main-1', running: false },
            'sub-1': { id: 'sub-1', running: false, origin: 'subagent', parentId: 'main-1' },
          },
        },
      },
    )
    await fiber
    const deps = engineMock.state.deps
    const frames: StatusRow[][] = []
    const off = deps!.statusSubscribe((rows) => {
      frames.push([...rows])
    })
    const rows = [...frames[0]!].sort((a, b) => a.sessionId.localeCompare(b.sessionId))
    expect(rows.map((row) => row.sessionId)).toEqual(['ghost-1', 'main-1', 'sub-1'])
    const byId = new Map(rows.map((row) => [row.sessionId, row]))
    expect(byId.get('main-1')?.origin).toBe('main')
    expect(byId.get('sub-1')?.origin).toBe('subagent')
    expect(byId.get('sub-1')?.parentId).toBe('main-1')
    expect(byId.get('ghost-1')?.origin).toBe('unknown')
    expect('parentId' in byId.get('ghost-1')!).toBe(false)
    // 主会话行的挂起类别在装配层原样透传（类别归一判据由 status-frame.spec.ts 覆盖）。
    expect(byId.get('main-1')?.pendingKind).toBe('question')
    off()
    await root.fiber.dispose()
  })

  it('G6 装配: locale 切换影响语音播报请求 URL 的 lang（C-PLAY setActiveLocale 接线）', async () => {
    const fetchCalls: string[] = []
    const fetchImpl = vi.fn(async (input: unknown) => {
      fetchCalls.push(String(input))
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }
    })
    vi.stubGlobal('fetch', fetchImpl)
    vi.stubGlobal('AudioContext', FakeAudioContext)

    const { root, locale, fiber } = await mountPlugin(
      ['slots', 'locale', 'sessions', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      true,
      { locale: 'zh' },
    )
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()

    // 事件播放路径 → 真实 packages/dsh-session-notification/src/client/behaviors/sounds.ts → 真实 voice-cache → 发起语音请求（装配类断言）
    deps!.play('completed', { volume: 80 })
    await flushAsync()
    expect(fetchCalls).toHaveLength(1)
    expect(fetchCalls[0]).toContain('/dsh-session-notification/voice?kind=completed&lang=zh&t=')

    locale.setActive('en')
    deps!.play('approval', { volume: 80 })
    await flushAsync()
    expect(fetchCalls).toHaveLength(2)
    expect(fetchCalls[1]).toContain('kind=approval&lang=en')

    await root.fiber.dispose()
  })

  /** 真实引擎 × 装配适配器的集成台：本文件 mock 了 engine，故这里用 `importActual` 取引擎真身，只替换状态帧来源与播放两处缝。 */
  async function mountEngineIntegration(config: Record<string, unknown>): Promise<{
    root: Context
    emit: (rows: readonly StatusRow[]) => void
    plays: Array<{ kind: string; cfg: Record<string, unknown> }>
    settleMs: number
    stop: () => void
  }> {
    const client = await import('../src/client/index.ts')
    const { root, fiber } = await mountPlugin(client.inject, true, { config })
    await fiber
    const deps = engineMock.state.deps
    expect(deps).toBeDefined()
    const real = await vi.importActual<typeof import('../src/client/behaviors/engine.ts')>(
      '../src/client/behaviors/engine.ts',
    )
    const plays: Array<{ kind: string; cfg: Record<string, unknown> }> = []
    let emitRows: ((rows: readonly StatusRow[]) => void) | undefined
    const stop = real.startEngine({
      getConfig: deps!.getConfig,
      statusSubscribe: (fn) => {
        emitRows = fn
        return () => {}
      },
      play: (kind, cfg) => {
        plays.push({ kind, cfg })
      },
      schedule: deps!.schedule,
    })
    return { root, emit: (rows) => emitRows?.(rows), plays, settleMs: real.SETTLE_MS, stop }
  }

  it("G7 旧静音值归一: 存量 sound:'none' → 该事件归一为关闭，零派发（需求 3.2 迁移面）", async () => {
    const h = await mountEngineIntegration({ completed: { enabled: true, sound: 'none' } })
    h.emit([{ sessionId: 's1', running: true, origin: 'main' }]) // 首帧 = 基线
    // 完成音经稳定窗口：切假计时器推进到期，该类已归一为关闭故静默。
    vi.useFakeTimers()
    h.emit([{ sessionId: 's1', running: false, origin: 'main' }]) // 完成边
    vi.advanceTimersByTime(h.settleMs)
    vi.useRealTimers()
    expect(h.plays).toEqual([])
    h.stop()
    await h.root.fiber.dispose()
  })

  it("G8 旧音色值: 存量 sound:'chime' → 正常派发，播放注入只含音量（需求 3.3）", async () => {
    const h = await mountEngineIntegration({ volume: 40, completed: { enabled: true, sound: 'chime' } })
    h.emit([{ sessionId: 's1', running: true, origin: 'main' }]) // 首帧 = 基线
    // 完成音经稳定窗口：切假计时器推进到期，不真实等待。
    vi.useFakeTimers()
    h.emit([{ sessionId: 's1', running: false, origin: 'main' }])
    vi.advanceTimersByTime(h.settleMs)
    vi.useRealTimers()
    expect(h.plays).toHaveLength(1)
    expect(h.plays[0]!.kind).toBe('completed')
    // 播放注入只传音量：旧音色键不再透传到播放层（EngineDeps.play 收窄后无 sound）。
    expect(h.plays[0]!.cfg).toEqual({ volume: 40 })
    expect(Object.keys(h.plays[0]!.cfg)).toEqual(['volume'])
    h.stop()
    await h.root.fiber.dispose()
  })

  it('G9 旧静音值一次性迁移: 首次加载把该行 enabled 写为 false 并清除 sound 键（需求 5.2）', async () => {
    const fake = fakeScope({
      volume: 60,
      completed: { enabled: true, sound: 'none' },
      failed: { enabled: true, sound: 'chime' },
    })
    const client = await import('../src/client/index.ts')
    const { root, fiber } = await mountPlugin(client.inject, true, { scope: fake.scope })
    await fiber
    await flushAsync()
    // 只迁移旧静音行：一批 op 走设置卡同一 mutate 通道（set enabled=false + unset sound）。
    expect(fake.writes).toEqual([
      { op: 'set', path: ['completed', 'enabled'], value: false },
      { op: 'unset', path: ['completed', 'sound'] },
    ])
    expect(fake.value().completed).toEqual({ enabled: false })
    // 其余旧音色值按语音处理：不改不写。
    expect(fake.value().failed).toEqual({ enabled: true, sound: 'chime' })
    await root.fiber.dispose()
  })

  it('G10 迁移幂等: 迁移后再次加载不重复写，用户的 enabled=true 不被压回（需求 5.2）', async () => {
    const fake = fakeScope({ completed: { enabled: true, sound: 'none' } })
    const client = await import('../src/client/index.ts')
    const first = await mountPlugin(client.inject, true, { scope: fake.scope })
    await first.fiber
    await flushAsync()
    expect(fake.writes).toHaveLength(2)
    await first.root.fiber.dispose()

    // 用户事后重新开启该事件（同一 scope 写入通道）；真实设置卡的 commitPath 通道 × 二次加载见 settings.spec.tsx（本文件是 node 环境，渲染不了卡）。
    await fake.scope.mutate([{ op: 'set', path: ['completed', 'enabled'], value: true }])
    fake.writes.length = 0

    const second = await mountPlugin(client.inject, true, { scope: fake.scope })
    await second.fiber
    await flushAsync()
    expect(fake.writes).toEqual([])
    const deps = engineMock.state.deps
    expect(deps!.getConfig().completed?.enabled).toBe(true)
    await second.root.fiber.dispose()
  })
})
