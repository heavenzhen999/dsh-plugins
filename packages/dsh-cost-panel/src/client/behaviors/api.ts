/**
 * client REST 数据桥：同源相对路径、5s 超时、非 2xx 解码错误信封。
 *
 * @module dsh-cost-panel/client/behaviors/api
 */
import {
  PATH_INSTANCES,
  PATH_REFRESH,
  PATH_STATE,
  instancePath,
  normalizeProviderCardConfig,
  normalizeProviderTier,
  type CreateInstancePayload,
  type InstanceListResponse,
  type InstanceQuotaStatus,
  type InstanceQuotaView,
  type ProviderUnavailableView,
  type InstanceQuotaWindowView,
  type InstanceStateView,
  type ProviderCandidate,
  type ProviderCredentialState,
  type ProviderState,
  type QuickAddSuggestion,
  type RefreshResponse,
  type StateView,
  type ChannelSnapshot,
  type UpdateInstancePayload,
} from '../../shared/protocol.ts'
import {
  type BalanceView,
  type ChannelId,
  type PanelProviderId,
  type ProviderPricingPreset,
  type ProviderQuotaConfig,
} from '../../shared/types/index.ts'
import { DEFAULT_REFRESH_MS } from '../../shared/constants.ts'
import { ApiError, INVALID_RESPONSE_CODE, createFetchJson, type TransportOptions } from './http.ts'
import { asObject, isChannelId, isPanelProviderId, isRecord as isObjectItem } from '../../shared/values.ts'

/** 阈值行的三个键（与 `ProviderQuotaConfig` 的字段一一对应，校验与读取同源）。 */
const THRESHOLD_KEYS = [
  'rollingMinAvailablePercent',
  'weeklyMinAvailablePercent',
  'monthlyMinAvailablePercent',
] as const

/** client 侧 REST 面（store 的唯一数据来源）。 */
export interface ApiClient {
  getState(): Promise<StateView>
  /** POST /refresh（返回最新余额；`providerId` 给出时只刷该家 = `?provider=<id>`）。 */
  postRefresh(providerId?: ChannelId): Promise<RefreshResponse>
  /** POST /instances（创建；`sourceProviderId` 与 `kind` 在此时定下）。 */
  createInstance(payload: CreateInstancePayload): Promise<InstanceListResponse>
  /** PATCH /instances/{id}（只改名称与阈值）。 */
  updateInstance(id: string, payload: UpdateInstancePayload): Promise<InstanceListResponse>
  /** DELETE /instances/{id}（只移除目标实例，请求体恒空）。 */
  removeInstance(id: string): Promise<InstanceListResponse>
}

/** 旧 host 缺 `credential` 时的降级值（未配置、不可写、无掩码）。 */
const FALLBACK_CREDENTIAL: ProviderCredentialState = {
  ref: '',
  configured: false,
  writable: false,
  masked: null,
}

/** 预设行谓词（缺 `models` 的行不可展示）。 */
function isPreset(value: unknown): value is ProviderPricingPreset {
  const row = asObject(value)
  return isPanelProviderId(row.providerId) && Array.isArray(row.models)
}

/** 阈值行谓词（三窗口下限都必须存在且为有限数）。 */
function isQuotaThresholds(value: unknown): value is ProviderQuotaConfig {
  const row = asObject(value)
  return THRESHOLD_KEYS.every((key) => typeof row[key] === 'number' && Number.isFinite(row[key]))
}

/** 实例投影谓词：只做形状校验，字段级归一交给 {@link normalizeInstanceRows}；`/state` 与实例三方法的成功体共用本谓词。 */
function isInstanceStateView(value: unknown): value is InstanceStateView {
  const row = asObject(value)
  return (
    typeof row.id === 'string' &&
    row.id !== '' &&
    isChannelId(row.sourceProviderId) &&
    typeof row.kind === 'string' &&
    typeof row.label === 'string' &&
    isQuotaThresholds(row.thresholds) &&
    (row.broken === undefined || typeof row.broken === 'boolean')
  )
}

/** 读数结论的闭集（与 `shared/protocol.ts` 的 `InstanceQuotaStatus` 同源；用它做白名单，不用类型断言）。 */
const QUOTA_STATUSES: readonly InstanceQuotaStatus[] = [
  'ok',
  'loading',
  'no-credentials',
  'disabled',
  'unauthorized',
  'error',
]

/** 逐窗口剩余切片归一（未知维度 / 非有限数值一律丢弃：宁可少一格，不写假数）。 */
function normalizeQuotaWindows(raw: unknown): InstanceQuotaWindowView[] {
  if (!Array.isArray(raw)) return []
  const out: InstanceQuotaWindowView[] = []
  for (const entry of raw) {
    const row = asObject(entry)
    const dimension = row.dimension
    const percent = row.remainingPercent
    if (dimension !== 'rolling' && dimension !== 'weekly' && dimension !== 'monthly') continue
    if (typeof percent !== 'number' || !Number.isFinite(percent)) continue
    out.push({ dimension, remainingPercent: percent })
  }
  return out
}

function normalizeQuota(raw: unknown): InstanceQuotaView | undefined {
  if (!isObjectItem(raw)) return undefined
  const value = asObject(raw)
  const status = QUOTA_STATUSES.find((entry) => entry === value.status) ?? 'error'
  const windows = normalizeQuotaWindows(value.windows)
  const remaining =
    typeof value.remaining === 'number' && Number.isFinite(value.remaining) ? value.remaining : undefined
  const currency = value.currency === 'CNY' || value.currency === 'USD' ? value.currency : undefined
  const monthlyRemaining =
    typeof value.monthlyRemaining === 'number' && Number.isFinite(value.monthlyRemaining)
      ? value.monthlyRemaining
      : undefined
  return {
    status,
    fetchedAt: typeof value.fetchedAt === 'number' && Number.isFinite(value.fetchedAt) ? value.fetchedAt : 0,
    ...(typeof value.reason === 'string' ? { reason: value.reason } : {}),
    ...(windows.length === 0 ? {} : { windows }),
    ...(remaining === undefined ? {} : { remaining }),
    ...(currency === undefined ? {} : { currency }),
    ...(monthlyRemaining === undefined ? {} : { monthlyRemaining }),
  }
}

/** 逐实例行归一（`/state`、实例列表端点与 `/refresh` 三处共用）：按投影契约逐字段重建，旧 host 的凭据键进不了 store。 */
function normalizeInstanceRows(raw: unknown): InstanceStateView[] {
  if (!Array.isArray(raw)) return []
  const out: InstanceStateView[] = []
  for (const entry of raw) {
    if (!isInstanceStateView(entry)) continue
    // 输出按投影契约**逐字段重建**（不用 `...rest`）：旧 host 仍下发 `credentialRef` / `credentialConfigured` 时，它们进不了 store——剔除靠这里不列它们，而不是靠注释声明。
    const row = asObject(entry)
    const { broken: rawBroken } = row
    const quota = normalizeQuota(row.quota)
    // `broken` 只认布尔：非布尔（旧 host 缺席 / 脏值）一律丢弃该键——缺席 = 不知道 = 不损坏，绝不用「不在候选表」之类的旁证补一个猜测值。
    out.push({
      id: entry.id,
      label: entry.label,
      sourceProviderId: entry.sourceProviderId,
      kind: entry.kind,
      thresholds: { ...entry.thresholds },
      ...(quota === undefined ? {} : { quota }),
      ...(typeof rawBroken === 'boolean' ? { broken: rawBroken } : {}),
    })
  }
  return out
}

/** 候选行谓词（缺 providerId / label 的行不可消费）。 */
function isProviderCandidate(value: unknown): value is ProviderCandidate {
  const row = asObject(value)
  return typeof row.providerId === 'string' && row.providerId !== '' && typeof row.label === 'string'
}

/** 快速添加建议行谓词：通道非空、标签为字符串、方案属既有集合；脏行丢弃。 */
function isQuickAddSuggestion(value: unknown): value is QuickAddSuggestion {
  const row = asObject(value)
  return isChannelId(row.providerId) && typeof row.label === 'string' && isPanelProviderId(row.kind)
}

/** 不可选行谓词（`providerUnavailable` 的行）。 */
function isProviderUnavailable(value: unknown): value is ProviderUnavailableView {
  const row = asObject(value)
  const reason = row.reason
  return (
    typeof row.providerId === 'string' &&
    row.providerId !== '' &&
    typeof row.label === 'string' &&
    (reason === 'account-credential' || reason === 'no-credentials')
  )
}

/** 通道快照行谓词（`activeChannels` 的元素）。只做形状校验：`id` 非空、`baseUrl` 为字符串或 `null`、`account` 是布尔。脏行丢行而不是 补默认值——补 `account:false` 会把账号通道冒充成可选（判定侧不得被展示面兜底污染）。 */
function isChannelSnapshot(value: unknown): value is ChannelSnapshot {
  const row = asObject(value)
  return (
    typeof row.id === 'string' &&
    row.id !== '' &&
    (row.baseUrl === null || typeof row.baseUrl === 'string') &&
    typeof row.account === 'boolean'
  )
}

/** 余额行谓词（缺 providerId / status 的行不可渲染）。 */
function isBalanceView(value: unknown): value is BalanceView {
  const row = asObject(value)
  return isPanelProviderId(row.providerId) && typeof row.status === 'string'
}

function normalizeCredential(raw: unknown): ProviderCredentialState {
  const value = asObject(raw)
  const configured = value.configured === true
  return {
    ref: typeof value.ref === 'string' ? value.ref : FALLBACK_CREDENTIAL.ref,
    configured,
    ...(typeof value.source === 'string' ? { source: value.source } : {}),
    writable: value.writable === true,
    masked: configured && typeof value.masked === 'string' ? value.masked : null,
  }
}

/** 逐家余额降级（缺行 → `disabled` 占位，与 host 占位形状一致）。 */
function normalizeBalance(raw: unknown, providerId: PanelProviderId): BalanceView {
  if (!isObjectItem(raw)) {
    return { providerId, currency: null, status: 'disabled', fetchedAt: 0 }
  }
  const value = raw as unknown as BalanceView
  return {
    ...value,
    providerId,
    currency: value.currency === 'CNY' || value.currency === 'USD' ? value.currency : null,
    status: typeof value.status === 'string' ? value.status : 'error',
    fetchedAt: typeof value.fetchedAt === 'number' && Number.isFinite(value.fetchedAt) ? value.fetchedAt : 0,
  }
}

/** 逐家状态降级（`ProviderState`）。 */
function normalizeProvider(raw: unknown): ProviderState | undefined {
  const value = asObject(raw)
  if (!isPanelProviderId(value.providerId)) return undefined
  const providerId = value.providerId
  const credential = normalizeCredential(value.credential)
  return {
    providerId,
    usable: typeof value.usable === 'boolean' ? value.usable : credential.configured,
    credential,
    // host 下发的卡片配置与当前计费档必须穿过数据桥（缺失 → schema 默认 / flat）。
    cardConfig: normalizeProviderCardConfig(value.cardConfig),
    tier: normalizeProviderTier(value.tier),
    balance: normalizeBalance(value.balance, providerId),
  }
}

/** `/state` 响应归一化（client 数据桥的唯一入口：新形状读取 + 旧 host 降级）。幂等：对已归一化的快照再跑一次结果不变；因此 store 对注入的 ApiClient 替身 也可复用同一函数，保证「字段缺失不崩」在数据桥两侧同时成立。红线：本函数只搬运视图字段，`apiKey` 明文与凭据解析值从不进入 client。 */
export function normalizeStateView(raw: unknown): StateView {
  const value = asObject(raw)
  const providers = (Array.isArray(value.providers) ? value.providers : [])
    .map(normalizeProvider)
    .filter((provider): provider is ProviderState => provider !== undefined)
  return {
    providers,
    // 实例集合：旧 host 不下发该键 → `[]`（`StateView` 声明为必填，兼容面收在这里）。
    instances: normalizeInstanceRows(value.instances),
    // 候选表：旧 host 不下发该键 → `[]`（`StateView` 声明为必填，兼容面收在这里）。本键只服务新增弹窗的第一级列表，**不参与**损坏判定（那读实例投影上的 `broken`），故折成 `[]` 不会让任何实例被判坏。
    providerCandidates: (Array.isArray(value.providerCandidates) ? value.providerCandidates : []).filter(
      isProviderCandidate,
    ),
    // 不可选条目：旧 host 不下发该键 → `[]`（`StateView` 声明为必填，兼容面收在这里；说明行读到的恒是数组，不需要再判空）。
    providerUnavailable: (Array.isArray(value.providerUnavailable) ? value.providerUnavailable : []).filter(
      isProviderUnavailable,
    ),
    // 快速添加建议：旧 host 不下发该键 → `[]`（client 状态的必填字段由这里兜底；弹窗读到的恒是数组，判空态不必再判类型）。
    quickAddSuggestions: (Array.isArray(value.quickAddSuggestions) ? value.quickAddSuggestions : []).filter(
      isQuickAddSuggestion,
    ),
    // 发现快照：旧 host 不下发该键 → `[]`（与候选两表同一份兼容面）。
    activeChannels: (Array.isArray(value.activeChannels) ? value.activeChannels : []).filter(isChannelSnapshot),
    presets: (Array.isArray(value.presets) ? value.presets : []).filter(isPreset),
    refreshMs:
      typeof value.refreshMs === 'number' && Number.isFinite(value.refreshMs) && value.refreshMs > 0
        ? value.refreshMs
        : DEFAULT_REFRESH_MS,
    balances: (Array.isArray(value.balances) ? value.balances : []).filter(isBalanceView),
    members: (Array.isArray(value.members) ? value.members : []).filter(isPanelProviderId),
    activeHarnessRoutes: (Array.isArray(value.activeHarnessRoutes) ? value.activeHarnessRoutes : []).filter(
      (route): route is string => typeof route === 'string',
    ),
    dataAsOf: typeof value.dataAsOf === 'number' && Number.isFinite(value.dataAsOf) ? value.dataAsOf : 0,
  }
}

/** 创建 REST client。所有方法只做「取数 + 解码 + 抛 ApiError」，不含任何缓存 或重试（轮询与状态归 store）。 */
export function createApiClient(options: TransportOptions = {}): ApiClient {
  const fetchJson = createFetchJson(options)

  /** 实例管理三方法共用的收尾：成功体必须带 `instances` 数组，否则按 `invalid-response` 抛出（与 `postRefresh` 的 `ok:true` 闸门同一档），故消费方 拿到的一定是可遍历的实例集合。逐项形状校验与 `/state` 的实例投影同一谓词。 */
  async function fetchInstanceList(path: string, init: RequestInit): Promise<InstanceListResponse> {
    const body = asObject(await fetchJson<unknown>(path, init))
    const rows = body.instances
    if (!Array.isArray(rows)) {
      throw new ApiError(INVALID_RESPONSE_CODE, { detail: 'instance response missing instances array' })
    }
    return { instances: normalizeInstanceRows(rows) }
  }

  return {
    async getState(): Promise<StateView> {
      return normalizeStateView(await fetchJson<unknown>(PATH_STATE, { method: 'GET' }))
    },

    async postRefresh(providerId?: ChannelId): Promise<RefreshResponse> {
      // 单家刷新 = 既有端点加 `?provider=`；缺省走全量（设置卡「刷新」同一条）。
      const url = providerId === undefined ? PATH_REFRESH : `${PATH_REFRESH}?provider=${encodeURIComponent(providerId)}`
      const body = await fetchJson<unknown>(url, { method: 'POST' })
      const value = asObject(body)
      if (value.ok !== true) {
        throw new ApiError(INVALID_RESPONSE_CODE, { detail: 'refresh response missing ok:true' })
      }
      const balances = (Array.isArray(value.balances) ? value.balances : []).filter(isBalanceView)
      // 逐实例投影（带 `quota`）：有该键就用这一轮的读数替换 store 的实例集合，没有就保持 原快照（旧 host 兼容）。**不用** reload 补读 `/state`——手动刷新只发一次请求。
      return value.instances === undefined
        ? { ok: true, balances }
        : { ok: true, balances, instances: normalizeInstanceRows(value.instances) }
    },

    async createInstance(payload: CreateInstancePayload): Promise<InstanceListResponse> {
      return fetchInstanceList(PATH_INSTANCES, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
    },

    async updateInstance(id: string, payload: UpdateInstancePayload): Promise<InstanceListResponse> {
      return fetchInstanceList(instancePath(id), {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
    },

    async removeInstance(id: string): Promise<InstanceListResponse> {
      // 请求体恒空（目标实例只由路径决定，见 `DeleteInstancePayload`）。
      return fetchInstanceList(instancePath(id), { method: 'DELETE' })
    },
  }
}
