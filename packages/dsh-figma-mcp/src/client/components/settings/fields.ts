/**
 * dsh-figma-mcp — 包内字段表：声明唯一配置项的形态、默认值与取词键。
 *
 * @module dsh-figma-mcp/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'

/** `enabled` 的布尔字段规格：标签与说明走本包字典，复位启用态按包默认值（真）判。 */
export const ENABLED_FIELD = {
  kind: 'boolean',
  field: 'enabled',
  labelKey: KEY.labelEnabled,
  hintKey: KEY.hintEnabled,
  defaultValue: CONFIG_DEFAULTS.enabled,
} as const satisfies ConfigFieldSpec

/** 注册点与卡共用的唯一字段表。 */
export const FIELDS: readonly ConfigFieldSpec[] = [ENABLED_FIELD]
