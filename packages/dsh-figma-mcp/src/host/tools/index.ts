/**
 * 工具面清单：5 个原生 `figma_*` 工具各占一文件，本清单是唯一装配点（`packages/dsh-figma-mcp/src/host/tools/tool-map.ts`、`packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 是共用助手，不是动作文件）。
 *
 * @module dsh-figma-mcp/host/tools
 */
import type { BridgeStatusSnapshot } from '../../shared/protocol.ts'
import { figmaDeleteTool } from './figma-delete.ts'
import { figmaEditTool } from './figma-edit.ts'
import { figmaFilesTool } from './figma-files.ts'
import { figmaReadTool } from './figma-read.ts'
import { figmaStatusTool } from './figma-status.ts'
import { FACADE_TOOL_NAMES, type FacadeToolName } from './tool-map.ts'
import { wireWriteApproval, type ToolRegistryCtx, type ToolRegistryDeps } from './tool-runtime.ts'

/** 会话级授权端口类型：取本面动作文件签名的第二参数；工厂归 `behaviors/session-port.ts`，由组合根注入，面清单只做再导出。 */
export type FigmaSessionPort = NonNullable<Parameters<typeof figmaStatusTool>[1]>

/** 共用助手的装配面类型原样再导出：组合根只经本清单取工具面符号。 */
export type { ImageAdmission, ToolRegistryCtx, ToolRegistryDeps } from './tool-runtime.ts'

/** 单条注册单元：`tool` 取工具名（与动作文件一一对应），`build` 产出该动作的工具定义。 */
export interface ToolUnit {
  readonly tool: FacadeToolName
  readonly build: (deps: ToolRegistryDeps, port?: FigmaSessionPort) => unknown
}

/** 面清单：每动作一条，顺序即注册顺序（与 `FACADE_TOOL_NAMES` 同序）。 */
export const TOOL_UNITS: readonly ToolUnit[] = [
  { tool: 'figma_status', build: figmaStatusTool },
  { tool: 'figma_files', build: figmaFilesTool },
  { tool: 'figma_read', build: figmaReadTool },
  { tool: 'figma_edit', build: figmaEditTool },
  { tool: 'figma_delete', build: figmaDeleteTool },
]

/** 仅供 spec 与组合根使用：5 个工具定义（注册前可单独检查 schema 成本）。 */
export function buildFigmaToolDefinitions(
  deps: ToolRegistryDeps,
  status: () => BridgeStatusSnapshot,
  port?: FigmaSessionPort,
): readonly unknown[] {
  const runtimeDeps: ToolRegistryDeps = { ...deps, status }
  return TOOL_UNITS.map((unit) => unit.build(runtimeDeps, port))
}

/** 注册 5 个原生工具并接线 `tools/pre-execute`：命名冲突预检 → 批量注册 → 审批接线 → 全或无回滚；返回幂等、逆序释放的 disposer。 */
export function registerFigmaTools(ctx: ToolRegistryCtx, deps: ToolRegistryDeps, port: FigmaSessionPort): () => void {
  for (const name of FACADE_TOOL_NAMES) {
    if (ctx.tools.get(name) !== undefined) {
      throw new Error(`figma-mcp: tool "${name}" is already registered`)
    }
  }

  const disposers: (() => void)[] = []
  try {
    for (const definition of buildFigmaToolDefinitions(deps, deps.status, port)) {
      disposers.push(ctx.tools.register(definition))
    }
    // 审批钩子单独 push 一次：`disposers` 项数 = 工具数 + 1；逆序释放时钩子先解绑。
    disposers.push(wireWriteApproval(ctx, port))
  } catch (thrown: unknown) {
    for (const dispose of [...disposers].reverse()) dispose()
    throw thrown
  }

  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    for (const dispose of [...disposers].reverse()) dispose()
  }
}
