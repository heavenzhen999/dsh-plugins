/**
 * dsh-figma-mcp — 包内字段表：声明唯一配置项的形态、默认值与取词键，并按启用草稿选说明位。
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

/** `enabled` 的假态说明规格：只把 `hintKey` 换成假态说明，标签、形态与默认值同 {@link ENABLED_FIELD}。 */
const ENABLED_FIELD_OFF = {
  ...ENABLED_FIELD,
  hintKey: KEY.hintEnabledOff,
} as const satisfies ConfigFieldSpec

/** 按启用字段的当前草稿选说明位：去空白后为 `false` 用假态说明，其余用常态说明；不读写配置。 */
export function enabledFieldSpecFor(draft: string): ConfigFieldSpec {
  return draft.trim() === 'false' ? ENABLED_FIELD_OFF : ENABLED_FIELD
}

/** 注册点与卡共用的唯一字段表。 */
export const FIELDS: readonly ConfigFieldSpec[] = [ENABLED_FIELD]
