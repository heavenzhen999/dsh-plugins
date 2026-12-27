/**
 * 共用面领域类型：纯类型声明，零运行时值。
 *
 * @module dsh-session-notification/shared/types/domain
 */

import type { Volatile } from '@deepseek-ai/cordis'

/** 事件行值面（engine / UI 消费，只含开关）。 */
export interface EventRow {
  enabled: boolean
}

/** Host 侧单行事件值面。 */
export interface EventRowConfig {
  enabled: Volatile<boolean>
}
