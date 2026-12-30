import { describe, expect, it } from 'vitest'
import { CLIP_ANCHOR_DIRECTIONS } from '../../../../src/shared/clip-anchor.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'

describe('FIELDS · 字段声明', () => {
  it('表长三项：两布尔 + 一 select，顺序固定', () => {
    expect(FIELDS).toHaveLength(3)
    expect(FIELDS.map((spec) => spec.kind)).toEqual(['boolean', 'boolean', 'select'])
    expect(FIELDS.map((spec) => spec.field)).toEqual([
      'promptButtonEnabled',
      'clipButtonEnabled',
      'clipAnchorDirection',
    ])
  })

  it('字段名与包内配置键逐字一致', () => {
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual(['promptButtonEnabled', 'clipButtonEnabled', 'clipAnchorDirection'])
  })

  it('默认值表为三项且与 CONFIG_DEFAULTS 相等', () => {
    const defaults: Record<string, unknown> = {}
    for (const spec of FIELDS) {
      if (spec.field !== undefined && 'defaultValue' in spec) defaults[spec.field] = spec.defaultValue
    }
    expect(defaults).toEqual({
      promptButtonEnabled: true,
      clipButtonEnabled: true,
      clipAnchorDirection: 'down',
    })
    expect(defaults).toEqual(CONFIG_DEFAULTS)
  })

  it('方向字段选项覆盖四向，默认 down', () => {
    const spec = FIELDS[2]
    if (spec === undefined || spec.kind !== 'select') throw new Error('第三项不是 select 字段')
    expect(spec.options.map((option) => option.value)).toEqual([...CLIP_ANCHOR_DIRECTIONS])
    expect(spec.defaultValue).toBe(CONFIG_DEFAULTS.clipAnchorDirection)
    expect(spec.defaultValue).toBe('down')
  })

  it('取词键都登记在 KEY 里（含四向选项）', () => {
    const keyValues = new Set<string>(Object.values(KEY))
    for (const spec of FIELDS) {
      expect(keyValues.has(spec.labelKey)).toBe(true)
      expect(spec.hintKey === undefined ? false : keyValues.has(spec.hintKey)).toBe(true)
      if (spec.kind === 'select') {
        for (const option of spec.options) expect(keyValues.has(option.labelKey)).toBe(true)
      }
    }
  })
})
