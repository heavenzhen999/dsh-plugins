/**
 * 本插件的读数核心：幂等键 = `(turn, step)`，未上报 reasoning 时该键不存在（绝不填 0）。
 *
 * @module dsh-cost-panel/host/behaviors/usage-index
 */

import {
  addBuckets,
  bucketsEqual,
  sourceOf,
  subtractBuckets,
  turnStepOf,
  usageOf,
  zeroBuckets,
  type BucketTotals,
  type SessionEventLike,
  type SessionLike,
} from './event-source.ts'

export type {
  BucketTotals,
  SessionEventDataLike,
  SessionEventHandler,
  SessionEventLike,
  SessionLike,
  SessionSourceLike,
  StreamRecordLike,
} from './event-source.ts'

/** `SessionHandle` = 宿主会话（id + 可选内存快照）。 */
export type SessionHandle = SessionLike

// 导出契约（`host/behaviors/rollup.ts` / `tools.ts` 消费，签名不得改）

/** 按 provider/model 的归因行。 */
export interface RouteTotal {
  provider: string
  model: string
  reports: number
  buckets: BucketTotals
}

/** 一轮读取的覆盖度读数：采信次数与其中带可信 reasoning 的次数等。 */
export interface UsageCoverage {
  usageReports: number
  /** 其中带**可信** reasoning 的次数（`reasoningTokens > outputTokens` 的脏值不计）。 */
  reasoningReports: number
  reasoningFromSeq?: number
}

/** 单会话读数（不含后代；后代由 `host/behaviors/rollup.ts` 归集）。 */
export interface SessionReading {
  sessionId: string
  /** epoch ms（定死为 number，不得改成 ISO 串）。 */
  asOf: number
  seqFrom: number
  seqTo: number
  turns: number
  steps: number
  buckets: BucketTotals
  /** = `reasoningTokens / outputTokens`；无 reasoning 时**键不存在**。 */
  reasoningRatio?: number
  coverage: UsageCoverage
  /** 无归因行时**键不存在**（不得用空数组代替）。 */
  routes?: RouteTotal[]
}

/** 装配所需的最小宿主面（组合根按实际 API 适配）。 */
export interface UsageIndexContext {
  on(event: 'session/event', handler: (session: SessionHandle, event: SessionEventLike) => void): unknown
  /** 枚举当前 live 会话（用于订阅起点回填）；返回空数组表示拿不到。 */
  liveSessions(): SessionHandle[]
}

/** 会话 usage 的读取索引；`delta` 时只返回自上次读取以来的增量。 */
export interface UsageIndex {
  /** `delta=true` 时只返回自上次读取以来的增量并前移游标（同步内完成）。 */
  read(sessionId: string, opts?: { delta?: boolean }): SessionReading | undefined
}

interface SessionState {
  /** `${turn}:${step}` → 该键当前已被计入总量的四桶（幂等键 = `(turn, step)`）。
   * 键基数随轮数线性增长，刻意不裁剪：裁掉旧键会让回放重新累加、破坏幂等契约。 */
  counts: Map<string, BucketTotals>
  /** `${turn}:${step}` → 该键**当前已被计入 `reasoningTotal`** 的**已过滤**可信 reasoning。与 `counts` 同构的按键记账：替换时只减除本键已计入值，任何分支 都不得清零其他键；脏值从不入账，故也不会被减除。 */
  reasoningBySlot: Map<string, number>
  /** 最近一次上报的键；`null` = 尚无槽。 */
  slotKey: string | null
  /** `llm/retry-started` 关槽标记（只对 `slotKey` 生效）：同键再报 → **累加**。 */
  slotClosed: boolean
  /** 事件流游标：每个被识别的事件 +1（不论是否贡献用量）。 */
  seq: number
  readSeq: number
  readTotals: BucketTotals
  readReasoningTotal: number
  readHasReasoning: boolean
  totals: BucketTotals
  reasoningTotal: number
  hasReasoning: boolean
  usageReports: number
  reasoningReports: number
  reasoningFromSeq?: number
  turns: Set<string>
  steps: Set<string>
  routes: Map<string, RouteTotal>
}

const createState = (): SessionState => ({
  counts: new Map<string, BucketTotals>(),
  reasoningBySlot: new Map<string, number>(),
  slotKey: null,
  slotClosed: false,
  seq: 0,
  readSeq: 0,
  readTotals: zeroBuckets(),
  readReasoningTotal: 0,
  readHasReasoning: false,
  totals: zeroBuckets(),
  reasoningTotal: 0,
  hasReasoning: false,
  usageReports: 0,
  reasoningReports: 0,
  turns: new Set<string>(),
  steps: new Set<string>(),
  routes: new Map<string, RouteTotal>(),
})

const cloneBuckets = (source: BucketTotals): BucketTotals => {
  const out: BucketTotals = {
    uncachedInputTokens: source.uncachedInputTokens,
    cacheReadTokens: source.cacheReadTokens,
    cacheWriteTokens: source.cacheWriteTokens,
    outputTokens: source.outputTokens,
  }
  if (source.reasoningTokens !== undefined) out.reasoningTokens = source.reasoningTokens
  return out
}

/** 纯四桶（**剥掉** `reasoningTokens`）：`counts` 槽只记四桶贡献，reasoning 独立按键记账。 */
const quadBuckets = (source: BucketTotals): BucketTotals => ({
  uncachedInputTokens: source.uncachedInputTokens,
  cacheReadTokens: source.cacheReadTokens,
  cacheWriteTokens: source.cacheWriteTokens,
  outputTokens: source.outputTokens,
})

const routeRows = (state: SessionState): RouteTotal[] | undefined => {
  if (state.routes.size === 0) return undefined
  return [...state.routes.values()].map((row) => ({ ...row, buckets: cloneBuckets(row.buckets) }))
}

const bucketsOf = (state: SessionState): BucketTotals => {
  const out = cloneBuckets(state.totals)
  // 未上报 reasoning → **省略键**（绝不填 0）。
  if (state.hasReasoning) out.reasoningTokens = state.reasoningTotal
  return out
}

const deltaBuckets = (state: SessionState): BucketTotals => {
  const out = cloneBuckets(state.totals)
  out.uncachedInputTokens -= state.readTotals.uncachedInputTokens
  out.cacheReadTokens -= state.readTotals.cacheReadTokens
  out.cacheWriteTokens -= state.readTotals.cacheWriteTokens
  out.outputTokens -= state.readTotals.outputTokens
  if (state.hasReasoning && state.readHasReasoning) {
    out.reasoningTokens = state.reasoningTotal - state.readReasoningTotal
  }
  return out
}

const readingOf = (
  sessionId: string,
  state: SessionState,
  seqFrom: number,
  asOf: number,
  delta = false,
): SessionReading => {
  const buckets = delta ? deltaBuckets(state) : bucketsOf(state)
  const coverage: UsageCoverage = {
    usageReports: state.usageReports,
    reasoningReports: state.reasoningReports,
  }
  if (state.reasoningFromSeq !== undefined) coverage.reasoningFromSeq = state.reasoningFromSeq

  const reading: SessionReading = {
    sessionId,
    asOf,
    seqFrom,
    seqTo: state.seq,
    turns: state.turns.size,
    steps: state.steps.size,
    buckets,
    coverage,
  }
  if (!delta && state.hasReasoning && state.totals.outputTokens > 0) {
    reading.reasoningRatio = state.reasoningTotal / state.totals.outputTokens
  }
  if (!delta) {
    const routes = routeRows(state)
    if (routes !== undefined) reading.routes = routes
  }
  return reading
}

// 事件累积（官方 `tokenUsage` 投影语义）

function accumulate(state: SessionState, event: SessionEventLike): void {
  if (event.type === 'llm/retry-started') {
    const key = turnStepOf(event)
    if (key !== null && keyToSlot(key) === state.slotKey) state.slotClosed = true
    return
  }

  const sample = usageOf(event)
  if (sample === null || !sample.reported) return

  const key = turnStepOf(event)
  if (key === null) return // 无 (turn, step) → 幂等键不成立，不采信
  const slotKey = keyToSlot(key)
  state.usageReports += 1

  const next = sample.buckets
  // 可信 reasoning：`<= outputTokens` 才采信；脏值不计入总量、不进 reasoningReports。
  const reasoning =
    next.reasoningTokens !== undefined && next.reasoningTokens <= next.outputTokens ? next.reasoningTokens : undefined
  if (reasoning !== undefined) {
    state.reasoningReports += 1
    if (state.reasoningFromSeq === undefined) state.reasoningFromSeq = state.seq
  }

  let counted = true
  /** 本次替掉的旧贡献（跳过/累加路径为 null）。 */
  let dropped: BucketTotals | null = null
  const closed = state.slotClosed && state.slotKey === slotKey
  const previous = state.counts.get(slotKey)
  if (closed) {
    // 关槽后同键再报 → **累加**（该键旧贡献仍留在总量里，槽值不动）。
    addBuckets(state.totals, next)
  } else if (previous !== undefined && bucketsEqual(previous, next)) {
    // 同键同值 → 整次跳过（仍是真实上报，`usageReports` 已计）。
    counted = false
  } else if (previous !== undefined) {
    // 同键不同值 → 替换：总量 − 旧贡献 + 新贡献。
    subtractBuckets(state.totals, previous)
    addBuckets(state.totals, next)
    dropped = previous
  } else {
    addBuckets(state.totals, next)
  }
  if (counted) state.counts.set(slotKey, quadBuckets(next))
  state.slotKey = slotKey
  state.slotClosed = false

  if (counted) {
    // reasoning 与四桶 `counts` **同构地按 `(turn, step)` 键记账**：只减除**本键已计入的过滤后值**，绝不全局清零其他键的合法 reasoning。
    const slotReasoning = state.reasoningBySlot.get(slotKey)
    // 替换路径：先撤掉本键上次计入的可信值（脏值从未入账 → 也不参与减除）。
    if (dropped !== null && slotReasoning !== undefined) state.reasoningTotal -= slotReasoning
    // 替换 → 从 0 起算；新增 / 关槽累加 → 保留该键旧值（与四桶 `addBuckets` 语义一致）。
    const baseReasoning = dropped !== null ? 0 : (slotReasoning ?? 0)
    if (reasoning !== undefined) {
      state.reasoningBySlot.set(slotKey, baseReasoning + reasoning)
      state.reasoningTotal += reasoning
    } else if (dropped !== null) {
      // 替换后新样本未上报 reasoning → 该键回到「未上报」态（不得填 0）。
      state.reasoningBySlot.delete(slotKey)
    }
    // 「有 reasoning」= 仍有键带着可信 reasoning（与 `counts` 同构，不再全局清零）。
    state.hasReasoning = state.reasoningBySlot.size > 0
  }

  state.turns.add(String(key.turn))
  state.steps.add(`${key.turn}:${key.step}`)

  const source = sourceOf(event)
  if (source !== null) {
    const routeKey = `${source.provider}\u0000${source.model}`
    const row = state.routes.get(routeKey)
    if (row === undefined) {
      state.routes.set(routeKey, {
        provider: source.provider,
        model: source.model,
        reports: 1,
        buckets: cloneBuckets(next),
      })
    } else {
      row.reports += 1
      // 归因桶与总量共用同一条幂等规则：**被整次跳过**的上报（同键同值）不得 再次累加，否则重放同一段事件会让 `routes[].buckets` 虚增（总量却是幂等的）。替换路径同理：扣掉该键上次的贡献再计入新值，使归因桶与总量同步收敛。
      if (counted) {
        if (dropped !== null) subtractBuckets(row.buckets, dropped)
        addBuckets(row.buckets, next)
      }
    }
  }
}

const keyToSlot = (key: { turn: number; step: number }): string => `${key.turn}:${key.step}`

/** 订阅 `session/event` 并建立纯内存读数索引。
 * 装配时回填订阅起点：`snapshotEvents` 可用 → 纯内存回放一遍（不读盘）；否则从订阅起点计，`seqFrom` 如实置为起点。 */
export function createUsageIndex(ctx: UsageIndexContext): UsageIndex {
  const sessions = new Map<string, SessionState>()

  const handle = (session: SessionHandle | null | undefined, event: SessionEventLike | null | undefined): void => {
    try {
      if (!session || typeof session.id !== 'string' || session.id.length === 0) return
      if (!event || typeof event !== 'object' || typeof event.type !== 'string') return
      const state = sessions.get(session.id) ?? createState()
      sessions.set(session.id, state)
      // 游标：优先采用事件自带的 seq（回放场景），否则自增。
      const own = typeof event.seq === 'number' && Number.isFinite(event.seq) ? event.seq : undefined
      state.seq = own !== undefined ? own : state.seq + 1
      accumulate(state, event)
    } catch {
      // 事件回调内自守：任何畸形 payload 都不得抛给宿主。
    }
  }

  ctx.on('session/event', handle)

  // 订阅起点回填（纯内存；拿不到会话即降级）。
  try {
    for (const session of ctx.liveSessions() ?? []) {
      if (!session || typeof session.id !== 'string') continue
      const state = sessions.get(session.id) ?? createState()
      sessions.set(session.id, state)
      if (typeof session.snapshotEvents !== 'function') continue
      try {
        for (const event of session.snapshotEvents() ?? []) handle(session, event)
      } catch {
        // 冷会话 / 快照不可用 → 该会话只从订阅起点计。
      }
    }
  } catch {
    // `liveSessions` 不可用 → 全部会话走降级路径。
  }

  return {
    read(sessionId: string, opts?: { delta?: boolean }): SessionReading | undefined {
      const state = sessions.get(sessionId)
      if (state === undefined) return undefined
      // 「读取并前移」在同一同步操作内完成。
      const reading = readingOf(
        sessionId,
        state,
        state.readSeq > 0 ? state.readSeq + 1 : 0,
        Date.now(),
        opts?.delta === true,
      )
      state.readSeq = state.seq
      state.readTotals = cloneBuckets(state.totals)
      state.readReasoningTotal = state.reasoningTotal
      state.readHasReasoning = state.hasReasoning
      return reading
    },
  }
}
