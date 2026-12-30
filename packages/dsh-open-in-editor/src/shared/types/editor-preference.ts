/**
 * 共用面偏好条目类型：名册 id 与是否显示。
 *
 * @module dsh-open-in-editor/shared/types/editor-preference
 */

/** 已安装软件的偏好条目：名册 id 与是否显示。 */
export interface EditorPreference {
  readonly id: string
  readonly visible: boolean
}
