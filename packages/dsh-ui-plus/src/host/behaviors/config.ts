/**
 * dsh-ui-plus — 进程侧面 Config schema 面。
 *
 * @module dsh-ui-plus/host/behaviors/config
 */
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

/** 设置表单 schema 片：唯一字段 `enabled` 标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 设置区 schema（单键：总开关）。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
