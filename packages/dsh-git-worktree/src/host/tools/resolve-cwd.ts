/**
 * 三个 worktree 动作共用的 cwd 解析：先读 agent 会话的 cwd，再兜底 `ctx.get('sessions')`。
 *
 * @module dsh-git-worktree/host/tools/resolve-cwd
 */
import { sessionCwdOf } from '../behaviors/util.ts'
import type { CordisContext } from './tool-context.ts'

/** 取会话工作目录：会话侧与宿主侧两路依次兜底。 */
export function resolveCwd(exec: { agent?: unknown }, ctx: CordisContext): string | undefined {
  return (
    sessionCwdOf(exec.agent as Parameters<typeof sessionCwdOf>[0]) ??
    ctx?.get?.('sessions')?.get((exec.agent as { session?: { id?: string } })?.session?.id ?? '')?.header?.cwd
  )
}
