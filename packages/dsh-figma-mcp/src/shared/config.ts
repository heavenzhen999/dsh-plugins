/**
 * 共用面配置值面：`enabled` 的默认值唯一真源是 `CONFIG_DEFAULTS`，schema 侧逐键引用它；本文件与消费方都不得读取或透传密钥。
 *
 * @module dsh-figma-mcp/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-figma-mcp'

/** 值面默认值唯一真源：未做任何改动时工具处于已注册态（schema 侧逐键引用本常量）。 */
export const CONFIG_DEFAULTS = { enabled: true } satisfies ConfigValues
