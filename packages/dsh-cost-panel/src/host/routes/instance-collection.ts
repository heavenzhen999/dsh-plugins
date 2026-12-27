/**
 * 路由面动作文件：实例集合面（`PATH_INSTANCES` 的 `exact` 路由），GET 列表 / POST 创建。
 *
 * @module dsh-cost-panel/host/routes/instance-collection
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { readObjectBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type { ConfigProviderInstance } from '../../shared/types/index.ts'
import { PATH_INSTANCES } from '../../shared/protocol.ts'
import { buildInstanceListResponse } from './state.ts'
import { defaultLabelFor, draftFromBody, persistInstances } from './instance-ops.ts'
import { createMethodGuard, sendError, type CostPanelRoutesDeps } from './route-face.ts'

/** 新实例 id 的生成尝试上限。 */
const MAX_ID_ATTEMPTS = 8

function nextInstanceId(
  existing: readonly ConfigProviderInstance[],
  deps: Pick<CostPanelRoutesDeps, 'newInstanceId'>,
): string | undefined {
  const taken = new Set(existing.map((instance) => instance.id))
  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt += 1) {
    const id = deps.newInstanceId?.() ?? globalThis.crypto.randomUUID()
    if (typeof id === 'string' && id.length > 0 && !taken.has(id)) return id
  }
  return undefined
}

/** 双方法路由装配：`GET` 列表 + `POST` 创建（本动作唯一路由定义）。 */
export function makeInstanceCollectionRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['GET', 'POST'])

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return

    if (req.method === 'GET') {
      try {
        writeJson(res, 200, await buildInstanceListResponse(deps.getConfig().configProviders ?? [], deps))
      } catch {
        sendError(res, 'internal-error')
      }
      return
    }

    const body = await readObjectBody(req)
    if (body === null) {
      sendError(res, 'bad-request', 'request body must be a JSON object')
      return
    }
    const draft = draftFromBody(body)
    if (!draft.ok) {
      sendError(res, draft.code, draft.detail)
      return
    }
    const current = deps.getConfig().configProviders ?? []
    const id = nextInstanceId(current, deps)
    if (id === undefined) {
      sendError(res, 'write-failed', 'could not allocate an instance id')
      return
    }
    // 缺名称（`label` 缺省或空串）→ 用 provider 名兜底并按同 provider 下的占用追加序号；用户给了名字则原样落盘（不裁剪、不去重改写）。非空判断放在这里而不是校验面，因为「是否缺名称」与「占用集合」读的是同一份 `current`。
    const label = draft.value.label === '' ? defaultLabelFor(draft.value.sourceProviderId, current) : draft.value.label
    await persistInstances(deps, res, [...current, { ...draft.value, label, id }])
  }

  return { kind: 'exact', path: PATH_INSTANCES, handler }
}
