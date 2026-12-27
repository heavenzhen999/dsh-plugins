/**
 * 路由面动作文件（`dsh-git-worktree`）：`POST /api/dsh-git-worktree/lookup`。
 *
 * 与 `guardedHandler` 的**故意差异**（不得「统一」掉）：只做围栏（失败 403 loopback-denied），
 * body 解析失败 / sessionId 缺失非法**不写 4xx** 而回 200 空态；无 dirExists 守卫、无 cwd 字段；
 * 会话解析**只能**发生在装配层（本层不持有 ctx）。
 *
 * @module dsh-git-worktree/host/routes/lookup
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { readObjectBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { GIT_WORKTREE_API, type WorktreeLookupResponse } from '../../shared/protocol.ts'
import { guardLoopback, type WorktreeRoutesDeps } from './route-face.ts'

/** `/lookup` wire 空态载荷（本地）；恒返回浅拷贝，避免调用方改到共享对象。 */
const LOOKUP_EMPTY_PAYLOAD: WorktreeLookupResponse = Object.freeze({
  isWorktree: false,
  path: null,
})

const emptyLookupPayload = (): WorktreeLookupResponse => ({ ...LOOKUP_EMPTY_PAYLOAD })

/** `/lookup` 专用 handler：信任围栏 → 解析 body → sessionId 校验 → `lookupSession` → **恒 200**。 */
function lookupHandler(deps: WorktreeRoutesDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res): Promise<void> => {
    // 1. 信任围栏（不可绕过；失败即 403，且不触 lookupSession）。本端点只做围栏、不校验方法。
    if (!guardLoopback(req, res)) return

    // 2. body：非对象 / 非法 JSON / 空 body → readObjectBody 返回 null → 空态（不 400）。
    const raw = await readObjectBody(req)
    const sessionId = (raw as Partial<{ sessionId: unknown }> | null)?.sessionId
    if (typeof sessionId !== 'string' || sessionId === '') {
      writeJson(res, 200, { result: emptyLookupPayload() })
      return
    }

    let payload: WorktreeLookupResponse
    try {
      // cwd 由装配层经 sessions 取；判据用 typeof，替身形状漂移（undefined / 非 string / 空串）也归一为空态。
      const hit = await deps.lookupSession(sessionId)
      payload = typeof hit === 'string' && hit !== '' ? { isWorktree: true, path: hit } : emptyLookupPayload()
    } catch {
      payload = emptyLookupPayload() // 任何异常 → 空态（恒不抛）
    }
    writeJson(res, 200, { result: payload })
  }
}

/** 单条路由装配：`POST /lookup` → 恒 200 空态/命中载荷（本动作唯一路由定义）。 */
export function makeLookupRoute(deps: WorktreeRoutesDeps): WebRoute {
  return { kind: 'exact', path: GIT_WORKTREE_API.lookup, handler: lookupHandler(deps) }
}
