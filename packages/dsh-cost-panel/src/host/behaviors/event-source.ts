/**
 * `session/event` → 用量样本：优先取 `data.usage`，否则取 `data.stream` 尾部的 usage chunk。
 *
 * @module dsh-cost-panel/host/behaviors/event-source
 */

// 宿主事件的结构类型（刻意不 import 宿主 d.ts：不绑定 harness 版本）

/** 四桶 + 可选 reasoning；未上报 reasoning 时 `reasoningTokens` 键**不存在**。 */
export interface BucketTotals {
  uncachedInputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
  reasoningTokens?: number
}

/** `event.data.message.source`。 */
export interface SessionSourceLike {
  kind?: string
  provider?: string
  model?: string
}

/** `event.data.message`（只取本模块用到的字段）。 */
export interface SessionMessageLike {
  source?: SessionSourceLike
}

/** `data.stream` 的 compact record（官方 `AssistantStreamRecord` 的宽松投影）。 */
export interface StreamRecordLike {
  type?: string
  chunk?: { type?: string; usage?: unknown; text?: string } | null
}

/** `event.data`（只取本模块用到的字段）。 */
export interface SessionEventDataLike {
  turn?: number
  step?: number
  usage?: unknown
  stream?: readonly StreamRecordLike[]
  message?: SessionMessageLike
  [key: string]: unknown
}

/** 宿主会话事件（实测形状的宽松投影）。 */
export interface SessionEventLike {
  type: string
  seq?: number
  time?: number
  data?: SessionEventDataLike | null
}

/** `session/event` 的 listener（宿主 cordis `ctx.on` 的 handler 形参形状）。 */
export type SessionEventHandler = (session: SessionLike, event: SessionEventLike) => void | Promise<void>

/** `session` 参数（只取 id 与内存快照能力）。 */
export interface SessionLike {
  id: string
  /** 官方 API：只读内存事件快照（已 deprecated；冷会话没有 Session 实例）。 */
  snapshotEvents?(): SessionEventLike[]
}

const optNum = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined

/** 可选桶：缺失 → `0`（cache 桶语义明确，官方亦按 `?? 0` 处理）。 */
const optBucket = (value: unknown): number => optNum(value) ?? 0

/** `data.stream` 尾部 `usage` chunk 的原始 usage（无则 `undefined`）。 */
function tailUsage(event: SessionEventLike): unknown {
  const stream = event.data?.stream
  if (!Array.isArray(stream)) return undefined
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record?.type === 'chunk' && record.chunk?.type === 'usage') return record.chunk.usage
  }
  return undefined
}

/** 官方 `usageOf` 的等价物。 */
export function usageOf(
  event: SessionEventLike | null | undefined,
): { buckets: BucketTotals; reported: boolean } | null {
  if (!event || (event.type !== 'assistant/message' && event.type !== 'assistant/attempt')) return null

  const direct = event.type === 'assistant/message' ? event.data?.usage : undefined
  const raw = direct !== undefined ? direct : tailUsage(event)
  if (!raw || typeof raw !== 'object') return { buckets: zeroBuckets(), reported: false }

  const usage = raw as Record<string, unknown>
  const buckets: BucketTotals = {
    uncachedInputTokens: optBucket(usage.inputTokens),
    cacheReadTokens: optBucket(usage.cacheReadTokens),
    cacheWriteTokens: optBucket(usage.cacheWriteTokens),
    outputTokens: optBucket(usage.outputTokens),
  }
  const reasoning = optNum(usage.reasoningTokens)
  if (reasoning !== undefined) buckets.reasoningTokens = reasoning
  return { buckets, reported: true }
}

/** 全 0 四桶（无 `reasoningTokens` 键）。 */
export function zeroBuckets(): BucketTotals {
  return { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 }
}

/** 四桶全等（**不看** `reasoningTokens`：官方 `bucketsEqual` 等价物）。 */
export function bucketsEqual(left: BucketTotals, right: BucketTotals): boolean {
  return (
    left.uncachedInputTokens === right.uncachedInputTokens &&
    left.cacheReadTokens === right.cacheReadTokens &&
    left.cacheWriteTokens === right.cacheWriteTokens &&
    left.outputTokens === right.outputTokens
  )
}

/** 四桶相加（**不**碰 `reasoningTokens`：它由调用方按同生共死规则单独处理）。 */
export function addBuckets(target: BucketTotals, delta: BucketTotals): void {
  target.uncachedInputTokens += delta.uncachedInputTokens
  target.cacheReadTokens += delta.cacheReadTokens
  target.cacheWriteTokens += delta.cacheWriteTokens
  target.outputTokens += delta.outputTokens
}

/** 四桶相减（替换语义：总量 − 旧槽 + 新槽）。 */
export function subtractBuckets(target: BucketTotals, delta: BucketTotals): void {
  target.uncachedInputTokens -= delta.uncachedInputTokens
  target.cacheReadTokens -= delta.cacheReadTokens
  target.cacheWriteTokens -= delta.cacheWriteTokens
  target.outputTokens -= delta.outputTokens
}

/** 事件 payload 的 `(turn, step)`；任一非有限 → `null`（幂等键不成立）。 */
export function turnStepOf(event: SessionEventLike): { turn: number; step: number } | null {
  const turn = optNum(event.data?.turn)
  const step = optNum(event.data?.step)
  if (turn === undefined || step === undefined) return null
  return { turn, step }
}

/** 归因信息：`data.message.source.kind === 'model'` 时给 `{ provider, model }`。 */
export function sourceOf(event: SessionEventLike): { provider: string; model: string } | null {
  const source = event.data?.message?.source
  if (source?.kind !== 'model') return null
  const provider = typeof source.provider === 'string' && source.provider.length > 0 ? source.provider : 'unknown'
  const model = typeof source.model === 'string' && source.model.length > 0 ? source.model : 'unknown'
  return { provider, model }
}
