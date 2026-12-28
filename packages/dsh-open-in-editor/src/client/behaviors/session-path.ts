/**
 * dsh-open-in-editor — 会话工作空间路径解析（纯函数模块）。
 *
 * @module dsh-open-in-editor/client/behaviors/session-path
 */
import { trimmedText } from '@heavenzhen999/dsh-plugin-shared'

/** 会话 id → worktree 工作空间路径（命中 → 绝对路径；未命中 / 异常 / 非 string → null）。 */
export type LookupWorktreePath = (sessionId: string) => Promise<unknown> | unknown

/** 解析依赖（可选；**安装即整体替代**模块内注册表）。 */
export interface WorkspacePathDeps {
  /** worktree 命中通道：本模块 fail-open 捕获其抛错，并把非 string / 空串 / null 一律当未命中。 */
  lookupWorktreePath?: LookupWorktreePath
  /** 会话 cwd 读取通道：返回 `undefined` / 非 string / 空串 → 视为缺失。 */
  sessionCwd?: (sessionId: string) => string | undefined
}

/** 模块内会话 cwd 注册表（进程内，无持久化、不发请求；只增不减，无 clear/delete 导出）。 */
const registry = new Map<string, string>()

let activeDeps: WorkspacePathDeps | undefined

/** deps 代际令牌：旧 disposer 晚到时不得清掉新 deps（cordis 卸载顺序不保证）。 */
let depsToken: symbol | undefined

/** apply 期安装一次解析依赖；返回 disposer（卸载时调用，登出后 deps 归空）。 */
export function setWorkspacePathDeps(deps: WorkspacePathDeps): () => void {
  const token = Symbol('session-path-deps')
  activeDeps = deps
  depsToken = token
  return () => {
    if (depsToken === token) {
      activeDeps = undefined
      depsToken = undefined
    }
  }
}

/** 会话 cwd 写入模块内注册表（幂等；同 sessionId 重复写 = 覆盖）；旧 Seat 已移除，保留为模块内兜底。 */
export function setSessionCwd(sessionId: string, cwd: string): void {
  registry.set(sessionId, cwd)
}

// 恒 resolve、绝不 reject：fail-open 路径内不 throw、不 console.*（含被捕获的外部错误）。
/** 解析工作空间路径：`path` 优先 → 注入的 worktree 命中 → 会话 cwd → `null`。 */
export async function resolveWorkspacePath(input: {
  path?: string | undefined
  sessionId?: string | undefined
}): Promise<string | null> {
  // 1) 行级场景：path 最高优先；不发起任何查表（也就不会触发对端服务）。
  const explicit = usablePath(input.path)
  if (explicit !== undefined) return explicit

  const sessionId = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''
  if (sessionId === '') return null

  // 3) worktree 命中通道（未安装 deps / 缺席 / 抛错 / 非 string → null，继续回落）。
  const hit = await readWorktreePath(sessionId)
  if (hit !== null) return hit

  const cwd = readSessionCwd(sessionId)
  return cwd !== undefined && cwd !== '' ? cwd : null
}

async function readWorktreePath(sessionId: string): Promise<string | null> {
  // 读一次快照，避免 await 期间 deps 被换掉后前后不一致。
  const deps = activeDeps
  const lookup = deps?.lookupWorktreePath
  if (lookup === undefined) return null
  try {
    return usablePath(await lookup(sessionId)) ?? null
  } catch {
    return null // 捕获一切：不 throw、不 console.error。
  }
}

/**
 * deps **提供了 `sessionCwd`** 时以它为唯一来源（不回读注册表，避免双数据源）；
 * deps 未安装 / 未提供 `sessionCwd`（只给 lookup 的装配形态）→ 注册表兜底。
 */
function readSessionCwd(sessionId: string): string | undefined {
  const deps = activeDeps
  const injected = deps?.sessionCwd
  if (injected !== undefined) {
    try {
      return usablePath(injected(sessionId))
    } catch {
      return undefined
    }
  }
  return usablePath(registry.get(sessionId))
}

/** 统一校验：非 string / trim 后为空 → undefined（实现与九包共用共享包的 `trimmedText`）。 */
const usablePath = trimmedText
