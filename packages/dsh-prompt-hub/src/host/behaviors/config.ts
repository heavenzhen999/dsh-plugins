/**
 * dsh-prompt-hub — 进程侧面 Config schema 面（dsh 0.1.7 范式）。
 *
 * @module dsh-prompt-hub/host/behaviors/config
 */
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

// 本文件不得被 `src/client/**` 以任何形式引用（含 `import type`），否则 client bundle 会带上 host 半区代码。
/** 设置表单 schema 片：字段全部标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  promptButtonEnabled: z.boolean().default(CONFIG_DEFAULTS.promptButtonEnabled).volatile(),
  clipButtonEnabled: z.boolean().default(CONFIG_DEFAULTS.clipButtonEnabled).volatile(),
  clipAnchorDirection: z
    .union([z.const('up'), z.const('down'), z.const('left'), z.const('right')])
    .default(CONFIG_DEFAULTS.clipAnchorDirection)
    .volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 设置区 schema（三项，与 `packages/dsh-prompt-hub/src/shared/config.ts` 的 `ConfigValues` 同键）。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
