/**
 * 共用面配置值面：默认值唯一真源 `CONFIG_DEFAULTS` 与配置接口（零校验库依赖，client 半区可值导入与类型导入）。
 *
 * @module dsh-session-notification/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-session-notification'

/** 值面默认值的唯一真源：卡 `initialDraft` 与 schema 面都指向它。 */
export const CONFIG_DEFAULTS = {
  volume: 80,
  completed: { enabled: true },
  question: { enabled: true },
  approval: { enabled: true },
  waitForBackground: true,
  waitForSubagents: true,
  repeatIntervalMinutes: 10,
  systemNotification: true,
  quietHours: '',
} satisfies ConfigValues
