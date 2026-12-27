/**
 * 共用面配置字段单表：`CONFIG_FIELD_TABLE` 一处声明全部字段，默认值取自 `CONFIG_DEFAULTS`。
 *
 * @module dsh-session-notification/shared/fields
 */
import { CONFIG_DEFAULTS } from './config.ts'
import { eventKinds, type EventKind } from './sound.ts'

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

/** 配置字段表的一行：形态决定取值面（滑块 → 标量，布尔 → 事件行）。 */
export type ConfigFieldEntry = SliderFieldEntry | EventFieldEntry

/** 字段键全集：音量 + 事件类（事件侧取自 `eventKinds`，不重列）。 */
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

/** 配置面单表（**字段声明的唯一落点**，顺序即设置卡渲染顺序）：音量在首位，其后按 `eventKinds` 顺序排列三行事件。 */
export const CONFIG_FIELD_TABLE: readonly ConfigFieldEntry[] = [VOLUME_FIELD, ...eventKinds.map(eventFieldOf)]

/** 按字段键取表内那一条（带类型收窄：`volume` 得滑块字段，事件类得事件字段）；表覆盖全部 `ConfigFieldKey` 且是模块级常量，故运行期取不到即属内部错误，直接抛出。 */
export function configFieldOf(key: 'volume'): SliderFieldEntry
/** 取事件类的字段行（`enabled` 开关形态）。 */
export function configFieldOf(key: EventKind): EventFieldEntry
/** 取任意字段键的字段行（重载实现：表内必有一行，缺行属内部错误）。 */
export function configFieldOf(key: ConfigFieldKey): ConfigFieldEntry {
  const found = CONFIG_FIELD_TABLE.find((field) => field.key === key)
  if (found === undefined) throw new Error(`未登记的配置字段：${key}`)
  return found
}
