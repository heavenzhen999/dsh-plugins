/**
 * 三条路由的路径常量与注入依赖面（跨半区契约）：路径字面量只落在这里（`/api/dsh-<pkg>/<action>`），浏览器侧设置卡读同一份常量；依赖面只声明「取什么」，探测与自动填充是两个已构造好的动作函数。
 *
 * @module dsh-open-design-mcp/shared/routes
 */
import type { DetectOutcome, ParsedServer, ProbeOutcome, StatusReaders } from './server.ts'

/** 三条路由的绝对路径（`exact` 匹配、无尾斜杠）：状态是 GET，测试与自动填充是 POST，三者都不接受路径参数。 */
export const OPEN_DESIGN_MCP_ROUTES = {
  status: '/api/dsh-open-design-mcp/status',
  test: '/api/dsh-open-design-mcp/test',
  detect: '/api/dsh-open-design-mcp/detect',
} as const

/** 路由名（= `OPEN_DESIGN_MCP_ROUTES` 的键集合）。 */
export type OpenDesignMcpRouteName = keyof typeof OPEN_DESIGN_MCP_ROUTES

/** 路由面的注入契约：`readers` 只读读数面、`probe` / `detect` 两个动作；失败由各自 `ok:false` 表达，路由仍回 200。 */
export type OpenDesignRouteDeps = {
  readonly readers: StatusReaders
  readonly probe: (server: ParsedServer) => Promise<ProbeOutcome>
  readonly detect: () => Promise<DetectOutcome>
}
