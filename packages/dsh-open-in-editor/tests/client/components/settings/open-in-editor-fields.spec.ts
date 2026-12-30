/**
 * packages/dsh-open-in-editor/tests/client/components/settings/open-in-editor-fields.spec.ts — 包内字段表。
 *
 * @module dsh-open-in-editor/tests/client/components/settings/open-in-editor-fields
 */
import { describe, expect, it } from 'vitest'
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { en, KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  BOOLEAN_FIELDS,
  EDITOR_PREFERENCES_DRAFT_FIELD,
  EDITOR_PREFERENCES_KEY,
  FIELDS,
} from '../../../../src/client/components/settings/fields.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'

/** 屏 SC-06 的三项字段顺序：会话菜单打开入口 → 工作区菜单打开入口 → 复制目录行。 */
const SC_06_ORDER = ['showMenuItems', 'showWorkspaceMenu', 'showCopyDirectory'] as const

function defaultValuesOfFieldTable(): Record<string, unknown> {
  const entries = BOOLEAN_FIELDS.map((spec: ConfigFieldSpec) => {
    if (spec.kind === 'readonly' || spec.kind === 'group') {
      throw new Error(`本表不应出现无默认值的形态：${spec.kind}`)
    }
    return [spec.field ?? '', spec.defaultValue] as const
  })
  return Object.fromEntries(entries)
}

describe('BOOLEAN_FIELDS 字段面（三项布尔配置）', () => {
  it('三项布尔字段，覆盖配置值面的布尔键', () => {
    expect(BOOLEAN_FIELDS).toHaveLength(3)
    expect(BOOLEAN_FIELDS).toHaveLength(
      Object.keys(CONFIG_DEFAULTS).filter((key) => key !== EDITOR_PREFERENCES_KEY).length,
    )
  })

  it('字段名等于包内配置键的布尔子集（顺序取自包内配置值面）', () => {
    const booleanConfigKeys = Object.keys(CONFIG_DEFAULTS).filter((key) => key !== EDITOR_PREFERENCES_KEY)
    expect(BOOLEAN_FIELDS.map((spec) => spec.field)).toEqual(booleanConfigKeys)
    expect(BOOLEAN_FIELDS.map((spec) => spec.field)).not.toContain(EDITOR_PREFERENCES_KEY)
  })

  it('键序逐位等于屏 SC-06 的字段顺序', () => {
    expect(BOOLEAN_FIELDS.map((spec) => spec.field)).toEqual([...SC_06_ORDER])
  })

  it('三项全是布尔形态', () => {
    expect(BOOLEAN_FIELDS.map((spec) => spec.kind)).toEqual(['boolean', 'boolean', 'boolean'])
  })

  it('默认值表三键全 true，且与 CONFIG_DEFAULTS 同源（不另立常量）', () => {
    expect(defaultValuesOfFieldTable()).toEqual({
      showMenuItems: true,
      showWorkspaceMenu: true,
      showCopyDirectory: true,
    })
    expect(defaultValuesOfFieldTable()).toEqual({
      showMenuItems: CONFIG_DEFAULTS.showMenuItems,
      showWorkspaceMenu: CONFIG_DEFAULTS.showWorkspaceMenu,
      showCopyDirectory: CONFIG_DEFAULTS.showCopyDirectory,
    })
    for (const spec of BOOLEAN_FIELDS) {
      expect(spec.kind, spec.field).toBe('boolean')
      if (spec.kind === 'boolean') {
        expect(spec.defaultValue, spec.field).toBe(CONFIG_DEFAULTS[spec.field as keyof typeof CONFIG_DEFAULTS])
      }
    }
  })
})

describe('BOOLEAN_FIELDS 规格形状', () => {
  it('只带取词键：标签与说明的成品文案都在本包 zh / en 字典里', () => {
    const keyValues: readonly string[] = Object.values(KEY)
    for (const spec of BOOLEAN_FIELDS) {
      expect(keyValues, `labelKey 不是 KEY 常量取值: ${spec.labelKey}`).toContain(spec.labelKey)
      expect(Object.hasOwn(zh, spec.labelKey), `zh:${spec.labelKey}`).toBe(true)
      expect(Object.hasOwn(en, spec.labelKey), `en:${spec.labelKey}`).toBe(true)
      expect(zh[spec.labelKey as keyof typeof zh].length, spec.labelKey).toBeGreaterThan(0)
      expect(en[spec.labelKey as keyof typeof en].length, spec.labelKey).toBeGreaterThan(0)

      const hintKey = spec.hintKey
      expect(hintKey, spec.field).toBeDefined()
      expect(keyValues, `hintKey 不是 KEY 常量取值: ${hintKey}`).toContain(hintKey)
      expect(Object.hasOwn(zh, hintKey!), `zh:${hintKey}`).toBe(true)
      expect(Object.hasOwn(en, hintKey!), `en:${hintKey}`).toBe(true)
      expect(zh[hintKey! as keyof typeof zh].length, hintKey).toBeGreaterThan(0)
      expect(en[hintKey! as keyof typeof en].length, hintKey).toBeGreaterThan(0)
    }
  })

  it('标签/说明复用各字段既有键，不另立重复字段文案', () => {
    expect(BOOLEAN_FIELDS.map((spec) => spec.labelKey)).toEqual([
      KEY.showMenuItemsLabel,
      KEY.showWorkspaceMenuLabel,
      KEY.showCopyDirectoryLabel,
    ])
    expect(BOOLEAN_FIELDS.map((spec) => spec.hintKey)).toEqual([
      KEY.showMenuItemsDescription,
      KEY.showWorkspaceMenuDescription,
      KEY.showCopyDirectoryDescription,
    ])
  })
})

describe('复位 / 非法值字典键与第三配置项文案移除', () => {
  it('KEY 常量持有两条共享文案键名，且互不相同', () => {
    const keys = [KEY.settingsResetDefault, KEY.settingsInvalidValue]
    for (const key of keys) expect(key, '键名不得为空').toBeTruthy()
    expect(new Set(keys).size).toBe(2)
  })

  it('zh / en 两侧都有这两条词条且非空', () => {
    for (const key of [KEY.settingsResetDefault, KEY.settingsInvalidValue]) {
      expect(Object.hasOwn(zh, key), `zh:${key}`).toBe(true)
      expect(Object.hasOwn(en, key), `en:${key}`).toBe(true)
      expect(zh[key as keyof typeof zh].trim().length, `zh:${key}`).toBeGreaterThan(0)
      expect(en[key as keyof typeof en].trim().length, `en:${key}`).toBeGreaterThan(0)
    }
  })

  it('复位文案 zh 逐字为「恢复默认」，全文不含「重置」', () => {
    expect(zh[KEY.settingsResetDefault]).toBe('恢复默认')
  })

  it('第三配置项文案键整体移除：KEY 与 zh / en 均无残留', () => {
    const removedKeys = [
      'settings.showWorkspaceEditorRows.label',
      'settings.showWorkspaceEditorRows.description',
      'settings.showWorkspaceEditorRows.disabledReason',
    ]
    for (const key of removedKeys) {
      expect(Object.values(KEY), `KEY 仍含 ${key}`).not.toContain(key)
      expect(Object.hasOwn(zh, key), `zh 仍含 ${key}`).toBe(false)
      expect(Object.hasOwn(en, key), `en 仍含 ${key}`).toBe(false)
    }
  })
})

describe('表格草稿标记字段与偏好数组键', () => {
  it('注册字段表 = 配置字段表 + 末尾一个标记字段', () => {
    expect(FIELDS.slice(0, BOOLEAN_FIELDS.length)).toEqual(BOOLEAN_FIELDS)
    expect(FIELDS).toHaveLength(BOOLEAN_FIELDS.length + 1)
    expect(FIELDS.at(-1)?.field).toBe(EDITOR_PREFERENCES_DRAFT_FIELD)
  })

  it('标记字段不是配置键，也不进 CONFIG_DEFAULTS', () => {
    expect(Object.keys(CONFIG_DEFAULTS)).not.toContain(EDITOR_PREFERENCES_DRAFT_FIELD)
    expect(EDITOR_PREFERENCES_DRAFT_FIELD.startsWith('__')).toBe(true)
  })

  it('标记字段不是布尔形态，卡面布尔行不会被它污染', () => {
    expect(FIELDS.at(-1)?.kind).not.toBe('boolean')
    expect(BOOLEAN_FIELDS.map((spec) => spec.field)).not.toContain(EDITOR_PREFERENCES_DRAFT_FIELD)
  })

  it('偏好数组配置键不进字段表：它由表格草稿经保存桥写入', () => {
    expect(EDITOR_PREFERENCES_KEY).toBe('editorPreferences')
    expect(Object.keys(CONFIG_DEFAULTS)).toContain(EDITOR_PREFERENCES_KEY)
    expect(BOOLEAN_FIELDS.map((spec) => spec.field)).not.toContain(EDITOR_PREFERENCES_KEY)
    expect(FIELDS.map((spec) => spec.field)).not.toContain(EDITOR_PREFERENCES_KEY)
  })
})
