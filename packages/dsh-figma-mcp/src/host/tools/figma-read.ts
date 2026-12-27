/**
 * 原生工具 `figma_read`：读取设计数据（八种 kind）；执行编排走 `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 的 `runOnce`（写前绑定判定 / 参数映射 / 输出护栏），本文件只承载该动作的 name / description / parameters。
 *
 * @module dsh-figma-mcp/host/tools/figma-read
 */
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { FIGMA_READ_PARAMETERS, OUTPUT, runOnce } from './tool-runtime.ts'
import type { FacadeResult, ToolRegistryDeps } from './tool-runtime.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 构造 `figma_read` 的工具定义（注册单元由面清单装配）。 */
export function figmaReadTool(deps: ToolRegistryDeps, port?: FigmaSessionPort): unknown {
  return defineTool({
    name: 'figma_read',
    description: '读取设计数据；node 是全保真子树读（约三万字符），浏览用 context+detail=compact。',
    parameters: FIGMA_READ_PARAMETERS,
    output: OUTPUT,
    async execute(args: Record<string, unknown>, exec: ToolRunContext): Promise<FacadeResult> {
      return runOnce(deps, 'figma_read', args, exec, port)
    },
  })
}
