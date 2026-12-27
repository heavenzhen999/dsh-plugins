/**
 * 路由面动作文件：实例单项面（`PATH_INSTANCES` 的 `prefix` 路由），PATCH 更新 / DELETE 删除。
 *
 * @module dsh-cost-panel/host/routes/instance-item
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { readObjectBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { PATH_INSTANCES } from '../../shared/protocol.ts'
import { buildInstanceListResponse } from './state.ts'
import { applyPatch, indexOfInstance, instanceIdFromUrl, patchFromBody, persistInstances } from './instance-ops.ts'
import { createMethodGuard, sendError, type CostPanelRoutesDeps } from './route-face.ts'

/** 双方法路由装配：`PATCH` 更新 + `DELETE` 删除（本动作唯一路由定义）。 */
export function makeInstanceItemRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['PATCH', 'DELETE'])

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return

    const parsedId = instanceIdFromUrl(req.url, PATH_INSTANCES)
    if (!parsedId.ok) {
      sendError(res, parsedId.code, parsedId.detail)
      return
    }
    const id = parsedId.value
    const current = deps.getConfig().configProviders ?? []
    const index = indexOfInstance(current, id)
    if (index < 0) {
      sendError(res, 'instance-not-found', `no instance with id ${id}`)
      return
    }

    if (req.method === 'DELETE') {
      // 目标之外的元素按原顺序原样带过；删到 0 条时写 `[]`（**不**整键 unset 该键）。
      await persistInstances(
        deps,
        res,
        current.filter((instance) => instance.id !== id),
      )
      return
    }

    const body = await readObjectBody(req)
    if (body === null) {
      sendError(res, 'bad-request', 'request body must be a JSON object')
      return
    }
    const target = current[index]
    if (target === undefined) {
      sendError(res, 'instance-not-found', `no instance with id ${id}`)
      return
    }
    const patch = patchFromBody(body, target)
    if (!patch.ok) {
      sendError(res, patch.code, patch.detail)
      return
    }
    // 剥离旧键后无字段可改（`{ credentialRef: 'X' }` 一类旧载荷）：按未知键语义成功，但不落一次无变化的写——直接回当前列表。
    if (Object.keys(patch.value).length === 0) {
      writeJson(res, 200, await buildInstanceListResponse(current, deps))
      return
    }
    const next = current.map((instance, at) => (at === index ? applyPatch(instance, patch.value) : instance))
    await persistInstances(deps, res, next)
  }

  return { kind: 'prefix', path: PATH_INSTANCES, handler }
}
