/**
 * 只读工具 `session_usage`：会话 token 用量读数（四桶 / reasoning 比例 / 覆盖度）。
 *
 * @module dsh-cost-panel/host/tools/session-usage
 */
import { defineTool, type InferValue, type ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import type { BucketTotals, RouteTotal, UsageCoverage } from '../behaviors/usage-index.ts'
import type { RollupReading, SubagentsSummary } from '../behaviors/rollup.ts'
import type { CordisContext } from './tool-context.ts'
import { numberOrZero } from '../../shared/values.ts'

/** 工具的两个参数取值。 */
export type UsageToolScope = 'session' | 'session-with-subagents'
/** `session_usage` 的两种读数口径：累计与增量。 */
export type UsageToolMode = 'cumulative' | 'delta'

/** `session_usage` 的依赖（组合根注入；测试用纯替身驱动）。 */
export interface UsageToolDeps {
  /** 读数入口：组合根绑定 `createRollup(...).read`（`mode` → `delta` 的映射在此之上）。 */
  read(input: { scope: UsageToolScope; mode: UsageToolMode; sessionId: string }): Promise<RollupReading | undefined>
  /** 当前会话 id（工具调用发生在某个会话上下文里，由组合根解析）。 */
  currentSessionId(): string
}

/** `session_usage` 的输出 schema（作者期 spec）。
 * `as const satisfies ValueSchemaSpec` 保住字面量推断：键的存在性本身承载语义，定义处与投影辅助函数都不需要断言。
 * 每个 object 节点显式 `additionalProperties`；开放对象（读数字段）取 `true`。 */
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

    buckets: {
      type: 'object',
      required: true,
      additionalProperties: false,
      properties: {
        uncachedInputTokens: { type: 'number' },
        cacheReadTokens: { type: 'number' },
        cacheWriteTokens: { type: 'number' },
        outputTokens: { type: 'number', required: true },
        reasoningTokens: { type: 'number' },
      },
    },

    reasoningRatio: { type: 'number' },

    coverage: {
      type: 'object',
      required: true,
      additionalProperties: false,
      properties: {
        usageReports: { type: 'number', required: true },
        reasoningReports: { type: 'number', required: true },
        reasoningFromSeq: { type: 'number' },
      },
    },

    routes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          provider: { type: 'string', required: true },
          model: { type: 'string', required: true },
          reports: { type: 'number', required: true },
          buckets: { type: 'object', required: true, additionalProperties: true },
        },
      },
    },

    subagents: {
      type: 'object',
      additionalProperties: false,
      properties: {
        count: { type: 'number', required: true },
        buckets: { type: 'object', required: true, additionalProperties: true },
        coverage: { type: 'object', required: true, additionalProperties: true },
      },
    },
  },
} as const satisfies ValueSchemaSpec

/** 投影形状 = 平台从 schema 推断出的值类型（不手写重复一份）。 */
type UsageOutput = InferValue<typeof USAGE_OUTPUT_SCHEMA>

/** 四桶恒出；`reasoningTokens` 仅在上报时出现。 */
function projectBuckets(buckets: BucketTotals): UsageOutput['buckets'] {
  const out: UsageOutput['buckets'] = {
    uncachedInputTokens: numberOrZero(buckets.uncachedInputTokens),
    cacheReadTokens: numberOrZero(buckets.cacheReadTokens),
    cacheWriteTokens: numberOrZero(buckets.cacheWriteTokens),
    outputTokens: numberOrZero(buckets.outputTokens),
  }
  const reasoning = buckets.reasoningTokens
  if (typeof reasoning === 'number' && Number.isFinite(reasoning)) out.reasoningTokens = reasoning
  return out
}

/** `usageReports` / `reasoningReports` 恒出；`reasoningFromSeq` 仅在可信 reasoning 出现过时出现。 */
function projectCoverage(coverage: UsageCoverage): UsageOutput['coverage'] {
  const out: UsageOutput['coverage'] = {
    usageReports: numberOrZero(coverage.usageReports),
    reasoningReports: numberOrZero(coverage.reasoningReports),
  }
  const from = coverage.reasoningFromSeq
  if (typeof from === 'number' && Number.isFinite(from)) out.reasoningFromSeq = from
  return out
}

function projectRoutes(routes: readonly RouteTotal[]): NonNullable<UsageOutput['routes']> {
  return routes.map((route) => ({
    provider: String(route.provider ?? ''),
    model: String(route.model ?? ''),
    reports: numberOrZero(route.reports),
    buckets: projectBuckets(route.buckets),
  }))
}

/** `subagents` 只允许 count / buckets / coverage 三键；枚举完整性在 `coverage` 内承载。 */
function projectSubagents(summary: SubagentsSummary): NonNullable<UsageOutput['subagents']> {
  const coverage = summary.coverage
  return {
    count: numberOrZero(summary.count),
    buckets: projectBuckets(summary.buckets),
    coverage: {
      ...projectCoverage(coverage),
      complete: coverage.complete === true,
      ...(coverage.unresolvedParentId === undefined ? {} : { unresolvedParentId: coverage.unresolvedParentId }),
    },
  }
}

/** 会话不可读（冷会话 / 未见过的会话）时的零值形状：三键 coverage 必出，不伪造数字。 */
function zeroReading(scope: UsageToolScope, mode: UsageToolMode, sessionId: string): UsageOutput {
  return {
    scope,
    mode,
    sessionId,
    asOf: Date.now(),
    seqFrom: 0,
    seqTo: 0,
    turns: 0,
    steps: 0,
    buckets: { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
    coverage: { usageReports: 0, reasoningReports: 0 },
  }
}

/** 注册只读工具 `session_usage`。 */
export function registerUsageTool(ctx: CordisContext, deps: UsageToolDeps): void {
  ctx.tools.register(
    defineTool({
      name: 'session_usage',
      description:
        '读取当前会话的 token 用量读数：四桶 token（不含缓存的输入 / 缓存读 / 缓存写 / 输出）、reasoning 累计' +
        '与 reasoning/output 比例，并给出覆盖度元数据（coverage）说明该比例是否可信。' +
        "scope='session-with-subagents' 时并入全部后代会话；mode='delta' 时只返回自本会话上次调用本工具以来的增量。" +
        '只读，不产生任何副作用（不发网络请求、不落盘）。',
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
      async execute(args: Record<string, unknown>, _exec: unknown): Promise<UsageOutput> {
        // 防御式收敛：非法 / 缺省值一律落回缺省档，不让它穿透到读数层。
        const scope: UsageToolScope = args.scope === 'session-with-subagents' ? 'session-with-subagents' : 'session'
        const mode: UsageToolMode = args.mode === 'delta' ? 'delta' : 'cumulative'
        const sessionId = deps.currentSessionId()
        const reading = await deps.read({ scope, mode, sessionId })
        if (reading === undefined) return zeroReading(scope, mode, sessionId)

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
          coverage: projectCoverage(reading.coverage),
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
