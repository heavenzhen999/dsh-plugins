/**
 * dsh-open-in-editor — 进程侧面 Config schema 面。
 *
 * @module dsh-open-in-editor/host/behaviors/config
 */
import { CONFIG_DEFAULTS } from '../../shared/config.ts'
import z from '@deepseek-ai/schemastery'

/** 偏好条目 schema：`id` 为名册 id、`visible` 为显隐，两个元素字段各带默认值。 */
const editorPreferenceSchema: z = z.object({
  id: z.string().default(''),
  visible: z.boolean().default(true),
})

// 本文件只服务进程侧面：不得被 src/client/** 任何形式引用（含 import type），否则进程侧面会被拖进 client bundle。
/** 设置表单 schema 片：四键均标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  showMenuItems: z.boolean().default(CONFIG_DEFAULTS.showMenuItems).volatile(),
  showWorkspaceMenu: z.boolean().default(CONFIG_DEFAULTS.showWorkspaceMenu).volatile(),
  showCopyDirectory: z.boolean().default(CONFIG_DEFAULTS.showCopyDirectory).volatile(),
  editorPreferences: z.array(editorPreferenceSchema).default(CONFIG_DEFAULTS.editorPreferences).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 设置区 schema（四键）；schemastery 非 strict 解析自动忽略未知旧配置键残留。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
