/**
 * 设置表单 schema：`dsh-settings` 从 `fiber.runtime.Config` 投影 volatile 字段派生表单，表单命名空间 = profile 条目 id。
 *
 * @module dsh-git-worktree/host/behaviors/config
 */
// 进程侧面约束：本文件不得被 `src/client/` 下任何文件引用（含 `import type`），否则 schema 依赖进 client bundle。
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

/** 五开关逐个标 `.volatile()` 进设置表单；默认值取自 `CONFIG_DEFAULTS`。 */
const configForm = {
  showSessionBadge: z.boolean().default(CONFIG_DEFAULTS.showSessionBadge).volatile(),
  showForkEntries: z.boolean().default(CONFIG_DEFAULTS.showForkEntries).volatile(),
  forkInherit: z.boolean().default(CONFIG_DEFAULTS.forkInherit).volatile(),
  showArmingPanel: z.boolean().default(CONFIG_DEFAULTS.showArmingPanel).volatile(),
  showWorkspaceMenuRow: z.boolean().default(CONFIG_DEFAULTS.showWorkspaceMenuRow).volatile(),
}

/** `dirName` 走 composition 配置、不进设置卡，故片内节点一律不标记 `.volatile()`。 */
const configPlain = {
  dirName: z.string().min(1).max(128).default(CONFIG_DEFAULTS.dirName),
}

/** 两片只能摊平合并：loader 只读模块根的 `Config`，嵌套会改掉 yml 的 `config:` 形状并多出表单分组。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
