/**
 * 实例读数的三面投影：设置卡「当前值」列逐列取自己那个窗口、绝对余额列取金额，**任何非 `ok` 的结论都写破折号**（明确排除 `0` / `0%` / 空串，否则「读不到」会被读成「零额度」）；额度条 / 详情投影把 host 的原因 code 翻成字典值。
 *
 * @module dsh-cost-panel/tests/client/components/settings/readout-instance
 */
import { describe, expect, it } from 'vitest'
import type { InstanceQuotaView } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { amountTextOf, readoutCellText, stripReadingOf } from '../../../../src/client/behaviors/instance-quota.ts'
import { readoutText } from '../../../../src/client/components/settings/readout.ts'

const t = (key: string): string => zh[key as keyof typeof zh] ?? key

/** 订阅窗口类读数：三窗口剩余互不相同（按维度错取会红）。 */
const WINDOWS: InstanceQuotaView = {
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  windows: [
    { dimension: 'rolling', remainingPercent: 8 },
    { dimension: 'weekly', remainingPercent: 57 },
    { dimension: 'monthly', remainingPercent: 33 },
  ],
}

const AMOUNT: InstanceQuotaView = { status: 'ok', fetchedAt: 1_700_000_600_000, remaining: 82.4, currency: 'CNY' }

describe('设置卡「当前值」列（9.1）', () => {
  it('订阅窗口类：逐列取自己那个窗口的剩余百分比（上下文不串列）', () => {
    expect(readoutText(t, WINDOWS, 'rolling')).toBe('8%')
    expect(readoutText(t, WINDOWS, 'weekly')).toBe('57%')
    expect(readoutText(t, WINDOWS, 'monthly')).toBe('33%')
    expect(
      readoutCellText(
        t,
        { status: 'ok', fetchedAt: 1, windows: [{ dimension: 'rolling', remainingPercent: 8 }] },
        'weekly',
      ),
    ).toBe(zh[KEY.panelUnavailable])
  })

  it('绝对余额类：一列金额（币种符号取自字典，两位小数）', () => {
    expect(readoutText(t, AMOUNT, 'balance')).toBe(`${zh[KEY.chipCurrencyCNY]}82.40`)
    expect(readoutCellText(t, { status: 'ok', fetchedAt: 1 }, 'balance')).toBe(zh[KEY.panelUnavailable])
    expect(readoutCellText(t, { status: 'ok', fetchedAt: 1, remaining: 5 }, 'balance')).toBe(zh[KEY.panelUnavailable])
  })

  it('非 ok 的每一档都写破折号：error / loading / disabled / no-credentials', () => {
    const statuses = ['error', 'loading', 'disabled', 'no-credentials'] as const
    for (const status of statuses) {
      const quota: InstanceQuotaView = { status, fetchedAt: 0 }
      const text = readoutText(t, quota, 'rolling')
      expect(text, `status=${status}`).toBe(zh[KEY.panelUnavailable])
      expect(text, `status=${status}`).not.toBe('0')
      expect(text, `status=${status}`).not.toBe('0%')
      expect(text, `status=${status}`).not.toBe('')
    }
    expect(readoutText(t, undefined, 'balance')).toBe(zh[KEY.panelUnavailable])
  })
})

describe('额度条 / 详情的读数投影（9.1）', () => {
  it('原因 code → 字典文案；无可用读法单成一段；损坏（disabled）不带原因也不带数值', () => {
    expect(stripReadingOf(t, { status: 'no-credentials', fetchedAt: 0 })?.reason).toBe(zh[KEY.panelNoCredentials])
    expect(stripReadingOf(t, { status: 'error', fetchedAt: 0 })?.reason).toBe(zh[KEY.panelError])
    // 计费端点取不到（host 降级码 `no-endpoint`）= 无可用读法，不并入「读取失败」（需求 10.5）。
    expect(stripReadingOf(t, { status: 'error', reason: 'no-endpoint', fetchedAt: 0 })?.reason).toBe(
      zh[KEY.panelNoReadout],
    )
    const disabled = stripReadingOf(t, { status: 'disabled', fetchedAt: 0 })
    expect(disabled?.status).toBe('disabled')
    expect(disabled?.reason).toBeUndefined()
    expect(disabled?.windows).toBeUndefined()
    expect(disabled?.amountText).toBeUndefined()
    expect(stripReadingOf(t, undefined)).toBeUndefined()
  })

  it('金额口径拼成字典币种 + 两位小数；窗口口径原样透传（不做二次换算）', () => {
    expect(amountTextOf(t, AMOUNT)).toBe(`${zh[KEY.chipCurrencyCNY]}82.40`)
    expect(amountTextOf(t, { status: 'ok', fetchedAt: 1 })).toBeUndefined()
    const reading = stripReadingOf(t, WINDOWS)
    expect(reading?.windows).toEqual(WINDOWS.windows)
    expect(reading?.fetchedAt).toBe(WINDOWS.fetchedAt)
    expect(reading?.amountText).toBeUndefined()
  })

  it('取数失败但有过成功值：本轮状态优先、`fetchedAt` 仍是上次成功的时刻', () => {
    const reading = stripReadingOf(t, { ...WINDOWS, status: 'error' })
    expect(reading?.status).toBe('error')
    expect(reading?.reason).toBe(zh[KEY.panelError])
    expect(reading?.fetchedAt).toBe(WINDOWS.fetchedAt)
  })
})
