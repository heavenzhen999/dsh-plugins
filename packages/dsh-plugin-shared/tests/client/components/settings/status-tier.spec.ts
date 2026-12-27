import { describe, expect, it } from 'vitest'
import type { StateDotState, TagTone } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  DOT_STATE_OF_TIER,
  TAG_TONE_OF_TIER,
  type StatusTier,
} from '../../../../src/client/components/settings/status-tier.ts'

const TIERS: readonly StatusTier[] = ['gray', 'green', 'yellow', 'red']

const TAG_TONES: readonly TagTone[] = ['neutral', 'success', 'warning', 'danger']

const DOT_STATES: readonly StateDotState[] = ['idle', 'done', 'warning', 'error']

describe('状态四档 · 满键集合', () => {
  it('两张表的键集恰等于四档（多一档 / 少一档都红）', () => {
    expect(Object.keys(TAG_TONE_OF_TIER).sort()).toEqual([...TIERS].sort())
    expect(Object.keys(DOT_STATE_OF_TIER).sort()).toEqual([...TIERS].sort())
  })
})

describe('状态四档 · 同档同色', () => {
  it('四档各自落到不同的徽章色调（互不重复）', () => {
    const tones = TIERS.map((tier) => TAG_TONE_OF_TIER[tier])
    expect(new Set(tones).size).toBe(TIERS.length)
    for (const tone of tones) expect(TAG_TONES).toContain(tone)
  })

  it('四档各自落到不同的状态点状态（互不重复）', () => {
    const states = TIERS.map((tier) => DOT_STATE_OF_TIER[tier])
    expect(new Set(states).size).toBe(TIERS.length)
    for (const state of states) expect(DOT_STATES).toContain(state)
  })

  it('灰取中性色与 idle、绿取 success 与 done、黄取 warning、红取 danger 与 error', () => {
    expect(TAG_TONE_OF_TIER.gray).toBe('neutral')
    expect(TAG_TONE_OF_TIER.green).toBe('success')
    expect(TAG_TONE_OF_TIER.yellow).toBe('warning')
    expect(TAG_TONE_OF_TIER.red).toBe('danger')
    expect(DOT_STATE_OF_TIER.gray).toBe('idle')
    expect(DOT_STATE_OF_TIER.green).toBe('done')
    expect(DOT_STATE_OF_TIER.yellow).toBe('warning')
    expect(DOT_STATE_OF_TIER.red).toBe('error')
  })
})
