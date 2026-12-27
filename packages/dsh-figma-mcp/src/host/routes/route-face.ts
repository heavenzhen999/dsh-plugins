/**
 * 路由面共用助手：依赖面、路径常量与统一错误响应 `{ error: { code, detail? } }`；状态码走满键表，缺键由编译期报出，不用 `??` 兜底。
 *
 * @module dsh-figma-mcp/host/routes/route-face
 */
import type { IncomingMessage } from 'node:http'
import { createRouteErrorWriter, type RouteErrorWriter } from '@heavenzhen999/dsh-plugin-shared'
import {
  FIGMA_MCP_ROUTES,
  type BridgeStatusSnapshot,
  type FigmaMcpErrorCode,
  type ProbeOutcome,
} from '../../shared/protocol.ts'

/** 路径常量（= 跨半区契约的真源）。 */
export const ROUTES = FIGMA_MCP_ROUTES

/** 错误码 → HTTP 状态码的满键映射（缺键由 `tsc` 在本声明处报出，运行期不做兜底）。 */
export const ROUTE_ERROR_STATUS: Readonly<Record<FigmaMcpErrorCode, number>> = {
  'loopback-denied': 403,
  'method-not-allowed': 405,
  'body-too-large': 413,
}

/** 统一错误响应：状态由 {@link ROUTE_ERROR_STATUS} 决定，信封 `{ error: { code, detail? } }`。 */
export const writeError: RouteErrorWriter<FigmaMcpErrorCode> = createRouteErrorWriter(ROUTE_ERROR_STATUS)

/** 路由依赖（由 `packages/dsh-figma-mcp/src/host/index.ts` 装配；测试注入替身）。 */
export interface FigmaMcpRouteDeps {
  /** 常驻挂载面的状态快照（只读，不触发挂载）。 */
  readonly mountStatus: () => BridgeStatusSnapshot
  /** 一次桥探测（生产 = 挂载面的 `probe`，复用常驻客户端，不另起临时实例）。 */
  readonly probe: () => Promise<ProbeOutcome>
  /** loopback 判定缝（缺省 = 共享库 `isTrustedRequest`）。 */
  readonly isLoopback?: (req: IncomingMessage) => boolean
}
