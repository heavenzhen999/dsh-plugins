/**
 * 路由面动作文件：条目写面——新增 / 编辑 / 删除 / 移动。
 *
 * @module dsh-cost-panel/host/routes/entries
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { readObjectBody } from '@heavenzhen999/dsh-plugin-shared'
import type { RouteConfig } from '../../shared/route.ts'
import type { RouteEntryMove } from '../behaviors/route-config.ts'
import { createMethodGuard, sendConflict, sendError, type CostPanelRoutesDeps } from './route-face.ts'
import {
  PATH_ROUTE_ENTRIES,
  asObject,
  commitWrite,
  instanceExists,
  parseEntryWrite,
  writeSurfaceOf,
} from './route-domain.ts'

/** `POST /cost-panel/route/entries`：条目新增 / 编辑 / 删除 / 移动。失败面：`400` 结构非法（落盘前）、`409` 新增或改指到不存在的实例（落盘前）、`500 write-failed` 落盘失败；三种失败都不改变配置。 */
export function makeRouteEntriesRoute(deps: CostPanelRoutesDeps): WebRoute {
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
    const parsed = parseEntryWrite(object)
    if (!parsed.ok) {
      sendError(res, 'bad-request', parsed.detail)
      return
    }
    if ((parsed.op === 'add' || parsed.op === 'update') && parsed.entry.instanceId !== undefined) {
      if (!instanceExists(deps, parsed.entry.instanceId)) {
        sendConflict(res, 'instance-not-found', parsed.entry.instanceId)
        return
      }
    }

    try {
      let next: RouteConfig
      switch (parsed.op) {
        case 'add':
          next = surface.routeConfig.addEntry(parsed.entry)
          break
        case 'update':
          next = surface.routeConfig.updateEntry(parsed.entry)
          break
        case 'remove':
          next = surface.routeConfig.removeEntry(parsed.id)
          break
        case 'move':
          next = surface.routeConfig.moveEntry({ id: parsed.id, delta: parsed.delta } satisfies RouteEntryMove)
          break
      }
      await commitWrite(res, surface, next)
    } catch {
      sendError(res, 'internal-error')
    }
  }
  return { kind: 'exact', path: PATH_ROUTE_ENTRIES, handler }
}
