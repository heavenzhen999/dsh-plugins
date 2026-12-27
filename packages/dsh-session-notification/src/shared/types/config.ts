/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-session-notification/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'
import type { EventRow, EventRowConfig } from './domain.ts'

/** 卡内消费面（字段全部必填）。 */
export interface ConfigValues {
  volume: number
  completed: EventRow
  question: EventRow
  approval: EventRow
}

/** Host 侧 Config 形状：音量与三行事件全部为 `Volatile` 引用。 */
export interface Config {
  volume: Volatile<number>
  completed: EventRowConfig
  question: EventRowConfig
  approval: EventRowConfig
}
