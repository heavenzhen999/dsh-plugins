/**
 * 预设表数据完整性：`PROVIDER_PRESETS` 只保留「闲时窗口 + 模型身份」，价表是冻结纯数据、不在表内。
 *
 * @module dsh-cost-panel/tests/host/behaviors/pricing-table
 */
import { describe, expect, it } from 'vitest'
import { PROVIDER_PRESETS, presetModelMatches } from '../../../src/host/behaviors/pricing-table.ts'
import { PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import type { PresetModel } from '../../../src/shared/types/index.ts'

const allModels = (): PresetModel[] => PROVIDER_PRESETS.flatMap((preset) => preset.models)

const modelOf = (providerId: string, slug: string): PresetModel =>
  PROVIDER_PRESETS.find((p) => p.providerId === providerId)!.models.find((m) => m.slug === slug)!

describe('PROVIDER_PRESETS · 结构', () => {
  it('价表条目恰为「有 token 价表」的三家，顺序 = PANEL_PROVIDERS 子集顺序', () => {
    expect(PROVIDER_PRESETS.map((p) => p.providerId)).toEqual(['deepseek', 'opencode-go', 'openrouter'])
    expect(PROVIDER_PRESETS).toHaveLength(3)
  })

  it('两家新通道不虚构价表条目（面板五家 − 价表三家 = 两条窗口通道）', () => {
    const presetIds = PROVIDER_PRESETS.map((p) => p.providerId)
    for (const id of ['command-code', 'open-design'] as const) {
      expect(presetIds).not.toContain(id)
    }
    expect(PANEL_PROVIDERS.filter((id) => !presetIds.includes(id))).toEqual(['command-code', 'open-design'])
  })

  it('逐家：USD / per_1m_tokens / pricingUrl 非空 / billingModel', () => {
    const legalBilling = new Set(['subscription_quota', 'pass_through_plus_credit_fee', 'metered'])
    for (const preset of PROVIDER_PRESETS) {
      expect(preset.currency).toBe('USD')
      expect(preset.unit).toBe('per_1m_tokens')
      expect(preset.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(preset.pricingUrl).toMatch(/^https:\/\/.+/)
      expect(preset.pricingUrl.trim()).toBe(preset.pricingUrl)
      expect(legalBilling.has(preset.billingModel ?? '')).toBe(true)
      expect(preset.models.length).toBeGreaterThan(0)
    }
  })

  it('slug 家内唯一（跨家可复用同一 slug，如 deepseek-v4-pro）', () => {
    for (const preset of PROVIDER_PRESETS) {
      const local = preset.models.map((m) => m.slug)
      expect(new Set(local).size).toBe(local.length)
    }
    const shared = allModels().map((m) => m.slug)
    expect(new Set(shared).size).toBeLessThan(shared.length)
    expect(shared.filter((s) => s === 'deepseek-v4-pro')).toHaveLength(2)
  })

  it('confidence 合法；模型身份字段形状正确', () => {
    const legal = new Set(['high', 'medium', 'low'])
    for (const model of allModels()) {
      expect(legal.has(model.confidence)).toBe(true)
      expect(typeof model.slug).toBe('string')
      if (model.aliases !== undefined) expect(Array.isArray(model.aliases)).toBe(true)
      if (model.sourceUrl !== undefined) expect(model.sourceUrl).toMatch(/^https:\/\/.+/)
    }
  })

  it('offPeak 为 null 或含非空 windows/discountRatio（不伪造 0/1.0 折扣）', () => {
    for (const preset of PROVIDER_PRESETS) {
      if (preset.offPeak === null) continue
      expect(preset.offPeak.timezone.length).toBeGreaterThan(0)
      expect(preset.offPeak.windows.length).toBeGreaterThan(0)
      expect(preset.offPeak.discountRatio).toBeGreaterThan(0)
      expect(preset.offPeak.discountRatio).toBeLessThan(1)
      expect(preset.offPeak.sourceTimezone.length).toBeGreaterThan(0)
      expect(preset.offPeak.sourceNote.length).toBeGreaterThan(0)
      for (const window of preset.offPeak.windows) {
        expect(window.days.length).toBeGreaterThan(0)
        expect(window.from).toMatch(/^\d{2}:\d{2}$/)
        expect(window.to).toMatch(/^(\d{2}:\d{2}|24:00)$/)
      }
    }
  })

  it('冻结纯数据：JSON 往返等价（无函数 / 无运行时状态）', () => {
    expect(JSON.parse(JSON.stringify(PROVIDER_PRESETS))).toEqual(PROVIDER_PRESETS)
  })
})

describe('PROVIDER_PRESETS · DeepSeek 官方闲忙窗口（唯一真源）', () => {
  const deepseek = PROVIDER_PRESETS.find((p) => p.providerId === 'deepseek')!

  it('窗口 = 北京 忙 09:00–12:00 / 14:00–18:00（周一至周五），其余含周末闲时', () => {
    expect(deepseek.offPeak).toEqual({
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
    })
  })

  it('不沿用已过期的「谷时 00:30–08:30」口径', () => {
    const windows = JSON.stringify(deepseek.offPeak)
    expect(windows).not.toContain('00:30')
    expect(windows).not.toContain('08:30')
  })

  it('opencode-go 的 DeepSeek 系复用 deepseek 窗口；openrouter offPeak:null', () => {
    const opencode = PROVIDER_PRESETS.find((p) => p.providerId === 'opencode-go')!
    expect(opencode.offPeak).toEqual(deepseek.offPeak)
    expect(PROVIDER_PRESETS.find((p) => p.providerId === 'openrouter')!.offPeak).toBeNull()
  })
})

describe('PROVIDER_PRESETS · 模型身份（判档归因仍需要）', () => {
  it('deepseek-flash 别名 = 4 个退役/回落 slug', () => {
    expect(modelOf('deepseek', 'deepseek-flash').aliases).toEqual([
      'deepseek-v4-flash',
      'deepseek-v4-flash-vision-exp',
      'deepseek-chat',
      'deepseek-reasoner',
    ])
    expect(modelOf('deepseek', 'deepseek-flash').confidence).toBe('high')
  })

  it('deepseek-v4-pro 带供应期 flag', () => {
    expect(modelOf('deepseek', 'deepseek-v4-pro').flags).toContain('supply-through-2026-09-14-per-notice')
  })

  it('opencode-go：订阅额度标注只落在已证实行', () => {
    expect(modelOf('opencode-go', 'deepseek-v4.1-flash').monthlyLimitUSD).toBe(15)
    expect(modelOf('opencode-go', 'deepseek-v4-pro').monthlyLimitUSD).toBeUndefined()
    expect(modelOf('opencode-go', 'kimi-k2.7-code').monthlyLimitUSD).toBe(60)
    expect(modelOf('opencode-go', 'glm-5.3-flash').monthlyLimitUSD).toBe(60)
  })

  it('openrouter 行保留页头价差异标注', () => {
    expect(modelOf('openrouter', 'deepseek/deepseek-v4-flash-0731').flags).toEqual([
      'page-header-price',
      'weighted-avg-0.03439/0.3198',
    ])
  })
})

describe('presetModelMatches', () => {
  it('slug 精确命中 / aliases 命中 / 未命中', () => {
    const flash = modelOf('deepseek', 'deepseek-flash')
    expect(presetModelMatches(flash, 'deepseek-flash')).toBe(true)
    expect(presetModelMatches(flash, 'deepseek-reasoner')).toBe(true)
    expect(presetModelMatches(flash, 'deepseek-v4-pro')).toBe(false)
  })
})
