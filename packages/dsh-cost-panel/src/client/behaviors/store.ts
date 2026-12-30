/**
 * client 轻量外部 store：单例挂在 ctx.effect，另存 module-scope 引用以避免与 index 循环 import。
 *
 * @module dsh-cost-panel/client/behaviors/store
 */
import { useSyncExternalStore } from 'react'
import type {
  BalanceView,
  InstanceStateView,
  ProviderCandidate,
  ProviderState,
  ProviderUnavailableView,
  QuickAddSuggestion,
} from '../../shared/protocol.ts'
import { type ChannelId, type PanelProviderId, type ProviderPricingPreset } from '../../shared/types/index.ts'
import { DEFAULT_REFRESH_MS } from '../../shared/constants.ts'
import { normalizeStateView, type ApiClient } from './api.ts'
import { ApiError } from './http.ts'

/** 错误摘要（ApiError 的 code/detail 投影）。 */
export interface CostPanelError {
  code: string
  detail?: string
}

/** store 对外只读快照。 */
export interface CostPanelState {
  /** 余额通道状态机：idle（未开始）/loading（首拉中）/ready/error。 */
  status: 'idle' | 'loading' | 'ready' | 'error'
  balances: readonly BalanceView[]
  /** 轮播成员（host 判定，顺序固定）。 */
  members: readonly PanelProviderId[]
  /** 逐家状态（`/state` 归一化后原样；含 `credential`/`usable`/ `cardConfig`/`tier`/`balance`）—— 面板与设置卡的消费面。 */
  providers: readonly ProviderState[]
  /** `providers` 的同源查询表（providerId → 逐家状态；每次写入重建）。 */
  providerById: ReadonlyMap<PanelProviderId, ProviderState>
  presets: readonly ProviderPricingPreset[]
  /** Config Provider 实例集合 —— 设置卡、常驻额度条与详情弹窗**唯一**的数据源。三处都不各自缓存：各自从本字段读（同一次写入后引用相同），故同一实例在三处的 名称、阈值与额度结论不会互相打架。 */
  instances: readonly InstanceStateView[]
  /** 当前可选的 DSH provider 候选（`/state` 的 `providerCandidates` 原样）——新增弹窗第一级 列表的唯一数据源。**不是损坏判据**：候选 = 存在 ∩ 凭据可解析，损坏态读实例投影上的 `broken`（host 用存在集合判定，）。 */
  providerCandidates: readonly ProviderCandidate[]
  /** 不可选条目（`/state` 的 `providerUnavailable` 原样；说明行的唯一数据源）。恒为数组：旧 host 缺席时由 `normalizeStateView` 折成 `[]`，读这里的一方不必判空—— 说明行只在长度 > 0 时渲染。client **不自行推算差集**（候选表与不可选表由 host 一次下发）。 */
  providerUnavailable: readonly ProviderUnavailableView[]
  /** 快速添加建议（`/state` 原样；快速添加弹窗的唯一数据源）。恒为数组：旧 host 缺席时由 `normalizeStateView` 折成 `[]`，弹窗只在长度 > 0 时渲染候选。 */
  quickAddSuggestions: readonly QuickAddSuggestion[]
  /** host 侧刷新间隔（ms，钳制后的真值）。 */
  refreshMs: number
  /** 当前 harness 活跃路由（面板副信息用）。 */
  activeRoutes: readonly string[]
  /** host 数据基准时间（epoch ms）。 */
  dataAsOf: number
  lastError: CostPanelError | null
}

/** store 对外 API（面板与设置卡的消费契约）。 */
export interface CostPanelStore {
  /** 订阅通知（返回退订函数）。 */
  subscribe(listener: () => void): () => void
  /** 当前只读快照（引用稳定到下次写入）。 */
  getState(): CostPanelState
  /** 版本计数（每次写入 +1；供 memo 依赖 / 调试）。 */
  getVersion(): number
  /** POST /refresh → 用返回 balances 立即落 state。永不 reject（错误进 lastError）。 */
  refreshNow(): Promise<void>
  /** POST /refresh?provider=<id> → 单家刷新后同样立即落 state。永不 reject。 */
  refreshProvider(providerId: ChannelId): Promise<void>
  /** 重读 `/state` 并整体落 state（`GET /state`；与只换 `balances` 的 `refreshNow` 分工）。永不 reject：失败只写 `lastError`。 */
  reload(): Promise<void>
  /** 从实例集合里摘掉一条（删除成功后的即时生效，随后由 `reload` 以 `/state` 校正）：三面读同一份 `instances`，摘在一处即同帧生效，只动 `instances`。 */
  dropInstance(id: string): void
  /** 启动余额轮询（幂等）+ 挂 visibilitychange 监听。 */
  start(): void
  /** 停止轮询并清理监听（幂等）。 */
  stop(): void
}

/** 空快照常量（hooks 在 store 未初始化时的稳定回落）。 */
export const EMPTY_STATE: CostPanelState = Object.freeze({
  status: 'idle',
  balances: Object.freeze([]) as readonly BalanceView[],
  members: Object.freeze([]) as readonly PanelProviderId[],
  providers: Object.freeze([]) as readonly ProviderState[],
  providerById: new Map<PanelProviderId, ProviderState>(),
  presets: Object.freeze([]) as readonly ProviderPricingPreset[],
  instances: Object.freeze([]) as readonly InstanceStateView[],
  providerCandidates: Object.freeze([]) as readonly ProviderCandidate[],
  providerUnavailable: Object.freeze([]) as readonly ProviderUnavailableView[],
  quickAddSuggestions: Object.freeze([]) as readonly QuickAddSuggestion[],
  refreshMs: DEFAULT_REFRESH_MS,
  activeRoutes: Object.freeze([]) as readonly string[],
  dataAsOf: 0,
  lastError: null,
})

function toError(error: unknown): CostPanelError {
  if (error instanceof ApiError) {
    return error.detail === undefined ? { code: error.code } : { code: error.code, detail: error.detail }
  }
  return { code: 'unknown-error', detail: error instanceof Error ? error.message : String(error) }
}

/** 文档是否隐藏（非浏览器环境视为可见，便于 node 单测）。 */
function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.hidden === true
}

function freezeState(state: CostPanelState): CostPanelState {
  return Object.freeze({
    ...state,
    balances: Object.freeze([...state.balances]) as readonly BalanceView[],
    members: Object.freeze([...state.members]) as readonly PanelProviderId[],
    providers: Object.freeze([...state.providers]) as readonly ProviderState[],
    providerById: new Map(state.providers.map((provider) => [provider.providerId, provider])),
    presets: Object.freeze([...state.presets]) as readonly ProviderPricingPreset[],
    instances: Object.freeze([...state.instances]) as readonly InstanceStateView[],
    providerCandidates: Object.freeze([...state.providerCandidates]) as readonly ProviderCandidate[],
    providerUnavailable: Object.freeze([...state.providerUnavailable]) as readonly ProviderUnavailableView[],
    quickAddSuggestions: Object.freeze([...state.quickAddSuggestions]) as readonly QuickAddSuggestion[],
    activeRoutes: Object.freeze([...state.activeRoutes]) as readonly string[],
  })
}

/** 创建 store（生产由 index.ts 单例持有；测试直接构造）。 */
export function createCostPanelStore(api: ApiClient): CostPanelStore {
  const listeners = new Set<() => void>()

  let state: CostPanelState = EMPTY_STATE
  let version = 0
  let started = false
  let balanceTimer: ReturnType<typeof setInterval> | undefined
  let balanceDelay = state.refreshMs
  /** 在飞的那次 `/state` 读（无读在飞时 `undefined`）。存 promise 而非布尔：只有拿到在飞的那次，`reload` 才能「等它结束再补读一次」，从而保证返回时的快照不早于调用点。 */
  let balanceInFlight: Promise<void> | undefined

  function notify(): void {
    for (const listener of [...listeners]) listener()
  }

  function setState(patch: Partial<CostPanelState>): void {
    state = freezeState({ ...state, ...patch })
    version += 1
    notify()
  }

  function clearBalanceTimer(): void {
    if (balanceTimer !== undefined) {
      clearInterval(balanceTimer)
      balanceTimer = undefined
    }
  }

  function scheduleBalance(): void {
    clearBalanceTimer()
    if (!started || isDocumentHidden()) return
    balanceDelay = state.refreshMs
    balanceTimer = setInterval(() => {
      void pollBalances()
    }, balanceDelay)
  }

  async function pollBalances(): Promise<void> {
    // 去重只服务轮询节奏：已有读在飞就复用它，并发轮次不叠加请求。`reload` 不靠本守卫取结果（它先等这次结束、再自己读一次），故本守卫不会把 「必须真的读一次」的重读静默丢弃。
    if (balanceInFlight !== undefined) return balanceInFlight
    // 守卫在**任何 await 之前**就位：`setState` 会同步通知订阅者，重入时不得发第二份读。
    let settle: () => void = () => undefined
    const inFlight = new Promise<void>((resolve) => {
      settle = resolve
    })
    balanceInFlight = inFlight
    try {
      if (state.status === 'idle') setState({ status: 'loading' })
      // 归一化幂等：api.getState 已归一，这里再跑一次是为了对注入的 ApiClient 替身 / 旧 host 响应同样成立（数据桥两侧都不因字段缺失而崩）。
      const view = normalizeStateView(await api.getState())
      setState({
        status: 'ready',
        balances: view.balances,
        members: view.members,
        providers: view.providers,
        presets: view.presets,
        instances: view.instances,
        providerCandidates: view.providerCandidates,
        providerUnavailable: view.providerUnavailable,
        // 建议表：归一后恒为数组；`??` 只兜注入替身 / 旧 host 的类型面（`StateView` 上该键仍是可选增量）。
        quickAddSuggestions: view.quickAddSuggestions ?? [],
        refreshMs: view.refreshMs,
        activeRoutes: view.activeHarnessRoutes,
        dataAsOf: view.dataAsOf,
        lastError: null,
      })
      if (view.refreshMs !== balanceDelay) scheduleBalance()
    } catch (error) {
      setState({ status: 'error', lastError: toError(error) })
    } finally {
      balanceInFlight = undefined
      settle()
    }
  }

  function onVisibilityChange(): void {
    if (!started) return
    if (isDocumentHidden()) {
      clearBalanceTimer()
      return
    }
    void pollBalances()
    scheduleBalance()
  }

  /** 刷新的落 state 口径（全量与单家共用）：成功覆盖 balances（应答带 instances 时连读数一起），失败只写 lastError，永不 reject。 */
  async function refreshInto(providerId?: ChannelId): Promise<void> {
    try {
      const response = await api.postRefresh(providerId)
      setState({
        balances: response.balances,
        ...(response.instances === undefined ? {} : { instances: response.instances }),
        lastError: null,
      })
    } catch (error) {
      setState({ lastError: toError(error) })
    }
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    getState: () => state,

    getVersion: () => version,

    async refreshNow(): Promise<void> {
      return refreshInto()
    },

    async refreshProvider(providerId: ChannelId): Promise<void> {
      return refreshInto(providerId)
    },

    async reload(): Promise<void> {
      // 复用轮询同一条读路径（含归一化幂等与 `lastError` 口径），不另写第二套解码。但「复用路径」不等于「复用结果」：轮询在飞时直接调 `pollBalances` 会被它的 去重守卫原样返回，于是不重读也照样 resolve。故这里 先等那一次结束、再自己发一次读——保证返回时的快照不早于调用点。
      const inFlight = balanceInFlight
      if (inFlight !== undefined) await inFlight
      return pollBalances()
    },

    dropInstance(id: string): void {
      // 不在集合里就什么都不做：重复删除 / 已被重读摘掉的实例不该再产生一次通知。
      if (!state.instances.some((instance) => instance.id === id)) return
      setState({ instances: state.instances.filter((instance) => instance.id !== id) })
    },

    start(): void {
      if (started) return // 幂等
      started = true
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibilityChange)
      }
      void pollBalances()
      scheduleBalance()
    },

    stop(): void {
      started = false
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange)
      }
      clearBalanceTimer()
    },
  }
}

let activeStore: CostPanelStore | undefined

/** 装配期挂载单例（index.ts 用）；传 undefined 卸载。 */
export function setCostPanelStore(store: CostPanelStore | undefined): void {
  activeStore = store
}

/** 读当前单例；未装配时 undefined。 */
export function getCostPanelStore(): CostPanelStore | undefined {
  return activeStore
}

function subscribeActive(listener: () => void): () => void {
  const store = getCostPanelStore()
  return store === undefined ? () => {} : store.subscribe(listener)
}

/** store 未就绪时的稳定快照。 */
function snapshotActive(): CostPanelState {
  return getCostPanelStore()?.getState() ?? EMPTY_STATE
}

/** 订阅全局面板快照（余额/成员/providers/refreshMs/activeRoutes）。余额面板的主数据源。 */
export function useCostPanelState(): CostPanelState {
  return useSyncExternalStore(subscribeActive, snapshotActive, snapshotActive)
}
