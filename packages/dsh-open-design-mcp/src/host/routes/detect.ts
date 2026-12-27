/**
 * 单动作路由文件：`POST /api/dsh-open-design-mcp/detect`，响应体 = `DetectOutcome`；失败也回 200 + `ok:false`，只有围栏类（403 / 405 / 413）回 4xx。结果只作客户端测试 / 保存前的最新取值，不写配置。
 *
 * @module dsh-open-design-mcp/host/routes/detect
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, messageOf, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { OPEN_DESIGN_MCP_ROUTES } from '../../shared/routes.ts'
import type { OpenDesignRouteDeps } from '../../shared/routes.ts'
import { POST_GUARD, rejectOversizeBody, writeRouteError } from './route-face.ts'

/** 单条路由装配：`POST /detect` → 200 `DetectOutcome`。 */
export function makeDetectRoute(deps: OpenDesignRouteDeps): WebRoute {
  const handler: WebRoute['handler'] = async (req, res) => {
    // 围栏必须是 handler 的第一段，且先于任何请求体解析。
    if (!guardRoute(req, res, writeRouteError, POST_GUARD)) return
    if (rejectOversizeBody(req, res)) return
    // 本端点不消费请求体：`resume()` 排空即可（不自写流循环，也不当 JSON 解析器用）；入参为空。
    req.resume()
    try {
      writeJson(res, 200, await deps.detect())
    } catch (error) {
      // 读安装信息等异常不得穿出到宿主。
      writeRouteError(res, 'internal', messageOf(error))
    }
  }
  return { kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.detect, handler }
}
