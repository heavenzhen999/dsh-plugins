/**
 * 计费端点规则（`billingBaseOf`）：五套方案逐条分派，缺失分支一律 `null` 不抛错、不跨厂商回落。
 *
 * @module dsh-cost-panel/tests/host/behaviors/billing-base
 */
import { describe, expect, it, vi } from 'vitest'
import type { AmrProfile } from '../../../src/host/behaviors/amr-config.ts'
import { billingBaseOf } from '../../../src/host/behaviors/billing-base.ts'

const CHANNEL = 'https://channel.test/v1'
const AMR_BILLING = 'https://amr.test/alpha/billing'
function profile(apiUrl: string): AmrProfile {
  return { apiUrl, controlKey: 'ck-test' }
}

function stubReader(value: AmrProfile | null): { reader: () => AmrProfile | null; calls: () => number } {
  const spy = vi.fn(() => value)
  return { reader: spy, calls: () => spy.mock.calls.length }
}

describe('billingBaseOf 逐方案分派', () => {
  it('deepseek / opencode-go：同域方案原样用通道地址', () => {
    for (const scheme of ['deepseek', 'opencode-go'] as const) {
      const { reader } = stubReader(profile(AMR_BILLING))
      expect(billingBaseOf(scheme, CHANNEL, reader)).toBe(CHANNEL)
    }
  })

  it('command-code：忽略通道地址，用固定计费根', () => {
    const { reader } = stubReader(null)
    expect(billingBaseOf('command-code', CHANNEL, reader)).toBe('https://api.commandcode.ai/alpha/billing')
    expect(billingBaseOf('command-code', null, reader)).toBe('https://api.commandcode.ai/alpha/billing')
  })

  it('open-design：取本地账户档案的计费地址', () => {
    const { reader } = stubReader(profile(AMR_BILLING))
    expect(billingBaseOf('open-design', CHANNEL, reader)).toBe(AMR_BILLING)
    expect(billingBaseOf('open-design', null, reader)).toBe(AMR_BILLING)
  })

  it('openrouter：有通道地址时用通道地址', () => {
    const { reader } = stubReader(null)
    expect(billingBaseOf('openrouter', CHANNEL, reader)).toBe(CHANNEL)
  })

  it('openrouter：缺通道地址时回落官方默认', () => {
    const { reader } = stubReader(null)
    expect(billingBaseOf('openrouter', null, reader)).toBe('https://openrouter.ai/api/v1')
  })
})

describe('billingBaseOf 缺失分支返回 null', () => {
  it('deepseek / opencode-go 无通道地址 → null', () => {
    for (const scheme of ['deepseek', 'opencode-go'] as const) {
      const { reader } = stubReader(profile(AMR_BILLING))
      expect(billingBaseOf(scheme, null, reader)).toBeNull()
    }
  })

  it('open-design 无 AMR 档案 → null 且读取器被调用一次', () => {
    const { reader, calls } = stubReader(null)
    expect(billingBaseOf('open-design', CHANNEL, reader)).toBeNull()
    expect(calls()).toBe(1)
  })
})

describe('billingBaseOf 不变量', () => {
  it('返回值不带尾斜杠（通道地址与 AMR 档案均归一）', () => {
    const channelReader = stubReader(null)
    expect(billingBaseOf('deepseek', `${CHANNEL}/`, channelReader.reader)).toBe(CHANNEL)

    const amrReader = stubReader(profile(`${AMR_BILLING}//`))
    expect(billingBaseOf('open-design', null, amrReader.reader)).toBe(AMR_BILLING)
  })

  it('不返回空白串（空白通道地址按缺失处理）', () => {
    const { reader } = stubReader(profile('   '))
    expect(billingBaseOf('deepseek', '   ', reader)).toBeNull()
    expect(billingBaseOf('opencode-go', '\t', reader)).toBeNull()
    expect(billingBaseOf('openrouter', '  ', reader)).toBe('https://openrouter.ai/api/v1')
    expect(billingBaseOf('open-design', null, reader)).toBeNull()
  })

  it('不跨厂商回落：无自身地址的方案不借用别家地址', () => {
    const { reader } = stubReader(null)
    expect(billingBaseOf('open-design', CHANNEL, reader)).toBeNull()
    expect(billingBaseOf('command-code', null, reader)).toBe('https://api.commandcode.ai/alpha/billing')
  })
})
