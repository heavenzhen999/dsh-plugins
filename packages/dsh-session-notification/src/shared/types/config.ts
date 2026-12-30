/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-session-notification/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'
import type { EventRow, EventRowConfig, RepeatIntervalMinutes } from './domain.ts'

/** 卡内消费面：四项既有字段必填；五项策略字段在客户端投影补齐前可缺省，消费方一律回落 `CONFIG_DEFAULTS`。 */
export interface ConfigValues {
  volume: number
  completed: EventRow
  question: EventRow
  approval: EventRow
  waitForBackground?: boolean
  waitForSubagents?: boolean
  repeatIntervalMinutes?: RepeatIntervalMinutes
  systemNotification?: boolean
  quietHours?: string
}

/** Host 侧 Config 形状：九项字段全部为 `Volatile` 引用；静音时段按原文存取，解析交给读取方。 */
export interface Config {
  volume: Volatile<number>
  completed: EventRowConfig
  question: EventRowConfig
  approval: EventRowConfig
  waitForBackground: Volatile<boolean>
  waitForSubagents: Volatile<boolean>
  repeatIntervalMinutes: Volatile<RepeatIntervalMinutes>
  systemNotification: Volatile<boolean>
  quietHours: Volatile<string>
}
