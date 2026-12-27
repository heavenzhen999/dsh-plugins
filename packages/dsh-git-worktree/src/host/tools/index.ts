/**
 * 工具面清单：三个 worktree 工具各占一文件，本清单导出注册单元数组。
 *
 * @module dsh-git-worktree/host/tools
 */
import { registerWorktreeCreate } from './worktree-create.ts'
import { registerWorktreeList } from './worktree-list.ts'
import { registerWorktreeStatus } from './worktree-status.ts'
import type { CordisContext } from './tool-context.ts'

/** 管理器类型：取本面动作文件签名的第二参数（面清单不 import `behaviors/`，需求 6.1）。 */
export type WorktreeManager = Parameters<typeof registerWorktreeCreate>[1]

/** 单条注册单元：`tool` 取工具名（与动作文件一一对应），`register` 是该动作的注册入口。 */
export interface ToolUnit {
  readonly tool: 'worktree_create' | 'worktree_list' | 'worktree_status'
  readonly register: (ctx: CordisContext, manager: WorktreeManager) => void
}

/** 面清单：每动作一条，顺序即注册顺序。 */
export const TOOL_UNITS: readonly ToolUnit[] = [
  { tool: 'worktree_create', register: registerWorktreeCreate },
  { tool: 'worktree_list', register: registerWorktreeList },
  { tool: 'worktree_status', register: registerWorktreeStatus },
]

/** 注册本面全部工具（组合根调用点）：按 `TOOL_UNITS` 顺序逐个注册。 */
export function registerTools(ctx: CordisContext, manager: WorktreeManager): void {
  for (const unit of TOOL_UNITS) unit.register(ctx, manager)
}
