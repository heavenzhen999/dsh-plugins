/**
 * 模式注入文本：创建 + 在 checkout 内工作，不含收尾提示。
 *
 * @module dsh-git-worktree/host/behaviors/worktree-instruction
 */
import type { ArmedPayload } from '../commands/index.ts'

/** 每种 kind 恰好两句，且禁出现「提醒 / 收尾 / bring-back / remove / 清理 / 任务完成」（测试断言）。 */
export function buildWorktreeInstruction(payload: ArmedPayload): string {
  if (payload.kind === 'reuse') {
    return `本次对话以任务 worktree 模式开始：本次对话的工作请在已存在 checkout "${payload.path}"（绝对路径）内进行。不要在所在主工作区散落改动，也不要调用 worktree_create 新建。`
  }
  const name = payload.name
  // create 具名两变体：baseCommit 有值时模型在 worktree_create 上传，缺省 = 当前分支（HEAD 语义）。
  if (payload.baseCommit !== undefined && payload.baseCommit !== '') {
    return `本次对话以任务 worktree 模式开始：请在本轮最先调用 worktree_create 创建分支名为 "${name}" 的任务 worktree，baseCommit 传 "${payload.baseCommit}"（分支名统一以 worktree/ 开头），创建后本次对话的工作请在返回的 worktree 路径（用绝对路径）内进行，不要在主工作区散落改动。`
  }
  return `本次对话以任务 worktree 模式开始：请在本轮最先调用 worktree_create 创建分支名为 "${name}" 的任务 worktree（分支名统一以 worktree/ 开头），创建后本次对话的工作请在返回的 worktree 路径（用绝对路径）内进行，不要在主工作区散落改动。`
}
