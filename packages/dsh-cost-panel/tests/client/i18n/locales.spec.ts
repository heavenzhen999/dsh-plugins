/**
 * L1–L4 locale 键集与真翻译断言：zh / en 键集一致、en 非空且不等于 zh（白名单除外）、占位符集合一致、值 trim 后非空。
 *
 * @module dsh-cost-panel/tests/client/i18n/locales
 */
import { describe, expect, it } from 'vitest'
import { zh, en, type CostPanelKey } from '../../../src/client/i18n/index.ts'

/**
 * L2 白名单：这些键的 en 值被允许与 zh 相同（纯符号 / 占位 / 单位）；必须显式列举，不得用「包含中文即跳过」等松散判定。
 */
const L2_ALLOWLIST: readonly CostPanelKey[] = [
  'unitCredits',
  'chipCurrencyCNY', // '¥' vs '¥' — currency symbol
  'chipCurrencyUSD', // '$' vs '$' — currency symbol
  'panelUnavailable', // '—' vs '—' — em-dash placeholder
  'settingsProvidersTitle', // 'Provider' vs 'Provider' — product name
  'cardWindowRolling', // '5h' vs '5h' — window shorthand
]
/**
 * CJK 判定（含 CJK 标点 / 全角形式）：白名单只允许「与 zh 同值」，任何 en 值（含白名单键）都不应出现 CJK；em-dash 与省略号属通用标点，不在此列。
 */
const CJK_PATTERN = /[\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/

function extractPlaceholders(s: string): Set<string> {
  const matches = s.matchAll(/\{(\w+)\}/g)
  return new Set([...matches].map((m) => m[1]!))
}

const zhKeys = Object.keys(zh).sort() as CostPanelKey[]
const enKeys = Object.keys(en).sort() as CostPanelKey[]

describe('locales · L1 键集一致', () => {
  it('zh/en 键集完全相同', () => {
    expect(zhKeys).toEqual(enKeys)
  })

  it('键集不为空', () => {
    expect(zhKeys.length).toBeGreaterThan(20)
  })
})

describe('locales · L2 真翻译', () => {
  for (const key of zhKeys) {
    if (L2_ALLOWLIST.includes(key)) continue
    it(`en[${key}] !== zh[${key}]`, () => {
      expect(en[key], `en[${key}] 与 zh 值相同（需为真翻译）`).not.toBe(zh[key])
    })
  }

  it('白名单条目确实与 zh 同值（防白名单误列）', () => {
    for (const key of L2_ALLOWLIST) {
      expect(en[key]).toBe(zh[key])
    }
  })

  it('全部 en 值（含白名单）均不含 CJK', () => {
    for (const key of zhKeys) {
      expect(en[key], `en[${key}] 含 CJK 字符`).not.toMatch(CJK_PATTERN)
    }
  })
})

describe('locales · L3 占位符一致', () => {
  for (const key of zhKeys) {
    const zhVal = zh[key]
    const enVal = en[key]
    const zhPH = extractPlaceholders(zhVal)
    const enPH = extractPlaceholders(enVal)
    it(`${key}: 占位符集合一致`, () => {
      expect([...enPH].sort()).toEqual([...zhPH].sort())
    })
  }
})

describe('locales · L4 无空值', () => {
  for (const key of zhKeys) {
    it(`zh[${key}] 非空`, () => {
      expect(zh[key].trim().length).toBeGreaterThan(0)
    })
    it(`en[${key}] 非空`, () => {
      expect(en[key].trim().length).toBeGreaterThan(0)
    })
  }
})

describe('locales · CostPanelKey 覆盖', () => {
  it('CostPanelKey 覆盖所有 zh 键', () => {
    const keyArray: CostPanelKey[] = Object.keys(zh) as CostPanelKey[]
    expect(keyArray.sort()).toEqual(zhKeys)
  })
})
