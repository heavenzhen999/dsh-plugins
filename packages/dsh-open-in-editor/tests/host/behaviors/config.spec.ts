/**
 * packages/dsh-open-in-editor/tests/host/behaviors/config.spec.ts — `dsh-open-in-editor` host 侧 Config schema 契约（dsh 0.1.7 范式）。
 */
import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { Config } from '../../../src/host/behaviors/config.ts'

interface ResolvedFace {
  showMenuItems: { get(): boolean }
  showWorkspaceMenu: { get(): boolean }
}

const parse = (raw: unknown): ResolvedFace => (Config as unknown as (value: unknown) => ResolvedFace)(raw)

const dict = (): Record<string, { meta?: { volatile?: boolean; default?: unknown } }> =>
  (Config as unknown as { dict: Record<string, { meta?: { volatile?: boolean; default?: unknown } }> }).dict

/** 两键顺序即设置卡渲染顺序。 */
const KEYS = ['showMenuItems', 'showWorkspaceMenu'] as const

describe('Config schema（两键，全部 volatile）', () => {
  it('根 dict 恰 2 个键（第三配置项 showWorkspaceEditorRows 已删除）', () => {
    expect(Object.keys(dict())).toEqual([...KEYS])
    expect(Object.hasOwn(dict(), 'showWorkspaceEditorRows')).toBe(false)
  })

  it('两键都带 volatile 标记（漏标 → 不进设置表单 → 设置页空表单）', () => {
    for (const key of KEYS) expect(dict()[key]?.meta?.volatile).toBe(true)
  })

  it('两键 schema default 全为 true（未改动时开关处于开启态）', () => {
    for (const key of KEYS) expect(dict()[key]?.meta?.default).toBe(true)
  })

  it('默认值真源 CONFIG_DEFAULTS 恰两键且全 true', () => {
    expect(CONFIG_DEFAULTS).toEqual({
      showMenuItems: true,
      showWorkspaceMenu: true,
    })
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual([...KEYS])
  })
})

describe('Config 取值面（volatile 字段输出 Volatile 引用，读值经 .get()）', () => {
  it('缺省输入 → 两键全为 true', () => {
    const resolved = parse({})
    expect(resolved.showMenuItems.get()).toBe(true)
    expect(resolved.showWorkspaceMenu.get()).toBe(true)
  })

  it('round-trip：显式 false 被保留（不被默认值覆盖）', () => {
    expect(parse({ showMenuItems: false }).showMenuItems.get()).toBe(false)
    expect(parse({ showWorkspaceMenu: false }).showWorkspaceMenu.get()).toBe(false)
  })

  it('未知旧键残留时加载不抛错，其余键照常生效（schemastery 非 strict 解析）', () => {
    const legacy = {
      customCommands: [{ name: 'Qoder', command: 'qoder', args: ['--new-window', '{path}'] }],
      workspaceMenuItems: ['app:vscode', 'cmd:build'],
    }
    expect(() => parse(legacy)).not.toThrow()

    const legacyPlus = parse({ ...legacy, showWorkspaceMenu: false })
    expect(legacyPlus.showMenuItems.get()).toBe(true)
    expect(legacyPlus.showWorkspaceMenu.get()).toBe(false)

    const onlyLegacy = parse(legacy)
    expect(onlyLegacy.showMenuItems.get()).toBe(true)
    expect(onlyLegacy.showWorkspaceMenu.get()).toBe(true)
  })

  it('旧第三配置项 showWorkspaceEditorRows 残留由非严格解析忽略：不抛错且不进入 schema / Volatile 面', () => {
    expect(() => parse({ showWorkspaceEditorRows: false })).not.toThrow()
    const resolved = parse({ showWorkspaceEditorRows: false, showWorkspaceMenu: false })
    expect(resolved.showMenuItems.get()).toBe(true)
    expect(resolved.showWorkspaceMenu.get()).toBe(false)
    expect(Object.hasOwn(dict(), 'showWorkspaceEditorRows')).toBe(false)
    const residual = (resolved as unknown as Record<string, unknown>).showWorkspaceEditorRows
    expect(residual).not.toHaveProperty('get')
  })

  it('拒绝非法值 `showMenuItems: "yes"`（设置区是写入校验面，必须拒）', () => {
    expect(() => parse({ showMenuItems: 'yes' })).toThrow()
  })
})
