/**
 * 只读工具 `session_usage`：会话 token 用量读数（四桶 / 完整轮 reasoning 与 routes / 覆盖度）。
 *
 * @module dsh-cost-panel/host/tools/session-usage
 */
import { defineTool, type InferValue, type ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import type { BucketTotals } from '../behaviors/event-source.ts'
import type { RouteRef } from '../behaviors/turn-usage.ts'
import type { RollupReading, SubagentsSummary } from '../behaviors/rollup.ts'
import type { UsageCoverage, UsageGapCode, UsageSourceKind } from '../behaviors/usage-reader.ts'
import type { CordisContext } from './tool-context.ts'
import { numberOrZero } from '../../shared/values.ts'

/** 工具的两个参数取值。 */
export type UsageToolScope = 'session' | 'session-with-subagents'
/** `session_usage` 的两种读数口径：累计与增量。 */
export type UsageToolMode = 'cumulative' | 'delta'

/** `session_usage` 的依赖（组合根注入；测试用纯替身驱动）。 */
export interface UsageToolDeps {
  /** 读数入口：组合根绑定归集器 `read`（`mode` → `delta` 的映射在此之上）。 */
  read(input: { scope: UsageToolScope; mode: UsageToolMode; sessionId: string }): Promise<RollupReading>
  /** 当前会话 id（工具调用发生在某个会话上下文里，由组合根解析）。 */
  currentSessionId(): string
}

const SOURCE_KINDS = ['projection', 'projection-cache', 'events', 'none'] as const
const GAP_CODES = [
  'unreadable-session',
  'unreadable-descendant',
  'events-unavailable',
  'incomplete-turns',
  'unproven-turns',
  'descendants-incomplete',
] as const
const SOURCE_SET: ReadonlySet<string> = new Set(SOURCE_KINDS)
const GAP_SET: ReadonlySet<string> = new Set(GAP_CODES)

/** 四桶：四个数字恒出；`reasoningTokens` 仅在完整轮全部上报时出现。 */
const BUCKETS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    uncachedInputTokens: { type: 'number', required: true },
    cacheReadTokens: { type: 'number', required: true },
    cacheWriteTokens: { type: 'number', required: true },
    outputTokens: { type: 'number', required: true },
    reasoningTokens: { type: 'number' },
  },
} as const satisfies ValueSchemaSpec

/** 覆盖度：完整性、来源与缺口（限定枚举）、上报/完整/排除计数；`unresolvedParentId` 仅子代理覆盖携带。 */
const COVERAGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    complete: { type: 'boolean', required: true },
    sources: { type: 'array', required: true, items: { type: 'string', enum: SOURCE_KINDS } },
    gaps: { type: 'array', required: true, items: { type: 'string', enum: GAP_CODES } },
    usageReports: { type: 'number', required: true },
    reasoningReports: { type: 'number', required: true },
    completeTurns: { type: 'number', required: true },
    excludedTurns: { type: 'number', required: true },
    unresolvedParentId: { type: 'string' },
  },
} as const satisfies ValueSchemaSpec

/** `session_usage` 的输出 schema（作者期 spec）。
 * `as const satisfies ValueSchemaSpec` 保住字面量推断：键的存在性本身承载语义，定义处与投影辅助函数都不需要断言。
 * 每个 object 节点显式 `additionalProperties: false`；所有可选键不声明 `required`。 */
const USAGE_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    scope: { type: 'string', required: true },
    mode: { type: 'string', required: true },
    sessionId: { type: 'string', required: true },
    asOf: { type: 'number', required: true },
    seqFrom: { type: 'number', required: true },
    seqTo: { type: 'number', required: true },
    turns: { type: 'number', required: true },
    steps: { type: 'number', required: true },
    buckets: { ...BUCKETS_SCHEMA, required: true },
    reasoningRatio: { type: 'number' },
    coverage: { ...COVERAGE_SCHEMA, required: true },
    routes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          provider: { type: 'string', required: true },
          model: { type: 'string', required: true },
        },
      },
    },
    subagents: {
      type: 'object',
      additionalProperties: false,
      properties: {
        count: { type: 'number', required: true },
        buckets: { ...BUCKETS_SCHEMA, required: true },
        coverage: { ...COVERAGE_SCHEMA, required: true },
      },
    },
  },
} as const satisfies ValueSchemaSpec

/** 投影形状 = 平台从 schema 推断出的值类型（不手写重复一份）。 */
type UsageOutput = InferValue<typeof USAGE_OUTPUT_SCHEMA>
type UsageBucketsOutput = UsageOutput['buckets']
type UsageCoverageOutput = UsageOutput['coverage']

/** 四桶恒出；`reasoningTokens` 仅在上报时出现（明确上报的 0 仍保留）。 */
function projectBuckets(buckets: BucketTotals): UsageBucketsOutput {
  const out: UsageBucketsOutput = {
    uncachedInputTokens: numberOrZero(buckets.uncachedInputTokens),
    cacheReadTokens: numberOrZero(buckets.cacheReadTokens),
    cacheWriteTokens: numberOrZero(buckets.cacheWriteTokens),
    outputTokens: numberOrZero(buckets.outputTokens),
  }
  const reasoning = buckets.reasoningTokens
  if (typeof reasoning === 'number' && Number.isFinite(reasoning)) out.reasoningTokens = reasoning
  return out
}

/** 来源只保留枚举内取值并去重保序。 */
function normalizeSources(sources: readonly UsageSourceKind[]): UsageCoverageOutput['sources'] {
  const out: UsageCoverageOutput['sources'] = []
  const seen = new Set<UsageSourceKind>()
  for (const source of sources) {
    if (!SOURCE_SET.has(source) || seen.has(source)) continue
    seen.add(source)
    out.push(source)
  }
  return out
}

/** 缺口码只保留枚举内取值并去重保序。 */
function normalizeGaps(gaps: readonly UsageGapCode[]): UsageCoverageOutput['gaps'] {
  const out: UsageCoverageOutput['gaps'] = []
  const seen = new Set<UsageGapCode>()
  for (const gap of gaps) {
    if (!GAP_SET.has(gap) || seen.has(gap)) continue
    seen.add(gap)
    out.push(gap)
  }
  return out
}

/** 覆盖度白名单投影；`unresolvedParentId` 仅 `subagents.coverage` 允许出现。 */
function projectCoverage(coverage: UsageCoverage, includeUnresolvedParentId: boolean): UsageCoverageOutput {
  const out: UsageCoverageOutput = {
    complete: coverage.complete === true,
    sources: normalizeSources(coverage.sources),
    gaps: normalizeGaps(coverage.gaps),
    usageReports: numberOrZero(coverage.usageReports),
    reasoningReports: numberOrZero(coverage.reasoningReports),
    completeTurns: numberOrZero(coverage.completeTurns),
    excludedTurns: numberOrZero(coverage.excludedTurns),
  }
  if (includeUnresolvedParentId && typeof coverage.unresolvedParentId === 'string') {
    out.unresolvedParentId = coverage.unresolvedParentId
  }
  return out
}

/** 路线只保留 `{provider, model}` 两键。 */
function projectRoutes(routes: readonly RouteRef[]): NonNullable<UsageOutput['routes']> {
  return routes.map((route) => ({
    provider: String(route.provider ?? ''),
    model: String(route.model ?? ''),
  }))
}

/** `subagents` 只允许 count / buckets / coverage 三键；其覆盖度可携带 `unresolvedParentId`。 */
function projectSubagents(summary: SubagentsSummary): NonNullable<UsageOutput['subagents']> {
  return {
    count: numberOrZero(summary.count),
    buckets: projectBuckets(summary.buckets),
    coverage: projectCoverage(summary.coverage, true),
  }
}

/** 读数不可得（`deps.read` 防御性返回 undefined）时与 `SessionUsageReader` 同形的不可读形状。 */
function unreadableReading(scope: UsageToolScope, mode: UsageToolMode, sessionId: string): UsageOutput {
  return {
    scope,
    mode,
    sessionId,
    asOf: Date.now(),
    seqFrom: 0,
    seqTo: -1,
    turns: 0,
    steps: 0,
    buckets: { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
    coverage: {
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    },
  }
}

/** 注册只读工具 `session_usage`。 */
export function registerUsageTool(ctx: CordisContext, deps: UsageToolDeps): void {
  ctx.tools.register(
    defineTool({
      name: 'session_usage',
      description:
        '读取当前会话的 token 用量读数（只读，不产生任何副作用，不发网络请求、不落盘，不返回金额或计价信息）。' +
        '输出包含四桶 token：uncachedInputTokens（不含缓存的输入）/ cacheReadTokens（缓存读）/ cacheWriteTokens（缓存写）/ outputTokens（输出）；' +
        'buckets.reasoningTokens 与 routes（provider/model 去重清单）来自生命周期完整轮次的精确归集，仅当全部完整轮都上报/归因时出现，未上报或不可证时省略（不填 0）；' +
        'reasoningRatio 仅在累计模式、reasoning 可证、coverage.complete 为 true 且 outputTokens>0 时给出。' +
        'coverage 说明读数完整性与缺口：complete、sources（来源）、gaps（缺口码）、usageReports / reasoningReports、completeTurns / excludedTurns（完整轮与排除轮数）。' +
        'seqFrom..seqTo 为目标会话本次读数实际覆盖的事件序号闭区间（无覆盖为 0..-1）；turns/steps 与顶层用量只描述目标会话。' +
        "参数 scope：'session'（缺省，仅目标会话）或 'session-with-subagents'（并入可读后代，subagents 给出 count/buckets/coverage）；" +
        "mode：'cumulative'（缺省，累计）或 'delta'（自本会话上次调用以来的增量）。" +
        'delta 只返回窗口内新增用量，不输出 routes，且不消耗后代或其它会话的增量游标。',
      parameters: {
        scope: {
          type: 'string',
          enum: ['session', 'session-with-subagents'],
          description: "是否并入全部后代会话用量（缺省 'session'）。",
        },
        mode: {
          type: 'string',
          enum: ['cumulative', 'delta'],
          description: 'cumulative=累计（缺省）；delta=自本会话上一次调用本工具以来。',
        },
      },
      output: {
        schema: USAGE_OUTPUT_SCHEMA,
        render: (_args: unknown, value: unknown) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      async execute(args, _exec): Promise<UsageOutput> {
        // 防御式收敛：非法 / 缺省值一律落回缺省档，不让它穿透到读数层。
        const scope: UsageToolScope = args.scope === 'session-with-subagents' ? 'session-with-subagents' : 'session'
        const mode: UsageToolMode = args.mode === 'delta' ? 'delta' : 'cumulative'
        const sessionId = deps.currentSessionId()
        const reading: RollupReading | undefined = await deps.read({ scope, mode, sessionId })
        if (reading === undefined) return unreadableReading(scope, mode, sessionId)

        const out: UsageOutput = {
          scope,
          mode,
          sessionId: reading.sessionId,
          asOf: reading.asOf,
          seqFrom: reading.seqFrom,
          seqTo: reading.seqTo,
          turns: reading.turns,
          steps: reading.steps,
          buckets: projectBuckets(reading.buckets),
          coverage: projectCoverage(reading.coverage, false),
        }
        // 省略语义靠条件展开实现：「不存在」的字段**不得**出现该键。
        if (reading.reasoningRatio !== undefined) out.reasoningRatio = reading.reasoningRatio
        if (reading.routes !== undefined) out.routes = projectRoutes(reading.routes)
        if (reading.subagents !== undefined) out.subagents = projectSubagents(reading.subagents)
        return out
      },
      // 作者期 schema（`required: true` 作为属性 / `additionalProperties` 显式开闭）经 `as const satisfies ValueSchemaSpec` 固定，与 defineTool 的泛型推断一致，无需断言；运行时由内部 JSON Schema 验证器校验。
    }),
  )
}
