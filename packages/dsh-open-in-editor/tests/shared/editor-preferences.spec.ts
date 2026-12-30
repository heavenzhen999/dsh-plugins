/**
 * 共享面编辑器偏好解析契约测试：顺序、隐藏、未列项追加、重复 id、未知/未安装 id 与输入不可变。
 */
import { describe, expect, it } from 'vitest'
import { EDITOR_ORDER, type EditorId } from '../../src/shared/editor-catalog.ts'
import type { EditorPreference } from '../../src/shared/types/editor-preference.ts'
import { resolveEditorPreferences } from '../../src/shared/editor-preferences.ts'

/** 只取可比较的 `[id, visible]` 序列，断言不依赖结果对象形态。 */
function flat(result: readonly { readonly id: string; readonly visible: boolean }[]): [string, boolean][] {
  return result.map(({ id, visible }) => [id, visible])
}

const installed = (...ids: string[]): readonly EditorId[] => ids as readonly EditorId[]

const preferences = (...items: [string, boolean][]): readonly EditorPreference[] =>
  items.map(([id, visible]) => ({ id, visible }))

describe('resolveEditorPreferences', () => {
  it('无已安装编辑器时返回空数组', () => {
    expect(resolveEditorPreferences([], preferences(['vscode', true]))).toEqual([])
  })

  it('无偏好时按名册顺序全量显示，与已安装输入顺序无关', () => {
    const result = resolveEditorPreferences(installed('zed', 'cursor', 'vscode'), [])

    expect(flat(result)).toEqual([
      ['cursor', true],
      ['vscode', true],
      ['zed', true],
    ])
  })

  it('偏好列出的已安装项按偏好顺序排列', () => {
    const result = resolveEditorPreferences(
      installed('vscode', 'cursor', 'zed'),
      preferences(['zed', true], ['cursor', true], ['vscode', true]),
    )

    expect(flat(result)).toEqual([
      ['zed', true],
      ['cursor', true],
      ['vscode', true],
    ])
  })

  it('隐藏项保留在结果中且 visible 为 false', () => {
    const result = resolveEditorPreferences(
      installed('cursor', 'vscode'),
      preferences(['vscode', false], ['cursor', true]),
    )

    expect(flat(result)).toEqual([
      ['vscode', false],
      ['cursor', true],
    ])
  })

  it('偏好未列出的已安装项追加在偏好项之后，按名册顺序且默认显示', () => {
    const result = resolveEditorPreferences(installed('zed', 'vscode', 'cursor'), preferences(['zed', false]))

    expect(flat(result)).toEqual([
      ['zed', false],
      ['cursor', true],
      ['vscode', true],
    ])
  })

  it('同一 id 重复时以首次出现的顺序与显示值为准', () => {
    const result = resolveEditorPreferences(
      installed('cursor', 'vscode'),
      preferences(['vscode', false], ['cursor', true], ['vscode', true]),
    )

    expect(flat(result)).toEqual([
      ['vscode', false],
      ['cursor', true],
    ])
  })

  it('偏好中已安装但名册外的 id 被忽略', () => {
    const result = resolveEditorPreferences(installed('vscode'), preferences(['atom', true], ['vscode', true]))

    expect(flat(result)).toEqual([['vscode', true]])
  })

  it('已安装输入中名册外的 id 被忽略', () => {
    const result = resolveEditorPreferences(installed('atom', 'vscode', 'not-an-editor'), preferences(['atom', true]))

    expect(flat(result)).toEqual([['vscode', true]])
  })

  it('偏好中本机未安装的 id 被忽略，且不占据顺序位', () => {
    const result = resolveEditorPreferences(installed('cursor', 'vscode'), preferences(['zed', true], ['cursor', true]))

    expect(flat(result)).toEqual([
      ['cursor', true],
      ['vscode', true],
    ])
  })

  it('结果 id 唯一且全部来自名册与已安装集合', () => {
    const result = resolveEditorPreferences(
      installed('cursor', 'vscode', 'zed'),
      preferences(['vscode', true], ['vscode', false], ['atom', true], ['zed', false]),
    )
    const ids = result.map(({ id }) => id)

    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => (EDITOR_ORDER as readonly string[]).includes(id))).toBe(true)
    expect(ids.every((id) => ['cursor', 'vscode', 'zed'].includes(id))).toBe(true)
  })

  it('不修改输入数组', () => {
    const installedIds = Object.freeze(['vscode', 'zed', 'cursor'] as EditorId[])
    const prefs = Object.freeze([
      Object.freeze({ id: 'zed', visible: false }),
      Object.freeze({ id: 'vscode', visible: true }),
    ]) as readonly EditorPreference[]
    const installedSnapshot = [...installedIds]
    const prefsSnapshot = prefs.map((item) => ({ ...item }))

    resolveEditorPreferences(installedIds, prefs)

    expect([...installedIds]).toEqual(installedSnapshot)
    expect(prefs.map((item) => ({ ...item }))).toEqual(prefsSnapshot)
  })
})
