/**
 * 模型面向的 worktree 动作：列出受管理的 worktree。
 * 破坏性 / 收尾动作（remove、finish、bring-back）刻意不暴露：它们仅人类命令可达。
 *
 * @module dsh-git-worktree/host/tools/worktree-list
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { WorktreeManager } from '../behaviors/manager.ts'
import { renderJson } from '../behaviors/util.ts'
import { resolveCwd } from './resolve-cwd.ts'
import type { CordisContext } from './tool-context.ts'

/** 把列 worktree 的工具挂到宿主工具面。 */
export function registerWorktreeList(ctx: CordisContext, manager: WorktreeManager): void {
  ctx.tools.register(
    defineTool({
      name: 'worktree_list',
      description: '列出当前仓库所有受管理的任务 worktree（名字、路径、分支、提交、dirty 状态）。',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            repoRoot: { type: 'string', required: true },
            dir: { type: 'string', required: true },
            worktrees: {
              type: 'array',
              required: true,
              items: {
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
                  exists: { type: 'boolean', required: true },
                  head: { type: 'string' },
                  dirty: { type: 'boolean' },
                },
              },
            },
          },
        },
        render: (_args: unknown, value: unknown) => renderJson(value),
      },
      async execute(_args: Record<string, unknown>, exec: { agent?: unknown; signal?: AbortSignal }) {
        const cwd = resolveCwd(exec, ctx)
        if (!cwd) throw new Error('无法确定当前会话的工作目录')
        // manager.list 返回 WorktreeListItem 超集（managed/state 等）；工具输出 schema
        // 是 additionalProperties:false 白名单 → 投影回 字段（permanent 恒 true，缺失值补 ''）。
        const { repoRoot, dir, worktrees } = await manager.list(cwd, exec.signal)
        return {
          repoRoot,
          dir,
          worktrees: worktrees.map((w) => ({
            name: w.name,
            path: w.path,
            branch: w.branch ?? '',
            baseCommit: w.baseCommit ?? '',
            createdAt: w.createdAt ?? '',
            createdBy: w.createdBy,
            state: w.state,
            permanent: true,
            exists: w.exists,
            head: w.head ?? '',
            dirty: w.dirty,
          })),
        }
      },
      presentCall: () => ({
        card: 'generic' as const,
        title: 'List task worktrees',
        kind: 'other' as const,
      }),
    }),
  )
}
