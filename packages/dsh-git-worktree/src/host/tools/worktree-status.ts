/**
 * 模型面向的 worktree 动作：查询单个 worktree 的状态。
 * 破坏性 / 收尾动作（remove、finish、bring-back）刻意不暴露：它们仅人类命令可达。
 *
 * @module dsh-git-worktree/host/tools/worktree-status
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { WorktreeManager } from '../behaviors/manager.ts'
import { renderJson } from '../behaviors/util.ts'
import { resolveCwd } from './resolve-cwd.ts'
import type { CordisContext } from './tool-context.ts'

/** 把查 worktree 状态的工具挂到宿主工具面。 */
export function registerWorktreeStatus(ctx: CordisContext, manager: WorktreeManager): void {
  ctx.tools.register(
    defineTool({
      name: 'worktree_status',
      description: '查询一个 worktree 的状态；不传 name 时返回当前会话所在 worktree。',
      parameters: {
        name: {
          type: 'string',
          description: 'worktree 名（缺省：当前会话所在 worktree）。',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            worktree: {
              oneOf: [
                { type: 'null' },
                {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string', required: true },
                    path: { type: 'string', required: true },
                    branch: { type: 'string', required: true },
                    baseCommit: { type: 'string', required: true },
                    createdAt: { type: 'string', required: true },
                    createdBy: { oneOf: [{ type: 'string' }, { type: 'null' }] },
                    state: { type: 'string', required: true },
                    permanent: { type: 'boolean', required: true },
                    exists: { type: 'boolean' },
                    head: { type: 'string' },
                    dirty: { type: 'boolean' },
                  },
                },
              ],
            },
          },
        },
        render: (_args: unknown, value: unknown) => renderJson(value),
      },
      async execute(args: Record<string, unknown>, exec: { agent?: unknown; signal?: AbortSignal }) {
        const cwd = resolveCwd(exec, ctx)
        if (!cwd) throw new Error('无法确定当前会话的工作目录')
        return await manager.status({ name: args.name as string | undefined, cwd, signal: exec.signal })
      },
      presentCall: (args: Record<string, unknown>) => ({
        card: 'generic' as const,
        title: 'Worktree status',
        kind: 'other' as const,
        rawInput: args,
      }),
    }),
  )
}
