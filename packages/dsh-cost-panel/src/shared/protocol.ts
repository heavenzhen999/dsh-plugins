/**
 * dsh-cost-panel REST 路径常量与 DTO。host 与 client 共用本模块引用路径和类型，避免硬编码字符串散落。
 *
 * @module dsh-cost-panel/shared/protocol
 */

import type {
  BalanceView,
  ChannelId,
  ChannelSnapshot,
  ConfigProviderKind,
  Currency,
  PanelProviderId,
  ProviderPricingPreset,
  ProviderPriceTierName,
  ProviderQuotaConfig,
  StateView,
  WindowDimension,
  WindowUsage,
} from './types/index.ts'

/** REST API 前缀（所有路由均以此前缀起始）。 */
export const API_PREFIX = '/api/dsh-cost-panel'

/** GET /state 路径。 */
export const PATH_STATE = `${API_PREFIX}/state`

/** POST /refresh 路径。 */
export const PATH_REFRESH = `${API_PREFIX}/refresh`

/** 实例集合路径（`POST` 创建 / `GET` 列表）：路径段的唯一声明处，按 id 的路径一律经 {@link instancePath} 拼装。 */
export const PATH_INSTANCES = `${API_PREFIX}/instances`

/** 单实例路径（`PATCH` 更新、`DELETE` 删除）。 */
export function instancePath(id: string): string {
  return `${PATH_INSTANCES}/${encodeURIComponent(id)}`
}

/** 首轮余额尚未返回时的占位 reason（host 占位骨架携带，client 据此渲染加载态 而非「余额获取失败」）。host 侧 `balance-scheduler` 从本模块取用。 */
export const REASON_PENDING = 'pending-first-refresh'

/** 「该通道没有可用计费端点」的降级码：换通道才可能变好，重试不会。 */
export const REASON_NO_ENDPOINT = 'no-endpoint'

/** 错误信封。 */
export interface ApiErrorEnvelope {
  error: { code: string; detail?: string }
}

/** POST /refresh 成功响应。 */
export interface RefreshResponse {
  ok: true
  /** 兼容面：按 provider 组织的余额快照（实例形态下不再由调度器刷新，见 `balance-scheduler` 的模块头）。client 仍按既有口径写进 store 的 `balances`。 */
  balances: BalanceView[]
  /** 刷新后的逐实例投影（**带** `quota`；与 `/state` 同一份 `buildInstanceViews` 产物）。有实例时是「这一轮取数之后的读数」，故手动刷新不必再补一次 `GET /state`；无实例时为 `[]`（键恒在，不省略）。旧 host 不下发该键时 client 保持既有快照（读取面按可缺省处理）。 */
  instances?: InstanceStateView[]
}

/** 单个 Provider 的凭据**只读**状态。红线：`masked` 只取自宿主凭据描述（本包不生成掩码）；本类型**没有**承载明文的字段 （`apiKey` 明文与凭据解析值永不出现），`ref` 名可下发。 */
export interface ProviderCredentialState {
  ref: string
  configured: boolean
  /** credentials 描述来源（如 `env` / `credentials-file`）；未知则省略。 */
  source?: string
  writable: boolean
  /** 形如 `sk-***1234`；仅在 `configured` 时非空。 */
  masked: string | null
}

/** `/state` 的单家条目：没有通道开关与自动禁用字段——三家一律抓取、一律进面板。 */
export interface ProviderState {
  providerId: PanelProviderId
  /** 可用判定：**有凭据**即可用。 */
  usable: boolean
  credential: ProviderCredentialState
  /** 卡片状态色/低额阈值/进度维度的**生效值**（host 归一后下发）。client 只消费，不复刻默认值来源。 */
  cardConfig: ProviderCardConfig
  /** host 判定的**当前计费档**；`flat` = 该家无闲忙差异（不显示标签）。 */
  tier: ProviderPriceTierName
  balance: BalanceView
}

/** `/state` 下发的逐家卡片配置（host 的下发形状；阈值单位随通道对齐）。 */
export interface ProviderCardConfig {
  /** 余额警告阈值；`0` = 不开启。 */
  warnThreshold: number
  /** 低额阈值（按**剩余**百分比判定）；仅 opencode-go 消费。 */
  lowThresholdPercent: number
  progress: { dimension: WindowDimension }
}

/** 缺省卡片配置（字段非法或缺失时的回落值）。 */
export const DEFAULT_PROVIDER_CARD_CONFIG: ProviderCardConfig = {
  warnThreshold: 0,
  lowThresholdPercent: 30,
  progress: { dimension: 'rolling' },
}

/** 卡片配置归一（`unknown` 入口：host 配置行与 `/state` 原始载荷共用同一降级规则）。非法/缺失字段一律回落 {@link DEFAULT_PROVIDER_CARD_CONFIG}（不谎报低额）。 */
export function normalizeProviderCardConfig(raw: unknown): ProviderCardConfig {
  const row = (raw ?? {}) as { warnThreshold?: unknown; lowThresholdPercent?: unknown; progress?: unknown }
  const progress = (row.progress ?? {}) as { dimension?: unknown }
  const warn = row.warnThreshold
  const low = row.lowThresholdPercent
  const dimension = progress.dimension
  return {
    warnThreshold:
      typeof warn === 'number' && Number.isFinite(warn) && warn >= 0
        ? warn
        : DEFAULT_PROVIDER_CARD_CONFIG.warnThreshold,
    lowThresholdPercent:
      typeof low === 'number' && Number.isFinite(low) && low >= 0 && low <= 100
        ? low
        : DEFAULT_PROVIDER_CARD_CONFIG.lowThresholdPercent,
    progress: {
      dimension:
        dimension === 'rolling' || dimension === 'weekly' || dimension === 'monthly'
          ? dimension
          : DEFAULT_PROVIDER_CARD_CONFIG.progress.dimension,
    },
  }
}

/** 计费档归一（`unknown` 入口）：非三值枚举 → `'flat'`（不显示忙/闲标签）。 */
export function normalizeProviderTier(raw: unknown): ProviderPriceTierName {
  return raw === 'peak' || raw === 'offPeak' || raw === 'flat' ? raw : 'flat'
}

/** 实例额度读数的取数结论（host 侧 `BalanceView.status` 的实例级同域取值）。`loading` = 首轮尚未返回（占位，client 渲染「刷新中」而不是「取数失败」）；`disabled` = **本轮根本没有发起请求**（损坏实例不进取数队列），不是失败也不是零额度。 */
export type InstanceQuotaStatus = 'ok' | 'loading' | 'no-credentials' | 'disabled' | 'unauthorized' | 'error'

/** 实例读数里的单窗口剩余（顺序即渲染顺序）。 */
export interface InstanceQuotaWindowView {
  /** 窗口维度（`rolling` 5h / `weekly` 周 / `monthly` 月）。 */
  dimension: WindowDimension
  /** 该窗口的**剩余**百分比（0–100）。 */
  remainingPercent: number
}

/** 单个 Config Provider 实例的额度读数（**实例级**投影：不带 `providerId`）。 */
export interface InstanceQuotaView {
  status: InstanceQuotaStatus
  /** 取不到数时的原因 code（host 侧的降级码，如 `unauthorized` / `error`）。 */
  reason?: string
  /** 最近一次**成功**取数的时刻（epoch ms）；`0` = 从未成功。新鲜度的唯一自证字段。 */
  fetchedAt: number
  /** 订阅窗口类通道的逐窗口剩余；绝对余额类通道为空。 */
  windows?: InstanceQuotaWindowView[]
  /** 绝对余额类通道的剩余金额（未格式化，币种见 `currency`）。 */
  remaining?: number
  /** 金额口径的币种；未知或缺席 = 无金额可写。 */
  currency?: Currency
  /** 只有剩余金额的额度档（Command Code 月度 credits），不参与百分比与阈值。 */
  monthlyRemaining?: number
}

/** `/state` 的单张 Config Provider 实例投影（设置卡与显示面共用的唯一读取面）。红线：本类型**没有**任何凭据字段——值、引用名与「是否已配置」的派生标记都不在本面。凭据按通道解析（`host/behaviors/credentials.ts` 的单链，入口只收通道标识），实例不参与任何 一级，故本面无从给出实例级的凭据结论。 */
export interface InstanceStateView {
  id: string
  /** 实例名；空串 = 未命名（展示侧按通道名 + 读数方案派生）。 */
  label: string
  /** 关联的 DSH 通道标识（取数端点与凭据都按它解析）。 */
  sourceProviderId: ChannelId
  kind: ConfigProviderKind
  thresholds: ProviderQuotaConfig
  /** 关联 provider 是否已从 DSH 的 provider 配置里消失（**派生**状态，）。 */
  broken?: boolean
  /** 该实例的额度读数（**随实例走**，不另立一张按 id 索引的读数表）。 */
  quota?: InstanceQuotaView
}

/** `/state` 下发的通道候选（只服务新增弹窗的第一级列表）：候选 ≠ 损坏判据——凭据失效的通道会从本表消失，拿它反推损坏会误判在用实例。 */
export interface ProviderCandidate {
  /** 通道标识（与 `ConfigProviderInstance.sourceProviderId` 同域，可直接求交）。 */
  providerId: ChannelId
  /** 展示名（`CHANNEL_LABELS[id] ?? id`；未登记通道回落通道名，恒有值）。 */
  label: string
}

/** `/state` 下发的**不可选**条目（发现到但不进候选的通道，逐条附原因）。 */
export interface ProviderUnavailableView {
  /** 通道标识：`DiscoveredChannel.id` 原值（自建通道取 DSH 侧通道名，不做白名单）。 */
  providerId: ChannelId
  /** 展示名：`CHANNEL_LABELS[id] ?? id`（面板侧没有自建通道的展示名真源，回落通道名）。 */
  label: string
  /** `account-credential` = 账号登录通道（不是 API key 通道）；`no-credentials` = 凭据不可解析。 */
  reason: 'account-credential' | 'no-credentials'
}

/** `/state` 下发的快速添加建议：一条可自动创建的候选（通道 + 展示名 + 匹配到的读数方案）。host 单向投影，client 只搬运不重算。 */
export interface QuickAddSuggestion {
  /** 通道标识（与 `ConfigProviderInstance.sourceProviderId` 同域，可直接求交）。 */
  providerId: ChannelId
  /** 展示名（`CHANNEL_LABELS[id] ?? id`，恒有值）。 */
  label: string
  /** 匹配到的读数方案（创建实例时原样用作 `kind`）。 */
  kind: ConfigProviderKind
}

/** `/state` 响应增量。 */
export interface StateResponse {
  /** 逐实例投影（顺序 = `config.configProviders` 顺序）。 */
  instances?: InstanceStateView[]
  /** 快速添加建议（顺序 = 发现快照的通道顺序；空差集 = `[]`，键恒在）。可选键：旧 host 不下发时 client 归一落 `[]`，弹窗据此判空态。 */
  quickAddSuggestions?: QuickAddSuggestion[]
  /** 当前已发现的通道候选（顺序 = 发现快照的通道顺序）。 */
  providerCandidates?: ProviderCandidate[]
  /** 不可选条目（顺序 = 发现快照的通道顺序；空差集 = `[]`，键恒在）。与 `instances` / `providerCandidates` 同为可选键：旧 host 不下发时 client 归一落 `[]`，说明行不渲染（ 的兼容面）。这是说明行的**唯一**数据来源，client 不得 自行推算差集。 */
  providerUnavailable?: ProviderUnavailableView[]
  /** 发现快照：本次组装取到的通道全集（诊断与损坏态的同源输入）。 */
  activeChannels?: ChannelSnapshot[]
  providers: ProviderState[]
  presets: ProviderPricingPreset[]
  refreshMs: number
}

/** `POST /instances` 的请求体。`sourceProviderId` 与 `kind` **在创建时定下**，其后不可改；兼容性校验（该 provider 能否承载该额度类型）归路由处理，本类型只声明形状。 */
export interface CreateInstancePayload {
  /** 关联的 DSH 通道（取数通道；凭据也按它解析）；通道取自发现集合，任意非空 id；创建后不可变。 */
  sourceProviderId: ChannelId
  /** 读数方案（`kind`）；创建后不可变。 */
  kind: ConfigProviderKind
  /** 实例名；省略 = 未命名（展示侧按 provider 名 + 额度类型派生）。 */
  label?: string
  /** 三窗口剩余额度下限阈值；省略 = 沿用缺省。 */
  thresholds?: ProviderQuotaConfig
}

/** `PATCH /instances/:id` 请求体：由 {@link CreateInstancePayload} 派生并 `Omit` 掉不可改字段，越权写入在编译期不可表达。 */
export type UpdateInstancePayload = Omit<CreateInstancePayload, 'sourceProviderId' | 'kind'>

/** `DELETE /instances/:id` 的请求体：**恒为空**。 */
export type DeleteInstancePayload = Record<string, never>

/** `GET /instances` 的响应体。 */
export interface InstanceListResponse {
  /** 逐实例投影（顺序 = 配置顺序）。 */
  instances: InstanceStateView[]
}

export type { BalanceView, ChannelSnapshot, StateView, WindowDimension, WindowUsage }
