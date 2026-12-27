/**
 * packages/dsh-git-worktree/tests/client/components/settings/worktree-fields.spec.ts — 包内字段表。
 *
 * @module dsh-git-worktree/tests/client/components/settings/worktree-fields
 */
import { describe, expect, it } from 'vitest'
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { en, KEY, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { WORKTREE_SWITCH_DEFAULTS, WORKTREE_SWITCH_KEYS } from '../../../../src/shared/worktree-switches.ts'

function defaultValuesOfFieldTable(): Record<string, unknown> {
  const entries = FIELDS.map((spec: ConfigFieldSpec) => {
    if (spec.kind === 'readonly' || spec.kind === 'group') {
      throw new Error(`本表不应出现无默认值的形态：${spec.kind}`)
    }
    return [spec.field ?? '', spec.defaultValue] as const
  })
  return Object.fromEntries(entries)
}

function fieldNames(): readonly (string | undefined)[] {
  return FIELDS.map((spec) => spec.field)
}

describe('FIELDS 字段面', () => {
  it('字段数 = 包内开关数 = 5', () => {
    expect(FIELDS).toHaveLength(5)
    expect(FIELDS).toHaveLength(WORKTREE_SWITCH_KEYS.length)
  })

  it('字段名与包内开关键逐字、逐位一致（顺序基准 = WORKTREE_SWITCH_KEYS 声明序）', () => {
    expect(fieldNames()).toEqual([...WORKTREE_SWITCH_KEYS])
    expect(FIELDS[0]?.field).toBe('showSessionBadge')
    expect(FIELDS[1]?.field).toBe('showForkEntries')
    expect(FIELDS[2]?.field).toBe('forkInherit')
    expect(FIELDS[3]?.field).toBe('showArmingPanel')
    expect(FIELDS[4]?.field).toBe('showWorkspaceMenuRow')
  })

  it('字段名无重复，且集合恰等于开关键集合（不多不少）', () => {
    const names = fieldNames()
    expect(new Set(names).size).toBe(names.length)
    expect([...names].sort()).toEqual([...WORKTREE_SWITCH_KEYS].sort())
  })

  it('五字段全为布尔形态', () => {
    expect(FIELDS.map((spec) => spec.kind)).toEqual(['boolean', 'boolean', 'boolean', 'boolean', 'boolean'])
  })

  it('默认值表 = WORKTREE_SWITCH_DEFAULTS，五键全 true（不写第二份字面量）', () => {
    const defaults = defaultValuesOfFieldTable()
    expect(defaults).toEqual(WORKTREE_SWITCH_DEFAULTS)
    expect(defaults).toEqual({
      showSessionBadge: true,
      showForkEntries: true,
      forkInherit: true,
      showArmingPanel: true,
      showWorkspaceMenuRow: true,
    })
    for (const spec of FIELDS) {
      expect(spec.kind === 'boolean' ? spec.defaultValue : undefined, spec.field).toBe(true)
    }
  })
})

describe('FIELDS 与 dirName 的边界', () => {
  it('dirName 不在字段表（路径字符串不是布尔开关）', () => {
    expect(fieldNames()).not.toContain('dirName')
    expect(defaultValuesOfFieldTable()).not.toHaveProperty('dirName')
  })

  it('字段表不含开关表以外的键（dirName 不得借道混入）', () => {
    for (const name of fieldNames()) {
      expect(WORKTREE_SWITCH_KEYS, String(name)).toContain(name)
    }
    expect(FIELDS).toHaveLength(Object.keys(WORKTREE_SWITCH_DEFAULTS).length)
  })
})

describe('FIELDS 规格形状', () => {
  it('只带取词键：五行标签与说明的成品文案都在本包 zh / en 字典里', () => {
    for (const spec of FIELDS) {
      expect(spec.labelKey.length, String(spec.field)).toBeGreaterThan(0)
      expect(Object.hasOwn(zh, spec.labelKey), `zh:${spec.labelKey}`).toBe(true)
      expect(Object.hasOwn(en, spec.labelKey), `en:${spec.labelKey}`).toBe(true)

      const hintKey = spec.hintKey
      expect(hintKey, String(spec.field)).toBeDefined()
      expect(Object.hasOwn(zh, hintKey!), `zh:${hintKey}`).toBe(true)
      expect(Object.hasOwn(en, hintKey!), `en:${hintKey}`).toBe(true)
      expect(zh[hintKey as keyof typeof zh].trim().length, `zh:${hintKey}`).toBeGreaterThan(0)
      expect(en[hintKey as keyof typeof en].trim().length, `en:${hintKey}`).toBeGreaterThan(0)
    }
  })

  it('五行取词键与开关键逐位对应（不串行、不换序）', () => {
    expect(FIELDS.map((spec) => spec.labelKey)).toEqual([
      KEY.showSessionBadgeLabel,
      KEY.showForkEntriesLabel,
      KEY.forkInheritLabel,
      KEY.showArmingPanelLabel,
      KEY.showWorkspaceMenuRowLabel,
    ])
    expect(FIELDS.map((spec) => spec.hintKey)).toEqual([
      KEY.showSessionBadgeDescription,
      KEY.showForkEntriesDescription,
      KEY.forkInheritDescription,
      KEY.showArmingPanelDescription,
      KEY.showWorkspaceMenuRowDescription,
    ])
  })

  it('不声明不可用原因键（本包无联动禁用）', () => {
    for (const spec of FIELDS) {
      expect(Object.hasOwn(spec, 'disabledReasonKey'), String(spec.field)).toBe(false)
    }
  })

  it('forkInherit 字段文案逐字取稿面句（zh）', () => {
    expect(zh[KEY.forkInheritLabel]).toBe('分叉会话继承 worktree')
    expect(zh[KEY.forkInheritDescription]).toBe(
      '在 worktree 内的会话里分叉（含子智能体以外的普通分叉），子会话自动继承父会话的 worktree 归属；关闭后子会话按普通会话处理。',
    )
  })

  it('不声明深路径（五键都是命名空间段内的单段标量）', () => {
    for (const spec of FIELDS) {
      expect(Object.hasOwn(spec, 'path'), String(spec.field)).toBe(false)
    }
  })
})

describe('复位与非法值字典键', () => {
  it('KEY 常量持有 settingsResetDefault / settingsInvalidValue 两个键名（与 M1 先例同名）', () => {
    expect(KEY.settingsResetDefault).toBe('settingsResetDefault')
    expect(KEY.settingsInvalidValue).toBe('settingsInvalidValue')
  })

  it('zh / en 两侧都有这两条词条', () => {
    for (const key of [KEY.settingsResetDefault, KEY.settingsInvalidValue]) {
      expect(Object.hasOwn(zh, key), `zh:${key}`).toBe(true)
      expect(Object.hasOwn(en, key), `en:${key}`).toBe(true)
    }
  })

  it('复位文案 zh 逐字为「恢复默认」，不含「重置」', () => {
    const text = zh[KEY.settingsResetDefault]
    expect(text).toBe('恢复默认')
    expect(text).not.toContain('重置')
  })

  it('本包 zh 字典全文不含「重置」字样（复位口径唯一）', () => {
    for (const [key, value] of Object.entries(zh)) {
      expect(value, `zh.${key}`).not.toContain('重置')
    }
  })

  it('非法值文案两侧均为非空成品文案', () => {
    expect(zh[KEY.settingsInvalidValue].trim().length).toBeGreaterThan(0)
    expect(en[KEY.settingsInvalidValue].trim().length).toBeGreaterThan(0)
    expect(en[KEY.settingsResetDefault].trim().length).toBeGreaterThan(0)
  })
})
