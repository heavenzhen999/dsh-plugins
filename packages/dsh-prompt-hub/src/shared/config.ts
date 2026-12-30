/**
 * dsh-prompt-hub — 共用面 Config 值面（`src/shared/` 只放 host 与 client 同时引用的类型与常量，见）。
 *
 * @module dsh-prompt-hub/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-prompt-hub'

/** 默认态：两开关默认开、方向默认下；这是默认值的**唯一**声明处——schema 的 `.default(...)`、设置卡的 `initialDraft` 与按钮挂摘判定都引用本常量。 */
export const CONFIG_DEFAULTS = {
  promptButtonEnabled: true,
  clipButtonEnabled: true,
  clipAnchorDirection: 'down',
} satisfies ConfigValues
