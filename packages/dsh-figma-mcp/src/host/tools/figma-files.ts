/**
 * 原生工具 `figma_files`：列出或绑定可达的 Figma 文件；执行编排走 `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 的 `runOnce`（写前绑定判定 / 参数映射 / 输出护栏），本文件只承载该动作的 name / description / parameters。
 *
 * @module dsh-figma-mcp/host/tools/figma-files
 */
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { FIGMA_FILES_PARAMETERS, OUTPUT, runOnce } from './tool-runtime.ts'
import type { FacadeResult, ToolRegistryDeps } from './tool-runtime.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 构造 `figma_files` 的工具定义（注册单元由面清单装配）。 */
export function figmaFilesTool(deps: ToolRegistryDeps, port?: FigmaSessionPort): unknown {
  return defineTool({
    name: 'figma_files',
    description: '列出或绑定可达的 Figma 文件。',
    parameters: FIGMA_FILES_PARAMETERS,
    output: OUTPUT,
    async execute(args: Record<string, unknown>, exec: ToolRunContext): Promise<FacadeResult> {
      return runOnce(deps, 'figma_files', args, exec, port)
    },
  })
}
