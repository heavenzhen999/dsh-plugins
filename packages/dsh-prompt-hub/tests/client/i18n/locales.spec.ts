import { describe, expect, it } from 'vitest'
import { ERROR_KEY_BY_CODE, KEY, en, zh, type PromptHubKey } from '../../../src/client/i18n/index.ts'
import { PROMPT_HUB_STATUS_BY_CODE } from '../../../src/shared/protocol.ts'

/** CJK 字符（含 CJK 标点与全角形式）：en 值一律不得出现。 */
const CJK_PATTERN = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/

function extractPlaceholders(s: string): Set<string> {
  return new Set([...s.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!))
}

/** 本票约定的分区前缀（键值第一段）；新增分区必须先在此处显式登记。 */
const SECTION_PREFIXES = ['panel', 'form', 'clip', 'settings', 'error', 'empty'] as const

const keyValues = Object.values(KEY) as readonly PromptHubKey[]
const zhKeys = Object.keys(zh).sort()
const enKeys = Object.keys(en).sort()

describe('locales · 键集与 KEY 对齐', () => {
  it('zh 与 en 键集双向相等（两侧差集都为空）', () => {
    const onlyInZh = zhKeys.filter((key) => !enKeys.includes(key))
    const onlyInEn = enKeys.filter((key) => !zhKeys.includes(key))
    expect(onlyInZh, `en 缺这些键：${onlyInZh.join(', ')}`).toEqual([])
    expect(onlyInEn, `zh 缺这些键：${onlyInEn.join(', ')}`).toEqual([])
  })

  it('KEY 的每个取值在 zh 里都有键', () => {
    const missing = keyValues.filter((key) => !zhKeys.includes(key))
    expect(missing, `zh 缺 KEY 取值的键：${missing.join(', ')}`).toEqual([])
  })

  it('KEY 的每个取值在 en 里都有键', () => {
    const missing = keyValues.filter((key) => !enKeys.includes(key))
    expect(missing, `en 缺 KEY 取值的键：${missing.join(', ')}`).toEqual([])
  })

  it('KEY 的取值不重复', () => {
    expect(new Set(keyValues).size).toBe(keyValues.length)
  })

  it('KEY 的取值与 zh 键集完全一致（无悬空取值、无未登记键）', () => {
    expect([...keyValues].sort()).toEqual(zhKeys)
  })
})

describe('locales · 分区', () => {
  it('分区前缀集合固定', () => {
    const prefixes = new Set(keyValues.map((key) => key.split('.')[0]!))
    expect([...prefixes].sort()).toEqual([...SECTION_PREFIXES].sort())
  })

  for (const prefix of SECTION_PREFIXES) {
    it(`${prefix} 分区非空`, () => {
      const count = keyValues.filter((key) => key.startsWith(`${prefix}.`)).length
      expect(count).toBeGreaterThan(0)
    })
  }
})

describe('locales · 真翻译', () => {
  for (const key of zhKeys as PromptHubKey[]) {
    it(`en[${key}] 与 zh[${key}] 不同值`, () => {
      expect(en, `en 缺 ${key}`).toHaveProperty(key)
      expect(en[key], `en[${key}] 仍是中文原文`).not.toBe(zh[key])
    })

    it(`en[${key}] 不含 CJK`, () => {
      expect(en, `en 缺 ${key}`).toHaveProperty(key)
      expect(en[key], `en[${key}] 含 CJK 字符`).not.toMatch(CJK_PATTERN)
    })
  }
})

describe('locales · 占位符', () => {
  for (const key of zhKeys as PromptHubKey[]) {
    it(`${key} 的占位符集合两侧一致`, () => {
      expect(en, `en 缺 ${key}`).toHaveProperty(key)
      expect([...extractPlaceholders(en[key])].sort()).toEqual([...extractPlaceholders(zh[key])].sort())
    })
  }
})

describe('locales · 非空', () => {
  for (const key of zhKeys as PromptHubKey[]) {
    it(`${key} 两侧均非空`, () => {
      expect(zh, `zh 缺 ${key}`).toHaveProperty(key)
      expect(en, `en 缺 ${key}`).toHaveProperty(key)
      expect(zh[key].trim().length).toBeGreaterThan(0)
      expect(en[key].trim().length).toBeGreaterThan(0)
    })
  }
})

describe('locales · 两项配置文案', () => {
  const configKeys: PromptHubKey[] = [
    KEY.settingsDescription,
    KEY.settingsRowPromptButton,
    KEY.settingsHintPromptButton,
    KEY.settingsClipButtonRow,
    KEY.settingsClipButtonHint,
    KEY.settingsResetDefault,
  ]

  it('两配置项文案键在 zh / en 均已登记且前缀属 settings 分区', () => {
    for (const key of configKeys) {
      expect(key.startsWith('settings.')).toBe(true)
      expect(zh).toHaveProperty(key)
      expect(en).toHaveProperty(key)
    }
  })

  it('已删除的锚点方向字典键在 KEY / zh / en 中不再残留', () => {
    const allNames = [...keyValues, ...zhKeys, ...enKeys]
    expect(allNames.filter((name) => /clipanchor/i.test(name))).toEqual([])
  })

  it('设置页总说明不再提锚点方向', () => {
    expect(zh[KEY.settingsDescription]).not.toContain('锚点')
    expect(en[KEY.settingsDescription]).not.toMatch(/anchor/i)
  })

  it('剪藏入口说明点明网页端为宿主引用胶囊内的动作', () => {
    expect(zh[KEY.settingsClipButtonHint]).toContain('引用')
    expect(zh[KEY.settingsClipButtonHint]).toContain('胶囊')
    expect(en[KEY.settingsClipButtonHint]).toMatch(/quote/i)
    expect(en[KEY.settingsClipButtonHint]).toMatch(/pill/i)
  })
})

describe('locales · 错误码咬合', () => {
  it('错误码全集与文案映射的键集一致', () => {
    expect(Object.keys(ERROR_KEY_BY_CODE).sort()).toEqual(Object.keys(PROMPT_HUB_STATUS_BY_CODE).sort())
  })

  it('每个错误码映射到 zh / en 都存在的键', () => {
    for (const key of Object.values(ERROR_KEY_BY_CODE)) {
      expect(zhKeys, `zh 缺 ${key}`).toContain(key)
      expect(enKeys, `en 缺 ${key}`).toContain(key)
    }
  })

  it('映射到的键不重复（一个错误码一条文案）', () => {
    const values = Object.values(ERROR_KEY_BY_CODE)
    expect(new Set(values).size).toBe(values.length)
  })
})
