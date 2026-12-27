/**
 * 单动作路由文件：`GET /figma-mcp/status`，响应体 = `deps.mountStatus()` 逐字段透传，不做任何覆盖。
 *
 * @module dsh-figma-mcp/host/routes/status
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type { BridgeStatusSnapshot } from '../../shared/protocol.ts'
import { ROUTES, writeError, type FigmaMcpRouteDeps } from './route-face.ts'

/** 单条路由装配：`GET /figma-mcp/status` → 200 `BridgeStatusSnapshot`（本动作唯一路由定义）。 */
export function makeStatusRoute(deps: FigmaMcpRouteDeps): WebRoute {
  const handler: WebRoute['handler'] = (req, res) => {
    const allowed = guardRoute(req, res, writeError, {
      loopbackDenied: 'loopback-denied',
      isLoopback: deps.isLoopback,
    })
    if (!allowed) return
    const body: BridgeStatusSnapshot = deps.mountStatus()
    writeJson(res, 200, body)
  }
  return { kind: 'exact', path: ROUTES.status, handler }
}
