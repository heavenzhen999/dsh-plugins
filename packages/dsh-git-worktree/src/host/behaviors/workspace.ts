/**
 * worktree 的 workspace 注册 hooks（DSH workspaceRegistry）；一切操作 best-effort，绝不失败 git 操作。
 *
 * @module dsh-git-worktree/host/behaviors/workspace
 */
// 硬红线：本模块只提供 hooks；任何 create 流程不得自动调用 register。
import type { WorktreeEntry } from './manager.ts'

interface WorkspaceLike {
  id: string
  defaultEnvironmentId?: string
  sessionIds?: readonly string[]
}

interface EnvironmentsLike {
  mainDirectory(id: string): string
}

interface RegistryLike {
  create(path: string, title?: string): Promise<unknown>
  resolveByPath(path: string): Promise<WorkspaceLike | undefined>
  delete(id: string): Promise<unknown>
  /** 可选：不参与 isRegistryLike 判定；list() 的按目录命中依赖它读取工作区主目录。 */
  environments?: EnvironmentsLike
  /** 可选：不参与 isRegistryLike 判定（缺失时退回 resolveByPath 枚举）。 */
  list?(): WorkspaceLike[]
  /** 可选：不参与 isRegistryLike 判定（缺失时归档整体降级为 no-op）。 */
  archiveSession?(sessionId: string): Promise<unknown>
}

function isRegistryLike(value: unknown): value is RegistryLike {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof (value as Record<string, unknown>).create === 'function' &&
    typeof (value as Record<string, unknown>).resolveByPath === 'function' &&
    typeof (value as Record<string, unknown>).delete === 'function'
  )
}

interface HookContext {
  get?(key: string): unknown
  /** 可选日志出口；缺失即静默（仅归档非预期错误时使用）。 */
  logger?: { warn(msg: string): void }
}

/** `WorkspaceUnknownSessionError` 只按错误 name 字面量识别（禁 import 宿主类）：session 已删，归档属幂等无操作。 */
function isUnknownSession(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'WorkspaceUnknownSessionError'
  )
}

/** 把 worktree 纳入 DSH workspace 的钩子面：注册与移除。 */
export interface WorkspaceHooks {
  /** 将 worktree 路径注册为 DSH workspace，名称为 `[worktree] <name>`。 */
  register(entry: WorktreeEntry): Promise<void>
  unregister(path: string): Promise<void>
  /** best-effort：归档该路径注册 workspace 下的全部 session；返回枚举到的会话数。 */
  archiveSessionsUnder(path: string): Promise<number>
  /** 只读计数：该路径注册 workspace 下的 session 数；无注册/服务缺失 → 0，永不抛。 */
  sessionCountUnder(path: string): Promise<number>
}

/** 基于 registry 服务构建 workspace hooks，经 `ctx.get` 动态读取，缺失的服务静默降级。 */
export function registerWorkspaceHooks(ctx: HookContext): WorkspaceHooks {
  const registry = (): RegistryLike | undefined => {
    const raw = ctx.get ? ctx.get('workspaceRegistry') : undefined
    return isRegistryLike(raw) ? raw : undefined
  }

  /** 枚举路径下的 session id：`list()` 可用即按默认环境主目录命中（多工作区同目录时并集去重；不回退）；否则 `resolveByPath()`；都不可用 → `[]`。永不抛。 */
  const sessionsUnder = async (service: RegistryLike, path: string): Promise<readonly string[]> => {
    if (typeof service.list === 'function') {
      try {
        const environments = service.environments
        if (environments === undefined) return []
        const ids = new Set<string>()
        for (const entity of service.list()) {
          if (entity?.defaultEnvironmentId === undefined) continue
          if (environments.mainDirectory(entity.defaultEnvironmentId) !== path) continue
          for (const sessionId of entity.sessionIds ?? []) ids.add(sessionId)
        }
        return [...ids]
      } catch {
        return []
      }
    }
    try {
      const entity = await service.resolveByPath(path)
      return entity?.sessionIds ?? []
    } catch {
      return []
    }
  }

  const warn = (message: string): void => {
    if (typeof ctx.logger?.warn === 'function') ctx.logger.warn(message)
  }

  return {
    async register(entry: WorktreeEntry): Promise<void> {
      const service = registry()
      if (!service) return
      try {
        await service.create(entry.path, `[worktree] ${entry.name}`)
      } catch {
        // Best-effort：持久性在磁盘上。
      }
    },

    async unregister(path: string): Promise<void> {
      const service = registry()
      if (!service) return
      try {
        const workspace = await service.resolveByPath(path)
        if (workspace !== undefined) await service.delete(workspace.id)
      } catch {
        // 过时的注册是无害的。
      }
    },

    /** 归档全部 session（删除成功后、`unregister` 之前调用）；unknown-session 静默、其余 warn、永不 rethrow。 */
    async archiveSessionsUnder(path: string): Promise<number> {
      const service = registry()
      if (!service) return 0
      const archive = service.archiveSession
      if (typeof archive !== 'function') return 0
      const sessionIds = await sessionsUnder(service, path)
      for (const sessionId of sessionIds) {
        try {
          await archive(sessionId)
        } catch (error) {
          if (isUnknownSession(error)) continue
          warn(`[dsh-git-worktree] archive session "${sessionId}" under "${path}" failed: ${String(error)}`)
        }
      }
      return sessionIds.length
    },

    async sessionCountUnder(path: string): Promise<number> {
      const service = registry()
      if (!service) return 0
      const sessionIds = await sessionsUnder(service, path)
      return sessionIds.length
    },
  }
}
