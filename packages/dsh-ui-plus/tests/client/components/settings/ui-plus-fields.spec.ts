/**
 * packages/dsh-ui-plus/tests/client/components/settings/ui-plus-fields.spec.ts — 包内字段表与字典键。
 *
 * @module dsh-ui-plus/tests/client/components/settings/ui-plus-fields
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { en, KEY, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'

function defaultValuesOfFieldTable(): Record<string, unknown> {
  const entries = FIELDS.map((spec: ConfigFieldSpec) => {
    if (spec.kind === 'readonly' || spec.kind === 'group') {
      throw new Error(`本表不应出现无默认值的形态：${spec.kind}`)
    }
    return [spec.field ?? '', spec.defaultValue] as const
  })
  return Object.fromEntries(entries)
}

function specOf(field: string): ConfigFieldSpec | undefined {
  return FIELDS.find((spec) => spec.field === field)
}

const FIELDS_CODE = readFileSync(
  new URL('../../../../src/client/components/settings/fields.ts', import.meta.url),
  'utf8',
)
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '')

describe('FIELDS 字段面', () => {
  it('恰一项：字段名与包内唯一配置键逐字一致', () => {
    expect(FIELDS).toHaveLength(1)
    expect(FIELDS.map((spec) => spec.field)).toEqual(['enabled'])
  })

  it('唯一一行是 boolean 形态，表内没有下拉等其它形态', () => {
    expect(FIELDS.map((spec) => spec.kind)).toEqual(['boolean'])
    expect(FIELDS.some((spec) => 'options' in spec)).toBe(false)
  })

  it('该行沿用包内既有标签键与说明键（不新造文案）', () => {
    expect(FIELDS[0]?.labelKey).toBe(KEY.enabledLabel)
    expect(specOf('enabled')?.hintKey).toBe(KEY.enabledHint)
  })
})

describe('FIELDS 默认值（单一真源 = CONFIG_DEFAULTS）', () => {
  it('默认值表逐字为 { enabled: true }', () => {
    expect(defaultValuesOfFieldTable()).toEqual({ enabled: true })
  })

  it('唯一默认值与 CONFIG_DEFAULTS 相等（不写第二份字面量）', () => {
    expect(defaultValuesOfFieldTable()).toEqual(CONFIG_DEFAULTS)
    const enabled = specOf('enabled')
    expect(enabled?.kind === 'boolean' ? enabled.defaultValue : undefined).toBe(CONFIG_DEFAULTS.enabled)
  })
})

describe('FIELDS 只带取词键', () => {
  it('全部 labelKey / hintKey 在 zh 与 en 两侧都能查到', () => {
    const keys = FIELDS.flatMap((spec) => [spec.labelKey, spec.hintKey ?? '']).filter((key) => key !== '')
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) {
      expect(Object.hasOwn(zh, key), `zh.${key} 应存在`).toBe(true)
      expect(Object.hasOwn(en, key), `en.${key} 应存在`).toBe(true)
    }
  })

  it('源码代码面不含中文文案（成品文案只落字典）', () => {
    expect(FIELDS_CODE).not.toMatch(/[\u4e00-\u9fff]/)
  })

  it('源码面不含已下线的模型徽章键与选项表', () => {
    expect(FIELDS_CODE).not.toMatch(/modelBadge|MODEL_BADGE/)
  })
})

describe('ui-plus 字典存续键（常 / 假两态说明、非法值、复位）', () => {
  it('四键在 KEY 常量里各存在，复位与非法值沿用既有键名', () => {
    expect(KEY.settingsResetDefault).toBe('settingsResetDefault')
    expect(KEY.settingsInvalidValue).toBe('settingsInvalidValue')
    expect(KEY.enabledHint).toBe('settings.enabled.hint')
    expect(KEY.enabledOffHint).toBe('settings.enabled.offHint')
  })

  it('四键在 zh / en 两侧各存在', () => {
    for (const key of [KEY.enabledHint, KEY.enabledOffHint, KEY.settingsInvalidValue, KEY.settingsResetDefault]) {
      expect(Object.hasOwn(zh, key), `zh.${key} 应存在`).toBe(true)
      expect(Object.hasOwn(en, key), `en.${key} 应存在`).toBe(true)
    }
  })

  it('复位文案逐字为宿主的「恢复默认」', () => {
    expect(zh[KEY.settingsResetDefault]).toBe('恢复默认')
    expect(en[KEY.settingsResetDefault]).toBe('Restore default')
  })

  it('非法值文案中英两套非空', () => {
    expect(zh[KEY.settingsInvalidValue]).toBe('取值不合法')
    expect(en[KEY.settingsInvalidValue].length).toBeGreaterThan(0)
  })

  it('假态说明含「工具未注册给模型」语义与「打开并保存」恢复动作', () => {
    expect(zh[KEY.enabledOffHint]).toContain('未注册给模型')
    expect(zh[KEY.enabledOffHint]).toContain('打开并保存')
    expect(en[KEY.enabledOffHint]).toMatch(/not registered/i)
    expect(en[KEY.enabledOffHint]).toMatch(/save/i)
  })

  it('常态说明与假态说明是两条不同文案', () => {
    expect(zh[KEY.enabledHint]).not.toBe(zh[KEY.enabledOffHint])
    expect(en[KEY.enabledHint]).not.toBe(en[KEY.enabledOffHint])
    expect(zh[KEY.enabledHint]).not.toContain('未注册给模型')
  })

  it('zh 字典全文不出现「重置」（复位文案口径）', () => {
    expect(Object.values(zh).join('\n')).not.toContain('重置')
  })
})
