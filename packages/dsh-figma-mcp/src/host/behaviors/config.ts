/**
 * 进程侧面 Config schema（唯一字段 `enabled`）：schema 只落本文件，`src/client/**` 不得引用（会把 schemastery 拖进 client bundle），默认值取 `CONFIG_DEFAULTS`。
 *
 * @module dsh-figma-mcp/host/behaviors/config
 */
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

/** 设置表单 schema 片：唯一字段 `enabled` 标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 配置面 schema（唯一字段 `enabled`）：默认值取值面真源，volatile 标记使它在设置面出现。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
