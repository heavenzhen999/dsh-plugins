/**
 * 原生工具 `figma_delete`：删除或批量改写设计数据（不可逆）；执行编排走 `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 的 `runOnce`（写前绑定判定 / 参数映射 / 输出护栏），本文件只承载该动作的 name / description / parameters。
 *
 * @module dsh-figma-mcp/host/tools/figma-delete
 */
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { FIGMA_DELETE_PARAMETERS, OUTPUT, runOnce } from './tool-runtime.ts'
import type { FacadeResult, ToolRegistryDeps } from './tool-runtime.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 构造 `figma_delete` 的工具定义（注册单元由面清单装配）。 */
export function figmaDeleteTool(deps: ToolRegistryDeps, port?: FigmaSessionPort): unknown {
  return defineTool({
    name: 'figma_delete',
    description: '删除或批量改写（不可逆）；直接执行，不需确认。',
    parameters: FIGMA_DELETE_PARAMETERS,
    output: OUTPUT,
    async execute(args: Record<string, unknown>, exec: ToolRunContext): Promise<FacadeResult> {
      return runOnce(deps, 'figma_delete', args, exec, port)
    },
  })
}
