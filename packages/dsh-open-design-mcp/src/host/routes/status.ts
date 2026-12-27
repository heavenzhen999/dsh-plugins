/**
 * 单动作路由文件：`GET /api/dsh-open-design-mcp/status`，响应体 = `StatusView`，只由 `readStatus(readers)` 产出；状态是 GET、无请求体，故围栏 403 是唯一 4xx 出口。
 *
 * @module dsh-open-design-mcp/host/routes/status
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, messageOf, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { readStatus } from '../behaviors/status.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../shared/routes.ts'
import type { OpenDesignRouteDeps } from '../../shared/routes.ts'
import { LOOPBACK_GUARD, writeRouteError } from './route-face.ts'

/** 单条路由装配：`GET /status` → 200 `StatusView`。 */
export function makeStatusRoute(deps: OpenDesignRouteDeps): WebRoute {
  const handler: WebRoute['handler'] = (req, res) => {
    // 围栏必须是 handler 的第一段，且先于任何请求体解析。
    if (!guardRoute(req, res, writeRouteError, LOOPBACK_GUARD)) return
    try {
      writeJson(res, 200, readStatus(deps.readers))
    } catch (error) {
      // 读数面畸形等异常不得穿出到宿主。
      writeRouteError(res, 'internal', messageOf(error))
    }
  }
  return { kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.status, handler }
}
