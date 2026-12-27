/**
 * 只读工具 `cost_route_pick`：当前优先级列表的路由结论；结论缺失时回 `entriesEmpty: true`，不抛错。
 *
 * @module dsh-cost-panel/host/tools/cost-route-pick
 */
import { defineTool, type InferValue, type ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import { projectRouteVerdict } from '../behaviors/route-store.ts'
import type { RouteVerdict } from '../../shared/route.ts'
import type { ProviderPriceTierName } from '../../shared/types/index.ts'
import type { CordisContext } from './tool-context.ts'

/** `cost_route_pick` 的依赖（组合根注入；测试用纯替身驱动，**零 IO**）。 */
export interface RoutePickToolDeps {
  /** 结论只读面：组合根绑定 `routeStore.current`（只读最近一次，**不**触发重算）。 */
  getVerdict(): RouteVerdict | undefined
  /** 结论缺失时的档位回显：组合根复用 `resolveRouteTier`，本工具不自建峰谷表。 */
  currentTier(): ProviderPriceTierName
}

/** `cost_route_pick` 的出参 schema（作者期 spec；顶层四字段与 `RouteVerdict` 一一对应）。 */
const ROUTE_PICK_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    // 无法判定峰谷（无峰谷差异的家或无预设）时为 flat，不硬说成忙时。
    tier: { type: 'string', required: true, enum: ['peak', 'offPeak', 'flat'] },

    // 列表为空时为 true：与「有条目但全被跳过」区分（后者 false + 非空 skipped）。
    entriesEmpty: { type: 'boolean', required: true },

    // 可选：没有可用条目时**整个键缺席**，不填 null / undefined。
    recommended: {
      type: 'object',
      additionalProperties: false,
      properties: {
        entryId: { type: 'string', required: true },
        instanceLabel: { type: 'string', required: true },
        model: { type: 'string', required: true },
        // 可选：条目没给思考等级就没有这个键（不伪造默认档）。
        reasoningEffort: { type: 'string' },
      },
    },

    // 覆盖全部未入选条目：每行只有条目 id 与原因，不带额度数据。
    skipped: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          entryId: { type: 'string', required: true },
          skipReason: {
            type: 'string',
            required: true,
            enum: [
              'instance-broken',
              'out-of-window',
              'status-missing',
              'threshold-reached',
              'unavailable',
              'lower-priority',
            ],
          },
        },
      },
    },
  },
} as const satisfies ValueSchemaSpec

/** 投影形状 = 平台从 schema 推断出的值类型（`RouteVerdict` 的子集，不手写重复一份）。 */
type RoutePickOutput = InferValue<typeof ROUTE_PICK_OUTPUT_SCHEMA>

/** 注册只读工具 `cost_route_pick`：返回当前优先级列表的判定结论。 */
export function registerRoutePickTool(ctx: CordisContext, deps: RoutePickToolDeps): void {
  ctx.tools.register(
    defineTool({
      name: 'cost_route_pick',
      description:
        '读取当前额度路由的判定结论——按设置页优先级列表的顺序取**第一条自身可用**的条目，' +
        '因此不必自己合并多个实例的额度数据。无入参。' +
        '出参恰好四个字段：tier（判定当时的档位 peak / offPeak；无法判定峰谷时为 flat）、entriesEmpty（列表为空 = true，' +
        '与「有条目但全被跳过」区分）、recommended（推荐条目的实例名 / 模型 / 思考等级；没有可用条目时' +
        '整个键缺席）、skipped（覆盖全部未入选条目，每行给条目 id 与跳过原因：' +
        'instance-broken / out-of-window / status-missing / threshold-reached / unavailable / lower-priority）。' +
        '阈值档与不可用档按每个实例各自配置的限制模式判定，不在这里回显阈值。' +
        '结论尚未算出时返回 entriesEmpty: true 与空 skipped，不报错。' +
        '只读，不产生任何副作用（不发网络请求、不落盘、不触发刷新、不重算结论）。',
      parameters: {},
      output: {
        schema: ROUTE_PICK_OUTPUT_SCHEMA,
        render: (_args: unknown, value: unknown) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      async execute(): Promise<RoutePickOutput> {
        const verdict = deps.getVerdict()
        if (verdict === undefined) return { tier: deps.currentTier(), entriesEmpty: true, skipped: [] }
        return projectRouteVerdict(verdict)
      },
    }),
  )
}
