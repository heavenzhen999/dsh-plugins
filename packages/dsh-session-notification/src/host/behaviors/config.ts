/**
 * 进程侧面配置 schema 面：字段、默认值与值域全部取自共用面 `CONFIG_DEFAULTS`。
 *
 * @module dsh-session-notification/host/behaviors/config
 */
// 值面类型以 `ConfigShape` 别名引入：本地 `export const Config`（schema 值）与值面类型同名，且该名不可改（包根原样再导出）。
import { CONFIG_DEFAULTS } from '../../shared/config.ts'
import type { EventKind } from '../../shared/sound.ts'
// 值导入 schemastery：`src/client/**` 不得以任何形式引用本文件（含 `import type`），否则校验库被拖进 client bundle。
import z from '@deepseek-ai/schemastery'

/** 单类事件 schema 行：`enabled` 叶子标 `.volatile()`（volatile 只能落叶子，`validateVolatileSchema` 禁止嵌套）；不加 `z` 注解，volatile 输出是引用、注解必 TS2322。 */
function eventRowSchema(kind: EventKind) {
  return z
    .object({
      enabled: z.boolean().default(CONFIG_DEFAULTS[kind].enabled).volatile(),
    })
    .default(CONFIG_DEFAULTS[kind])
}

/** 未处理重复提醒的封闭取值域：`0` 表示关闭，其余按该间隔重复；成员与 `REPEAT_INTERVAL_MINUTES` 由测试守住同源。 */
const repeatIntervalSchema = z
  .union([z.const(0), z.const(5), z.const(10), z.const(15), z.const(30)])
  .default(CONFIG_DEFAULTS.repeatIntervalMinutes)
  .volatile()

/** 设置表单 schema 片：音量、三行事件与五项提醒策略全部标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  volume: z.number().min(0).max(100).default(CONFIG_DEFAULTS.volume).volatile(),
  completed: eventRowSchema('completed'),
  question: eventRowSchema('question'),
  approval: eventRowSchema('approval'),
  waitForBackground: z.boolean().default(CONFIG_DEFAULTS.waitForBackground).volatile(),
  waitForSubagents: z.boolean().default(CONFIG_DEFAULTS.waitForSubagents).volatile(),
  repeatIntervalMinutes: repeatIntervalSchema,
  systemNotification: z.boolean().default(CONFIG_DEFAULTS.systemNotification).volatile(),
  // 静音时段原文存取，不加上限：R-HOST-CONFIG-FILE 禁止空默认值字段带 min/max 约束，长度上限由 shared/quiet-hours.ts 的解析器承担。
  quietHours: z.string().default(CONFIG_DEFAULTS.quietHours).volatile(),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 插件配置 schema（模块根导出，收窄值面）：值域与默认值全部取自 `CONFIG_DEFAULTS`。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
