import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'

describe('FIELDS · 字段声明', () => {
  it('表长一项，形态为布尔', () => {
    expect(FIELDS).toHaveLength(1)
    expect(FIELDS[0]?.kind).toBe('boolean')
  })

  it('字段名与包内配置键逐字一致', () => {
    expect(FIELDS[0]?.field).toBe('promptButtonEnabled')
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual(['promptButtonEnabled'])
  })

  it('默认值表为 { promptButtonEnabled: true } 且与 CONFIG_DEFAULTS 相等', () => {
    const defaults: Record<string, unknown> = {}
    for (const spec of FIELDS) {
      if (spec.field !== undefined && 'defaultValue' in spec) defaults[spec.field] = spec.defaultValue
    }
    expect(defaults).toEqual({ promptButtonEnabled: true })
    expect(defaults).toEqual(CONFIG_DEFAULTS)
  })

  it('取词键都登记在 KEY 里（否则渲染期取不到词）', () => {
    const spec = FIELDS[0]
    if (spec === undefined) throw new Error('字段表为空')
    const keyValues = new Set<string>(Object.values(KEY))
    expect(keyValues.has(spec.labelKey)).toBe(true)
    expect(spec.hintKey === undefined ? false : keyValues.has(spec.hintKey)).toBe(true)
  })
})
