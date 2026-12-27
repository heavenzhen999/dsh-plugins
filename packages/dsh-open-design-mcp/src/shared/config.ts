/**
 * 配置值面：字段与默认值的唯一真源；`rawConfig` 刻意只存原文不存解析结果（解析随时可重放，两份真相会漂移）。零 schema 库依赖，故 client 半区可安全引用。
 *
 * @module dsh-open-design-mcp/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-open-design-mcp'

/** 值面默认值唯一真源：schema 侧逐键引用本常量，客户端字段表按字段取各自的 `defaultValue`。 */
export const CONFIG_DEFAULTS = {
  enabled: false,
  rawConfig: '',
} satisfies ConfigValues
