/**
 * 命令面清单：`/worktree`（9 个子命令与别名）独占一文件，本清单导出注册单元数组。
 *
 * @module dsh-git-worktree/host/commands
 */
import type { Context } from '@deepseek-ai/cordis'
import { registerWorktreeCommand } from './worktree.ts'

/** 管理器类型取动作文件签名的第二参数：面清单不 import `behaviors/`。 */
export type WorktreeManager = Parameters<typeof registerWorktreeCommand>[1]

/** `ArmedPayload` 原样再导出：组合根只经本清单取命令面符号。 */
export type { ArmedPayload } from './worktree.ts'

/** 单条注册单元：`command` 取命令名（与动作文件一一对应），`register` 是该命令的注册入口。 */
export interface CommandUnit {
  readonly command: 'worktree'
  readonly register: typeof registerWorktreeCommand
}

/** 面清单：每命令一条，顺序即注册顺序。 */
export const COMMAND_UNITS: readonly CommandUnit[] = [{ command: 'worktree', register: registerWorktreeCommand }]

/** 注册本面全部命令（组合根调用点）：按 `COMMAND_UNITS` 顺序逐个注册。 */
export function registerCommands(
  ctx: Context,
  manager: WorktreeManager,
  modeActions?: Parameters<typeof registerWorktreeCommand>[2],
  hooks?: Parameters<typeof registerWorktreeCommand>[3],
): void {
  for (const unit of COMMAND_UNITS) unit.register(ctx, manager, modeActions, hooks)
}
