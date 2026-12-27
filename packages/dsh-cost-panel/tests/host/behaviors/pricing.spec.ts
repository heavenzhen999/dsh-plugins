/**
 * 闲忙判档（`tierAt`）：本模块只剩判档一件事，金额面与 ledger / recorder / pricing-bridge 都不在本包；时间基准全部用 `Date.UTC`，不依赖宿主时区。
 *
 * @module dsh-cost-panel/tests/host/behaviors/pricing
 */
import { describe, expect, it } from 'vitest'
import { PROVIDER_PRESETS } from '../../../src/host/behaviors/pricing-table.ts'
import { tierAt } from '../../../src/host/behaviors/pricing.ts'
import type { IdleBusyConfig } from '../../../src/shared/types/index.ts'

const MON_0900 = Date.parse('2026-09-14T01:00:00Z')
const MON_0859 = MON_0900 - 60_000
const MON_1159 = Date.parse('2026-09-14T03:59:00Z')
const MON_1200 = Date.parse('2026-09-14T04:00:00Z')
const MON_1359 = Date.parse('2026-09-14T05:59:00Z')
const MON_1400 = Date.parse('2026-09-14T06:00:00Z')
const MON_1759 = Date.parse('2026-09-14T09:59:00Z')
const MON_1800 = Date.parse('2026-09-14T10:00:00Z')
const MON_2359 = Date.parse('2026-09-14T15:59:00Z')
const SAT_1200 = Date.parse('2026-09-19T04:00:00Z')
const SUN_1200 = Date.parse('2026-09-20T04:00:00Z')

const AUTO_SHANGHAI: IdleBusyConfig = { mode: 'auto', timezone: 'Asia/Shanghai', windows: [] }

const deepseekPreset = PROVIDER_PRESETS.find((p) => p.providerId === 'deepseek')!
const deepseekOffPeak = deepseekPreset.offPeak

describe('tierAt · auto（用预设公示窗口）', () => {
  it('DeepSeek 官方窗口：周一北京 忙 09:00–12:00 / 14:00–18:00，其余含周末闲', () => {
    const at = (ms: number): string => tierAt(ms, AUTO_SHANGHAI, deepseekOffPeak)
    expect(at(MON_0859)).toBe('offPeak')
    expect(at(MON_0900)).toBe('peak')
    expect(at(MON_1159)).toBe('peak')
    expect(at(MON_1200)).toBe('offPeak')
    expect(at(MON_1359)).toBe('offPeak')
    expect(at(MON_1400)).toBe('peak')
    expect(at(MON_1759)).toBe('peak')
    expect(at(MON_1800)).toBe('offPeak')
    expect(at(MON_2359)).toBe('offPeak')
    expect(at(SAT_1200)).toBe('offPeak')
    expect(at(SUN_1200)).toBe('offPeak')
  })

  it('mode auto 且预设无窗口 → 恒忙时（不伪造折扣）', () => {
    expect(tierAt(MON_1200, AUTO_SHANGHAI, null)).toBe('peak')
  })
})

describe('tierAt · mode 分支与容错', () => {
  it('mode off → 恒 peak（哪怕正处闲时窗口）', () => {
    expect(tierAt(MON_1200, { mode: 'off', timezone: 'Asia/Shanghai', windows: [] }, deepseekOffPeak)).toBe('peak')
  })

  it('mode custom → 用自填窗口 + 自定义时区', () => {
    const config: IdleBusyConfig = {
      mode: 'custom',
      timezone: 'UTC',
      windows: [{ days: [1], from: '01:00', to: '04:00' }],
    }
    expect(tierAt(MON_0900, config, null)).toBe('offPeak')
    expect(tierAt(MON_0859, config, null)).toBe('peak')
  })

  it('跨零点窗口（from > to）→ 双段命中', () => {
    const config: IdleBusyConfig = {
      mode: 'custom',
      timezone: 'Asia/Shanghai',
      windows: [{ days: [1], from: '22:00', to: '23:00' }],
    }
    expect(tierAt(Date.parse('2026-09-14T14:30:00Z'), config, null)).toBe('offPeak') // 北京 22:30
    expect(tierAt(Date.parse('2026-09-14T12:00:00Z'), config, null)).toBe('peak') // 北京 20:00
  })

  it('非法时区 → 回退 Asia/Shanghai 且不抛错', () => {
    const config: IdleBusyConfig = {
      mode: 'custom',
      timezone: 'Not/AZone',
      windows: [{ days: [1], from: '09:00', to: '12:00' }],
    }
    expect(() => tierAt(MON_0900, config, null)).not.toThrow()
    expect(tierAt(MON_0900, config, null)).toBe('offPeak') // 北京 09:00
  })

  it('非法窗口串（`HH:mm` 不合法 / days 缺失）→ 不命中，不抛错', () => {
    const bad: IdleBusyConfig = {
      mode: 'custom',
      timezone: 'Asia/Shanghai',
      windows: [
        { days: [1], from: '9:0', to: '12:00' },
        { days: [] as unknown as number[], from: '09:00', to: '12:00' },
        { days: [1], from: '25:00', to: '26:00' },
      ],
    }
    expect(tierAt(MON_0900, bad, null)).toBe('peak')
  })

  it('`atMs` 非有限 → peak', () => {
    expect(tierAt(Number.NaN, AUTO_SHANGHAI, deepseekOffPeak)).toBe('peak')
  })

  it('`idleBusy` 缺省（undefined）→ 回落默认配置，不崩', () => {
    expect(() => tierAt(MON_1200, undefined as unknown as IdleBusyConfig, deepseekOffPeak)).not.toThrow()
  })
})
