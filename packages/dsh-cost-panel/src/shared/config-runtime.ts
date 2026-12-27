/**
 * 共用面配置运行期：默认值常量派生、旧配置迁移与现值投影（无 IO；值面默认值真源在 `shared/config.ts`）。
 *
 * @module dsh-cost-panel/shared/config-runtime
 */
import { CONFIG_DEFAULTS } from './config.ts'
import type { Config, ProviderRowConfig } from './types/index.ts'
import type { LimitMode, RouteConfig } from './route.ts'
import { DEFAULT_LIMIT_MODE } from './route.ts'
import type {
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  ConfigProviderRow,
  PanelProviderId,
  ProviderQuotaConfig,
  WindowDimension,
} from './types/index.ts'
import { PANEL_PROVIDERS } from './constants.ts'

/** provider 键常量（单一真源 = shared/types/index.ts PANEL_PROVIDERS，固定顺序）。 */
export const PROVIDER_IDS: readonly PanelProviderId[] = PANEL_PROVIDERS

/** 余额警告阈值默认 = `5`（可用余额 ≤ 该值 → 状态点转橙）。 */
export const DEFAULT_WARN_THRESHOLD = CONFIG_DEFAULTS.providers.deepseek.warnThreshold

/** 低额阈值默认 = `5`（按**剩余**百分比判定：剩余不足该比例 → 该维度标橙）。 */
export const DEFAULT_LOW_THRESHOLD_PERCENT = CONFIG_DEFAULTS.providers.deepseek.lowThresholdPercent

/** 卡片进度条默认 = `rolling` 维度。 */
export const DEFAULT_PROGRESS: { dimension: WindowDimension } = { ...CONFIG_DEFAULTS.providers.deepseek.progress }

/** 实例标签的缺省值 = 空串（未命名）。展示侧按通道名 + 读数方案派生，不在值面预填。 */
export const DEFAULT_INSTANCE_LABEL = ''

/** 剩余额度下限阈值的默认**配置形状**（键名与 `ConfigProviderRow.quota` 一致）。 */
export const DEFAULT_QUOTA_CONFIG: ProviderQuotaConfig = { ...CONFIG_DEFAULTS.providers.deepseek.quota }

/** 路由配置的值面缺省形状：每次返回独立可变对象，不得与深冻结常量共享数组 / 对象引用。 */
function routeDefaults(): RouteConfig {
  return { entries: [], limitModeByInstance: {} }
}

/** 路由配置的**独立深拷贝**：两个容器都新建（条目逐个浅拷贝——路由条目字段全是标量），故改返回值不污染源快照；条目顺序与孤儿限制模式键原样保留（悬空剔除属读取归一面）。 */
function cloneRouteConfig(route: RouteConfig): RouteConfig {
  return {
    entries: route.entries.map((entry) => ({ ...entry })),
    limitModeByInstance: { ...route.limitModeByInstance },
  }
}

/** 官方直连通道在 DSH 配置里的路由名（`deepseek-official`）。 */
export const DEEPSEEK_OFFICIAL_CHANNEL = 'deepseek-official'

/** 旧标识归一表：**迁移前的面板成员键 → 现通道标识**。 */
const LEGACY_CHANNEL_ALIAS: Readonly<Record<string, ChannelId>> = {
  deepseek: DEEPSEEK_OFFICIAL_CHANNEL,
}

/** 通道标识归一：旧标识 → 现通道标识，现标识原样返回（幂等）。 */
export function normalizeChannelId(channelId: ChannelId): ChannelId {
  return LEGACY_CHANNEL_ALIAS[channelId] ?? channelId
}

/** 实例值面白名单投影（只取五个键）：旧值里的凭据键读入即在此剥离——schemastery 对未声明键原样透传，不能指望加载期丢。 */
function projectInstance(instance: ConfigProviderInstance): ConfigProviderInstance {
  const { id, label, sourceProviderId, kind, thresholds } = instance
  return { id, label, sourceProviderId: normalizeChannelId(sourceProviderId), kind, thresholds: { ...thresholds } }
}

/** 迁移生成的实例 id 前缀（`legacy-<providerId>`：确定性，故对迁移结果再跑一次也不变）。 */
const LEGACY_INSTANCE_ID_PREFIX = 'legacy-'

function legacyThresholdsOf(raw: unknown): ProviderQuotaConfig | null {
  if (raw === undefined) return { ...DEFAULT_QUOTA_CONFIG }
  if (raw === null || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const thresholds: ProviderQuotaConfig = { ...DEFAULT_QUOTA_CONFIG }
  const keys = ['rollingMinAvailablePercent', 'weeklyMinAvailablePercent', 'monthlyMinAvailablePercent'] as const
  for (const key of keys) {
    const value = source[key]
    if (value === undefined) continue
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) return null
    thresholds[key] = value
  }
  return thresholds
}

/** 该旧行是否有旧形态的写入痕迹（「用户动过这一行」）。 */
function hasLegacyWrite(id: PanelProviderId, row: ConfigProviderRow | undefined): boolean {
  if (row === undefined || row === null || typeof row !== 'object') return false
  const apiKey = typeof row.apiKey === 'string' ? row.apiKey.trim() : ''
  const baseUrl = typeof row.baseUrl === 'string' ? row.baseUrl.trim() : ''
  if (apiKey !== '' || baseUrl !== '') return true

  const defaults = CONFIG_DEFAULTS.providers[id]
  if (row.warnThreshold !== defaults.warnThreshold) return true
  if (row.lowThresholdPercent !== defaults.lowThresholdPercent) return true
  if ((row.progress?.dimension ?? defaults.progress.dimension) !== defaults.progress.dimension) return true
  const quota = row.quota ?? defaults.quota
  return (
    quota.rollingMinAvailablePercent !== defaults.quota.rollingMinAvailablePercent ||
    quota.weeklyMinAvailablePercent !== defaults.quota.weeklyMinAvailablePercent ||
    quota.monthlyMinAvailablePercent !== defaults.quota.monthlyMinAvailablePercent
  )
}

/** 旧配置迁移输入面：`configProviders` 缺失（领域快照尚未持久化该字段）时按旧 `providers` 行生成实例。 */
export type LegacyProvidersInput = Partial<ConfigValues> & {
  providers: Record<PanelProviderId, ConfigProviderRow>
}

/** 旧配置迁移入口：只迁旧形态下配置过的行；`configProviders` 已持久化（含空数组）即原样返回，防「空态复活」。 */
export function migrateLegacyProviders(config: LegacyProvidersInput): ConfigProviderInstance[] {
  const existing = config.configProviders
  if (existing !== undefined) return existing.map(projectInstance)

  const instances: ConfigProviderInstance[] = []
  for (const id of PANEL_PROVIDERS) {
    const row = config.providers?.[id]
    if (!hasLegacyWrite(id, row)) continue
    const thresholds = legacyThresholdsOf(row?.quota)
    if (thresholds === null) return []
    instances.push({
      id: `${LEGACY_INSTANCE_ID_PREFIX}${id}`,
      label: DEFAULT_INSTANCE_LABEL,
      sourceProviderId: normalizeChannelId(id),
      kind: id,
      thresholds,
    })
  }
  return instances
}

function readProviderRow(row: ProviderRowConfig): ConfigProviderRow {
  return {
    // 红线：这里只做**透传**（凭据消费点仍只有 `host/behaviors/credentials.ts` 的解析链），本层不打印、不落盘任何配置值。
    apiKey: row.apiKey,
    baseUrl: row.baseUrl,
    warnThreshold: row.warnThreshold.get(),
    lowThresholdPercent: row.lowThresholdPercent.get(),
    progress: { dimension: row.progress.dimension.get() },
    quota: {
      rollingMinAvailablePercent: row.quota.rollingMinAvailablePercent.get(),
      weeklyMinAvailablePercent: row.quota.weeklyMinAvailablePercent.get(),
      monthlyMinAvailablePercent: row.quota.monthlyMinAvailablePercent.get(),
    },
  }
}

/** 领域就绪快照的读取面：字段**缺失**与「已持久化为空」（`[]` / 空映射）语义严格区分，不得互相抹平。 */
export interface DomainConfigSnapshot {
  readonly configProviders?: ConfigProviderInstance[]
  readonly route?: RouteConfig
}

/**
 * 现值快照：把 volatile 引用逐个 `.get` 成普通值配置（host 侧消费面的**唯一**投影点）。
 *
 * @param config - 解析后的插件配置（volatile 引用可读）。
 * @param domain - 领域就绪快照；省略即回落旧解析配置路径（未就绪 / 服务缺席 / 打开失败）。
 * @returns 全新可用对象：改返回值不污染领域快照，也不撞深冻结的 `ROUTE_CONFIG_DEFAULTS`。
 */
export function readConfigValues(config: Config, domain?: DomainConfigSnapshot): ConfigValues {
  const providers = {} as Record<PanelProviderId, ConfigProviderRow>
  for (const id of PANEL_PROVIDERS) providers[id] = readProviderRow(config.providers[id])
  const refreshMs = config.refreshMs.get()
  // 实例子树无 volatile 字段；剥离与浅拷贝统一由 `migrateLegacyProviders` 的两个分支经 `projectInstance` 完成。
  const projected = domain === undefined ? config.configProviders : domain.configProviders
  // 领域就绪时快照字段优先：快照的 `undefined`（从未持久化）原样传下去 → 仍走旧 `providers` 行迁移，且不读插件配置里的旧实例键。
  // 旧配置迁移在本投影点完成，输出恒为数组：未持久化（undefined）→ 走迁移；已持久化（含删空的 `[]`）→ 原样返回，故空态不复活。
  const route =
    domain === undefined ? config.route : domain.route === undefined ? routeDefaults() : cloneRouteConfig(domain.route)
  return {
    providers,
    configProviders: migrateLegacyProviders({ providers, configProviders: projected, refreshMs }),
    route,
    refreshMs,
  }
}

/** 单个实例的停用口径：缺键 = {@link DEFAULT_LIMIT_MODE}（阈值档）。 */
export function limitModeOf(route: RouteConfig, instanceId: string): LimitMode {
  return route.limitModeByInstance[instanceId] ?? DEFAULT_LIMIT_MODE
}
