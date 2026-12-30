/**
 * 共用面配置字段单表：`CONFIG_FIELD_TABLE` 一处声明全部字段，默认值取自 `CONFIG_DEFAULTS`；下拉取值域 `REPEAT_INTERVAL_MINUTES` 与字段同处本文件。
 *
 * @module dsh-session-notification/shared/fields
 */
import { CONFIG_DEFAULTS } from './config.ts'
import { eventKinds, type EventKind } from './sound.ts'
import type { RepeatIntervalMinutes } from './types/domain.ts'

/** 滑块字段：`labelKey` 是取词键不是成品文案，渲染期由设置卡收窄成字典键并经 `t` 取值；`unit` 是读数后缀。 */
export interface SliderFieldEntry {
  readonly key: 'volume'
  readonly shape: 'slider'
  readonly defaultValue: number
  readonly min: number
  readonly max: number
  readonly unit: string
  readonly labelKey: string
}

/** 事件开关字段：配置面路径 `[<kind>, 'enabled']`，文案键即事件类名。 */
export interface EventFieldEntry {
  readonly key: EventKind
  readonly shape: 'boolean'
  readonly defaultValue: boolean
  readonly path: readonly [EventKind, 'enabled']
  readonly labelKey: string
}

/** 顶层开关字段：等待后台任务 / 等待子 Agent / 系统提醒，值面就是该键本身，无嵌套路径；文案键与字段键同名。 */
export interface ToggleFieldEntry {
  readonly key: 'waitForBackground' | 'waitForSubagents' | 'systemNotification'
  readonly shape: 'boolean'
  readonly defaultValue: boolean
  readonly labelKey: string
}

/** 枚举下拉字段：`options` 是取值与字典键对（`0` 即关闭），默认值指向 `CONFIG_DEFAULTS`。 */
export interface SelectFieldEntry {
  readonly key: 'repeatIntervalMinutes'
  readonly shape: 'select'
  readonly defaultValue: RepeatIntervalMinutes
  readonly options: readonly { readonly value: RepeatIntervalMinutes; readonly labelKey: string }[]
  readonly labelKey: string
}

/** 文本字段：静音时段以每行一段的文本承载（格式与命中判定在解析层），多行编辑形态由设置卡负责。 */
export interface TextFieldEntry {
  readonly key: 'quietHours'
  readonly shape: 'text'
  readonly defaultValue: string
  readonly labelKey: string
}

/** 配置字段表的一行：形态决定取值面（滑块 → 标量，布尔 → 事件行或顶层开关，下拉 → 枚举，文本 → 原文）。 */
export type ConfigFieldEntry = SliderFieldEntry | EventFieldEntry | ToggleFieldEntry | SelectFieldEntry | TextFieldEntry

/** 字段键全集：音量 + 事件类（事件侧取自 `eventKinds`，不重列）+ 五项策略字段。 */
export type ConfigFieldKey = ConfigFieldEntry['key']

const VOLUME_FIELD: SliderFieldEntry = {
  key: 'volume',
  shape: 'slider',
  defaultValue: CONFIG_DEFAULTS.volume,
  min: 0,
  max: 100,
  unit: '%',
  labelKey: 'volume',
}

/** 单条事件字段（由 `shared/sound.ts` 的 `eventKinds` 逐个投影，故新增 / 删除事件类只改那一处）。 */
function eventFieldOf(kind: EventKind): EventFieldEntry {
  return {
    key: kind,
    shape: 'boolean',
    defaultValue: CONFIG_DEFAULTS[kind].enabled,
    path: [kind, 'enabled'],
    labelKey: kind,
  }
}

/** 单条顶层开关字段（默认值取自 `CONFIG_DEFAULTS` 同名键）。 */
function toggleFieldOf(key: ToggleFieldEntry['key']): ToggleFieldEntry {
  return { key, shape: 'boolean', defaultValue: CONFIG_DEFAULTS[key], labelKey: key }
}

/** 未处理重复提醒的可选间隔（分钟）：`0` 表示关闭，其余取值为按该间隔重复；字段元数据与 schema 值域都指向它。 */
export const REPEAT_INTERVAL_MINUTES = [0, 5, 10, 15, 30] as const satisfies readonly RepeatIntervalMinutes[]

/** 选项字典键：按间隔分钟数取词键，`Record` 键域由取值域类型兜底，漏一项即类型错。 */
const REPEAT_INTERVAL_LABEL_KEYS: Readonly<Record<RepeatIntervalMinutes, string>> = {
  0: 'repeatIntervalOff',
  5: 'repeatInterval5',
  10: 'repeatInterval10',
  15: 'repeatInterval15',
  30: 'repeatInterval30',
}

const REPEAT_INTERVAL_FIELD: SelectFieldEntry = {
  key: 'repeatIntervalMinutes',
  shape: 'select',
  defaultValue: CONFIG_DEFAULTS.repeatIntervalMinutes,
  options: REPEAT_INTERVAL_MINUTES.map((value) => ({ value, labelKey: REPEAT_INTERVAL_LABEL_KEYS[value] })),
  labelKey: 'repeatIntervalMinutes',
}

const QUIET_HOURS_FIELD: TextFieldEntry = {
  key: 'quietHours',
  shape: 'text',
  defaultValue: CONFIG_DEFAULTS.quietHours,
  labelKey: 'quietHours',
}

/** 配置面单表（**字段声明的唯一落点**，顺序即设置卡渲染顺序）：音量、三类事件、两个等待开关、重复间隔下拉、系统提醒开关、静音时段文本。 */
export const CONFIG_FIELD_TABLE: readonly ConfigFieldEntry[] = [
  VOLUME_FIELD,
  ...eventKinds.map(eventFieldOf),
  toggleFieldOf('waitForBackground'),
  toggleFieldOf('waitForSubagents'),
  REPEAT_INTERVAL_FIELD,
  toggleFieldOf('systemNotification'),
  QUIET_HOURS_FIELD,
]

/** 按字段键取表内那一条（带类型收窄）；表覆盖全部 `ConfigFieldKey` 且是模块级常量，故运行期取不到即属内部错误，直接抛出。 */
export function configFieldOf(key: 'volume'): SliderFieldEntry
/** 取事件类的字段行（`enabled` 开关形态）。 */
export function configFieldOf(key: EventKind): EventFieldEntry
/** 取顶层开关的字段行（等待后台任务 / 等待子 Agent / 系统提醒）。 */
export function configFieldOf(key: ToggleFieldEntry['key']): ToggleFieldEntry
/** 取重复间隔下拉的字段行（五个选项）。 */
export function configFieldOf(key: 'repeatIntervalMinutes'): SelectFieldEntry
/** 取静音时段的文本字段行。 */
export function configFieldOf(key: 'quietHours'): TextFieldEntry
/** 取任意字段键的字段行（重载实现：表内必有一行，缺行属内部错误）。 */
export function configFieldOf(key: ConfigFieldKey): ConfigFieldEntry {
  const found = CONFIG_FIELD_TABLE.find((field) => field.key === key)
  if (found === undefined) throw new Error(`未登记的配置字段：${key}`)
  return found
}
