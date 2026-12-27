/**
 * 配置字段表：键 + 形态 + 默认值 + 文案键一处声明，客户端字段表从它派生；默认值取自 `CONFIG_DEFAULTS`。
 *
 * @module dsh-open-design-mcp/shared/fields
 */
import { CONFIG_DEFAULTS } from './config.ts'

/** 配置字段表：键（= 值面条目 / 宿主表单字段名）+ 形态 + 默认值 + 文案键。 */
export const CONFIG_FIELDS = {
  rawConfig: {
    kind: 'multiline',
    defaultValue: CONFIG_DEFAULTS.rawConfig,
    labelKey: 'labelConfigJson',
    hintKey: 'hintPaste',
  },
  enabled: {
    kind: 'boolean',
    defaultValue: CONFIG_DEFAULTS.enabled,
    labelKey: 'labelEnabled',
    hintKey: 'hintEnabled',
  },
} as const

/** 字段名（= {@link CONFIG_FIELDS} 的键集合）。 */
export type ConfigFieldName = keyof typeof CONFIG_FIELDS
