/**
 * 额度路由的数据模型（纯类型 + 默认常量，零运行时依赖）。
 *
 * @module dsh-cost-panel/shared/route
 */
import type { ChannelId, ConfigProviderKind, ModelCandidate, ProviderPriceTierName } from './types/index.ts'

/** 条目的适用时段声明。 */
export type RouteWindow = 'offPeak' | 'peak' | 'both'

/** {@link RouteWindow} 的运行时成员表（顺序 = 段控件顺序：仅闲时 / 仅忙时 / 两者皆可）。 */
export const ROUTE_WINDOWS: readonly RouteWindow[] = ['offPeak', 'peak', 'both'] as const

/** 时段声明的缺省值 = 「两者皆可」（也是非法值的回落值）。 */
export const DEFAULT_ROUTE_WINDOW: RouteWindow = 'both'

/** 实例的停用口径（存储在本 spec 的路由配置里，以实例 id 为键）。- `threshold`：该实例任一窗口剩余低于下限即视为不可用；- `unavailable`：只有额度状态**明确**报告不可用才停用，数据缺失不算不可用（–3.5）。 */
export type LimitMode = 'threshold' | 'unavailable'

/** {@link LimitMode} 的运行时成员表（顺序 = 段控件顺序：阈值限制 / 不可用限制）。 */
export const LIMIT_MODES: readonly LimitMode[] = ['threshold', 'unavailable'] as const

/** 限制模式的缺省值 = 阈值档（沿用既有阈值语义，也是未知值的回落值）。「缺键即阈值档」与「未知值回落阈值档」是同一口径的两面：两者都不得把实例判成 不可用档——那会让数据缺失被当成可用）。 */
export const DEFAULT_LIMIT_MODE: LimitMode = 'threshold'

/** 窗口键谓词：`ROUTE_WINDOWS` 的唯一判据（解析配置与读回都过这一处）。 */
export function isRouteWindow(value: unknown): value is RouteWindow {
  return typeof value === 'string' && ROUTE_WINDOWS.includes(value as RouteWindow)
}

/** 限制模式谓词：`LIMIT_MODES` 的唯一判据。 */
export function isLimitMode(value: unknown): value is LimitMode {
  return typeof value === 'string' && LIMIT_MODES.includes(value as LimitMode)
}

/** 条目被判为跳过时的原因。 */
export type RouteSkipReason =
  | 'threshold-reached'
  | 'unavailable'
  | 'status-missing'
  | 'out-of-window'
  | 'instance-broken'
  | 'lower-priority'

/** {@link RouteSkipReason} 的运行时成员表（六值；顺序 = 判定表从上到下的出现顺序，顺序语义的 `lower-priority` 收尾）。 */
export const ROUTE_SKIP_REASONS: readonly RouteSkipReason[] = [
  'instance-broken',
  'out-of-window',
  'status-missing',
  'threshold-reached',
  'unavailable',
  'lower-priority',
] as const

/** 优先级列表的一个条目：`RouteEntry` 是值对象而非聚合根——它只描述「用哪个实例的哪个 模型」，生命周期由 {@link RouteConfig} 整体管理。 */
export interface RouteEntry {
  /** 稳定标识；删除后不复用（顺序调整按它定位，不按下标）。 */
  id: string
  /** 指向的 Config Provider 实例 id；实例被删后该条目在读取时剔除。 */
  instanceId: string
  /** 模型名，非空；来自 `(provider, model)` 候选或手填。 */
  model: string
  /** 思考等级：可选。**缺省 = 该模型默认档**，不伪造一个具体等级 （设置面没有等级时也不填 `'default'` 之类占位值）。 */
  reasoningEffort?: string
  /** 适用时段声明；缺省 / 非法值 = 两者皆可。 */
  window: RouteWindow
}

/** 新增条目的载荷（**不含 `id`**——id 由 host 侧生成，浏览器不伪造标识）。 */
export interface NewRouteEntry {
  instanceId: string
  model: string
  /** 思考等级；空 = 该模型默认档。 */
  reasoningEffort?: string
  window?: RouteWindow
}

/** 逐 op 的 `entry` 载荷形状（与 `route-config` 的四个入参一一对应）。 */
export interface RouteEntryPayload {
  add: NewRouteEntry
  update: Partial<RouteEntry> & { id: string }
  remove: { id: string }
  move: { id: string; delta: -1 | 1 }
}

/** `POST …/route/entries` 的请求体：`op` 决定 `entry` 的形状（判别联合）。 */
export type RouteEntryRequest = {
  [Op in 'add' | 'update' | 'remove' | 'move']: { op: Op; entry: RouteEntryPayload[Op] }
}['add' | 'update' | 'remove' | 'move']

/** 实例选择项（条目弹窗第一级的下拉源）。 */
export interface RouteInstanceOption {
  id: string
  /** 实例名；空串 = 未命名（展示侧按 provider 名 + 额度类型派生）。 */
  label: string
  /** 关联的 DSH 通道标识（任意非空字符串，不限预置五家）。 */
  sourceProviderId: ChannelId
  /** 额度类型（下拉右侧副标）。 */
  kind: ConfigProviderKind
  /** 关联 provider 是否已从 DSH 移除。 */
  broken: boolean
}

/** `GET …/route` 的出参。 */
export interface RouteReadResponse {
  /** 归一后的完整配置（数组顺序即优先级）。 */
  config: RouteConfig
  /** 当前结论（与 `config` 同源）。 */
  verdict: RouteVerdict
  /** 判定当时的档位回显（缺 `verdict` 时同源，供卡头「当前：{tier}」；无法判定峰谷时为 `flat`）。 */
  tier: ProviderPriceTierName
  /** `(provider, model)` 候选（条目弹窗的模型来源）。 */
  models: ModelCandidate[]
  /** 实例选择项（条目弹窗的实例来源）。 */
  instances: RouteInstanceOption[]
}

/** 两个写端点的出参：新配置 + 据此重算的结论。 */
export interface RouteWriteResponse {
  config: RouteConfig
  verdict: RouteVerdict
}

/** 路由配置：全量持久化形状（落在既有配置面的 `route` 键里）。`entries` 的数组顺序即优先级；`limitModeByInstance` 的孤儿键（实例已删）不参与判定 也不清理——保留以便实例修复后恢复原口径。 */
export interface RouteConfig {
  /** 条目列表；顺序即优先级。 */
  entries: RouteEntry[]
  /** 实例 id → 停用口径；缺键 = 阈值档。 */
  limitModeByInstance: Record<string, LimitMode>
}

/** 路由配置的**缺省形状**：空列表 + 空映射。**深冻结**：本常量是模块级单例，被 schema 的 `.default(...)` 与值面共用，故内部两个容器 也一并冻结——就地 `push` / 赋值会直接抛 `TypeError`，不会静默改掉全局默认值。 */
export const ROUTE_CONFIG_DEFAULTS: RouteConfig = frozenRouteConfig([], {})

/** 建一份**深冻结**的路由配置（两层容器都冻结）。两个容器先就地冻结、再冻结外层：只冻外层会留下「映射仍可加键」的口子。readonly 与可变属性在 TS 里是双向兼容的，故返回值不需要类型断言。 */
function frozenRouteConfig(entries: RouteEntry[], limitModeByInstance: Record<string, LimitMode>): RouteConfig {
  Object.freeze(entries)
  Object.freeze(limitModeByInstance)
  return Object.freeze({ entries, limitModeByInstance })
}

/** 被跳过的条目：条目 id + 原因（不携带余额视图、凭据或响应体）。 */
export interface RouteEntryVerdict {
  entryId: string
  skipReason: RouteSkipReason
}

/** 推荐档位：实例显示名 + 模型 + 可选思考等级（ 的三项）。 */
export interface RouteRecommendation {
  entryId: string
  instanceLabel: string
  model: string
  reasoningEffort?: string
}

/** 路由结论：恰好四个字段——工具出参白名单与 `GET /cost-panel/route` 的结论面都以这组 为准，多一个键即视为越界（不得携带 `BalanceView` 原始对象、凭据、请求头或完整响应体）。 */
export interface RouteVerdict {
  /** 判定当时的档位回显；`flat` = 无法判定峰谷（该家无峰谷差异或无预设）。 */
  tier: ProviderPriceTierName
  entriesEmpty: boolean
  recommended?: RouteRecommendation
  skipped: RouteEntryVerdict[]
}
