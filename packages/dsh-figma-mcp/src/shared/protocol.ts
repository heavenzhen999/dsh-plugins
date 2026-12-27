/**
 * dsh-figma-mcp — 跨半区 wire 契约：路由常量、报文类型与错误码闭集。
 * @module dsh-figma-mcp/shared/protocol
 */

/** 本包对宿主注册的两条路由（唯一真源；client 与 host 都从这里取）。 */
export const FIGMA_MCP_ROUTES = {
  status: '/figma-mcp/status',
  test: '/figma-mcp/test',
} as const

/** 路由名。 */
export type FigmaMcpRouteName = keyof typeof FIGMA_MCP_ROUTES

/** wire 错误码闭集（一码对应一个状态，满键表在 `packages/dsh-figma-mcp/src/host/routes/route-face.ts`）。 */
export type FigmaMcpErrorCode = 'loopback-denied' | 'method-not-allowed' | 'body-too-large'

/** 统一错误信封（`{ error: { code, detail? } }`；`detail` 只放可读说明）。 */
export interface FigmaMcpErrorEnvelope {
  error: { code: FigmaMcpErrorCode; detail?: string }
}

/** 桥档状态四态闭集：`unmounted` 未挂载（未探测 / 启动失败）、`dependency-missing` 找不到 `@figwright/mcp` 入口、`plugin-disconnected` 桥已起但插件未连、`ready` 已连接。 */
export type BridgeState = 'unmounted' | 'dependency-missing' | 'plugin-disconnected' | 'ready'

/** `GET /figma-mcp/status` 响应体（6 字段，键序即声明序）：本包唯一响应体真源，两侧都不得自行加字段。 */
export interface BridgeStatusSnapshot {
  state: BridgeState
  pluginVersion: string | null
  fileCount: number
  boundFile: string | null
  entryPath: string | null
  lastError: string | null
}

/** `POST /figma-mcp/test` 响应体（7 字段，键序即声明序）；探测无请求体。 */
export interface ProbeOutcome {
  ok: boolean
  elapsedMs: number
  state: BridgeState
  pluginVersion: string | null
  fileCount: number
  currentPage: string | null
  error: { code: BridgeErrorCode; message: string } | null
}

/** 工具面错误码闭集真源：execute 把桥客户端错误码收敛进来；审批被拒不在本集合（由 DSH 侧产生）。 */
export const BRIDGE_ERROR_CODES = [
  'bridge-down',
  'plugin-not-connected',
  'multi-file-unbound',
  'upstream-error',
] as const

/** 工具面错误码。 */
export type BridgeErrorCode = (typeof BRIDGE_ERROR_CODES)[number]
