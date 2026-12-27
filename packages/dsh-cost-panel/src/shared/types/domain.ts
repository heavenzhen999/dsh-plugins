/**
 * 共用面领域类型：纯类型声明，零运行时值。
 *
 * @module dsh-cost-panel/shared/types/domain
 */

import type { InstanceStateView, ProviderCandidate, ProviderUnavailableView, StateResponse } from '../protocol.ts'
import type { Volatile } from '@deepseek-ai/cordis'

/** 通道标识：DSH 模型配置里 provider 的 id 原值。 */
export type ChannelId = string

/** 发现通道的响应侧快照。 */
export interface ChannelSnapshot {
  readonly id: ChannelId
  readonly baseUrl: string | null
  readonly account: boolean
}

/** 读数方案键（固定顺序）。 */
export type PanelProviderId = 'deepseek' | 'opencode-go' | 'openrouter' | 'command-code' | 'open-design'

/** 读数方案标识。 */
export type ReadingSchemeId = PanelProviderId

/** 余额/费用币种。 */
export type Currency = 'CNY' | 'USD'

/** 通道类别。 */
export type ProviderKind = 'money' | 'percent' | 'unsupported'

/** 空闲（折扣）窗口。 */
export interface IdleBusyWindow {
  days: number[]
  from: string
  to: string
}

/** 逐家闲忙配置。 */
export interface IdleBusyConfig {
  mode: 'auto' | 'custom' | 'off'
  timezone: string
  windows: IdleBusyWindow[]
  discountRatio?: number
}

/** 余额查询通道状态码。 */
export type ChannelCode = 'ok' | 'no-credentials' | 'unauthorized' | 'error'

/** 订阅窗口维度。 */
export type WindowDimension = 'rolling' | 'weekly' | 'monthly'

/** 订阅窗口单维度用量。 */
export interface WindowUsage {
  percentUsed: number
  resetsAt?: number
}

/** 单个通道的余额快照。 */
export interface BalanceView {
  providerId: ChannelId
  currency: Currency | null
  status: ChannelCode | 'disabled'
  fetchedAt: number
  total?: number
  used?: number
  percentUsed?: number
  resetsAt?: number
  reason?: string
  remaining?: number
  percentByWindow?: Partial<Record<WindowDimension, WindowUsage>>
  monthlyRemaining?: number
}

/** 单条消息的 token 用量。 */
export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
}

/** 单档单价。 */
export interface PriceTier {
  cacheHit?: number
  input: number
  output: number
}

/** 预设公示的闲时窗口。 */
export interface PresetOffPeak {
  timezone: string
  windows: IdleBusyWindow[]
  discountRatio: number
  sourceTimezone: string
  sourceNote: string
}

/** 预设模型行。 */
export interface PresetModel {
  slug: string
  aliases?: string[]
  confidence: 'high' | 'medium' | 'low'
  sourceUrl?: string
  flags?: string[]
  monthlyLimitUSD?: number
  inputTier?: string
}

/** 逐家预设价表。 */
export interface ProviderPricingPreset {
  providerId: PanelProviderId
  currency: Currency
  unit: 'per_1m_tokens'
  billingModel?: 'subscription_quota' | 'pass_through_plus_credit_fee' | 'metered'
  pricingUrl: string
  asOf: string
  offPeak: PresetOffPeak | null
  models: PresetModel[]
}

/** 计费档。 */
export type PriceTierName = 'peak' | 'offPeak'

/** 余额卡判档标签的档位名。 */
export type ProviderPriceTierName = 'peak' | 'offPeak' | 'flat'

/** 全局状态视图。 */
export interface StateView extends StateResponse {
  instances: InstanceStateView[]
  providerCandidates: ProviderCandidate[]
  providerUnavailable: ProviderUnavailableView[]
  activeChannels: ChannelSnapshot[]
  balances: BalanceView[]
  members: PanelProviderId[]
  activeHarnessRoutes: string[]
  dataAsOf: number
}

/** 剩余百分比下限阈值。 */
export interface QuotaThresholds {
  rolling: number
  weekly: number
  monthly: number
}

/** 逐家剩余额度下限配置。 */
export interface ProviderQuotaConfig {
  rollingMinAvailablePercent: number
  weeklyMinAvailablePercent: number
  monthlyMinAvailablePercent: number
}

/** 单个 provider 配置行。 */
export interface ConfigProviderRow {
  apiKey?: string
  baseUrl?: string
  warnThreshold?: number
  lowThresholdPercent?: number
  progress?: { dimension: WindowDimension }
  quota?: ProviderQuotaConfig
}

/** 实例读数方案的既有名称。 */
export type ConfigProviderKind = ReadingSchemeId

/** 单张 Config Provider 实例。 */
export interface ConfigProviderInstance {
  id: string
  label: string
  sourceProviderId: ChannelId
  kind: ReadingSchemeId
  thresholds: ProviderQuotaConfig
}

/** 模型候选。 */
export interface ModelCandidate {
  provider: ChannelId
  model: string
  efforts?: ModelEffortOption[]
  defaultEffort?: string
}

/** 一个可选的思考等级。 */
export interface ModelEffortOption {
  id: string
  name: string
}

/** Host 侧单 provider 配置。 */
export interface ProviderRowConfig {
  apiKey?: string
  baseUrl?: string
  warnThreshold: Volatile<number>
  lowThresholdPercent: Volatile<number>
  progress: { dimension: Volatile<WindowDimension> }
  quota: {
    rollingMinAvailablePercent: Volatile<number>
    weeklyMinAvailablePercent: Volatile<number>
    monthlyMinAvailablePercent: Volatile<number>
  }
}
