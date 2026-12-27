/**
 * 内置预设表 `PROVIDER_PRESETS`（只有「闲时窗口 + 模型身份」）。
 *
 * @module dsh-cost-panel/host/behaviors/pricing-table
 */

import type { PanelProviderId, PresetModel, PresetOffPeak, ProviderPricingPreset } from '../../shared/types/index.ts'

/** DeepSeek 系闲忙窗口（**唯一真源**）。 */
const DEEPSEEK_OFF_PEAK: PresetOffPeak = {
  timezone: 'Asia/Shanghai',
  windows: [
    { days: [1, 2, 3, 4, 5], from: '00:00', to: '09:00' },
    { days: [1, 2, 3, 4, 5], from: '12:00', to: '14:00' },
    { days: [1, 2, 3, 4, 5], from: '18:00', to: '24:00' },
    { days: [6, 7], from: '00:00', to: '24:00' },
  ],
  discountRatio: 0.5,
  sourceTimezone: 'UTC',
  sourceNote: 'Peak = 01:00-04:00 & 06:00-10:00 UTC Mon-Fri; off-peak = half of peak',
}

/** 预设表数据截止日（`ProviderPricingPreset.asOf` 仍是必填契约字段）。 */
const DATA_AS_OF = '2026-09-11'

/** 有 **token 价表**的 provider 子集（`PanelProviderId` 的真子集，模块内部类型）。 */
type PricedProviderId = Extract<PanelProviderId, 'deepseek' | 'opencode-go' | 'openrouter'>

const PRICING_URL: Readonly<Record<PricedProviderId, string>> = {
  deepseek: 'https://api-docs.deepseek.com/quick_start/pricing',
  'opencode-go': 'https://opencode.ai/docs/go/',
  openrouter: 'https://openrouter.ai/deepseek/deepseek-v4-flash-0731',
} as const

/** 三家内置预设（顺序 = `PANEL_PROVIDERS`）。 */
export const PROVIDER_PRESETS: readonly ProviderPricingPreset[] = [
  {
    providerId: 'deepseek',
    currency: 'USD',
    unit: 'per_1m_tokens',
    billingModel: 'metered',
    pricingUrl: PRICING_URL.deepseek,
    asOf: DATA_AS_OF,
    offPeak: DEEPSEEK_OFF_PEAK,
    models: [
      {
        slug: 'deepseek-flash',
        // 别名仅作身份回落，不代表模型在售。
        aliases: ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp', 'deepseek-chat', 'deepseek-reasoner'],
        confidence: 'high',
        sourceUrl: PRICING_URL.deepseek,
      },
      {
        slug: 'deepseek-v4-pro',
        confidence: 'high',
        sourceUrl: PRICING_URL.deepseek,
        flags: ['supply-through-2026-09-14-per-notice'],
      },
    ],
  },
  {
    providerId: 'opencode-go',
    currency: 'USD',
    unit: 'per_1m_tokens',
    billingModel: 'subscription_quota',
    pricingUrl: PRICING_URL['opencode-go'],
    asOf: DATA_AS_OF,
    // DeepSeek 系两行复用 deepseek 官方窗口；其余行 offPeak:null。
    offPeak: DEEPSEEK_OFF_PEAK,
    models: [
      {
        slug: 'deepseek-v4.1-flash',
        confidence: 'high',
        sourceUrl: PRICING_URL['opencode-go'],
        monthlyLimitUSD: 15,
      },
      {
        slug: 'deepseek-v4-pro',
        confidence: 'high',
        sourceUrl: PRICING_URL['opencode-go'],
        // monthlyLimitUSD 未证实 → 省略。
      },
      {
        slug: 'kimi-k2.7-code',
        confidence: 'medium',
        sourceUrl: PRICING_URL['opencode-go'],
        monthlyLimitUSD: 60,
      },
      {
        slug: 'glm-5.3-flash',
        confidence: 'medium',
        sourceUrl: PRICING_URL['opencode-go'],
        monthlyLimitUSD: 60,
      },
    ],
  },
  {
    providerId: 'openrouter',
    currency: 'USD',
    unit: 'per_1m_tokens',
    billingModel: 'pass_through_plus_credit_fee',
    pricingUrl: PRICING_URL.openrouter,
    asOf: DATA_AS_OF,
    offPeak: null,
    models: [
      {
        slug: 'deepseek/deepseek-v4-flash-0731',
        confidence: 'medium',
        sourceUrl: PRICING_URL.openrouter,
        flags: ['page-header-price', 'weighted-avg-0.03439/0.3198'],
      },
    ],
  },
]

/** 预设模型是否匹配给定 slug（slug 精确 或 aliases 命中）。 */
export function presetModelMatches(model: PresetModel, slug: string): boolean {
  return model.slug === slug || (model.aliases?.includes(slug) ?? false)
}
