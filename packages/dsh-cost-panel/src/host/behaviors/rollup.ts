/**
 * 会话树归集：把「本会话 + 全部后代」合成顶层合计，后代单列 `subagents`。
 *
 * @module dsh-cost-panel/host/behaviors/rollup
 */

import type { BucketTotals, RouteTotal, SessionReading, UsageCoverage, UsageIndex } from './usage-index.ts'
import { numberOrZero as finiteOrZero } from '../../shared/values.ts'

// 注入缝契约（组合根提供真实实现）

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

/** 归集桶形状 = {@link BucketTotals}（直接复用，不重定义）。 */
export type RollupBucketTotals = BucketTotals

/** `scope='session-with-subagents'` 时的后代单列（只许 count / buckets / coverage 三键）。 */
export interface SubagentsSummary {
  /** 枚举到的**且有读数**的后代会话数（**不是**「真实存在的后代数」）。 */
  count: number
  buckets: RollupBucketTotals
  /** 后代合计的覆盖度（usageReports / reasoningReports 求和；reasoningFromSeq 取后代最小值）。 */
  coverage: UsageCoverage & {
    /** false = 祖先链断裂，`count` 只是下界。 */
    complete: boolean
    unresolvedParentId?: string
  }
}

/** 归集读数（`session_usage` 工具的直接数据源）。 */
export interface RollupReading {
  sessionId: string
  /** epoch ms（定死为 number，不做单位换算）。 */
  asOf: number
  /** 本会话自身的 seq 范围（**不对后代求和**）。 */
  seqFrom: number
  seqTo: number
  turns: number
  steps: number
  /** 顶层 = 本会话 + 全部后代。 */
  buckets: RollupBucketTotals
  reasoningRatio?: number
  coverage: UsageCoverage
  /** 无归因行时**键不存在**。 */
  routes?: RouteTotal[]
  /** 仅 `scope='session-with-subagents'` 时出现。 */
  subagents?: SubagentsSummary
}

/** `read` 的选项：工具的 `mode` 字面量在组合根映射成 `delta` 布尔。 */
export interface RollupReadOptions {
  scope: 'session' | 'session-with-subagents'
  delta: boolean
}

/** 一轮汇总的读取入口：按会话 id 取读数，口径由读取选项给定。 */
export interface Rollup {
  read(sessionId: string, opts: RollupReadOptions): Promise<RollupReading | undefined>
}

/** 施加一轮汇总所需的依赖面：usage 索引与后代会话枚举。 */
export interface RollupDeps {
  index: UsageIndex
  enumerator: DescendantEnumerator
  /** 可选诊断出口：枚举失败只记一行 warn，不抛给模型。缺省即静默 fail-open——本模块**不**自行创建 logger，也不注册任何定时器。 */
  logger?: { warn(message: string, ...rest: unknown[]): void }
}

// 桶 / 覆盖度合并（任一方缺 reasoning → 顶层省略该键）

function combineBuckets(readings: readonly SessionReading[]): RollupBucketTotals {
  const totals: RollupBucketTotals = {
    uncachedInputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 0,
  }
  let reasoning = 0
  let everyHasReasoning = readings.length > 0
  for (const reading of readings) {
    const buckets = reading.buckets
    totals.uncachedInputTokens += finiteOrZero(buckets.uncachedInputTokens)
    totals.cacheReadTokens += finiteOrZero(buckets.cacheReadTokens)
    totals.cacheWriteTokens += finiteOrZero(buckets.cacheWriteTokens)
    totals.outputTokens += finiteOrZero(buckets.outputTokens)
    if (typeof buckets.reasoningTokens === 'number' && Number.isFinite(buckets.reasoningTokens)) {
      reasoning += buckets.reasoningTokens
    } else {
      everyHasReasoning = false
    }
  }
  if (everyHasReasoning) totals.reasoningTokens = reasoning
  return totals
}

function combineCoverage(readings: readonly SessionReading[]): UsageCoverage {
  let usageReports = 0
  let reasoningReports = 0
  let reasoningFromSeq: number | undefined
  for (const reading of readings) {
    usageReports += finiteOrZero(reading.coverage.usageReports)
    reasoningReports += finiteOrZero(reading.coverage.reasoningReports)
    const from = reading.coverage.reasoningFromSeq
    if (
      typeof from === 'number' &&
      Number.isFinite(from) &&
      (reasoningFromSeq === undefined || from < reasoningFromSeq)
    ) {
      reasoningFromSeq = from
    }
  }
  return reasoningFromSeq === undefined
    ? { usageReports, reasoningReports }
    : { usageReports, reasoningReports, reasoningFromSeq }
}

function ratioOf(buckets: RollupBucketTotals): number | undefined {
  const reasoning = buckets.reasoningTokens
  if (typeof reasoning !== 'number' || !Number.isFinite(reasoning)) return undefined
  if (!(finiteOrZero(buckets.outputTokens) > 0)) return undefined
  return reasoning / buckets.outputTokens
}

/** 创建归集器。 */
export function createRollup(deps: RollupDeps): Rollup {
  const warn = deps.logger?.warn

  const enumerate = async (
    sessionId: string,
  ): Promise<{ ids: string[]; complete: boolean; unresolvedParentId?: string }> => {
    try {
      const result = await deps.enumerator.list(sessionId)
      if (result === null || typeof result !== 'object' || !Array.isArray(result.ids)) {
        return { ids: [], complete: false }
      }
      return result.unresolvedParentId === undefined
        ? { ids: result.ids, complete: result.complete === true }
        : { ids: result.ids, complete: result.complete === true, unresolvedParentId: result.unresolvedParentId }
    } catch (err) {
      // fail-open：错误不抛给模型，只记一行。
      try {
        warn?.('cost-panel: descendant enumeration failed: %s', err)
      } catch {
        // 诊断出口不得反过来影响归集。
      }
      return { ids: [], complete: false }
    }
  }

  return {
    async read(sessionId: string, opts: RollupReadOptions): Promise<RollupReading | undefined> {
      // 1) 本会话读数；delta 时游标已在 index 内前移（同步完成）。
      const base = deps.index.read(sessionId, { delta: opts.delta === true })
      if (base === undefined) return undefined
      // 2) scope='session' → 直通，`subagents` 键**不存在**。
      if (opts.scope !== 'session-with-subagents') return base

      // 3) 后代枚举（身份；用量数据仍只来自事件流的读数层）。
      const enumeration = await enumerate(sessionId)
      const seen = new Set<string>([sessionId])
      const descendants: SessionReading[] = []
      for (const id of enumeration.ids) {
        if (typeof id !== 'string' || id.length === 0 || seen.has(id)) continue
        seen.add(id)
        // 后代一律读**累计**，绝不消耗其 delta 游标。
        const reading = deps.index.read(id, { delta: false })
        // 冷会话 / 从未订阅 → 不计入 count，也不伪造数字。
        if (reading === undefined) continue
        descendants.push(reading)
      }

      const participants: SessionReading[] = [base, ...descendants]
      const buckets = combineBuckets(participants)
      const reading: RollupReading = {
        sessionId: base.sessionId,
        asOf: base.asOf,
        // 顶层计数/seq 始终只反映本会话。
        seqFrom: base.seqFrom,
        seqTo: base.seqTo,
        turns: base.turns,
        steps: base.steps,
        buckets,
        coverage: combineCoverage(participants),
        subagents: {
          count: descendants.length,
          buckets: combineBuckets(descendants),
          coverage: {
            ...combineCoverage(descendants),
            complete: enumeration.complete,
            ...(enumeration.unresolvedParentId === undefined
              ? {}
              : { unresolvedParentId: enumeration.unresolvedParentId }),
          },
        },
      }
      const ratio = ratioOf(buckets)
      if (ratio !== undefined) reading.reasoningRatio = ratio
      if (base.routes !== undefined) reading.routes = base.routes
      return reading
    },
  }
}
