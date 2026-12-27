/**
 * host 只读服务 `worktreeLookup`：面向其他插件 host 半区，回答会话是否落在本插件管理的 worktree 内。
 *
 * @module dsh-git-worktree/host/behaviors/lookup-service
 */
import type { WorktreeManager } from './manager.ts'

/** 对外 manifest 记录（**精确 7 字段**，不含 path —— path 在顶层）。 */
export interface WorktreeLookupManifest {
  name: string
  branch: string
  baseCommit: string
  createdAt: string
  createdBy: string | null
  state: string
  permanent: boolean
}

/** 对外返回载荷。 */
export interface WorktreeLookupResult {
  isWorktree: boolean
  /** 命中时为该 manifest 记录的绝对路径；未命中恒 null。 */
  path: string | null
  /** 命中时的 manifest 记录；未命中恒 null。同 path 多条时返回 `createdAt` 最早那条，故 `createdBy` 未必是查询会话。 */
  manifest: WorktreeLookupManifest | null
}

/** `worktreeLookup` 服务形状（长期兼容面）。 */
export interface WorktreeLookupService {
  /** 按会话 cwd 精确命中 worktree checkout（语义冻结）。 */
  lookup(sessionId: string): Promise<WorktreeLookupResult>
  /** 按 manifest 绑定关系查该会话的 worktree checkout；空态恒不抛。 */
  lookupBySession(sessionId: string): Promise<WorktreeLookupResult>
}

/** 本模块消费的 ctx 子集（结构化类型；真源为 cordis Context）。 */
export interface LookupContext {
  get?(key: string): unknown
  provide(name: string, value: unknown): () => void
  effect(callback: () => unknown, label?: string): unknown
}

interface SessionsLike {
  get?(id: string): { header?: { cwd?: unknown } } | undefined
}

/** 空态常量：每次返回浅拷贝，避免调用方改到共享对象。 */
const EMPTY_RESULT: WorktreeLookupResult = Object.freeze({
  isWorktree: false,
  path: null,
  manifest: null,
})
const emptyResult = (): WorktreeLookupResult => ({ ...EMPTY_RESULT })

/** 注册只读服务 `worktreeLookup`，依赖宿主提供的 `provide` 与 `effect`。 */
export function registerWorktreeLookup(ctx: LookupContext, manager: WorktreeManager): void {
  const lookup = async (sessionId: string): Promise<WorktreeLookupResult> => {
    // 整段兜底：sessions 形状漂移（`get` 缺失 / 非函数）也在归一范围内。
    try {
      const cwd = (ctx.get?.('sessions') as SessionsLike | undefined)?.get?.(sessionId)?.header?.cwd
      if (typeof cwd !== 'string' || cwd.length === 0) return emptyResult()
      const hit = await manager.lookup({ cwd })
      if (hit === null) return emptyResult()
      const { name, branch, baseCommit, createdAt, createdBy, state, permanent } = hit.entry
      return {
        isWorktree: true,
        path: hit.path,
        manifest: { name, branch, baseCommit, createdAt, createdBy, state, permanent },
      }
    } catch {
      return emptyResult() // GIT_FAILED / MANIFEST_CORRUPT / 任何异常 → 空态，永不冒泡
    }
  }

  const lookupBySession = async (sessionId: string): Promise<WorktreeLookupResult> => {
    // 整段兜底：sessions 形状漂移、cwd 缺失、manager 抛错，全部归一为空态（对外契约的唯一闭合点）。
    try {
      // 入参自守：非 string / 空串 → 空态，不触 manager。
      if (typeof sessionId !== 'string' || sessionId.length === 0) return emptyResult()

      // 惰性取会话 cwd（不写进 inject）：worktree 会话此处仍是主仓路径，恰是 `resolveRepoRoot` 的入参。
      const cwd = (ctx.get?.('sessions') as SessionsLike | undefined)?.get?.(sessionId)?.header?.cwd
      if (typeof cwd !== 'string' || cwd.length === 0) return emptyResult()

      const hit = await manager.lookupBySession({ cwd, sessionId })
      if (hit === null) return emptyResult()

      const { name, branch, baseCommit, createdAt, createdBy, state, permanent } = hit.entry
      return {
        isWorktree: true,
        path: hit.path,
        manifest: { name, branch, baseCommit, createdAt, createdBy, state, permanent },
      }
    } catch {
      return emptyResult() // GIT_FAILED / MANIFEST_CORRUPT / 任何异常 → 空态，永不冒泡
    }
  }

  // 同名重复 provide 会 throw（`UP vendor/cordis/src/reflect.ts:36-44`）→ 必须包进 effect 取生命周期归属。
  ctx.effect(() => ctx.provide('worktreeLookup', { lookup, lookupBySession }), 'dsh-git-worktree: worktreeLookup')
}
