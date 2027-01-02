import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { CLIP_BUTTON_FIELD, FIELDS, PROMPT_BUTTON_FIELD } from '../../../../src/client/components/settings/fields.ts'

describe('FIELDS · 字段声明', () => {
  it('表长两项：两布尔，顺序固定', () => {
    expect(FIELDS).toHaveLength(2)
    expect(FIELDS.map((spec) => spec.kind)).toEqual(['boolean', 'boolean'])
    expect(FIELDS.map((spec) => spec.field)).toEqual(['promptButtonEnabled', 'clipButtonEnabled'])
    expect(FIELDS[0]).toBe(PROMPT_BUTTON_FIELD)
    expect(FIELDS[1]).toBe(CLIP_BUTTON_FIELD)
  })

  it('字段名与包内配置键逐字一致', () => {
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual(['promptButtonEnabled', 'clipButtonEnabled'])
  })

  it('默认值表为两项且与 CONFIG_DEFAULTS 相等', () => {
    const defaults: Record<string, unknown> = {}
    for (const spec of FIELDS) {
      if (spec.field !== undefined && 'defaultValue' in spec) defaults[spec.field] = spec.defaultValue
    }
    expect(defaults).toEqual({ promptButtonEnabled: true, clipButtonEnabled: true })
    expect(defaults).toEqual(CONFIG_DEFAULTS)
  })

  it('表里没有下拉/锚点方向字段', () => {
    expect(FIELDS.some((spec) => spec.kind === 'select')).toBe(false)
    for (const spec of FIELDS) expect(spec.field).not.toContain('clipAnchor')
  })

  it('取词键都登记在 KEY 里', () => {
    const keyValues = new Set<string>(Object.values(KEY))
    for (const spec of FIELDS) {
      expect(keyValues.has(spec.labelKey)).toBe(true)
      expect(spec.hintKey === undefined ? false : keyValues.has(spec.hintKey)).toBe(true)
    }
  })
})
