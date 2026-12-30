/**
 * 设置读取装配辅助（`register.ts`，node 环境；纯 TS 无 JSX）：
 * 三个开关与偏好数组的 fail-open 读取、设置 scope 观察源，以及既有工作区菜单读面。
 */
import { describe, expect, it } from 'vitest'
import {
  readEditorPreferences,
  readShowCopyDirectory,
  readShowMenuItems,
  readWorkspaceMenuConfig,
  settingsObservableSource,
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

describe('02 · menu/register · readShowCopyDirectory（语义：是否显示顶层复制目录行）', () => {
  const copyScope = (status: string, value?: unknown) => ({ getSnapshot: () => ({ status, value }) })

  it('缺 scope / 非 ready → true（fail-open 默认开启）', () => {
    expect(readShowCopyDirectory(undefined)).toBe(true)
    expect(readShowCopyDirectory(copyScope('loading', { showCopyDirectory: false }))).toBe(true)
    expect(readShowCopyDirectory(copyScope('unavailable', { showCopyDirectory: false }))).toBe(true)
  })

  it('ready 且字段缺失 → true；**仅显式 false 关闭**', () => {
    expect(readShowCopyDirectory(copyScope('ready', undefined))).toBe(true)
    expect(readShowCopyDirectory(copyScope('ready', {}))).toBe(true)
    expect(readShowCopyDirectory(copyScope('ready', { showCopyDirectory: true }))).toBe(true)
    expect(readShowCopyDirectory(copyScope('ready', { showCopyDirectory: false }))).toBe(false)
  })

  it('非法布尔按默认开启处理（只有显式 false 才算关闭）', () => {
    for (const illegal of ['false', 0, 1, null, {}, []]) {
      expect(readShowCopyDirectory(copyScope('ready', { showCopyDirectory: illegal }))).toBe(true)
    }
  })

  it('每次现读（不缓存快照）——快照变 → 读到新值', () => {
    let value: Record<string, unknown> = { showCopyDirectory: true }
    const scope = { getSnapshot: () => ({ status: 'ready' as const, value }) }
    expect(readShowCopyDirectory(scope)).toBe(true)
    value = { showCopyDirectory: false }
    expect(readShowCopyDirectory(scope)).toBe(false)
  })
})

describe('03 · menu/register · readEditorPreferences（语义：已安装软件顺序与显隐偏好）', () => {
  const preferencesScope = (status: string, value?: unknown) => ({ getSnapshot: () => ({ status, value }) })

  it('缺 scope / 非 ready / ready 但无值 → 空数组（fail-open 默认）', () => {
    const preferences = [{ id: 'vscode', visible: false }]
    expect(readEditorPreferences(undefined)).toEqual([])
    expect(readEditorPreferences(preferencesScope('loading', { editorPreferences: preferences }))).toEqual([])
    expect(readEditorPreferences(preferencesScope('unavailable', { editorPreferences: preferences }))).toEqual([])
    expect(readEditorPreferences(preferencesScope('ready', undefined))).toEqual([])
    expect(readEditorPreferences(preferencesScope('ready', {}))).toEqual([])
  })

  it('ready 但值非数组 → 空数组（非法形状按默认值处理）', () => {
    for (const illegal of [null, 'vscode', 42, { id: 'vscode', visible: true }]) {
      expect(readEditorPreferences(preferencesScope('ready', { editorPreferences: illegal }))).toEqual([])
    }
  })

  it('合法条目按原顺序读回，只保留 { id, visible }', () => {
    expect(
      readEditorPreferences(
        preferencesScope('ready', {
          editorPreferences: [
            { id: 'vscode', visible: false },
            { id: 'cursor', visible: true, extra: 'dropped' },
          ],
        }),
      ),
    ).toEqual([
      { id: 'vscode', visible: false },
      { id: 'cursor', visible: true },
    ])
  })

  it('非法条目被过滤，其余条目保持顺序', () => {
    expect(
      readEditorPreferences(
        preferencesScope('ready', {
          editorPreferences: [
            null,
            'vscode',
            42,
            [],
            { id: 'vscode' },
            { id: 7, visible: true },
            { visible: true },
            { id: 'cursor', visible: 'true' },
            { id: 'zed', visible: false },
          ],
        }),
      ),
    ).toEqual([{ id: 'zed', visible: false }])
  })

  it('重复 id 以首次出现的顺序与显示值为准', () => {
    expect(
      readEditorPreferences(
        preferencesScope('ready', {
          editorPreferences: [
            { id: 'vscode', visible: false },
            { id: 'cursor', visible: true },
            { id: 'vscode', visible: true },
          ],
        }),
      ),
    ).toEqual([
      { id: 'vscode', visible: false },
      { id: 'cursor', visible: true },
    ])
  })

  it('不返回输入数组本身，也不改写输入（冻结输入仍可读）', () => {
    const raw = Object.freeze([Object.freeze({ id: 'vscode', visible: false })])
    const scope = {
      getSnapshot: () => ({ status: 'ready' as const, value: Object.freeze({ editorPreferences: raw }) }),
    }
    const read = readEditorPreferences(scope)
    expect(read).not.toBe(raw)
    expect(read).toEqual([{ id: 'vscode', visible: false }])
    expect(raw).toEqual([{ id: 'vscode', visible: false }])
  })

  it('每次现读（不缓存快照）——快照变 → 读到新值', () => {
    let value: Record<string, unknown> = { editorPreferences: [{ id: 'vscode', visible: true }] }
    const scope = { getSnapshot: () => ({ status: 'ready' as const, value }) }
    expect(readEditorPreferences(scope)).toEqual([{ id: 'vscode', visible: true }])
    value = { editorPreferences: [{ id: 'cursor', visible: false }] }
    expect(readEditorPreferences(scope)).toEqual([{ id: 'cursor', visible: false }])
  })
})

describe('04 · menu/register · settingsObservableSource（菜单贡献的设置观察源）', () => {
  function observableScope(initial: Record<string, unknown>) {
    let snapshot = { status: 'ready' as const, value: initial }
    const listeners = new Set<() => void>()
    const scope = {
      getSnapshot: () => snapshot,
      subscribe: (listener: () => void) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    }
    return {
      scope,
      publish(next: Record<string, unknown>): void {
        snapshot = { status: 'ready' as const, value: next }
        for (const listener of [...listeners]) listener()
      },
      listenerCount: (): number => listeners.size,
    }
  }

  it('getSnapshot 现读 scope 当前快照，不缓存旧值', () => {
    const state = observableScope({ showCopyDirectory: false })
    const source = settingsObservableSource(state.scope as unknown as SettingsScopeLike)
    expect(source.getSnapshot()).toEqual({ status: 'ready', value: { showCopyDirectory: false } })
    state.publish({ showCopyDirectory: true })
    expect(source.getSnapshot()).toEqual({ status: 'ready', value: { showCopyDirectory: true } })
  })

  it('subscribe 直通 scope：变更通知到达监听器，返回的 disposer 退订', () => {
    const state = observableScope({ showCopyDirectory: true })
    const source = settingsObservableSource(state.scope as unknown as SettingsScopeLike)
    let calls = 0
    const dispose = source.subscribe(() => {
      calls += 1
    })
    state.publish({ showCopyDirectory: false })
    expect(calls).toBe(1)
    dispose()
    state.publish({ showCopyDirectory: true })
    expect(calls).toBe(1)
    expect(state.listenerCount()).toBe(0)
  })

  it('设置变化 → 观察源触发，按最新快照重新解析开关与偏好', () => {
    const state = observableScope({ showCopyDirectory: true, editorPreferences: [] })
    const source = settingsObservableSource(state.scope as unknown as SettingsScopeLike)
    const resolved: { copy: boolean; preferences: unknown[] }[] = []
    const resolve = (): void => {
      resolved.push({
        copy: readShowCopyDirectory(state.scope),
        preferences: [...readEditorPreferences(state.scope)],
      })
    }
    const dispose = source.subscribe(resolve)
    resolve()
    state.publish({
      showCopyDirectory: false,
      editorPreferences: [{ id: 'vscode', visible: false }],
    })
    expect(resolved).toEqual([
      { copy: true, preferences: [] },
      { copy: false, preferences: [{ id: 'vscode', visible: false }] },
    ])
    dispose()
  })
})
