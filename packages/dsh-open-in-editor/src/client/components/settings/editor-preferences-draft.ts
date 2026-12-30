/**
 * dsh-open-in-editor — 已安装软件表格草稿与设置 scope 包装层之间的待写入值通道。
 *
 * @module dsh-open-in-editor/client/components/settings/editor-preferences-draft
 */
import type { EditorPreference } from '../../../shared/types/editor-preference.ts'

/** 待写入值读取器：返回 `undefined` 表示表格草稿相对已保存值无变化。 */
export type EditorPreferencesPendingSource = () => readonly EditorPreference[] | undefined

/** 注册期创建、卡片绑定、设置 scope 包装层读取的保存桥。 */
export interface EditorPreferencesDraftControl {
  /** 绑定（或传 `null` 解绑）卡片提供的读取器。 */
  setPending(source: EditorPreferencesPendingSource | null): void
  /** 取本次保存要写入的完整偏好数组；`undefined` 表示无草稿变更。 */
  pending(): readonly EditorPreference[] | undefined
}

/** 建一个草稿保存桥：卡片挂载时绑定读取器，卸载时解绑，包装层只在保存时取一次。 */
export function createEditorPreferencesDraftControl(): EditorPreferencesDraftControl {
  let source: EditorPreferencesPendingSource | null = null
  return {
    setPending: (next) => {
      source = next
    },
    pending: () => (source === null ? undefined : source()),
  }
}
