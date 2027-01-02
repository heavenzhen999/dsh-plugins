/**
 * 宿主 `tokenUsage` 投影读取适配器：封装 `sessionProjections` 的 live 与缓存读取，
 * 校验快照后归一为四桶与水位；服务缺失、方法缺失、抛错或快照畸形一律降级为不可用。
 *
 * @module dsh-cost-panel/host/behaviors/usage-projection
 */

import type { FourBucketTotals } from './usage-fold.ts'

/** 投影归一化后的四桶用量（不含 reasoning）。 */
export type TokenUsageView = FourBucketTotals

/** 一次可用的投影读数：四桶用量与投影水位。 */
export interface ProjectionReading {
  buckets: TokenUsageView
  asOfSeq: number
}

/** 宿主投影服务返回的快照结构面。 */
export interface ProjectionSnapshotLike {
  asOfSeq: number
  values: Record<string, unknown>
  meta?: Record<string, { error?: boolean }>
}

/** 宿主 `sessionProjections` 服务的结构面（不依赖宿主类型包）。 */
export interface SessionProjectionsLike {
  getProjections?(subject: unknown, keys?: readonly string[]): ProjectionSnapshotLike | undefined
  getProjectionsFromCache?(
    header: unknown,
    keys?: readonly string[],
    options?: { acceptLowerFormatVersion?: boolean },
  ): ProjectionSnapshotLike | undefined
}

/** 按需读取 live 与缓存 `tokenUsage` 投影的读取器。 */
export interface ProjectionReader {
  live(session: unknown): ProjectionReading | undefined
  cached(header: unknown): ProjectionReading | undefined
}

const TOKEN_USAGE_KEY = 'tokenUsage'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const nonNegativeFinite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

function readingOf(snapshot: unknown): ProjectionReading | undefined {
  if (!isRecord(snapshot)) return undefined

  const asOfSeq = snapshot.asOfSeq
  if (typeof asOfSeq !== 'number' || !Number.isFinite(asOfSeq)) return undefined

  const meta = snapshot.meta
  if (isRecord(meta)) {
    const tokenUsageMeta = meta[TOKEN_USAGE_KEY]
    if (isRecord(tokenUsageMeta) && tokenUsageMeta.error === true) return undefined
  }

  const values = snapshot.values
  if (!isRecord(values)) return undefined

  const view = values[TOKEN_USAGE_KEY]
  if (!isRecord(view)) return undefined

  const { uncachedInputTokens, cacheReadTokens, cacheWriteTokens, outputTokens } = view
  if (
    !nonNegativeFinite(uncachedInputTokens) ||
    !nonNegativeFinite(cacheReadTokens) ||
    !nonNegativeFinite(cacheWriteTokens) ||
    !nonNegativeFinite(outputTokens)
  ) {
    return undefined
  }

  return {
    buckets: {
      uncachedInputTokens,
      cacheReadTokens,
      cacheWriteTokens,
      outputTokens,
    },
    asOfSeq,
  }
}

function readSnapshot(
  service: () => SessionProjectionsLike | undefined,
  pick: (resolved: SessionProjectionsLike) => unknown,
): ProjectionReading | undefined {
  try {
    const resolved = service()
    if (resolved === undefined || resolved === null) return undefined
    return readingOf(pick(resolved))
  } catch {
    return undefined
  }
}

/**
 * 创建投影读取器：每次 `live` / `cached` 调用时才对 `service()` 求值（支持启动后挂载），
 * 任何服务、方法或快照异常都返回 `undefined`；缓存读取只传 header 与 `['tokenUsage']`。
 */
export function createProjectionReader(service: () => SessionProjectionsLike | undefined): ProjectionReader {
  return {
    live(session) {
      return readSnapshot(service, (resolved) => {
        const getProjections = resolved.getProjections
        if (typeof getProjections !== 'function') return undefined
        return getProjections.call(resolved, session, [TOKEN_USAGE_KEY])
      })
    },
    cached(header) {
      return readSnapshot(service, (resolved) => {
        const getProjectionsFromCache = resolved.getProjectionsFromCache
        if (typeof getProjectionsFromCache !== 'function') return undefined
        return getProjectionsFromCache.call(resolved, header, [TOKEN_USAGE_KEY])
      })
    },
  }
}
