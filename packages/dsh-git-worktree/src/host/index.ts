/**
 * 插件入口：为 DSH 提供任务级 git worktree 隔离，checkout 位于 `<仓库>/.dsh/worktree/` 下。
 *
 * @module dsh-git-worktree/host
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-llm/types'
import type { Context } from '@deepseek-ai/cordis'
import { registerCommands, type ArmedPayload } from './commands/index.ts'
import { registerForkInherit, type ForkInheritEventBus } from './behaviors/fork-inherit.ts'
import { createSubprocessRunner } from './behaviors/git.ts'
import { createWorktreeManager } from './behaviors/manager.ts'
import { registerWorktreeLookup } from './behaviors/lookup-service.ts'
import { buildWorktreeInstruction } from './behaviors/worktree-instruction.ts'
import { DEFAULT_DIR_NAME } from '../shared/dir-name.ts'
import type { Config } from '../shared/types/index.ts'
import { registerTools } from './tools/index.ts'
import { registerWorkspaceHooks } from './behaviors/workspace.ts'
import { isDirectoryPath } from '@heavenzhen999/dsh-plugin-shared'
import { makeRoutes } from './routes/index.ts'

// 拉取 `dsh-host-webserver` 对 cordis Context 的合并声明（`ctx.webServer` 类型）；必须 type-only。
import type {} from '@deepseek-ai/dsh-host-webserver'

/** Node 半区依赖的宿主服务名清单。 */
export const inject = ['tools', 'commands', 'subprocess', 'webServer']

/** 再导出配置面 schema：loader 从模块根导出读 `Config`，`dsh-settings` 由此投影 volatile 字段。 */
export { Config } from './behaviors/config.ts'

const PLUGIN_ID = 'dsh-git-worktree'

/** 会话格式 v4 要求 source 自持生产者 kind（拒绝兜底 `plugin`），第三方插件口径 = `plugin:<包名>`。 */
declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'plugin:dsh-git-worktree': WorktreeMessageSource
  }
}

/** 本插件注入的会话上下文：worktree 指令（instructions）或失败提示（notice）。 */
export type WorktreeMessageSource =
  | { kind: 'plugin:dsh-git-worktree'; form: 'instructions' }
  | { kind: 'plugin:dsh-git-worktree'; form: 'notice'; summary: string }

interface SessionsLike {
  get?(id: string): { header?: { cwd?: unknown } } | undefined
}

interface AgentsLike {
  get?(id: string): { inject(message: unknown): void } | undefined
}

/** 把插件挂载到 cordis 宿主 context，配置由 loader 按本包 `Config` schema 解析后传入。 */
export function apply(ctx: Context, config: Config): void {
  const dirName = config.dirName.trim() || DEFAULT_DIR_NAME
  const runner = createSubprocessRunner(ctx)
  // manager 是纯工厂（拿不到 ctx）：日志出口由持有 ctx 的组合根在此注入，未传则静默。
  const manager = createWorktreeManager({
    git: runner,
    dirName,
    warn: (message) => {
      ctx.logger.warn(message)
    },
  })
  registerTools(ctx, manager)
  // 只读服务 `worktreeLookup`：服务是 sessions 的惰性可选读取，故 inject 数组不变。
  registerWorktreeLookup(ctx, manager)

  // workspace hooks 单次构建：commands（remove/prune 归档 + unregister）与 routes 两处复用同一实例。
  const workspaceHooks = registerWorkspaceHooks(ctx)

  // 设置表单（dsh 0.1.7 范式）：模块根导出的 `Config` 即全部凭据，命名空间 = profile 条目 id。

  // fork-inherit：父会话归属命中时给 fork 子会话补 manifest 记录，异常绝不冒泡；开关关闭时摘除处理器。
  const forkInheritDeps = {
    lookupParent: async (parentId: string) => {
      // cwd 取父会话的会话 cwd（fork 继承 cwd：UP packages/api/session-controller/src/commands.ts:284 → 父子同 cwd）。
      const parentCwd = (ctx.get('sessions') as SessionsLike | undefined)?.get?.(parentId)?.header?.cwd
      const cwd = typeof parentCwd === 'string' && parentCwd.length > 0 ? parentCwd : undefined
      if (cwd === undefined) return null
      try {
        const hit = await manager.lookupBySession({ cwd, sessionId: parentId })
        return hit === null ? null : { name: hit.entry.name, path: hit.path }
      } catch {
        return null // GIT_FAILED / MANIFEST_CORRUPT 归一（范式 PKG packages/dsh-git-worktree/src/host/behaviors/lookup-service.ts:94-96）
      }
    },
    bind: async (input: { name: string; path: string; cwd: string; createdBy: string }) => {
      await manager.bindExisting(input)
    },
    sessionCwd: (id: string) => {
      const cwd = (ctx.get('sessions') as SessionsLike | undefined)?.get?.(id)?.header?.cwd
      return typeof cwd === 'string' && cwd.length > 0 ? cwd : undefined
    },
    agentOf: (id: string) => (ctx.get('agents') as AgentsLike | undefined)?.get?.(id),
    warn: (message: string) => {
      ctx.logger.warn(message)
    },
  }
  let disposeForkInherit: (() => void) | undefined
  const syncForkInherit = (): void => {
    if (config.forkInherit.get()) {
      if (disposeForkInherit === undefined)
        disposeForkInherit = registerForkInherit(ctx as unknown as ForkInheritEventBus, forkInheritDeps)
      return
    }
    if (disposeForkInherit === undefined) return
    disposeForkInherit()
    disposeForkInherit = undefined
  }
  // 配置卡保存是 volatile 变更，不重跑 apply：随 loader/volatile-update 按新值挂/摘继承处理器。
  const events = ctx as unknown as { on(event: 'loader/volatile-update', listener: () => void): unknown }
  events.on('loader/volatile-update', () => {
    syncForkInherit()
  })
  syncForkInherit()

  const armed = new Map<string, ArmedPayload>()

  const actions = {
    arm(sessionId: string, payload: ArmedPayload) {
      armed.set(sessionId, payload)
    },
    disarm(sessionId: string) {
      armed.delete(sessionId)
    },
  }

  ctx.on('agent/inbox/inserted', ({ agent, message }) => {
    const pending = armed.get(agent.id)
    if (pending === undefined) return
    // 仅真正的用户提示触发注入；生产者提供的上下文或工具结果不触发。
    if (message?.source?.kind !== 'user') return
    agent.inject(
      createUserMessage({
        content: [{ type: 'text', text: buildWorktreeInstruction(pending) }],
        source: { kind: `plugin:${PLUGIN_ID}`, form: 'instructions' },
      }),
    )
    armed.delete(agent.id) // one-shot 消费（同步，宿主不保证幂等——自管）
  })

  ctx.on('agent/disposed', ({ agent }) => {
    armed.delete(agent.id)
  })

  registerCommands(ctx, manager, actions, workspaceHooks)

  // host 只读端点挂载（`makeRoutes`）：manager 复用上方同一实例，禁止另建。
  ctx.effect(
    () =>
      makeRoutes({
        manager,
        dirExists: isDirectoryPath,
        // 按 sessionId 解析 worktree 路径（sessions 惰性取，异常归一为 null）；会话解析只在装配层发生，routes 不持有 ctx。
        lookupSession: async (sessionId) => {
          const cwd = (ctx.get('sessions') as SessionsLike | undefined)?.get?.(sessionId)?.header?.cwd
          if (typeof cwd !== 'string' || cwd.length === 0) return null
          const hit = await manager.lookupBySession({ cwd, sessionId })
          return hit === null ? null : hit.path
        },
        // 目标会话存在性判据（fail-open）：服务缺席或查询抛错即视为存在，交给 `bindExisting` 的 path 受管性裁决。
        sessionExists: (sessionId) => {
          try {
            const sessions = ctx.get('sessions') as SessionsLike | undefined
            if (sessions?.get === undefined) return true
            return sessions.get(sessionId) !== undefined
          } catch {
            return true
          }
        },
        // 武装 reuse 必须复用 apply 内的 armed 单实例：另建 Map 会让消费者读写两个 Map，功能静默失效。
        armMode: (sessionId, payload) => actions.arm(sessionId, payload),
        // 绑定失败时在目标会话内插一条 `plugin:<id>` 提示；提示失败绝不影响 HTTP 响应，只降级为 `logger.warn`。
        notifyFailure: (sessionId, message) => {
          try {
            const agents = ctx.get?.('agents') as AgentsLike | undefined
            const agent = agents?.get?.(sessionId)
            if (agent !== undefined) {
              agent.inject(
                createUserMessage({
                  content: [{ type: 'text', text: message }],
                  source: { kind: `plugin:${PLUGIN_ID}`, form: 'notice', summary: message.slice(0, 120) },
                }),
              )
              return
            }
            ctx.logger?.warn?.(message)
          } catch (error) {
            try {
              ctx.logger?.warn?.(`activate notify failed: ${String(error)}`)
            } catch {
              /* 兜底静默 */
            }
          }
        },
        archiveSessions: (path) => workspaceHooks.archiveSessionsUnder(path),
        countSessions: (path) => workspaceHooks.sessionCountUnder(path),
        unregister: (path) => workspaceHooks.unregister(path),
      }).routes.map((route) => ctx.webServer.register(route)),
    'dsh-git-worktree: routes',
  )
}
