/**
 * 共用面领域类型：纯类型声明，零运行时值。
 *
 * @module dsh-session-notification/shared/types/domain
 */

import type { Volatile } from '@deepseek-ai/cordis'

/** 未处理重复提醒的间隔（分钟）：`0` 表示不重复，其余按该间隔持续。 */
export type RepeatIntervalMinutes = 0 | 5 | 10 | 15 | 30

/** 事件行值面（engine / UI 消费，只含开关）。 */
export interface EventRow {
  enabled: boolean
}

/** Host 侧单行事件值面。 */
export interface EventRowConfig {
  enabled: Volatile<boolean>
}
