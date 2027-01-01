/**
 * 会话用量读取器：按 live 投影 → 缓存投影 → 事件折叠的顺序选择四桶来源，
 * 基于完整事件日志聚合完整轮的 reasoning/routes，并组装覆盖度与不可读降级读数。
 *
 * @module dsh-cost-panel/host/behaviors/usage-reader
 */

import type { BucketTotals, SessionEventLike, SessionLike } from './event-source.ts'
import { foldUsageEvents, summarizeUsageSamples, type FourBucketTotals } from './usage-fold.ts'
import { createProjectionReader, type ProjectionReading, type SessionProjectionsLike } from './usage-projection.ts'
import { aggregateTurnUsage, type DeriveTurnUsage, type ReasoningState, type RouteRef } from './turn-usage.ts'

/** 本次读数实际采用的四桶来源。 */
export type UsageSourceKind = 'projection' | 'projection-cache' | 'events' | 'none'

/** 覆盖缺口码。 */
export type UsageGapCode =
  | 'unreadable-session'
  | 'unreadable-descendant'
  | 'events-unavailable'
  | 'incomplete-turns'
  | 'unproven-turns'
  | 'descendants-incomplete'

/** `readLog` 返回的完整事件日志结构面。 */
export interface SessionEventLog {
  header?: unknown
  events: readonly SessionEventLike[]
}

/** live 会话句柄：在宿主会话标识之上可选携带 header。 */
export interface SessionHandle extends SessionLike {
  header?: unknown
}

/** 读取器依赖的宿主 seams。 */
export interface UsageReaderSeams {
  now(): number
  liveSession(sessionId: string): SessionHandle | undefined
  resolveHeader(sessionId: string): Promise<unknown>
  readLog(sessionId: string): Promise<SessionEventLog | undefined>
  projections(): SessionProjectionsLike | undefined
}

/** 覆盖度信息。 */
export interface UsageCoverage {
  complete: boolean
  sources: UsageSourceKind[]
  gaps: UsageGapCode[]
  usageReports: number
  reasoningReports: number
  completeTurns: number
  excludedTurns: number
  unresolvedParentId?: string
}

/** 单个会话的读数。 */
export interface SessionReading {
  sessionId: string
  asOf: number
  seqFrom: number
  seqTo: number
  turns: number
  steps: number
  buckets: BucketTotals
  reasoningRatio?: number
  coverage: UsageCoverage
  routes?: RouteRef[]
  /** 内部合并用，不进工具输出。 */
  reasoningState: ReasoningState
}

/** 会话用量读取入口。 */
export interface UsageReader {
  read(sessionId: string, opts?: { delta?: boolean }): Promise<SessionReading>
}

interface ParsedLog {
  header?: unknown
  events?: readonly SessionEventLike[]
}

interface SeqEntry {
  event: SessionEventLike
  index: number
  seq: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function safeNow(seams: UsageReaderSeams | undefined): number {
  try {
    const value = seams?.now?.()
    if (typeof value === 'number' && Number.isFinite(value)) return value
  } catch {
    // 降级到系统时钟
  }
  return Date.now()
}

function safeLiveSession(seams: UsageReaderSeams | undefined, sessionId: string): SessionHandle | undefined {
  if (typeof seams?.liveSession !== 'function') return undefined
  try {
    const session: unknown = seams.liveSession(sessionId)
    if (session === undefined || session === null) return undefined
    return isRecord(session) ? (session as unknown as SessionHandle) : undefined
  } catch {
    return undefined
  }
}

async function safeResolveHeader(seams: UsageReaderSeams | undefined, sessionId: string): Promise<unknown> {
  if (typeof seams?.resolveHeader !== 'function') return undefined
  try {
    const header: unknown = await seams.resolveHeader(sessionId)
    return header === null ? undefined : header
  } catch {
    return undefined
  }
}

async function safeReadLog(seams: UsageReaderSeams | undefined, sessionId: string): Promise<ParsedLog | undefined> {
  if (typeof seams?.readLog !== 'function') return undefined
  try {
    const raw: unknown = await seams.readLog(sessionId)
    if (!isRecord(raw)) return undefined
    const parsed: ParsedLog = {}
    if (raw.header !== undefined && raw.header !== null) parsed.header = raw.header
    if (Array.isArray(raw.events)) parsed.events = raw.events as readonly SessionEventLike[]
    return parsed
  } catch {
    return undefined
  }
}

function safeProjections(seams: UsageReaderSeams | undefined): SessionProjectionsLike | undefined {
  if (typeof seams?.projections !== 'function') return undefined
  try {
    return seams.projections() ?? undefined
  } catch {
    return undefined
  }
}

function presentHeader(value: unknown): boolean {
  return value !== undefined && value !== null
}

async function resolveHeaderFor(
  seams: UsageReaderSeams,
  sessionId: string,
  live: SessionHandle | undefined,
  log: ParsedLog | undefined,
): Promise<unknown> {
  if (presentHeader(live?.header)) return live?.header
  if (presentHeader(log?.header)) return log?.header
  return safeResolveHeader(seams, sessionId)
}

function seqOf(event: unknown, index: number): number {
  if (isRecord(event)) {
    const seq = event.seq
    if (typeof seq === 'number' && Number.isFinite(seq)) return seq
  }
  return index
}

function orderedEvents(events: readonly SessionEventLike[]): { events: SessionEventLike[]; seqTo: number } {
  const entries: SeqEntry[] = events.map((event, index) => ({
    event,
    index,
    seq: seqOf(event, index),
  }))
  entries.sort((left, right) => left.seq - right.seq || left.index - right.index)
  const last = entries[entries.length - 1]
  return {
    events: entries.map((entry) => entry.event),
    seqTo: last === undefined ? -1 : last.seq,
  }
}

function uniqueGaps(gaps: readonly UsageGapCode[]): UsageGapCode[] {
  const seen = new Set<UsageGapCode>()
  const result: UsageGapCode[] = []
  for (const gap of gaps) {
    if (seen.has(gap)) continue
    seen.add(gap)
    result.push(gap)
  }
  return result
}

function unreadableReading(sessionId: string, asOf: number): SessionReading {
  return {
    sessionId,
    asOf,
    seqFrom: 0,
    seqTo: -1,
    turns: 0,
    steps: 0,
    buckets: {
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
    },
    coverage: {
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    },
    reasoningState: 'unreported',
  }
}

function partialProjectionReading(
  sessionId: string,
  asOf: number,
  source: 'projection' | 'projection-cache',
  projection: ProjectionReading,
): SessionReading {
  return {
    sessionId,
    asOf,
    seqFrom: 0,
    seqTo: projection.asOfSeq,
    turns: 0,
    steps: 0,
    buckets: { ...projection.buckets },
    coverage: {
      complete: false,
      sources: [source],
      gaps: ['events-unavailable'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    },
    reasoningState: 'unreported',
  }
}

function withReasoning(four: FourBucketTotals, reasoningTokens: number | undefined): BucketTotals {
  return reasoningTokens === undefined ? { ...four } : { ...four, reasoningTokens }
}

const USAGE_DELTA_CAPACITY = 256

interface DeltaSnapshot {
  seqTo: number
  buckets: FourBucketTotals
  reasoningState: ReasoningState
  reasoningTokens?: number
}

function zeroFour(): FourBucketTotals {
  return {
    uncachedInputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 0,
  }
}

function fourOf(buckets: BucketTotals): FourBucketTotals {
  return {
    uncachedInputTokens: buckets.uncachedInputTokens,
    cacheReadTokens: buckets.cacheReadTokens,
    cacheWriteTokens: buckets.cacheWriteTokens,
    outputTokens: buckets.outputTokens,
  }
}

function snapshotOf(reading: SessionReading): DeltaSnapshot {
  return {
    seqTo: reading.seqTo,
    buckets: fourOf(reading.buckets),
    reasoningState: reading.reasoningState,
    ...(typeof reading.buckets.reasoningTokens === 'number'
      ? { reasoningTokens: reading.buckets.reasoningTokens }
      : {}),
  }
}

function deltaReasoning(current: SessionReading, prev: DeltaSnapshot | undefined): number | undefined {
  if (current.reasoningState !== 'reported') return undefined
  const currentTokens = current.buckets.reasoningTokens
  if (typeof currentTokens !== 'number' || !Number.isFinite(currentTokens)) return undefined
  if (prev === undefined || prev.reasoningState === 'none') return currentTokens
  if (prev.reasoningState === 'reported' && typeof prev.reasoningTokens === 'number') {
    return currentTokens - prev.reasoningTokens
  }
  return undefined
}

function upsertSnapshot(snapshots: Map<string, DeltaSnapshot>, sessionId: string, snapshot: DeltaSnapshot): void {
  snapshots.delete(sessionId)
  snapshots.set(sessionId, snapshot)
  while (snapshots.size > USAGE_DELTA_CAPACITY) {
    const oldest = snapshots.keys().next().value
    if (oldest === undefined) break
    snapshots.delete(oldest)
  }
}

function applyDelta(
  snapshots: Map<string, DeltaSnapshot>,
  sessionId: string,
  current: SessionReading,
  events: readonly SessionEventLike[] | undefined,
): SessionReading {
  const prev = snapshots.get(sessionId)
  const seqFrom = prev === undefined ? 0 : prev.seqTo + 1
  const seqTo = current.seqTo
  let turns = 0
  let steps = 0
  let usageReports = 0
  let reasoningReports = 0
  let four = zeroFour()
  let reasoningTokens: number | undefined

  if (seqFrom <= seqTo) {
    if (prev === undefined) {
      four = fourOf(current.buckets)
      turns = current.turns
      steps = current.steps
      usageReports = current.coverage.usageReports
      reasoningReports = current.coverage.reasoningReports
    } else {
      four = {
        uncachedInputTokens: current.buckets.uncachedInputTokens - prev.buckets.uncachedInputTokens,
        cacheReadTokens: current.buckets.cacheReadTokens - prev.buckets.cacheReadTokens,
        cacheWriteTokens: current.buckets.cacheWriteTokens - prev.buckets.cacheWriteTokens,
        outputTokens: current.buckets.outputTokens - prev.buckets.outputTokens,
      }
      if (events !== undefined) {
        const summary = summarizeUsageSamples(events, {
          minSeqExclusive: prev.seqTo,
          maxSeqInclusive: seqTo,
        })
        turns = summary.turns
        steps = summary.steps
        usageReports = summary.usageReports
        reasoningReports = summary.reasoningReports
      }
    }
    reasoningTokens = deltaReasoning(current, prev)
  }

  const reading: SessionReading = {
    sessionId: current.sessionId,
    asOf: current.asOf,
    seqFrom,
    seqTo,
    turns,
    steps,
    buckets: withReasoning(four, reasoningTokens),
    coverage: {
      ...current.coverage,
      usageReports,
      reasoningReports,
    },
    reasoningState: current.reasoningState,
  }
  upsertSnapshot(snapshots, sessionId, snapshotOf(current))
  return reading
}

/**
 * 创建单会话用量读取器：每次 `read` 重新读取 seams，不保留逐会话或逐事件常驻状态；
 * 任何 seam 异常都转为缺口码或不可读读数，不向调用方抛错；仅 delta 读取维护上限 256 的 LRU 快照。
 */
export function createUsageReader(seams: UsageReaderSeams, derive?: DeriveTurnUsage): UsageReader {
  const snapshots = new Map<string, DeltaSnapshot>()
  return {
    async read(sessionId, opts) {
      const asOf = safeNow(seams)
      if (typeof sessionId !== 'string' || sessionId.length === 0) {
        return unreadableReading(sessionId, asOf)
      }
      const delta = opts?.delta === true
      const finish = (reading: SessionReading, events?: readonly SessionEventLike[]): SessionReading =>
        delta ? applyDelta(snapshots, sessionId, reading, events) : reading

      try {
        const live = safeLiveSession(seams, sessionId)
        const log = await safeReadLog(seams, sessionId)
        const projections = createProjectionReader(() => safeProjections(seams))

        if (log?.events === undefined) {
          if (live !== undefined) {
            const liveReading = projections.live(live)
            if (liveReading !== undefined) {
              return finish(partialProjectionReading(sessionId, asOf, 'projection', liveReading))
            }
          }
          const header = await resolveHeaderFor(seams, sessionId, live, log)
          if (presentHeader(header)) {
            const cachedReading = projections.cached(header)
            if (cachedReading !== undefined) {
              return finish(partialProjectionReading(sessionId, asOf, 'projection-cache', cachedReading))
            }
          }
          return finish(unreadableReading(sessionId, asOf))
        }

        const ordered = orderedEvents(log.events)
        const seqTo = ordered.seqTo

        let source: 'projection' | 'projection-cache' | 'events'
        let four: FourBucketTotals
        let liveReading: ProjectionReading | undefined
        if (live !== undefined) liveReading = projections.live(live)

        if (liveReading !== undefined && liveReading.asOfSeq >= seqTo) {
          source = 'projection'
          four = liveReading.buckets
        } else {
          let cachedReading: ProjectionReading | undefined
          const header = await resolveHeaderFor(seams, sessionId, live, log)
          if (presentHeader(header)) cachedReading = projections.cached(header)
          if (cachedReading !== undefined && cachedReading.asOfSeq >= seqTo) {
            source = 'projection-cache'
            four = cachedReading.buckets
          } else {
            source = 'events'
            four = foldUsageEvents(ordered.events)
          }
        }

        const summary = summarizeUsageSamples(ordered.events)
        const aggregate = aggregateTurnUsage(ordered.events, derive)
        const complete = aggregate.excludedTurns === 0
        const reasoningTokens = aggregate.reasoningTokens
        const reasoningRatio =
          reasoningTokens !== undefined && complete && four.outputTokens > 0
            ? reasoningTokens / four.outputTokens
            : undefined

        return finish(
          {
            sessionId,
            asOf,
            seqFrom: 0,
            seqTo,
            turns: summary.turns,
            steps: summary.steps,
            buckets: withReasoning(four, reasoningTokens),
            ...(reasoningRatio === undefined ? {} : { reasoningRatio }),
            coverage: {
              complete,
              sources: [source],
              gaps: uniqueGaps(aggregate.gaps),
              usageReports: summary.usageReports,
              reasoningReports: summary.reasoningReports,
              completeTurns: aggregate.completeTurns,
              excludedTurns: aggregate.excludedTurns,
            },
            ...(aggregate.routes === undefined ? {} : { routes: aggregate.routes }),
            reasoningState: aggregate.reasoningState,
          },
          ordered.events,
        )
      } catch {
        return unreadableReading(sessionId, asOf)
      }
    },
  }
}
