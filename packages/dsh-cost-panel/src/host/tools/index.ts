/**
 * 工具面清单：两个只读工具各占一文件。
 *
 * @module dsh-cost-panel/host/tools
 */
import { registerRoutePickTool, type RoutePickToolDeps } from './cost-route-pick.ts'
import { registerUsageTool, type UsageToolDeps } from './session-usage.ts'
import type { CordisContext } from './tool-context.ts'

/** 组合根注入的工具面依赖：两个动作的依赖合并成一份装配面。 */
export type ToolFaceDeps = UsageToolDeps & RoutePickToolDeps

/** 单条注册单元：`tool` 取工具名（与动作文件一一对应），`register` 是该动作的注册入口。 */
export interface ToolUnit {
  readonly tool: 'session_usage' | 'cost_route_pick'
  readonly register: (ctx: CordisContext, deps: ToolFaceDeps) => void
}

/** 面清单：每动作一条，顺序即注册顺序。 */
export const TOOL_UNITS: readonly ToolUnit[] = [
  { tool: 'session_usage', register: registerUsageTool },
  { tool: 'cost_route_pick', register: registerRoutePickTool },
]

/** 注册本面全部工具（组合根调用点）：按 `TOOL_UNITS` 顺序逐个注册。 */
export function registerTools(ctx: CordisContext, deps: ToolFaceDeps): void {
  for (const unit of TOOL_UNITS) unit.register(ctx, deps)
}
