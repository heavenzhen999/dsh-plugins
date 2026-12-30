/**
 * packages/dsh-open-in-editor/tests/host/behaviors/config.spec.ts — `dsh-open-in-editor` host 侧 Config schema 契约（dsh 0.1.7 范式）。
 */
import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { Config } from '../../../src/host/behaviors/config.ts'

interface EditorPreference {
  id: string
  visible: boolean
}

interface ResolvedFace {
  showMenuItems: { get(): boolean }
  showWorkspaceMenu: { get(): boolean }
  showCopyDirectory: { get(): boolean }
  editorPreferences: { get(): readonly EditorPreference[] }
}

const parse = (raw: unknown): ResolvedFace => (Config as unknown as (value: unknown) => ResolvedFace)(raw)

const dict = (): Record<string, { meta?: { volatile?: boolean; default?: unknown } }> =>
  (Config as unknown as { dict: Record<string, { meta?: { volatile?: boolean; default?: unknown } }> }).dict

/** 四键顺序即设置卡渲染顺序。 */
const KEYS = ['showMenuItems', 'showWorkspaceMenu', 'showCopyDirectory', 'editorPreferences'] as const

/** 三个布尔键：默认开启，关闭即隐藏对应入口。 */
const BOOLEAN_KEYS = ['showMenuItems', 'showWorkspaceMenu', 'showCopyDirectory'] as const

describe('Config schema（四键，全部 volatile）', () => {
  it('根 dict 恰 4 个键，旧配置项 showWorkspaceEditorRows / showCopyPath 不在 schema 内', () => {
    expect(Object.keys(dict())).toEqual([...KEYS])
    expect(Object.hasOwn(dict(), 'showWorkspaceEditorRows')).toBe(false)
    expect(Object.hasOwn(dict(), 'showCopyPath')).toBe(false)
  })

  it('四键都带 volatile 标记（漏标 → 不进设置表单 → 设置页空表单）', () => {
    for (const key of KEYS) expect(dict()[key]?.meta?.volatile).toBe(true)
  })

  it('三个布尔键 schema default 全为 true（未改动时开关处于开启态）', () => {
    for (const key of BOOLEAN_KEYS) expect(dict()[key]?.meta?.default).toBe(true)
  })

  it('editorPreferences schema default 为空数组，且直接取自 CONFIG_DEFAULTS', () => {
    expect(dict().editorPreferences?.meta?.default).toEqual([])
    expect(dict().editorPreferences?.meta?.default).toEqual(CONFIG_DEFAULTS.editorPreferences)
  })

  it('默认值真源 CONFIG_DEFAULTS 恰四键：三个 true + 偏好默认空数组', () => {
    expect(CONFIG_DEFAULTS).toEqual({
      showMenuItems: true,
      showWorkspaceMenu: true,
      showCopyDirectory: true,
      editorPreferences: [],
    })
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual([...KEYS])
  })
})

describe('Config 取值面（volatile 字段输出 Volatile 引用，读值经 .get()）', () => {
  it('缺省输入 → 三键全为 true、偏好为空数组', () => {
    const resolved = parse({})
    expect(resolved.showMenuItems.get()).toBe(true)
    expect(resolved.showWorkspaceMenu.get()).toBe(true)
    expect(resolved.showCopyDirectory.get()).toBe(true)
    expect(resolved.editorPreferences.get()).toEqual([])
  })

  it('round-trip：三个布尔的显式 false 都被保留（不被默认值覆盖）', () => {
    expect(parse({ showMenuItems: false }).showMenuItems.get()).toBe(false)
    expect(parse({ showWorkspaceMenu: false }).showWorkspaceMenu.get()).toBe(false)
    expect(parse({ showCopyDirectory: false }).showCopyDirectory.get()).toBe(false)
  })

  it('round-trip：偏好数组按设置表单写入形状 `{ id, visible }` 原样保留（宿主设置服务接受写入）', () => {
    const written: EditorPreference[] = [
      { id: 'cursor', visible: false },
      { id: 'vscode', visible: true },
    ]
    expect(parse({ editorPreferences: written }).editorPreferences.get()).toEqual(written)
  })

  it('偏好元素字段带默认值：缺 visible 时取 true，缺 id 时取空串', () => {
    expect(parse({ editorPreferences: [{ id: 'cursor' }] }).editorPreferences.get()).toEqual([
      { id: 'cursor', visible: true },
    ])
    expect(parse({ editorPreferences: [{ visible: false }] }).editorPreferences.get()).toEqual([
      { id: '', visible: false },
    ])
  })

  it('拒绝非法偏好元素：非布尔 visible、非字符串 id、非对象元素与整体非数组都拒收', () => {
    expect(() => parse({ editorPreferences: [{ id: 'cursor', visible: 'yes' }] })).toThrow()
    expect(() => parse({ editorPreferences: [{ id: 7, visible: true }] })).toThrow()
    expect(() => parse({ editorPreferences: ['cursor'] })).toThrow()
    expect(() => parse({ editorPreferences: 'cursor' })).toThrow()
  })

  it('未知旧键残留时加载不抛错，其余键照常生效（schemastery 非 strict 解析）', () => {
    const legacy = {
      customCommands: [{ name: 'Qoder', command: 'qoder', args: ['--new-window', '{path}'] }],
      workspaceMenuItems: ['app:vscode', 'cmd:build'],
      showCopyPath: false,
    }
    expect(() => parse(legacy)).not.toThrow()

    const legacyPlus = parse({ ...legacy, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(legacyPlus.showMenuItems.get()).toBe(true)
    expect(legacyPlus.showWorkspaceMenu.get()).toBe(false)
    expect(legacyPlus.showCopyDirectory.get()).toBe(false)
    expect(legacyPlus.editorPreferences.get()).toEqual([])

    const onlyLegacy = parse(legacy)
    expect(onlyLegacy.showMenuItems.get()).toBe(true)
    expect(onlyLegacy.showWorkspaceMenu.get()).toBe(true)
    expect(onlyLegacy.showCopyDirectory.get()).toBe(true)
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

  it('旧布尔开关 showCopyPath 残留不复活为复制行开关：resolved 面没有该字段', () => {
    const residual = (parse({ showCopyPath: false }) as unknown as Record<string, unknown>).showCopyPath
    expect(residual).not.toHaveProperty('get')
  })

  it('拒绝非法值 `showMenuItems: "yes"`（设置区是写入校验面，必须拒）', () => {
    expect(() => parse({ showMenuItems: 'yes' })).toThrow()
  })

  it('拒绝非法值 `showCopyDirectory: "yes"`', () => {
    expect(() => parse({ showCopyDirectory: 'yes' })).toThrow()
  })
})
