/**
 * dsh-ui-plus — 包内字段表：声明唯一配置项的形态、默认值与取词键。
 *
 * @module dsh-ui-plus/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'

/** ui-plus 的唯一配置项：启用侧栏样式修正（`boolean`）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [
  {
    kind: 'boolean',
    field: 'enabled',
    labelKey: KEY.enabledLabel,
    hintKey: KEY.enabledHint,
    defaultValue: CONFIG_DEFAULTS.enabled,
  },
]
