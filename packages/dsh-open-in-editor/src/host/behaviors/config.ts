/**
 * dsh-open-in-editor — 进程侧面 Config schema 面。
 *
 * @module dsh-open-in-editor/host/behaviors/config
 */
import { CONFIG_DEFAULTS } from '../../shared/config.ts'
import z from '@deepseek-ai/schemastery'

// 本文件只服务进程侧面：不得被 src/client/** 任何形式引用（含 import type），否则进程侧面会被拖进 client bundle。
/** 设置表单 schema 片：两键均标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  showMenuItems: z.boolean().default(CONFIG_DEFAULTS.showMenuItems).volatile(),
  showWorkspaceMenu: z.boolean().default(CONFIG_DEFAULTS.showWorkspaceMenu).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 设置区 schema（两键）；schemastery 非 strict 解析自动忽略未知旧配置键残留。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
