/**
 * 设置读取装配辅助（`register.ts`，node 环境；纯 TS 无 JSX）：
 * `readShowMenuItems` 的三态（undefined / 非 ready / 显式 false）+ 工作区菜单配置读面。
 */
import { describe, expect, it } from 'vitest'
import {
  readShowMenuItems,
  readWorkspaceMenuConfig,
  type SettingsScopeLike,
} from '../../../../src/client/components/menu/register.ts'

function scopeOf(status: 'ready' | 'loading' | 'unavailable', value?: { showMenuItems?: boolean }): SettingsScopeLike {
  return { getSnapshot: () => ({ status, value }) } as unknown as SettingsScopeLike
}

describe('01 · menu/register · readShowMenuItems（语义：是否显示会话菜单）', () => {
  it('缺 scope → true（fail-open 默认开启）', () => {
    expect(readShowMenuItems(undefined)).toBe(true)
  })

  it('status !== "ready" → 视为 true（不看值）', () => {
    expect(readShowMenuItems(scopeOf('loading', { showMenuItems: false }))).toBe(true)
    expect(readShowMenuItems(scopeOf('unavailable', { showMenuItems: false }))).toBe(true)
  })

  it('ready 且 showMenuItems === undefined → true', () => {
    expect(readShowMenuItems(scopeOf('ready', {}))).toBe(true)
    expect(readShowMenuItems(scopeOf('ready', undefined))).toBe(true)
  })

  it('ready 且 showMenuItems === true → true；**仅显式 false 关闭**', () => {
    expect(readShowMenuItems(scopeOf('ready', { showMenuItems: true }))).toBe(true)
    expect(readShowMenuItems(scopeOf('ready', { showMenuItems: false }))).toBe(false)
  })
})

describe('工作区菜单配置读面（readWorkspaceMenuConfig）', () => {
  const snapshotScope = (snapshot: { status: string; value: unknown }) => ({
    getSnapshot: () => snapshot,
  })

  it('undefined / 非 ready → enabled true；返回面只含 enabled', () => {
    const ready = readWorkspaceMenuConfig(snapshotScope({ status: 'ready', value: undefined }))
    expect(ready).toEqual({ enabled: true })
    expect(Object.keys(ready)).toEqual(['enabled'])
    expect(readWorkspaceMenuConfig(snapshotScope({ status: 'loading', value: { showWorkspaceMenu: false } }))).toEqual({
      enabled: true,
    })
    expect(
      readWorkspaceMenuConfig(snapshotScope({ status: 'unavailable', value: { showWorkspaceMenu: false } })),
    ).toEqual({ enabled: true })
  })

  it('仅显式 showWorkspaceMenu: false 关闭；true / 缺省均视为开', () => {
    expect(readWorkspaceMenuConfig(snapshotScope({ status: 'ready', value: { showWorkspaceMenu: false } }))).toEqual({
      enabled: false,
    })
    expect(readWorkspaceMenuConfig(snapshotScope({ status: 'ready', value: { showWorkspaceMenu: true } }))).toEqual({
      enabled: true,
    })
    expect(readWorkspaceMenuConfig(snapshotScope({ status: 'ready', value: {} }))).toEqual({ enabled: true })
  })

  it('旧第三配置项残留不参与读面，也不出现在返回面', () => {
    const residual = readWorkspaceMenuConfig(
      snapshotScope({ status: 'ready', value: { showWorkspaceEditorRows: false } }),
    )
    expect(residual).toEqual({ enabled: true })
    expect('editorRows' in residual).toBe(false)
    expect(
      readWorkspaceMenuConfig(
        snapshotScope({ status: 'ready', value: { showWorkspaceMenu: false, showWorkspaceEditorRows: true } }),
      ),
    ).toEqual({ enabled: false })
  })

  it('同值返回**同一**稳定引用（useSyncExternalStore 不抖动）；值变则换新引用', () => {
    const scope = snapshotScope({ status: 'ready', value: {} })
    expect(readWorkspaceMenuConfig(scope)).toBe(readWorkspaceMenuConfig(scope))
    const off = snapshotScope({ status: 'ready', value: { showWorkspaceMenu: false } })
    const first = readWorkspaceMenuConfig(off)
    expect(first).toEqual({ enabled: false })
    expect(readWorkspaceMenuConfig(off)).toBe(first)
  })

  it('每次现读（不缓存快照）——快照变 → 读到新值', () => {
    let value: Record<string, unknown> = { showWorkspaceMenu: true }
    const scope = { getSnapshot: () => ({ status: 'ready' as const, value }) }
    expect(readWorkspaceMenuConfig(scope)).toEqual({ enabled: true })
    value = { showWorkspaceMenu: false }
    expect(readWorkspaceMenuConfig(scope)).toEqual({ enabled: false })
  })
})
