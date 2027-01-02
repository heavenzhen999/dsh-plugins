/**
 * 会话树归集：异步读取目标与后代会话读数，合并四桶与覆盖度并输出 `subagents`。
 *
 * @module dsh-cost-panel/host/behaviors/rollup
 */

import type { BucketTotals } from './event-source.ts'
import type { SessionReading, UsageCoverage, UsageGapCode, UsageReader, UsageSourceKind } from './usage-reader.ts'

/** 会话树枚举器：真实实现由组合根包装 `ctx.sessionQuery.traceSession` 提供。 */
export interface DescendantEnumerator {
  list(
    sessionId: string,
    signal?: AbortSignal,
  ): Promise<{
    /** 含本会话自身，已去重、按稳定顺序（父→子）。 */
    ids: string[]
    /** false = 祖先链断裂，ids 不是全集（对应 `traceSession` 的 `complete:false`）。 */
    complete: boolean
    unresolvedParentId?: string
  }>
}

/** `scope='session-with-subagents'` 时的后代单列。 */
export interface SubagentsSummary {
  /** 可读的枚举后代数（不含目标自身，不含不可读后代）。 */
  count: number
  buckets: BucketTotals
  /** 可读后代合并后的覆盖度；枚举不完整或存在不可读后代时 `complete:false`。 */
  coverage: UsageCoverage
}

/** 归集读数（`session_usage` 工具的直接数据源）；不包含内部 `reasoningState`。 */
export interface RollupReading extends Omit<SessionReading, 'reasoningState'> {
  /** 仅 `scope='session-with-subagents'` 时出现。 */
  subagents?: SubagentsSummary
}

/** `read` 的选项：工具的 `mode` 字面量在组合根映射成 `delta` 布尔。 */
export interface RollupReadOptions {
  scope: 'session' | 'session-with-subagents'
  delta: boolean
}

/** 归集读取入口：始终 resolve 为读数对象。 */
export interface Rollup {
  read(sessionId: string, opts: RollupReadOptions): Promise<RollupReading>
}

/** 归集依赖：会话读数读取器、后代会话枚举器与可选诊断出口。 */
export interface RollupDeps {
  index: UsageReader
  enumerator: DescendantEnumerator
  /** 可选诊断出口：枚举失败只记一行 warn，不抛给模型。缺省即静默 fail-open。 */
  logger?: { warn(message: string, ...rest: unknown[]): void }
}

const SOURCE_ORDER: readonly UsageSourceKind[] = ['projection', 'projection-cache', 'events', 'none']

interface Enumeration {
  ids: string[]
  complete: boolean
  unresolvedParentId?: string
}

function stripInternal(reading: SessionReading): RollupReading {
  const output: RollupReading = {
    sessionId: reading.sessionId,
    asOf: reading.asOf,
    seqFrom: reading.seqFrom,
    seqTo: reading.seqTo,
    turns: reading.turns,
    steps: reading.steps,
    buckets: reading.buckets,
    coverage: reading.coverage,
  }
  if (reading.reasoningRatio !== undefined) output.reasoningRatio = reading.reasoningRatio
  if (reading.routes !== undefined) output.routes = reading.routes
  return output
}

function isReadable(reading: SessionReading): boolean {
  return reading.coverage.sources.some(
    (source) => source === 'projection' || source === 'projection-cache' || source === 'events',
  )
}

function mergeSources(readings: readonly SessionReading[]): UsageSourceKind[] {
  const present = new Set<UsageSourceKind>()
  for (const reading of readings) {
    for (const source of reading.coverage.sources) present.add(source)
  }
  return SOURCE_ORDER.filter((source) => present.has(source))
}

function mergeGaps(gaps: readonly UsageGapCode[]): UsageGapCode[] {
  const seen = new Set<UsageGapCode>()
  const merged: UsageGapCode[] = []
  for (const gap of gaps) {
    if (seen.has(gap)) continue
    seen.add(gap)
    merged.push(gap)
  }
  return merged
}

function gapsOf(readings: readonly SessionReading[]): UsageGapCode[] {
  const gaps: UsageGapCode[] = []
  for (const reading of readings) gaps.push(...reading.coverage.gaps)
  return gaps
}

function sumCounts(
  readings: readonly SessionReading[],
): Pick<UsageCoverage, 'usageReports' | 'reasoningReports' | 'completeTurns' | 'excludedTurns'> {
  let usageReports = 0
  let reasoningReports = 0
  let completeTurns = 0
  let excludedTurns = 0
  for (const reading of readings) {
    usageReports += reading.coverage.usageReports
    reasoningReports += reading.coverage.reasoningReports
    completeTurns += reading.coverage.completeTurns
    excludedTurns += reading.coverage.excludedTurns
  }
  return { usageReports, reasoningReports, completeTurns, excludedTurns }
}

function combineBuckets(readings: readonly SessionReading[]): BucketTotals {
  let uncachedInputTokens = 0
  let cacheReadTokens = 0
  let cacheWriteTokens = 0
  let outputTokens = 0
  let anyReported = false
  let blocked = false
  let reasoningTokens = 0
  for (const reading of readings) {
    const buckets = reading.buckets
    uncachedInputTokens += buckets.uncachedInputTokens
    cacheReadTokens += buckets.cacheReadTokens
    cacheWriteTokens += buckets.cacheWriteTokens
    outputTokens += buckets.outputTokens
    if (reading.reasoningState === 'unreported') {
      blocked = true
    } else if (reading.reasoningState === 'reported') {
      const value = buckets.reasoningTokens
      if (typeof value === 'number' && Number.isFinite(value)) {
        anyReported = true
        reasoningTokens += value
      } else {
        blocked = true
      }
    }
  }
  const totals: BucketTotals = {
    uncachedInputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens,
  }
  if (!blocked && anyReported) totals.reasoningTokens = reasoningTokens
  return totals
}

function parseEnumeration(value: unknown): Enumeration | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const record = value as { ids?: unknown; complete?: unknown; unresolvedParentId?: unknown }
  if (!Array.isArray(record.ids)) return undefined
  const ids = record.ids.filter((id): id is string => typeof id === 'string' && id.length > 0)
  return {
    ids,
    complete: record.complete === true,
    ...(typeof record.unresolvedParentId === 'string' ? { unresolvedParentId: record.unresolvedParentId } : {}),
  }
}

/** 创建归集器。 */
export function createRollup(deps: RollupDeps): Rollup {
  const warnFailOpen = (reason: unknown): void => {
    try {
      deps.logger?.warn('cost-panel: descendant enumeration failed: %s', reason)
    } catch {
      // 诊断出口不得反过来影响归集。
    }
  }

  const enumerate = async (sessionId: string): Promise<Enumeration> => {
    try {
      const raw: unknown = await deps.enumerator.list(sessionId)
      const parsed = parseEnumeration(raw)
      if (parsed === undefined) {
        warnFailOpen('invalid enumeration result')
        return { ids: [], complete: false }
      }
      return parsed
    } catch (err) {
      warnFailOpen(err)
      return { ids: [], complete: false }
    }
  }

  return {
    async read(sessionId: string, opts: RollupReadOptions): Promise<RollupReading> {
      const delta = opts.delta === true
      const base = await deps.index.read(sessionId, { delta })
      if (opts.scope !== 'session-with-subagents') return stripInternal(base)

      const enumeration = await enumerate(sessionId)
      const seen = new Set<string>([sessionId])
      const descendants: SessionReading[] = []
      let hasUnreadable = false
      for (const id of enumeration.ids) {
        if (seen.has(id)) continue
        seen.add(id)
        let reading: SessionReading | undefined
        try {
          reading = await deps.index.read(id, { delta: false })
        } catch {
          reading = undefined
        }
        if (reading === undefined || !isReadable(reading)) {
          hasUnreadable = true
          continue
        }
        descendants.push(reading)
      }

      const enumerationComplete = enumeration.complete
      const subagentsComplete =
        enumerationComplete && !hasUnreadable && descendants.every((reading) => reading.coverage.complete === true)
      const subagentsCoverage: UsageCoverage = {
        complete: subagentsComplete,
        sources: mergeSources(descendants),
        gaps: mergeGaps([
          ...gapsOf(descendants),
          ...(hasUnreadable ? (['unreadable-descendant'] as const) : []),
          ...(enumerationComplete ? [] : (['descendants-incomplete'] as const)),
        ]),
        ...sumCounts(descendants),
        ...(enumeration.unresolvedParentId === undefined ? {} : { unresolvedParentId: enumeration.unresolvedParentId }),
      }
      const subagents: SubagentsSummary = {
        count: descendants.length,
        buckets: combineBuckets(descendants),
        coverage: subagentsCoverage,
      }

      const participants: SessionReading[] = [base, ...descendants]
      const buckets = combineBuckets(participants)
      const coverage: UsageCoverage = {
        complete: base.coverage.complete === true && subagentsComplete,
        sources: mergeSources(participants),
        gaps: mergeGaps([...base.coverage.gaps, ...subagentsCoverage.gaps]),
        ...sumCounts(participants),
      }
      const reading: RollupReading = {
        sessionId: base.sessionId,
        asOf: base.asOf,
        seqFrom: base.seqFrom,
        seqTo: base.seqTo,
        turns: base.turns,
        steps: base.steps,
        buckets,
        coverage,
        subagents,
      }
      if (!delta && typeof buckets.reasoningTokens === 'number' && coverage.complete && buckets.outputTokens > 0) {
        reading.reasoningRatio = buckets.reasoningTokens / buckets.outputTokens
      }
      if (!delta && base.routes !== undefined) reading.routes = base.routes
      return reading
    },
  }
}
