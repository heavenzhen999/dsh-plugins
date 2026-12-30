/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-open-in-editor/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'
import type { EditorPreference } from './editor-preference.ts'

/** Host 侧 Config 值面（四键）。 */
export interface ConfigValues {
  showMenuItems: boolean
  showWorkspaceMenu: boolean
  showCopyDirectory: boolean
  editorPreferences: readonly EditorPreference[]
}

/** Host 侧 Config 实例面：可编辑字段是 `Volatile` 引用。 */
export interface Config {
  showMenuItems: Volatile<boolean>
  showWorkspaceMenu: Volatile<boolean>
  showCopyDirectory: Volatile<boolean>
  editorPreferences: Volatile<readonly EditorPreference[]>
}
