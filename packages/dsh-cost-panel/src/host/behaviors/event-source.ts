/**
 * 宿主会话事件的宽松形状与样本抽取辅助：统一读取 `data.usage` / stream 尾部 usage chunk，判定 `finish` chunk 并解析原始 usage 计数字段。
 *
 * @module dsh-cost-panel/host/behaviors/event-source
 */

// 宿主事件与样本的结构类型（刻意不 import 宿主 d.ts：不绑定 harness 版本）

/** 四桶 + 可选 reasoning；未上报 reasoning 时 `reasoningTokens` 键**不存在**。 */
export interface BucketTotals {
  uncachedInputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
  reasoningTokens?: number
}

/** 原始 usage 样本（宿主 `TokenUsage` 的宽松投影：字段可能缺失或非法，读取前交由 {@link usageCountsOf} 校验）。 */
export interface UsageSampleLike {
  inputTokens?: unknown
  outputTokens?: unknown
  cacheReadTokens?: unknown
  cacheWriteTokens?: unknown
  reasoningTokens?: unknown
  [key: string]: unknown
}

/** 从原始 usage 样本读取并校验后的计数字段（cache 桶缺省为 `0`；reasoning 仅有限时出现）。 */
export interface UsageSampleCounts {
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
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

/** `data.stream` 内单个 chunk 的宽松形状。 */
export interface StreamChunkLike {
  type?: string
  usage?: unknown
  text?: string
  [key: string]: unknown
}

/** `data.stream` 的 compact record（官方 `AssistantStreamRecord` 的宽松投影）。 */
export interface StreamRecordLike {
  type?: string
  chunk?: StreamChunkLike | null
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

/** `session` 参数（只取 id）。 */
export interface SessionLike {
  id: string
}

const finiteNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined

/** 从 `data.stream` 反向找最后一个 `chunk.type === type` 的 chunk（官方 `lastAssistantStreamChunk` 等价物）。 */
function lastStreamChunk(
  event: SessionEventLike | null | undefined,
  type: 'usage' | 'finish',
): StreamChunkLike | undefined {
  const stream = event?.data?.stream
  if (!Array.isArray(stream)) return undefined
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record?.type === 'chunk' && record.chunk?.type === type) return record.chunk
  }
  return undefined
}

const asSample = (value: unknown): UsageSampleLike | undefined =>
  typeof value === 'object' && value !== null ? (value as UsageSampleLike) : undefined

/**
 * 统一抽取 `assistant/message` 的 `data.usage` 与 `data.stream` 尾部 usage chunk。
 * `assistant/message` 的 `data.usage` 已给出（含 `null`/非法值）时不回落 stream，与宿主 `usageOf` 一致。
 */
export function rawUsageOf(event: SessionEventLike | null | undefined): UsageSampleLike | undefined {
  if (!event || (event.type !== 'assistant/message' && event.type !== 'assistant/attempt')) return undefined
  if (event.type === 'assistant/message' && event.data?.usage !== undefined) return asSample(event.data.usage)
  return asSample(lastStreamChunk(event, 'usage')?.usage)
}

/** `event.data.stream` 中是否存在 `finish` chunk（不判定事件类型，调用方仅对 `assistant/attempt` 应用）。 */
export function hasFinishChunk(event: SessionEventLike | null | undefined): boolean {
  return lastStreamChunk(event, 'finish') !== undefined
}

/**
 * 读取原始 usage 样本的计数字段：`inputTokens` / `outputTokens` 必填且有限，
 * `cacheReadTokens` / `cacheWriteTokens` 缺失按 `0`，`reasoningTokens` 仅有限时出现；非法或非有限数字 → `undefined`。
 */
export function usageCountsOf(raw: unknown): UsageSampleCounts | undefined {
  const sample = asSample(raw)
  if (sample === undefined) return undefined

  const inputTokens = finiteNumber(sample.inputTokens)
  const outputTokens = finiteNumber(sample.outputTokens)
  const cacheReadTokens =
    sample.cacheReadTokens === undefined || sample.cacheReadTokens === null ? 0 : finiteNumber(sample.cacheReadTokens)
  const cacheWriteTokens =
    sample.cacheWriteTokens === undefined || sample.cacheWriteTokens === null
      ? 0
      : finiteNumber(sample.cacheWriteTokens)
  if (
    inputTokens === undefined ||
    outputTokens === undefined ||
    cacheReadTokens === undefined ||
    cacheWriteTokens === undefined
  ) {
    return undefined
  }

  const counts: UsageSampleCounts = { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens }
  const reasoningTokens = finiteNumber(sample.reasoningTokens)
  if (reasoningTokens !== undefined) counts.reasoningTokens = reasoningTokens
  return counts
}

/** 事件 payload 的 `(turn, step)`；任一非有限 → `null`（幂等键不成立）。 */
export function turnStepOf(event: SessionEventLike): { turn: number; step: number } | null {
  const turn = finiteNumber(event.data?.turn)
  const step = finiteNumber(event.data?.step)
  if (turn === undefined || step === undefined) return null
  return { turn, step }
}
