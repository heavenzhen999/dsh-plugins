/** client 入口装配契约：inject 收窄与注入守卫回归、按包配置槽注册、旧静音值迁移、播放/通知桥启动与卸载清理；环境 node。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { PLUGINS_BUNDLE_CONFIG_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { EVENTS_ENDPOINT_PATH } from '../src/shared/protocol.ts'
import { en, zh } from '../src/client/i18n/index.ts'

const PACKAGE_NAME = '@heavenzhen999/dsh-session-notification'
const LOCAL_NS = 'heavenzhen999-dsh-session-notification'

/** 假事件流连接：记录地址、按事件类型分桶的监听器与关闭次数，用例据此投递帧并断言卸载清理。 */
class FakeEventSource {
  static instances: FakeEventSource[] = []

  readonly listeners = new Map<string, Array<(event: Event) => void>>()
  closed = 0

  constructor(readonly url: string) {
    FakeEventSource.instances.push(this)
  }

  addEventListener(type: string, listener: (event: Event) => void): void {
    const bucket = this.listeners.get(type) ?? []
    bucket.push(listener)
    this.listeners.set(type, bucket)
  }

  close(): void {
    this.closed += 1
  }

  /** 投递一帧：对象按宿主格式序列化，字符串原样发送（用于喂畸形数据）；已关闭的连接不再派发。 */
  emit(type: string, data: unknown): void {
    if (this.closed > 0) return
    const payload = typeof data === 'string' ? data : JSON.stringify(data)
    for (const listener of this.listeners.get(type) ?? []) {
      listener(Object.assign(new Event(type), { data: payload }))
    }
  }
}

/** 按角色筛出本次装配建立的连接：角色由地址查询串承载。 */
function sourceOf(role: 'play' | 'notify'): FakeEventSource {
  const match = FakeEventSource.instances.find((source) => source.url.endsWith(`?role=${role}`))
  if (match === undefined) throw new Error(`没有建立 role=${role} 的事件流连接`)
  return match
}

/** 假浏览器通知：静态权限面模拟 `Notification.permission`，实例记录构造入参与点击回调。 */
class FakeNotification {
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

/** 装配全局通知构造面：权限由用例给定，构造记录清零后重新挂到全局。 */
function stubNotifications(permission: NotificationPermission = 'granted'): void {
  FakeNotification.permission = permission
  FakeNotification.created = []
  vi.stubGlobal('Notification', FakeNotification)
}

/** 触发第 index 条通知的点击回调：桥只挂回调，不解释点击事件本身。 */
function clickNotification(index = 0): void {
  FakeNotification.created[index]?.onclick?.(new Event('click'))
}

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

/** 视图导航服务面：通知点击跳转的唯一出口（`openSession` 对不存在的会话抛错）。 */
interface UiWorkspaceFace {
  openSession: (sessionId: string) => void
}

/** 在真实 cordis 树上挂载：提供方 fiber 先激活，再挂我们的 apply；各面可单独关闭或注入。 */
async function mountPlugin(
  options: {
    readonly config?: Record<string, unknown>
    readonly scope?: unknown
    readonly provideSettings?: boolean
    readonly locale?: 'zh' | 'en'
    readonly uiWorkspace?: UiWorkspaceFace
  } = {},
): Promise<{
  root: Context
  slots: ReturnType<typeof fakeSlots>
  locale: ReturnType<typeof fakeLocale>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const slots = fakeSlots()
  const locale = fakeLocale(options.locale ?? 'en')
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
  if (options.provideSettings !== false) {
    await root.plugin({
      name: 'fake-settings',
      inject: [],
      apply: (ctx: Context) =>
        ctx.provide(
          'configForms',
          options.scope === undefined ? fakeConfigForms(options.config) : { get: () => options.scope },
        ),
    })
  }
  if (options.uiWorkspace !== undefined) {
    const uiWorkspace = options.uiWorkspace
    await root.plugin({
      name: 'fake-ui-workspace',
      inject: [],
      apply: (ctx: Context) => ctx.provide('uiWorkspace', uiWorkspace),
    })
  }
  const client = await import('../src/client/index.ts')
  const fiber = root.plugin({
    name: 'ui-dsh-session-notification',
    inject: [...client.inject],
    apply: (ctx: Context) => client.apply(ctx),
  })
  return { root, slots, locale, fiber }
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

describe('client 入口装配与桥接线', () => {
  beforeEach(() => {
    FakeEventSource.instances = []
    vi.stubGlobal('EventSource', FakeEventSource)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('G1 正向: inject 只声明入口实际消费的 slots / locale / configForms', async () => {
    const client = await import('../src/client/index.ts')
    expect(client.inject).toEqual(['slots', 'locale', 'configForms'])
  })

  it('G1b 正向: 声明 configForms 且服务已提供 → 经按包配置槽注册，聚合子槽与宿主 Tab 席位零注册', async () => {
    const { root, slots, fiber } = await mountPlugin()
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
    // 宿主结构面用真实构造器：`ClientContext` 是 cordis `Context` 的类型别名，手写字面量补不齐成员。
    const ctx = Object.assign(new Context(), {
      effect: (fn: () => unknown) => {
        const disposer = fn()
        return typeof disposer === 'function' ? disposer : () => {}
      },
      locale: locale.impl,
      slots: slots.impl,
    })
    expect(() => {
      client.apply(ctx)
    }).not.toThrow()
    expect(slots.specCalls).toHaveLength(0)
    expect(slots.injectCalls).toHaveLength(0)
    expect(slots.registrations).toHaveLength(0)
  })

  it('G2 负向: inject 缺 configForms → 复现线上事故（cannot get property ... without inject）', async () => {
    const client = await import('../src/client/index.ts')
    const buggy = client.inject.filter((name) => name !== 'configForms')
    const { root, slots, fiber } = await mountPluginWithInject(buggy)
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
    const { root, locale, fiber } = await mountPlugin()
    await fiber
    const registered = locale.registered().map((entry) => entry.ns)
    expect(registered).toContain(LOCAL_NS)
    await root.fiber.dispose()
  })

  it('G11 启动: 入口建立 role=play 与 role=notify 两条互不共用的连接', async () => {
    const { root, fiber } = await mountPlugin()
    await fiber
    expect(FakeEventSource.instances).toHaveLength(2)
    const play = sourceOf('play')
    const notify = sourceOf('notify')
    expect(play).not.toBe(notify)
    expect(play.url).toBe(`${EVENTS_ENDPOINT_PATH}?role=play`)
    // 各连接只接自己角色的事件类型：互不串投。
    expect([...play.listeners.keys()]).toEqual(['play'])
    expect([...notify.listeners.keys()]).toEqual(['notify'])
    await root.fiber.dispose()
  })

  it('G12 卸载: 入口清理函数关闭两条连接，之后投递帧不再发声', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }))
    vi.stubGlobal('fetch', fetchImpl)
    vi.stubGlobal('AudioContext', FakeAudioContext)
    const { root, fiber } = await mountPlugin()
    await fiber
    const play = sourceOf('play')
    const notify = sourceOf('notify')
    await root.fiber.dispose()
    expect(play.closed).toBe(1)
    expect(notify.closed).toBe(1)
    // 卸载后再投递同一帧：连接已关闭，播放链不被触发。
    play.emit('play', { type: 'play', occurrenceId: 'occ-1', kind: 'completed', volume: 80 })
    await flushAsync()
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('G13 降级: 全局无 EventSource（构造抛错）→ 入口不抛错，其余注册照旧', async () => {
    vi.stubGlobal('EventSource', undefined)
    const { root, slots, fiber } = await mountPlugin()
    await expect(fiber).resolves.toBeDefined()
    expect(slots.registrations).toHaveLength(1)
    await root.fiber.dispose()
  })

  // degrade: session-notification-ui-workspace
  it('G14 通知点击: 经 uiWorkspace.openSession 跳转；会话不存在或能力缺失时静默', async () => {
    stubNotifications()
    const opened: string[] = []
    const missing = await mountPlugin({
      uiWorkspace: {
        openSession: (sessionId) => {
          opened.push(sessionId)
          throw new Error(`session ${sessionId} not found`)
        },
      },
    })
    await missing.fiber
    const notify = sourceOf('notify')
    notify.emit('notify', { type: 'notify', occurrenceId: 'occ-2', sessionId: 's-missing', kind: 'question' })
    expect(FakeNotification.created).toHaveLength(1)
    // 会话不存在 → `openSession` 抛错被桥吞掉，点击不报错。
    expect(() => clickNotification()).not.toThrow()
    expect(opened).toEqual(['s-missing'])
    await missing.root.fiber.dispose()

    // 宿主未提供视图导航能力 → 通知照常展示，点击静默。
    FakeEventSource.instances = []
    FakeNotification.created = []
    const bare = await mountPlugin()
    await bare.fiber
    sourceOf('notify').emit('notify', { type: 'notify', occurrenceId: 'occ-3', sessionId: 's-1', kind: 'approval' })
    expect(FakeNotification.created).toHaveLength(1)
    expect(() => clickNotification()).not.toThrow()
    await bare.root.fiber.dispose()
  })

  it('G6 装配: locale 切换影响语音播报请求 URL 的 lang（C-PLAY setActiveLocale 接线）', async () => {
    const fetchCalls: string[] = []
    const fetchImpl = vi.fn(async (input: unknown) => {
      fetchCalls.push(String(input))
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }
    })
    vi.stubGlobal('fetch', fetchImpl)
    vi.stubGlobal('AudioContext', FakeAudioContext)

    const { root, locale, fiber } = await mountPlugin({ locale: 'zh' })
    await fiber
    const play = sourceOf('play')
    // 首帧基线：连接建立本身不发声，只有收到播放帧才播。
    expect(fetchCalls).toHaveLength(0)

    play.emit('play', { type: 'play', occurrenceId: 'occ-4', kind: 'completed', volume: 80 })
    await flushAsync()
    expect(fetchCalls).toHaveLength(1)
    expect(fetchCalls[0]).toContain('/dsh-session-notification/voice?kind=completed&lang=zh&t=')

    locale.setActive('en')
    play.emit('play', { type: 'play', occurrenceId: 'occ-5', kind: 'approval', volume: 80 })
    await flushAsync()
    expect(fetchCalls).toHaveLength(2)
    expect(fetchCalls[1]).toContain('kind=approval&lang=en')

    await root.fiber.dispose()
  })

  it('G9 旧静音值一次性迁移: 首次加载把该行 enabled 写为 false 并清除 sound 键', async () => {
    const fake = fakeScope({
      volume: 60,
      completed: { enabled: true, sound: 'none' },
      failed: { enabled: true, sound: 'chime' },
    })
    const { root, fiber } = await mountPlugin({ scope: fake.scope })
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

  it('G10 迁移幂等: 迁移后再次加载不重复写，用户的 enabled=true 不被压回', async () => {
    const fake = fakeScope({ completed: { enabled: true, sound: 'none' } })
    const first = await mountPlugin({ scope: fake.scope })
    await first.fiber
    await flushAsync()
    expect(fake.writes).toHaveLength(2)
    await first.root.fiber.dispose()

    // 用户事后重新开启该事件（同一 scope 写入通道）；设置卡自身的提交通道见 settings.spec.tsx。
    await fake.scope.mutate([{ op: 'set', path: ['completed', 'enabled'], value: true }])
    fake.writes.length = 0

    const second = await mountPlugin({ scope: fake.scope })
    await second.fiber
    await flushAsync()
    expect(fake.writes).toEqual([])
    await second.root.fiber.dispose()
  })
})

/** 用替换后的 inject 列表挂载：负向用例要复现「声明缺失」的真实守卫行为。 */
async function mountPluginWithInject(declaredInject: readonly string[]): Promise<{
  root: Context
  slots: ReturnType<typeof fakeSlots>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const slots = fakeSlots()
  const locale = fakeLocale()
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
    name: 'fake-settings',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', fakeConfigForms()),
  })
  const client = await import('../src/client/index.ts')
  const fiber = root.plugin({
    name: 'ui-dsh-session-notification',
    inject: [...declaredInject],
    apply: (ctx: Context) => client.apply(ctx),
  })
  return { root, slots, fiber }
}
