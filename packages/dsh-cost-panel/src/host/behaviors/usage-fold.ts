/**
 * 宿主 `tokenUsage` 投影（stateVersion 3）语义的 O(1) 四桶折叠与样本窗口统计：纯函数、常数个状态变量，不保留逐槽 Map 或事件副本。
 *
 * @module dsh-cost-panel/host/behaviors/usage-fold
 */

import {
  hasFinishChunk,
  rawUsageOf,
  turnStepOf,
  usageCountsOf,
  type SessionEventLike,
  type UsageSampleCounts,
} from './event-source.ts'

/** 四桶用量（不含 reasoning）。 */
export interface FourBucketTotals {
  uncachedInputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
}

/** 覆盖窗口内的样本统计。 */
export interface UsageSampleSummary {
  usageReports: number
  reasoningReports: number
  turns: number
  steps: number
}

/** 折叠四桶与样本统计的组合结果。 */
export interface FoldedUsage {
  totals: FourBucketTotals
  summary: UsageSampleSummary
}

/** 样本统计的事件序号窗口 `(minSeqExclusive, maxSeqInclusive]`；缺省为全量。 */
export interface SampleWindow {
  minSeqExclusive?: number
  maxSeqInclusive?: number
}

interface LastSlot {
  turn: number
  step: number
  buckets: FourBucketTotals
}

interface ValidSample {
  turn: number
  step: number
  counts: UsageSampleCounts
}

const zeroBuckets = (): FourBucketTotals => ({
  uncachedInputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
})

const bucketsEqual = (left: FourBucketTotals, right: FourBucketTotals): boolean =>
  left.uncachedInputTokens === right.uncachedInputTokens &&
  left.outputTokens === right.outputTokens &&
  left.cacheReadTokens === right.cacheReadTokens &&
  left.cacheWriteTokens === right.cacheWriteTokens

const eventAt = (events: readonly SessionEventLike[], index: number): SessionEventLike | undefined => {
  const raw: unknown = events[index]
  return raw !== null && typeof raw === 'object' ? (raw as SessionEventLike) : undefined
}

const validSampleOf = (event: SessionEventLike): ValidSample | undefined => {
  const counts = usageCountsOf(rawUsageOf(event))
  if (counts === undefined) return undefined
  const key = turnStepOf(event)
  if (key === null) return undefined
  return { turn: key.turn, step: key.step, counts }
}

/**
 * 按宿主 `tokenUsage` `stateVersion: 3` 语义折叠事件四桶：仅保留最近一个 `(turn, step)` 槽位，
 * 同键同值跳过、同键不同桶替换、不同键追加；`llm/retry-started` 与带 finish chunk 的 `assistant/attempt` 关槽。
 */
export function foldUsageEvents(events: readonly SessionEventLike[]): FourBucketTotals {
  const totals = zeroBuckets()
  let last: LastSlot | null = null

  for (let index = 0; index < events.length; index += 1) {
    const event = eventAt(events, index)
    if (event === undefined) continue

    if (event.type === 'llm/retry-started') {
      const key = turnStepOf(event)
      if (key !== null && last !== null && last.turn === key.turn && last.step === key.step) last = null
      continue
    }

    const sample = validSampleOf(event)
    if (sample === undefined) continue

    const next: FourBucketTotals = {
      uncachedInputTokens: sample.counts.inputTokens,
      cacheReadTokens: sample.counts.cacheReadTokens,
      cacheWriteTokens: sample.counts.cacheWriteTokens,
      outputTokens: sample.counts.outputTokens,
    }
    const previous = last !== null && last.turn === sample.turn && last.step === sample.step ? last.buckets : undefined
    const closes = event.type === 'assistant/attempt' && hasFinishChunk(event)

    if (previous !== undefined && bucketsEqual(previous, next)) {
      if (closes) last = null
      continue
    }

    totals.uncachedInputTokens += next.uncachedInputTokens - (previous?.uncachedInputTokens ?? 0)
    totals.cacheReadTokens += next.cacheReadTokens - (previous?.cacheReadTokens ?? 0)
    totals.cacheWriteTokens += next.cacheWriteTokens - (previous?.cacheWriteTokens ?? 0)
    totals.outputTokens += next.outputTokens - (previous?.outputTokens ?? 0)
    last = closes ? null : { turn: sample.turn, step: sample.step, buckets: next }
  }

  return totals
}

/**
 * 统计窗口内带合法 usage 样本的事件数、可信 reasoning 样本数，以及去重后的 turn 与 `(turn, step)` 数；
 * 窗口为 `(minSeqExclusive, maxSeqInclusive]`，事件缺 `seq` 时以数组下标兜底。
 */
export function summarizeUsageSamples(events: readonly SessionEventLike[], window?: SampleWindow): UsageSampleSummary {
  let usageReports = 0
  let reasoningReports = 0
  let turns = 0
  let steps = 0
  let hasLast = false
  let lastTurn = 0
  let lastStep = 0
  const minSeqExclusive = window?.minSeqExclusive
  const maxSeqInclusive = window?.maxSeqInclusive

  for (let index = 0; index < events.length; index += 1) {
    const event = eventAt(events, index)
    if (event === undefined) continue

    const sample = validSampleOf(event)
    if (sample === undefined) continue

    const seq = typeof event.seq === 'number' && Number.isFinite(event.seq) ? event.seq : index
    if (minSeqExclusive !== undefined && seq <= minSeqExclusive) continue
    if (maxSeqInclusive !== undefined && seq > maxSeqInclusive) continue

    usageReports += 1
    const reasoningTokens = sample.counts.reasoningTokens
    if (reasoningTokens !== undefined && reasoningTokens <= sample.counts.outputTokens) {
      reasoningReports += 1
    }

    const turnChanged = !hasLast || sample.turn !== lastTurn
    if (turnChanged) turns += 1
    if (turnChanged || sample.step !== lastStep) steps += 1
    lastTurn = sample.turn
    lastStep = sample.step
    hasLast = true
  }

  return { usageReports, reasoningReports, turns, steps }
}
