/**
 * 共用面配置运行期：把 host schema 的 volatile 引用投影成普通值面，供判定引擎与分派器每次现取。
 *
 * 配置未注入（无 schema 解析，如装配测试直接调 `apply`）时整份回落 `CONFIG_DEFAULTS`。
 *
 * @module dsh-session-notification/shared/config-runtime
 */
import { CONFIG_DEFAULTS } from './config.ts'
import type { Config, ConfigValues } from './types/config.ts'

/** 把 volatile 配置引用投影成普通值面：字段逐项现取，缺配置时回落默认值。 */
export function readConfigValues(config: Config | undefined): ConfigValues {
  if (config === undefined) return CONFIG_DEFAULTS
  return {
    volume: config.volume.get(),
    completed: { enabled: config.completed.enabled.get() },
    question: { enabled: config.question.enabled.get() },
    approval: { enabled: config.approval.enabled.get() },
    waitForBackground: config.waitForBackground.get(),
    waitForSubagents: config.waitForSubagents.get(),
    repeatIntervalMinutes: config.repeatIntervalMinutes.get(),
    systemNotification: config.systemNotification.get(),
    quietHours: config.quietHours.get(),
  }
}
