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

/** 设置表单 schema 片：音量与三行事件全部标 volatile，默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  volume: z.number().min(0).max(100).default(CONFIG_DEFAULTS.volume).volatile(),
  completed: eventRowSchema('completed'),
  question: eventRowSchema('question'),
  approval: eventRowSchema('approval'),
}

/** 配置 schema 片（无进程内字段）。 */
const configPlain = {}

/** 插件配置 schema（模块根导出，收窄值面）：值域与默认值全部取自 `CONFIG_DEFAULTS`。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
