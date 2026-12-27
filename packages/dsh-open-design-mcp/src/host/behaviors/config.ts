/**
 * 进程侧面配置 schema：`enabled` + `rawConfig`（只存原文不存解析结果，两份真相会漂移），两字段都 `.default().volatile()`（漏标则设置页写不进，漏 `.default()` 会得到 `Volatile<T | undefined>`）；本文件不得被 `src/client/**` 引用，默认值真源在 `shared/config.ts`。
 *
 * @module dsh-open-design-mcp/host/behaviors/config
 */
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

/** 设置表单 schema 片：`enabled` 与 `rawConfig` 两键均为 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile(),
  rawConfig: z.string().default(CONFIG_DEFAULTS.rawConfig).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 设置表单 schema：`enabled` 与 `rawConfig` 两键，均为 volatile；默认值取自共享字段表。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
