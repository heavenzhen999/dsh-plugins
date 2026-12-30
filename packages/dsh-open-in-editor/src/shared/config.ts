/**
 * dsh-open-in-editor — 共用面 Config 值面（`src/shared/` 只放 host 与 client 同时引用的类型与常量）。
 *
 * @module dsh-open-in-editor/shared/config
 */
import type { ConfigValues } from './types/config.ts'
import type { EditorPreference } from './types/editor-preference.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-open-in-editor'

/**
 * 值面默认值**唯一真源**（模板 E）：设置卡 `initialDraft`、
 * schema 侧 `packages/dsh-open-in-editor/src/host/behaviors/config.ts` 的逐个 `.default(...)` 一律指向本常量；
 * 卡内不再保留 `DEFAULTS` 一类别名。
 */
export const CONFIG_DEFAULTS = {
  showMenuItems: true,
  showWorkspaceMenu: true,
  showCopyDirectory: true,
  editorPreferences: [] as EditorPreference[],
} satisfies ConfigValues
