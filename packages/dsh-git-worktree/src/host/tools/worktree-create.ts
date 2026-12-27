/**
 * 模型面向的 worktree 动作：创建任务隔离的 worktree。
 * 破坏性 / 收尾动作（remove、finish、bring-back）刻意不暴露：它们仅人类命令可达。
 *
 * @module dsh-git-worktree/host/tools/worktree-create
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { WorktreeManager } from '../behaviors/manager.ts'
import { renderJson } from '../behaviors/util.ts'
import { resolveCwd } from './resolve-cwd.ts'
import type { CordisContext } from './tool-context.ts'

/** 把建 worktree 的工具挂到宿主工具面。 */
export function registerWorktreeCreate(ctx: CordisContext, manager: WorktreeManager): void {
  ctx.tools.register(
    defineTool({
      name: 'worktree_create',
      description:
        '创建任务隔离的 worktree：在当前 Git 仓库新建独立 git worktree。name 同时是分支名与相对路径（支持斜杠分层），位于 <仓库>/.dsh/worktree/<name>；改动不影响主工作区，会话持续在返回的 checkout 内工作。类似 Qoder 的 Worktree 执行环境与 Codex 的永久 worktree。',
      parameters: {
        name: {
          type: 'string',
          required: true,
          description:
            '分支名与 worktree 相对路径（支持斜杠分层，如 refactor/logging → 分支 refactor/logging，路径 .dsh/worktree/refactor/logging）。遵循 git ref 规则：段由字母/数字/._- 组成，禁止开头/结尾斜杠、..、反斜杠、段尾点；保留名 manifest/manifest.json 不可用。',
        },
        baseCommit: {
          type: 'string',
          description:
            '起始提交 / 起始分支（commit-ish；缺省当前 HEAD）。GUI「基于分支」下拉显式选中本地分支时传入该分支短名（如 feat/add-log-msg）。',
        },
        includeUncommitted: {
          type: 'boolean',
          description: '是否把主工作区未提交的改动复制进新 worktree（缺省 false）。',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: { type: 'string', required: true },
            path: { type: 'string', required: true },
            branch: { type: 'string', required: true },
            repoRoot: { type: 'string', required: true },
            baseCommit: { type: 'string', required: true },
            createdAt: { type: 'string', required: true },
          },
        },
        render: (_args: unknown, value: unknown) => renderJson(value),
      },
      async execute(args: Record<string, unknown>, exec: { agent?: unknown; signal?: AbortSignal }) {
        const cwd = resolveCwd(exec, ctx)
        if (!cwd) throw new Error('无法确定当前会话的工作目录')
        const result = await manager.create({
          name: args.name as string,
          baseCommit: args.baseCommit as string | undefined,
          includeUncommitted: args.includeUncommitted === true,
          cwd,
          createdBy: (exec.agent as { session?: { id?: string } })?.session?.id ?? null,
          signal: exec.signal,
        })
        return {
          name: result.worktree.name,
          path: result.worktree.path,
          branch: result.worktree.branch,
          repoRoot: result.repoRoot,
          baseCommit: result.worktree.baseCommit,
          createdAt: result.worktree.createdAt,
        }
      },
      presentCall: (args: Record<string, unknown>) => ({
        card: 'generic' as const,
        title: 'Create task worktree',
        kind: 'other' as const,
        rawInput: args,
      }),
      // 输出 schema 沿用参数 DSL 的「属性上标 required: true」写法；`const O` 按字面量最窄推断。
      // schema 在 defineTool 的内部 JSON Schema 验证器中运行时校验。
    }),
  )
}
