/**
 * 路由面动作文件：限制模式写面——按实例 id 写停用口径。
 *
 * @module dsh-cost-panel/host/routes/limit-mode
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { readObjectBody } from '@heavenzhen999/dsh-plugin-shared'
import { createMethodGuard, sendConflict, sendError, type CostPanelRoutesDeps } from './route-face.ts'
import {
  PATH_ROUTE_LIMIT_MODE,
  asObject,
  commitWrite,
  instanceExists,
  parseLimitModeWrite,
  writeSurfaceOf,
} from './route-domain.ts'

/** `POST /cost-panel/route/limit-mode`：按实例 id 写停用口径。 */
export function makeRouteLimitModeRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['POST'])

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return
    const surface = writeSurfaceOf(deps)
    if (surface === undefined) {
      sendError(res, 'internal-error')
      return
    }
    const body = await readObjectBody(req)
    const object = asObject(body)
    if (object === undefined) {
      sendError(res, 'bad-request', 'request body must be a JSON object')
      return
    }
    const parsed = parseLimitModeWrite(object)
    if (!parsed.ok) {
      sendError(res, 'bad-request', parsed.detail)
      return
    }
    if (!instanceExists(deps, parsed.instanceId)) {
      sendConflict(res, 'instance-not-found', parsed.instanceId)
      return
    }

    try {
      const next = surface.routeConfig.setLimitMode({ instanceId: parsed.instanceId, mode: parsed.mode })
      await commitWrite(res, surface, next)
    } catch {
      sendError(res, 'internal-error')
    }
  }
  return { kind: 'exact', path: PATH_ROUTE_LIMIT_MODE, handler }
}
