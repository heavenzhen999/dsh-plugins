/**
 * 配置卡字段规格表：实例取值由 `/state` 下发，故只为这些字段提供渲染与默认值判据。
 *
 * @module dsh-cost-panel/client/components/settings/fields
 */

import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { DEFAULT_INSTANCE_LABEL, DEFAULT_QUOTA_CONFIG } from '../../../shared/config-runtime.ts'
import { MAX_REFRESH_MS, MIN_REFRESH_MS } from '../../../shared/constants.ts'
import { DEFAULT_LIMIT_MODE, LIMIT_MODES } from '../../../shared/route.ts'
import type { LimitMode } from '../../../shared/route.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'
import { REFRESH_MS_OPTIONS, type ThresholdKey } from './settings-model.ts'

/** 刷新频率规格的**唯一声明**：字段名 / 标签 / 说明 / 默认值 / 值域只在这里写一次。 */
export const REFRESH_FIELD = {
  field: 'refreshMs',
  labelKey: KEY.settingsRefreshMs,
  hintKey: KEY.settingsRefreshHint,
  defaultValue: CONFIG_DEFAULTS.refreshMs,
  min: MIN_REFRESH_MS,
  max: MAX_REFRESH_MS,
} as const

/** 实例草稿在宿主表单模型里的标记字段：只传递「卡片级草稿脏 / 非法」状态，写路径由注册点剥离、不落盘。 */
export const INSTANCE_DRAFT_FIELD = '__instanceDraft'

/** 注册进按包配置槽的字段表：刷新频率（按存储形状登记）+ 实例草稿标记字段。 */
export const FIELDS: readonly ConfigFieldSpec[] = [
  { kind: 'number', ...REFRESH_FIELD },
  {
    kind: 'number',
    field: INSTANCE_DRAFT_FIELD,
    labelKey: REFRESH_FIELD.labelKey,
    defaultValue: 0,
    min: 0,
    max: 1,
  },
]

/** 刷新频率的**呈现**规格：同一份 {@link REFRESH_FIELD} 换成有限集合下拉。 */
export const REFRESH_SELECT_FIELD = {
  kind: 'select',
  field: REFRESH_FIELD.field,
  labelKey: REFRESH_FIELD.labelKey,
  hintKey: REFRESH_FIELD.hintKey,
  options: REFRESH_MS_OPTIONS.map((option) => ({ value: String(option.value), labelKey: option.key })),
  defaultValue: String(REFRESH_FIELD.defaultValue),
} satisfies ConfigFieldSpec

/** 实例名字段：单行文本，默认空串（未命名；展示侧回落通道名）。 */
export const INSTANCE_NAME_FIELD = {
  kind: 'text',
  field: 'label',
  labelKey: KEY.instanceName,
  hintKey: KEY.settingsInstanceNameHint,
  defaultValue: DEFAULT_INSTANCE_LABEL,
} satisfies ConfigFieldSpec

/** 限制模式下拉项的取词键（顺序 = `LIMIT_MODES`：阈值限制 / 不可用限制）。 */
const LIMIT_MODE_KEYS: Readonly<Record<LimitMode, CostPanelKey>> = {
  threshold: KEY.limitModeThreshold,
  unavailable: KEY.limitModeUnavailable,
}

/** 限制模式字段：有限集合 → 下拉（原段控件退场），默认阈值档。 */
export const LIMIT_MODE_FIELD = {
  kind: 'select',
  field: 'limitMode',
  labelKey: KEY.limitModeLabel,
  hintKey: KEY.settingsLimitModeHint,
  options: LIMIT_MODES.map((mode) => ({ value: mode, labelKey: LIMIT_MODE_KEYS[mode] })),
  defaultValue: DEFAULT_LIMIT_MODE,
} satisfies ConfigFieldSpec

/** 三窗口阈值字段：字段名、标签键与默认值（顺序 = 卡面行序：5h / 周 / 月）。 */
export const THRESHOLD_FIELDS: readonly {
  readonly field: ThresholdKey
  readonly labelKey: CostPanelKey
  readonly defaultValue: number
}[] = [
  {
    field: 'rollingMinAvailablePercent',
    labelKey: KEY.settingsQuotaRolling,
    defaultValue: DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent,
  },
  {
    field: 'weeklyMinAvailablePercent',
    labelKey: KEY.settingsQuotaWeekly,
    defaultValue: DEFAULT_QUOTA_CONFIG.weeklyMinAvailablePercent,
  },
  {
    field: 'monthlyMinAvailablePercent',
    labelKey: KEY.settingsQuotaMonthly,
    defaultValue: DEFAULT_QUOTA_CONFIG.monthlyMinAvailablePercent,
  },
]

/** 一条阈值数字字段规格（三个窗口同构，仅字段名 / 标签 / 默认值与可寻址 id 不同）。 */
export function thresholdFieldOf(entry: (typeof THRESHOLD_FIELDS)[number], field: string) {
  return {
    kind: 'number',
    field,
    labelKey: entry.labelKey,
    hintKey: KEY.settingsQuotaThresholdHint,
    defaultValue: entry.defaultValue,
    min: 0,
    max: 100,
  } satisfies ConfigFieldSpec
}

/** 把共享实例规格收窄成「本实例专属」的一份：`field` 加实例 id 前缀。 */
export function scopedFieldSpec<T extends ConfigFieldSpec>(spec: T, instanceId: string): T & { field: string } {
  return { ...spec, field: `${instanceId}.${spec.field ?? 'field'}` }
}
