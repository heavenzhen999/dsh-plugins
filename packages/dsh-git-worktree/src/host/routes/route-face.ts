/**
 * 路由面共用助手：依赖面、守卫流水线与错误信封，7 个动作文件共用防双份漂移。
 *
 * @module dsh-git-worktree/host/routes/route-face
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  createRouteErrorWriter,
  guardRoute,
  readObjectBody,
  writeErrorEnvelope,
  writeJson,
  type RouteErrorStatusTable,
} from '@heavenzhen999/dsh-plugin-shared'
import { WorktreeError, type WorktreeManager } from '../behaviors/manager.ts'
import type {
  ManageResult,
  WorktreeBranchesResult,
  WorktreeErrorCode,
  WorktreeErrorDetail,
  WorktreeListResult,
} from '../../shared/protocol.ts'

/** makeRoutes 注入依赖。 */
export interface WorktreeRoutesDeps {
  /** 生产 = WorktreeManager 实例（已绑 subprocess）；测试 = 假 manager（Pick 面覆盖全部读写方法）。 */
  manager: Pick<
    WorktreeManager,
    | 'list'
    | 'listBranches'
    | 'listManagement'
    | 'remove'
    | 'removeExternal'
    | 'purgeOrphanDir'
    | 'clearGhostRecord'
    | 'prune'
    | 'bindExisting' // ← 写侧绑定既有 checkout（幂等落盘）
  >
  /** 目录存在性判定；生产 = 共享包 `isDirectoryPath`，测试 = 内存表。 */
  dirExists: (path: string) => boolean
  /** best-effort 归档该 path 下 session；post-delete 清理，绝不抛。 */
  archiveSessions?: (path: string) => Promise<unknown>
  /** 本层不消费：sessionCount 由 core 合成，保留声明以免破坏装配方。 */
  countSessions?: (path: string) => Promise<number>
  /** 删除后解绑 workspace 注册（best-effort）。 */
  unregister?: (path: string) => Promise<void>
  /** 按 sessionId 解析 worktree 路径（装配层绑定）；返回 null = 未命中。 */
  lookupSession: (sessionId: string) => Promise<string | null>
  /** 目标 sessionId 是否存在；服务缺席或查询抛错一律视为存在（fail-open）。 */
  sessionExists: (sessionId: string) => boolean
  /** 武装 reuse 模式（由 index.ts 持有 armed Map 的 actions.arm 注入）。 */
  armMode: (sessionId: string, payload: { kind: 'reuse'; name: string; path: string }) => void
  /** 绑定失败时在目标会话内插 plugin 来源提示；注入失败只降级 logger.warn，绝不抛出。 */
  notifyFailure: (sessionId: string, message: string) => void
}

/** 本包错误码 → HTTP 状态的满键表（缺键由 tsc 报出，运行期不兜底）。 */
const WORKTREE_STATUS_BY_CODE: RouteErrorStatusTable<WorktreeErrorCode> = {
  'loopback-denied': 403,
  'body-invalid': 400,
  'missing-fields': 400,
  'dir-missing': 400,
  'not-a-git-repo': 400,
  'git-failed': 500,
}

/** 本包错误信封写出器：`{error:{code,detail?}}`，状态码由满键表决定。 */
export const writeError = createRouteErrorWriter(WORKTREE_STATUS_BY_CODE)

/** 只做信任围栏的守卫（方法由宿主路由表分派）；false = 已写 403 信封。 */
export function guardLoopback(req: IncomingMessage, res: ServerResponse): boolean {
  return guardRoute(req, res, writeError, { loopbackDenied: 'loopback-denied' })
}

/** 共享守卫 1-3：信任围栏 → body(objectOnly) → cwd 非空；失败已写响应并返回 null。 */
export async function guardCommon(req: IncomingMessage, res: ServerResponse): Promise<Record<string, unknown> | null> {
  // 1. 信任围栏（spawn 类路由必须过此围栏，四重校验；围栏先于读）。
  if (!guardLoopback(req, res)) return null

  // 2. 有界 body 解析（objectOnly：空 body / 非法 JSON / 超限 / 非对象一律 null）。
  const body = await readObjectBody(req)
  if (body === null) {
    writeError(res, 'body-invalid')
    return null
  }

  // 3. 字段校验（cwd 必填非空 string；sessionId 可选，host 不解析会话）。
  const { cwd } = body as Partial<{ cwd: unknown }>
  if (typeof cwd !== 'string' || cwd === '') {
    writeError(res, 'missing-fields')
    return null
  }
  return body
}

/** 写端点业务拒绝码 → 409/403/400/500；与满键表分层，故留显式分支。 */
export function writeAdminError(res: ServerResponse, error: unknown): void {
  if (error instanceof WorktreeError) {
    const detail: WorktreeErrorDetail = { code: error.code }
    if (error.message !== '') detail.stderr = error.message.slice(0, 500)
    switch (error.code) {
      case 'IN_USE':
      case 'NEEDS_FORCE':
        writeErrorEnvelope(res, 409, 'git-failed', detail)
        return
      case 'NOT_OWNER':
        writeErrorEnvelope(res, 403, 'git-failed', detail)
        return
      case 'INVALID_NAME':
      case 'INVALID_INPUT':
        writeErrorEnvelope(res, 400, 'git-failed', detail)
        return
      default:
        writeErrorEnvelope(res, 500, 'git-failed', detail)
        return
    }
  }
  writeErrorEnvelope(res, 500, 'git-failed', { code: 'UNKNOWN', stderr: String(error).slice(0, 500) })
}

/** 只读端点 handler：guardCommon(1-3) → dir 存在 → 业务 → 信封。 */
export function guardedHandler(
  deps: WorktreeRoutesDeps,
  fn: (cwd: string) => Promise<WorktreeListResult | WorktreeBranchesResult | ManageResult>,
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res): Promise<void> => {
    // 1-3. loopback → body → cwd 字段（guardCommon 内写失败响应）。
    const body = await guardCommon(req, res)
    if (body === null) return
    const { cwd } = body as Partial<{ cwd: string }>

    if (!deps.dirExists(cwd as string)) {
      writeError(res, 'dir-missing', { cwd })
      return
    }

    let result: WorktreeListResult | WorktreeBranchesResult | ManageResult
    try {
      result = await fn(cwd as string)
    } catch (error) {
      if (error instanceof WorktreeError) {
        if (error.code === 'GIT_FAILED' && /not a git repository/u.test(error.message)) {
          writeError(res, 'not-a-git-repo', { cwd })
          return
        }
        const detail: WorktreeErrorDetail = { code: error.code }
        if (error.message !== '') detail.stderr = error.message.slice(0, 500)
        writeError(res, 'git-failed', detail)
        return
      }
      writeError(res, 'git-failed', { code: 'UNKNOWN', stderr: String(error).slice(0, 500) })
      return
    }

    writeJson(res, 200, { result })
  }
}
