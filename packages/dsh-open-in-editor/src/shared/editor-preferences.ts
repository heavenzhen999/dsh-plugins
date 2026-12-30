/**
 * dsh-open-in-editor — 已安装编辑器的顺序与显隐纯解析（菜单与设置卡共用，无 IO）。
 *
 * @module dsh-open-in-editor/shared/editor-preferences
 */
import { EDITOR_ORDER, type EditorId } from './editor-catalog.ts'
import type { EditorPreference } from './types/editor-preference.ts'

/** 解析结果条目：名册 id 与是否显示。 */
export interface ResolvedEditorPreference {
  readonly id: EditorId
  readonly visible: boolean
}

/** 名册成员集合：判定 id 是否属于名册，名册外 id 一律忽略。 */
const ROSTER_IDS: ReadonlySet<string> = new Set<string>(EDITOR_ORDER)

/**
 * 解析已安装编辑器的顺序与显隐：只保留已安装且属于名册的 id，偏好列出的项按偏好顺序排列，
 * 未列项按名册顺序追加且默认显示，重复 id 以首次出现的顺序与显示值为准；不修改输入数组。
 */
export function resolveEditorPreferences(
  installedIds: readonly EditorId[],
  preferences: readonly EditorPreference[],
): readonly ResolvedEditorPreference[] {
  const installed = new Set<string>()
  for (const id of installedIds) {
    if (ROSTER_IDS.has(id)) installed.add(id)
  }

  const resolved: ResolvedEditorPreference[] = []
  const placed = new Set<string>()
  for (const { id, visible } of preferences) {
    if (!installed.has(id) || placed.has(id)) continue
    placed.add(id)
    resolved.push({ id: id as EditorId, visible })
  }

  for (const id of EDITOR_ORDER) {
    if (installed.has(id) && !placed.has(id)) {
      placed.add(id)
      resolved.push({ id, visible: true })
    }
  }

  return resolved
}
