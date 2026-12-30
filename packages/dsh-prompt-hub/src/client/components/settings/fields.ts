/**
 * dsh-prompt-hub — 配置页字段规格表（两布尔字段 + 一方向下拉），注册点与卡共用的唯一声明面。
 *
 * @module dsh-prompt-hub/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CLIP_ANCHOR_DIRECTIONS } from '../../../shared/clip-anchor.ts'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import type { ClipAnchorDirection } from '../../../shared/types/index.ts'
import { KEY } from '../../i18n/index.ts'

/** 四向选项各自的文案键。 */
const ANCHOR_LABEL_KEYS = {
  up: KEY.settingsClipAnchorUp,
  down: KEY.settingsClipAnchorDown,
  left: KEY.settingsClipAnchorLeft,
  right: KEY.settingsClipAnchorRight,
} as const satisfies Record<ClipAnchorDirection, string>

/** 方向下拉的选项：取值顺序取自共享值面，文案键取本包字典。 */
const CLIP_ANCHOR_OPTIONS = CLIP_ANCHOR_DIRECTIONS.map((value) => ({
  value,
  labelKey: ANCHOR_LABEL_KEYS[value],
}))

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

/** 剪藏浮标锚点方向（四向下拉）。 */
export const CLIP_ANCHOR_FIELD = {
  kind: 'select',
  field: 'clipAnchorDirection',
  labelKey: KEY.settingsClipAnchorRow,
  hintKey: KEY.settingsClipAnchorHint,
  defaultValue: CONFIG_DEFAULTS.clipAnchorDirection,
  options: CLIP_ANCHOR_OPTIONS,
} as const satisfies ConfigFieldSpec

/** 注册点声明的字段规格表：顺序即参数段的渲染顺序（三项：提示词按钮、剪藏入口、锚点方向）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [PROMPT_BUTTON_FIELD, CLIP_BUTTON_FIELD, CLIP_ANCHOR_FIELD]
