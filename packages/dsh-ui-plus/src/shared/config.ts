/**
 * dsh-ui-plus — 共用面 Config 值面（`src/shared/` 只放 host 与 client 同时引用的类型与常量）。
 *
 * @module dsh-ui-plus/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-ui-plus'

/** 默认值的唯一真源：schema 的 `default` 与组合入口 `defaultConfig` 都取自此对象。 */
export const CONFIG_DEFAULTS = { enabled: true } satisfies ConfigValues
