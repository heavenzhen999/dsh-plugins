/**
 * 原生工具 `figma_status`：读取 Figma 桥与插件的当前状态；执行编排走 `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts` 的 `runOnce`（写前绑定判定 / 参数映射 / 输出护栏），本文件只承载该动作的 name / description / parameters。
 *
 * @module dsh-figma-mcp/host/tools/figma-status
 */
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { FIGMA_STATUS_PARAMETERS, OUTPUT, PREREQUISITE, runOnce } from './tool-runtime.ts'
import type { FacadeResult, ToolRegistryDeps } from './tool-runtime.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 构造 `figma_status` 的工具定义（注册单元由面清单装配）。 */
export function figmaStatusTool(deps: ToolRegistryDeps, port?: FigmaSessionPort): unknown {
  return defineTool({
    name: 'figma_status',
    // 前置语与调用顺序指引（先绑定 / 未连接先调本工具）只在一条里承载，其余工具不再重复。
    description: '读取桥与插件状态；写操作前先调 figma_files 绑定目标文件。' + PREREQUISITE,
    parameters: FIGMA_STATUS_PARAMETERS,
    output: OUTPUT,
    async execute(args: Record<string, unknown>, exec: ToolRunContext): Promise<FacadeResult> {
      return runOnce(deps, 'figma_status', args, exec, port)
    },
  })
}
