/**
 * dsh-ui-plus — host 半区：向 loader 暴露 `Config` schema，供 Host 派生设置表单。
 *
 * @module dsh-ui-plus/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Config } from '../shared/types/index.ts'

/**
 * 重新导出 schema：loader 从模块根导出读 `Config`（`resolveConfig(fiber.runtime, …)`），
 * 与 `llm-deepseek` 等官方函数式插件同款形态。
 */
export { Config } from './behaviors/config.ts'

/** client 半区经 `configForms` 读同一份数据，故此处不消费。 */
export function apply(_ctx: Context, _config: Config): void {}
