/**
 * 原生工具 `figma_edit`：修改设计（创建 / 移动 / 布局 / 样式 / 文本 / 变量）；执行编排走 `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 的 `runOnce`（写前绑定判定 / 参数映射 / 输出护栏），本文件只承载该动作的 name / description / parameters。
 *
 * @module dsh-figma-mcp/host/tools/figma-edit
 */
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { FIGMA_EDIT_PARAMETERS, OUTPUT, runOnce } from './tool-runtime.ts'
import type { FacadeResult, ToolRegistryDeps } from './tool-runtime.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 构造 `figma_edit` 的工具定义（注册单元由面清单装配）。 */
export function figmaEditTool(deps: ToolRegistryDeps, port?: FigmaSessionPort): unknown {
  return defineTool({
    name: 'figma_edit',
    description: '改设计：创建/移动/布局/样式/文本/变量；直接执行，不需确认。',
    parameters: FIGMA_EDIT_PARAMETERS,
    output: OUTPUT,
    async execute(args: Record<string, unknown>, exec: ToolRunContext): Promise<FacadeResult> {
      return runOnce(deps, 'figma_edit', args, exec, port)
    },
  })
}
