/**
 * 工具面共用的宿主 ctx 最小类型缝（只声明实际触到的 `tools.register`）。
 *
 * @module dsh-cost-panel/host/tools/tool-context
 */
export type CordisContext = {
  tools: { register(tool: unknown): void }
}
