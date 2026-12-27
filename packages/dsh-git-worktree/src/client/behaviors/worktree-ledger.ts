/**
 * 客户端 worktree 识别：从会话 transcript 的成功 `worktree_create` 打标签，不注册 workspace。
 *
 * @module dsh-git-worktree/client/behaviors/worktree-ledger
 */

const WORKTREE_PATH = /[\\/]\.dsh[\\/]worktree[\\/](.+)$/u

/** 从受管 checkout 内运行的会话 cwd 中提取 worktree 名称，本地会话返回 undefined。 */
export function worktreeNameOfCwd(cwd: string | undefined): string | undefined {
  if (typeof cwd !== 'string' || cwd === '') return undefined
  const match = WORKTREE_PATH.exec(cwd)
  return match === null ? undefined : match[1].replace(/[\\/]+$/u, '')
}
