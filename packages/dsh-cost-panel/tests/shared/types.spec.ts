/**
 * 共享类型面的通道身份与类别常量（任务 1.1）。
 *
 * 钉两件事：品牌显示名与类别常量的取值。
 */

import { describe, expect, it } from 'vitest'
import { PANEL_PROVIDERS, PROVIDER_KINDS, PROVIDER_LABELS } from '../../src/shared/constants.ts'
import type { ProviderKind } from '../../src/shared/types/index.ts'

const LEGAL_KINDS: readonly ProviderKind[] = ['money', 'percent', 'unsupported']

describe('PROVIDER_LABELS · 品牌显示名', () => {
  it('两家品牌名照原文登记（不翻译）', () => {
    expect(PROVIDER_LABELS['command-code']).toBe('Command Code')
    expect(PROVIDER_LABELS['open-design']).toBe('Open Design')
  })

  it('既有三家显示名不变', () => {
    expect(PROVIDER_LABELS.deepseek).toBe('DeepSeek')
    expect(PROVIDER_LABELS['opencode-go']).toBe('OpenCode Go')
    expect(PROVIDER_LABELS.openrouter).toBe('OpenRouter')
  })

  it('每个成员都有显示名，且无多余键', () => {
    expect(Object.keys(PROVIDER_LABELS).sort()).toEqual([...PANEL_PROVIDERS].sort())
  })
})

describe('PROVIDER_KINDS · 通道类别常量', () => {
  it('两家取「按订阅窗口计」', () => {
    expect(PROVIDER_KINDS['command-code']).toBe('percent')
    expect(PROVIDER_KINDS['open-design']).toBe('percent')
  })

  it('既有三家类别不变：按金额计 / 按订阅窗口计 / 按金额计', () => {
    expect(PROVIDER_KINDS.deepseek).toBe('money')
    expect(PROVIDER_KINDS['opencode-go']).toBe('percent')
    expect(PROVIDER_KINDS.openrouter).toBe('money')
  })

  it('每个成员恰有一类，且取值只在三类之内', () => {
    expect(Object.keys(PROVIDER_KINDS).sort()).toEqual([...PANEL_PROVIDERS].sort())
    for (const id of PANEL_PROVIDERS) {
      expect(LEGAL_KINDS).toContain(PROVIDER_KINDS[id])
    }
  })

  it('三类均可表达（含「不支持」）', () => {
    expect(new Set(Object.values(PROVIDER_KINDS))).toContain('money')
    expect(new Set(Object.values(PROVIDER_KINDS))).toContain('percent')
    expect(LEGAL_KINDS).toContain('unsupported')
  })
})
