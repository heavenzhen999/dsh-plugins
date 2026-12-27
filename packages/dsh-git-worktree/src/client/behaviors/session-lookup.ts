/**
 * client 侧 worktree 会话路径查询服务；通道 = 本包 `/api/dsh-git-worktree/lookup`。
 *
 * @module dsh-git-worktree/client/behaviors/session-lookup
 */
import { GIT_WORKTREE_API } from '../../shared/protocol.ts'

/** client cordis service 名（跨插件唯一入口；冻结字面量）。 */
export const WORKTREE_SESSION_LOOKUP_SERVICE = 'worktreeSessionLookup' as const

/** 服务面形状（本模块是提供方，形状不得增删字段）。 */
export interface WorktreeSessionLookupFace {
  /** 命中 → 该会话的 worktree checkout 绝对路径；未命中/异常/无法判定 → null。恒 resolve，绝不 reject。 */
  pathOf(sessionId: string): Promise<string | null>
}

/** 响应形状（宽松本地只读视图）：真源 = `shared/protocol.ts` 的 `WorktreeLookupResponse`。
 * 字段名逐字取自协议类型，若不一致**停下上报主控**，不得就地改名。 */
interface LookupEnvelope {
  result?: { isWorktree?: unknown; path?: unknown }
}

function isAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true
}

/** 唯一口径：入参非空 string 才发请求；可选取消信号透传到请求；取消 / 任何异常 / 非 2xx / 缺字段 → `null`（不 reject）；命中路径原样返回（不 trim、不归一）。 */
export async function fetchLookupPath(sessionId: string, signal?: AbortSignal): Promise<string | null> {
  if (typeof sessionId !== 'string' || sessionId === '') return null
  if (isAborted(signal)) return null
  let response: Response
  try {
    response = await fetch(GIT_WORKTREE_API.lookup, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId }),
      ...(signal === undefined ? {} : { signal }),
    })
  } catch {
    return null
  }
  if (isAborted(signal)) return null
  if (!response.ok) return null
  const body = (await response.json().catch(() => null)) as LookupEnvelope | null
  if (isAborted(signal)) return null
  const result = body?.result
  if (result?.isWorktree !== true) return null
  const path = result.path
  if (typeof path !== 'string' || path.trim() === '') return null
  return path
}

/** 构造服务面实例：每次调用失败即 `null`，不缓存失败。 */
export function createWorktreeSessionLookup(): WorktreeSessionLookupFace {
  return { pathOf: (sessionId: string): Promise<string | null> => fetchLookupPath(sessionId) }
}
