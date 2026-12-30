// @vitest-environment jsdom
/**
 * store 行为契约（fake timers + visibility stub）：start 立即拉且节奏跟随 host `refreshMs`、快照不可变替换、hidden 暂停与恢复补拉、stop 清定时器；`normalizeStateView` 对旧 host / 缺字段一律降级不崩。
 *
 * @module dsh-cost-panel/tests/client/behaviors/store
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { normalizeStateView, type ApiClient } from '../../../src/client/behaviors/api.ts'
import { ApiError } from '../../../src/client/behaviors/http.ts'
import {
  EMPTY_STATE,
  createCostPanelStore,
  setCostPanelStore,
  useCostPanelState,
  type CostPanelStore,
} from '../../../src/client/behaviors/store.ts'
import type { BalanceView, PanelProviderId, ProviderPricingPreset, StateView } from '../../../src/shared/types/index.ts'
import type { InstanceStateView, ProviderState, QuickAddSuggestion } from '../../../src/shared/protocol.ts'
import { DEFAULT_REFRESH_MS } from '../../../src/shared/constants.ts'

/** host `/state` 出参构造。 */
function stateView(over: Partial<StateView> = {}): StateView {
  return {
    balances: [],
    members: ['deepseek'],
    refreshMs: 30000,
    activeHarnessRoutes: ['deepseek/deepseek-chat'],
    dataAsOf: 7,
    instances: [],
    providerCandidates: [],
    providerUnavailable: [],
    quickAddSuggestions: [],
    activeChannels: [],
    providers: [],
    presets: [],
    ...over,
  }
}

function balance(providerId: BalanceView['providerId'], total: number): BalanceView {
  return { providerId, currency: 'CNY', status: 'ok', fetchedAt: 1, total }
}

function makeApi(over: Partial<ApiClient> = {}): ApiClient {
  return {
    getState: vi.fn(async () => stateView()),
    postRefresh: vi.fn(async () => ({ ok: true as const, balances: [balance('deepseek', 1)] })),
    createInstance: vi.fn(async () => ({ instances: [] })),
    updateInstance: vi.fn(async () => ({ instances: [] })),
    removeInstance: vi.fn(async () => ({ instances: [] })),
    ...over,
  }
}

let store: CostPanelStore | undefined
let hidden = false

beforeEach(() => {
  vi.useFakeTimers()
  hidden = false
  // jsdom 的 document.hidden 是原型 getter：用实例自有属性遮蔽，便于切换。
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
})

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
  store?.stop()
  store = undefined
  vi.useRealTimers()
})

function setHidden(value: boolean): void {
  hidden = value
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('06 · store.ts 余额轮询与快照', () => {
  it('start: 立即拉一次；节奏跟随 host 返回的 refreshMs，且幂等', async () => {
    const api = makeApi({ getState: vi.fn(async () => stateView({ refreshMs: 60000 })) })
    store = createCostPanelStore(api)

    store.start()
    store.start() // 幂等：不重复挂 timer
    await vi.advanceTimersByTimeAsync(0)
    expect(api.getState).toHaveBeenCalledTimes(1)

    // 首拉后按 host 的 60s 重排（而不是默认 5min，也不是首拉前的默认值）
    await vi.advanceTimersByTimeAsync(30000)
    expect(api.getState).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(30000)
    expect(api.getState).toHaveBeenCalledTimes(2)
  })

  it('快照不可变替换：每次写入产生新冻结对象，旧快照不被就地改写', async () => {
    const api = makeApi({
      getState: vi.fn(async () => stateView({ balances: [balance('deepseek', 88)] })),
    })
    store = createCostPanelStore(api)
    const before = store.getState()

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    const after = store.getState()

    expect(after).not.toBe(before)
    expect(before).toBe(EMPTY_STATE)
    expect(Object.isFrozen(after)).toBe(true)
    expect(Object.isFrozen(after.balances)).toBe(true)
    expect(before.balances).toHaveLength(0) // 旧快照未被改写
    expect(after.balances[0]?.total).toBe(88)
    expect(after.members).toEqual(['deepseek'])
    expect(after.activeRoutes).toEqual(['deepseek/deepseek-chat'])
    expect(after.refreshMs).toBe(30000)
    expect(after.dataAsOf).toBe(7)
    expect(after.status).toBe('ready')
  })

  it('subscribe: 写入通知订阅者，退订后静默', async () => {
    const api = makeApi()
    store = createCostPanelStore(api)
    const seen: number[] = []
    const off = store.subscribe(() => seen.push(store!.getVersion()))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(seen.length).toBeGreaterThanOrEqual(1)

    off()
    const count = seen.length
    await store.refreshNow()
    expect(seen.length).toBe(count)
  })

  it('refreshNow: postRefresh 返回的 balances 立即落 state（不等下一 tick）', async () => {
    const api = makeApi({
      postRefresh: vi.fn(async () => ({ ok: true as const, balances: [balance('openrouter', 5)] })),
    })
    store = createCostPanelStore(api)

    await store.refreshNow()

    expect(api.postRefresh).toHaveBeenCalledTimes(1)
    expect(api.getState).not.toHaveBeenCalled()
    expect(store.getState().balances.map((b) => b.providerId)).toEqual(['openrouter'])
    expect(store.getState().lastError).toBeNull()
  })

  it('9.1 refreshNow: 应答带 instances 时连逐实例读数一起落 state（一次请求，不再读 /state）', async () => {
    const instances = [
      {
        id: 'inst-a',
        label: '',
        sourceProviderId: 'opencode-go' as const,
        kind: 'opencode-go' as const,
        thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
        quota: {
          status: 'ok' as const,
          fetchedAt: 1_700_000_000_000,
          windows: [{ dimension: 'rolling' as const, remainingPercent: 8 }],
        },
      },
    ]
    const api = makeApi({
      postRefresh: vi.fn(async () => ({
        ok: true as const,
        balances: [balance('opencode-go', 1)],
        instances,
      })),
    })
    store = createCostPanelStore(api)

    await store.refreshNow()

    expect(api.postRefresh).toHaveBeenCalledTimes(1)
    expect(api.getState).not.toHaveBeenCalled()
    expect(store.getState().instances).toHaveLength(1)
    expect(store.getState().instances[0]?.quota?.windows).toEqual([{ dimension: 'rolling', remainingPercent: 8 }])
    expect(store.getState().lastError).toBeNull()
  })

  it('refreshProvider: 把 providerId 透传给 api，并把返回 balances 落 state', async () => {
    const postRefresh = vi.fn(async () => ({ ok: true as const, balances: [balance('deepseek', 9)] }))
    const api = makeApi({ postRefresh })
    store = createCostPanelStore(api)

    await store.refreshProvider('deepseek')

    expect(postRefresh).toHaveBeenCalledWith('deepseek')
    expect(store.getState().balances.map((b) => b.providerId)).toEqual(['deepseek'])
    expect(store.getState().lastError).toBeNull()
  })

  it('余额通道失败：status=error + lastError.code；重试节奏回落 DEFAULT_REFRESH_MS', async () => {
    const getState = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('unauthorized', { detail: 'bad key', status: 401 }))
      .mockResolvedValue(stateView({ refreshMs: 30000 }))
    store = createCostPanelStore(makeApi({ getState }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(store.getState().status).toBe('error')
    expect(store.getState().lastError).toMatchObject({ code: 'unauthorized', detail: 'bad key' })

    // 首拉失败时 host refreshMs 未知 → 定时器仍是默认 5min，不会 30s 空转重试
    await vi.advanceTimersByTimeAsync(30000)
    expect((getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)

    await vi.advanceTimersByTimeAsync(DEFAULT_REFRESH_MS - 30000)
    expect(store.getState().status).toBe('ready')
    expect(store.getState().lastError).toBeNull()
    // 成功后按 host 节奏（30s）重排
    await vi.advanceTimersByTimeAsync(30000)
    expect((getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(3)
  })

  it('stop: 清理余额定时器（停止后不再发请求）', async () => {
    const api = makeApi()
    store = createCostPanelStore(api)
    store.start()
    await vi.advanceTimersByTimeAsync(0)
    const calls = (api.getState as ReturnType<typeof vi.fn>).mock.calls.length

    store.stop()
    await vi.advanceTimersByTimeAsync(300000)
    expect((api.getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(calls)
  })
})

describe('06 · store.ts visibility 暂停 / 恢复', () => {
  it('document.hidden: 暂停余额轮询', async () => {
    const api = makeApi()
    store = createCostPanelStore(api)
    store.start()
    await vi.advanceTimersByTimeAsync(0)
    const stateCalls = (api.getState as ReturnType<typeof vi.fn>).mock.calls.length

    setHidden(true)
    await vi.advanceTimersByTimeAsync(600000)
    expect((api.getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(stateCalls)
  })

  it('恢复可见: 立即补拉余额并重排定时器', async () => {
    const api = makeApi()
    store = createCostPanelStore(api)
    store.start()
    await vi.advanceTimersByTimeAsync(0)
    setHidden(true)
    await vi.advanceTimersByTimeAsync(600000)
    const stateBefore = (api.getState as ReturnType<typeof vi.fn>).mock.calls.length

    setHidden(false)
    await vi.advanceTimersByTimeAsync(0)
    expect((api.getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(stateBefore + 1)

    await vi.advanceTimersByTimeAsync(30000)
    expect((api.getState as ReturnType<typeof vi.fn>).mock.calls.length).toBe(stateBefore + 2)
  })
})

describe('06 · store.ts hooks 适配面', () => {
  it('导出 useSyncExternalStore 适配的 hooks 与常量', () => {
    expect(typeof useCostPanelState).toBe('function')
    expect(Object.isFrozen(EMPTY_STATE)).toBe(true)
    expect(EMPTY_STATE.status).toBe('idle')
    expect(EMPTY_STATE.refreshMs).toBe(300000)
  })
})

function preset(providerId: PanelProviderId): ProviderPricingPreset {
  return {
    providerId,
    currency: 'CNY',
    unit: 'per_1m_tokens',
    pricingUrl: 'https://example.test/pricing',
    asOf: '2026-09-01',
    offPeak: null,
    models: [],
  }
}

function providerState(over: Partial<ProviderState> = {}): ProviderState {
  const providerId = over.providerId ?? 'deepseek'
  return {
    providerId,
    usable: true,
    credential: { ref: 'DEEPSEEK_API_KEY', configured: true, writable: false, masked: 'sk-***1234' },
    cardConfig: { warnThreshold: 0, lowThresholdPercent: 30, progress: { dimension: 'rolling' } },
    tier: 'flat',
    balance: balance(providerId, 10),
    ...over,
  }
}

describe('04 · v0.2.0 数据桥：/state 归一化与降级', () => {
  it('normalizeStateView: 旧 host 空体 / null / 原始值 → 全字段降级且不抛', () => {
    for (const raw of [null, undefined, 'nope', 42, [], {}]) {
      expect(() => normalizeStateView(raw)).not.toThrow()
      const view = normalizeStateView(raw)
      expect(view.providers).toEqual([])
      expect(view.presets).toEqual([])
      expect(view.refreshMs).toBe(DEFAULT_REFRESH_MS)
      expect(view.balances).toEqual([])
      expect(view.members).toEqual([])
      expect(view.activeHarnessRoutes).toEqual([])
      expect(view.dataAsOf).toBe(0)
    }
  })

  it('normalizeStateView: 字段类型非法 / legacy 键 → 逐项降级或丢弃', () => {
    const view = normalizeStateView({
      providers: [{ providerId: 'zai' }, 'junk'],
      presets: [{ providerId: 'deepseek' }], // 缺 models → 丢弃
      refreshMs: -1,
      balances: [{ providerId: 'zai' }], // 已下线 provider 不在三键内 → 丢弃
      members: ['deepseek', 'zai'],
      activeHarnessRoutes: ['deepseek/deepseek-chat', 7],
      dataAsOf: Number.NaN,
    })
    expect(view.providers).toEqual([])
    expect(view.presets).toEqual([])
    expect(view.refreshMs).toBe(DEFAULT_REFRESH_MS)
    expect(view.balances).toEqual([])
    expect(view.members).toEqual(['deepseek'])
    expect(view.activeHarnessRoutes).toEqual(['deepseek/deepseek-chat'])
    expect(view.dataAsOf).toBe(0)
  })

  it('normalizeStateView: 旧 host 缺 instances → []（StateView 必填，兜底在此）；非法项丢弃', () => {
    // 旧 host：整个键不出现。
    expect(normalizeStateView({}).instances).toEqual([])
    // 新 host：合法项按投影契约重建，形状不全的项丢弃。
    // 第一条**真的带**两个已退场的凭据键（旧 host 的形态）：归一层必须把它们剔掉。
    const view = normalizeStateView({
      instances: [
        {
          id: 'inst-a',
          label: '主账号',
          sourceProviderId: 'deepseek',
          kind: 'deepseek',
          thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
          broken: false,
          credentialRef: 'LEGACY_REF',
          credentialConfigured: true,
        },
        { id: '', sourceProviderId: 'deepseek', kind: 'deepseek', broken: false }, // 空 id → 丢弃
        {
          id: 'inst-x',
          label: '自建通道',
          sourceProviderId: 'zai',
          kind: 'deepseek',
          thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
          broken: false,
        },
        {
          // 空通道标识 → 丢弃（通道标识必须非空）。
          id: 'inst-z',
          label: '空通道',
          sourceProviderId: '',
          kind: 'deepseek',
          thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
          broken: false,
        },
        { id: 'inst-y', sourceProviderId: 'deepseek', kind: 'deepseek', broken: 'yes' }, // 标记非布尔 → 丢弃
        'junk',
      ],
    })
    expect(view.instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-x'])
    expect(view.instances[0]?.broken).toBe(false)
    // 键集全集断言：输出恰好是投影契约的五个字段（+ 本行下发的 `broken`），
    expect(Object.keys(view.instances[0] as object).sort()).toEqual([
      'broken',
      'id',
      'kind',
      'label',
      'sourceProviderId',
      'thresholds',
    ])
    expect(JSON.stringify(view.instances)).not.toMatch(/credential/i)
    expect(JSON.stringify(view.instances)).not.toContain('LEGACY_REF')
  })

  it('normalizeStateView: 实例行缺 thresholds / 阈值非有限数 → 丢弃（不补默认值）', () => {
    const base = {
      id: 'inst-ok',
      label: '主账号',
      sourceProviderId: 'deepseek',
      kind: 'deepseek',
      thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    }
    const { thresholds: _omit, ...withoutThresholds } = base
    const view = normalizeStateView({
      instances: [
        base,
        withoutThresholds, // 缺 thresholds → 丢弃
        { ...base, id: 'inst-partial', thresholds: { rollingMinAvailablePercent: 20 } }, // 缺两个窗口 → 丢弃
        { ...base, id: 'inst-nan', thresholds: { ...base.thresholds, weeklyMinAvailablePercent: Number.NaN } }, // 非有限数 → 丢弃
        { ...base, id: 'inst-str', thresholds: { ...base.thresholds, monthlyMinAvailablePercent: '10' } }, // 非数值 → 丢弃
      ],
    })
    expect(view.instances.map((entry) => entry.id)).toEqual(['inst-ok'])
    expect(view.instances[0]?.thresholds).toEqual(base.thresholds)
  })

  it('normalizeStateView: 旧 host 缺 providerCandidates → []（StateView 必填，兜底在此）；非法项丢弃', () => {
    // 旧 host：整个键不出现 → 空数组，读到 state 的一方不必判空。
    expect(normalizeStateView({}).providerCandidates).toEqual([])
    const view = normalizeStateView({
      providerCandidates: [
        { providerId: 'opencode-go', label: 'OpenCode Go' },
        { providerId: 'zai', label: 'ZAI' }, // 自建通道标识 → 保留（通道不套方案域白名单）
        { providerId: 'deepseek' }, // 缺 label → 丢弃
        'junk',
      ],
    })
    expect(view.providerCandidates).toEqual([
      { providerId: 'opencode-go', label: 'OpenCode Go' },
      { providerId: 'zai', label: 'ZAI' },
    ])
  })

  it('normalizeStateView: provider 行缺 credential/usable → 逐字段降级', () => {
    const { providers } = normalizeStateView({
      providers: [
        { providerId: 'deepseek', credential: { configured: true, ref: 'DS_KEY' } },
        { providerId: 'opencode-go', usable: false, credential: { configured: true } },
        { providerId: 'openrouter', credential: { configured: false } },
      ],
    })
    const [derived, explicit, missing] = providers
    expect(derived?.usable).toBe(true) // 缺 usable → 有凭据即可用
    expect(explicit?.usable).toBe(false) // host 下发值优先，不重算
    expect(missing?.usable).toBe(false)
    expect(derived?.credential).toEqual({ ref: 'DS_KEY', configured: true, writable: false, masked: null })
    expect(derived?.balance).toEqual({
      providerId: 'deepseek',
      currency: null,
      status: 'disabled',
      fetchedAt: 0,
    })
  })

  it('normalizeStateView: 合法 v0.2.0 体原样透传（presets / usable 不丢）', () => {
    const view = normalizeStateView(
      stateView({
        providers: [providerState()],
        presets: [preset('deepseek')],
      }),
    )
    expect(view.providers[0]?.usable).toBe(true)
    expect(view.providers[0]?.credential.masked).toBe('sk-***1234')
    expect(view.providers[0]?.tier).toBe('flat')
    expect(view.presets).toHaveLength(1)
  })

  it('store: start 后快照含 providers/providerById/presets（冻结）', async () => {
    const api = makeApi({
      getState: vi.fn(async () =>
        stateView({
          providers: [providerState(), providerState({ providerId: 'openrouter', usable: false })],
          presets: [preset('deepseek')],
        }),
      ),
    })
    store = createCostPanelStore(api)

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    const snapshot = store.getState()
    expect(snapshot.providers.map((p) => p.providerId)).toEqual(['deepseek', 'openrouter'])
    expect(snapshot.providerById.get('openrouter')?.usable).toBe(false)
    expect(snapshot.providerById.get('openrouter')?.credential.configured).toBe(true)
    expect(snapshot.presets[0]?.providerId).toBe('deepseek')
    expect(Object.isFrozen(snapshot.providers)).toBe(true)
  })

  it('store: 旧 host 只回 v0.1 四字段 → 不崩、status=ready、新字段回落默认', async () => {
    const legacy = {
      balances: [balance('deepseek', 3)],
      members: ['deepseek'],
      refreshMs: 30000,
      activeHarnessRoutes: ['deepseek/deepseek-chat'],
      dataAsOf: 9,
    } as unknown as StateView
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => legacy) }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    const snapshot = store.getState()
    expect(snapshot.status).toBe('ready')
    expect(snapshot.lastError).toBeNull()
    expect(snapshot.balances.map((b) => b.providerId)).toEqual(['deepseek'])
    expect(snapshot.members).toEqual(['deepseek'])
    expect(snapshot.refreshMs).toBe(30000)
    expect(snapshot.dataAsOf).toBe(9)
    expect(snapshot.providers).toEqual([])
    expect(snapshot.providerById.size).toBe(0)
    expect(snapshot.presets).toEqual([])
  })

  it('store: 数据桥不改变既有轮询节奏（余额唯一通道，按 host refreshMs 走）', async () => {
    const api = makeApi({ getState: vi.fn(async () => stateView({ refreshMs: 60000 })) })
    store = createCostPanelStore(api)
    store.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.getState).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(3000)
    expect(api.getState).toHaveBeenCalledTimes(1) // 无第二条常驻通道跟着 3s 空转

    await vi.advanceTimersByTimeAsync(57000)
    expect(api.getState).toHaveBeenCalledTimes(2)
  })

  it('EMPTY_STATE: v0.2.0 增量字段有稳定默认值（未装配时消费方不崩）', () => {
    expect(EMPTY_STATE.providers).toEqual([])
    expect(EMPTY_STATE.instances).toEqual([])
    expect(EMPTY_STATE.providerById.size).toBe(0)
    expect(EMPTY_STATE.presets).toEqual([])
    expect(EMPTY_STATE.activeRoutes).toEqual([])
    expect(Object.isFrozen(EMPTY_STATE.providers)).toBe(true)
  })
})

function instanceRow(id: string): InstanceStateView {
  return {
    id,
    label: `实例 ${id}`,
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
  }
}

describe('4.1 · 实例集合唯一数据源', () => {
  it('start 后快照 instances 与 /state 归一结果逐项相等（非空源）', async () => {
    const rows = [instanceRow('inst-a'), instanceRow('inst-b')]
    const raw = stateView({ instances: rows })
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => raw) }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    const snapshot = store.getState()
    // 钉住 host 下发的行本身（不只与归一结果互比）：归一若把 instances 丢成 `[]`，
    // 这条与下一条的同源性断言都会转红，而不是两边一起变空还自洽通过。
    expect(snapshot.instances).toEqual(rows)
    expect(snapshot.instances).toEqual(normalizeStateView(raw).instances)
    expect(snapshot.instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
    expect(Object.isFrozen(snapshot.instances)).toBe(true)
  })

  it('三处消费面经 useCostPanelState 读到同一份实例集合（无第二份缓存）', async () => {
    const rows = [instanceRow('inst-a')]
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => stateView({ instances: rows })) }))
    setCostPanelStore(store)
    await act(async () => {
      store?.start()
      await vi.advanceTimersByTimeAsync(0)
    })

    const settingsCard = renderHook(() => useCostPanelState())
    const stripCard = renderHook(() => useCostPanelState())
    const dialog = renderHook(() => useCostPanelState())

    const fromStore = store.getState().instances
    for (const view of [settingsCard.result.current, stripCard.result.current, dialog.result.current]) {
      expect(view.instances).toBe(fromStore)
      expect(view.instances).toEqual(rows)
    }
    expect(settingsCard.result.current.instances).toBe(dialog.result.current.instances)
  })

  it('一次刷新内反映新增/删除，旧快照不被就地改写', async () => {
    const first = stateView({ instances: [instanceRow('inst-a'), instanceRow('inst-b')] })
    const second = stateView({ instances: [instanceRow('inst-a')] })
    let polls = 0
    const getState = vi.fn(async () => {
      polls += 1
      return polls === 1 ? first : second
    })
    store = createCostPanelStore(makeApi({ getState }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    const before = store.getState()
    expect(before.instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])

    await vi.advanceTimersByTimeAsync(30000)
    const after = store.getState()
    expect(after.instances.map((entry) => entry.id)).toEqual(['inst-a'])
    expect(before.instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
    expect(after.instances).not.toBe(before.instances)
  })
})

describe('6.1 · provider 候选投影与 reload 重读', () => {
  it('候选表落进快照：`providerCandidates` 与 `/state` 逐项一致，且冻结', async () => {
    const candidates = [
      { providerId: 'deepseek' as const, label: 'DeepSeek' },
      { providerId: 'open-design' as const, label: 'Open Design' },
    ]
    store = createCostPanelStore(
      makeApi({ getState: vi.fn(async () => stateView({ providerCandidates: candidates })) }),
    )

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    const state = store.getState()
    // 逐项相等（不是「非空」）：少一家、换标签都在此转红。
    expect(state.providerCandidates).toEqual(candidates)
    expect(Object.isFrozen(state.providerCandidates)).toBe(true)
  })

  it('候选缺键（旧 host）→ 快照里是 `[]` 而不是 undefined', async () => {
    // 模拟旧 host：载荷里根本没有该键（不是在类型上把它写空）。
    const payload: StateView = stateView()
    const optional = payload as { providerCandidates?: StateView['providerCandidates'] }
    delete optional.providerCandidates
    expect(Object.hasOwn(payload, 'providerCandidates')).toBe(false)
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => payload) }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    expect(store.getState().providerCandidates).toEqual([])
  })

  it('reload() 立即重读 `/state` 并整体落快照（实例与候选一起换）', async () => {
    const before = stateView({ instances: [instanceRow('inst-a')], providerCandidates: [] })
    const after = stateView({
      instances: [instanceRow('inst-a'), instanceRow('inst-b')],
      providerCandidates: [{ providerId: 'deepseek', label: 'DeepSeek' }],
    })
    const getState = vi.fn(async () => after)
    store = createCostPanelStore(makeApi({ getState }))

    const snapshotBefore = store.getState()
    await store.reload()

    expect(getState).toHaveBeenCalledTimes(1)
    expect(store.getState().instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
    expect(store.getState().providerCandidates).toEqual([{ providerId: 'deepseek', label: 'DeepSeek' }])
    expect(snapshotBefore.instances).toHaveLength(0)
    expect(before.instances).toHaveLength(1)
  })

  it('reload() 失败不 reject：只落 `lastError`，既有实例集合保持原样', async () => {
    const getState = vi
      .fn()
      .mockResolvedValueOnce(stateView({ instances: [instanceRow('inst-a')] }))
      .mockRejectedValueOnce(new ApiError('boom', { detail: 'nope' }))
    store = createCostPanelStore(makeApi({ getState }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(store.getState().instances.map((entry) => entry.id)).toEqual(['inst-a'])

    await expect(store.reload()).resolves.toBeUndefined()
    expect(store.getState().lastError?.code).toBe('boom')
    expect(store.getState().instances.map((entry) => entry.id)).toEqual(['inst-a'])
  })

  it('轮询在飞时 reload() 仍会真的补读一次：结束后 `getState` 恰 2 次且能读到新增实例', async () => {
    // 原样返回（不重读、立即 resolve），本用例的「恰 2 次」与「读到新增实例」双双转红。
    let reads = 0
    let releaseFirstRead: (() => void) | undefined
    const firstGate = new Promise<void>((resolve) => {
      releaseFirstRead = resolve
    })
    const getState = vi.fn(async (): Promise<StateView> => {
      reads += 1
      if (reads === 1) {
        // 第一次读（start 触发的轮询）挂在闸门上，制造「reload 时轮询正在飞」的时间窗。
        await firstGate
        return stateView({ instances: [instanceRow('inst-a')] })
      }
      return stateView({ instances: [instanceRow('inst-a'), instanceRow('inst-new')] })
    })
    store = createCostPanelStore(makeApi({ getState }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(getState).toHaveBeenCalledTimes(1)

    const reloaded = store.reload()
    await vi.advanceTimersByTimeAsync(0)
    expect(getState).toHaveBeenCalledTimes(1)

    releaseFirstRead?.()
    await reloaded

    expect(getState).toHaveBeenCalledTimes(2)
    expect(store.getState().instances.map((entry) => entry.id)).toEqual(['inst-a', 'inst-new'])
  })
})

/** 快速添加建议行（通道 / 展示名 / 读数方案）。 */
function suggestion(
  providerId: string,
  label: string,
  kind: QuickAddSuggestion['kind'] = 'deepseek',
): QuickAddSuggestion {
  return { providerId, label, kind }
}

describe('快速添加建议：store 快照搬运', () => {
  it('start 后快照与 `/state` 归一结果逐项一致，且是冻结副本', async () => {
    const rows = [suggestion('opencode-go', 'OpenCode Go', 'opencode-go'), suggestion('zai', 'ZAI', 'openrouter')]
    const raw = stateView({ quickAddSuggestions: rows })
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => raw) }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    const state = store.getState()
    // 钉住 host 下发的行本身（不只与归一结果互比）：归一丢成 `[]` 时两条断言分别转红。
    expect(state.quickAddSuggestions).toEqual(rows)
    expect(state.quickAddSuggestions).toEqual(normalizeStateView(raw).quickAddSuggestions)
    expect(Object.isFrozen(state.quickAddSuggestions)).toBe(true)
    expect(state.quickAddSuggestions).not.toBe(rows)
  })

  it('旧 host 缺该键 → 快照里是 `[]` 而不是 undefined', async () => {
    // 模拟旧 host：载荷里根本没有该键（不是在类型上把它写空）。
    const payload: StateView = stateView()
    const optional = payload as { quickAddSuggestions?: StateView['quickAddSuggestions'] }
    delete optional.quickAddSuggestions
    expect(Object.hasOwn(payload, 'quickAddSuggestions')).toBe(false)
    store = createCostPanelStore(makeApi({ getState: vi.fn(async () => payload) }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)

    expect(store.getState().quickAddSuggestions).toEqual([])
  })

  it('reload() 后建议随新载荷整体替换，旧快照不被就地改写', async () => {
    const first = stateView({ quickAddSuggestions: [suggestion('deepseek', 'DeepSeek')] })
    const second = stateView({ quickAddSuggestions: [] })
    let reads = 0
    const getState = vi.fn(async () => {
      reads += 1
      return reads === 1 ? first : second
    })
    store = createCostPanelStore(makeApi({ getState }))

    store.start()
    await vi.advanceTimersByTimeAsync(0)
    const before = store.getState()
    expect(before.quickAddSuggestions).toHaveLength(1)

    await store.reload()
    const after = store.getState()
    expect(after.quickAddSuggestions).toEqual([])
    expect(before.quickAddSuggestions.map((entry) => entry.providerId)).toEqual(['deepseek'])
    expect(after.quickAddSuggestions).not.toBe(before.quickAddSuggestions)
  })

  it('EMPTY_STATE: 建议字段有稳定默认值（未装配时消费方读到的恒是数组）', () => {
    expect(EMPTY_STATE.quickAddSuggestions).toEqual([])
    expect(Object.isFrozen(EMPTY_STATE.quickAddSuggestions)).toBe(true)
  })
})
