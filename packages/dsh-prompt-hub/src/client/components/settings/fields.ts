/**
 * dsh-prompt-hub — 配置页字段规格表（两项布尔字段），注册点与卡共用的唯一声明面。
 *
 * @module dsh-prompt-hub/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'

/** 「提示词」按钮开关（布尔）。 */
export const PROMPT_BUTTON_FIELD = {
  kind: 'boolean',
  field: 'promptButtonEnabled',
  labelKey: KEY.settingsRowPromptButton,
  hintKey: KEY.settingsHintPromptButton,
  defaultValue: CONFIG_DEFAULTS.promptButtonEnabled,
} as const satisfies ConfigFieldSpec

/** 剪藏入口开关（布尔）。 */
export const CLIP_BUTTON_FIELD = {
  kind: 'boolean',
  field: 'clipButtonEnabled',
  labelKey: KEY.settingsClipButtonRow,
  hintKey: KEY.settingsClipButtonHint,
  defaultValue: CONFIG_DEFAULTS.clipButtonEnabled,
} as const satisfies ConfigFieldSpec

/** 注册点声明的字段规格表：顺序即参数段的渲染顺序（两项：提示词按钮、剪藏入口）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [PROMPT_BUTTON_FIELD, CLIP_BUTTON_FIELD]
