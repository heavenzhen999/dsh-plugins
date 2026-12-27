/**
 * 路由面动作文件（`dsh-cost-panel`）：`GET` 读取面——配置 + 结论 + 当前时段 + 候选 + 实例选择项。
 *
 * @module dsh-cost-panel/host/routes/route
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type { ModelCandidate } from '../../shared/types/index.ts'
import { isInstanceDiscovered } from '../behaviors/harness-providers.ts'
import { createMethodGuard, sendError, type CostPanelRoutesDeps } from './route-face.ts'
import { PATH_ROUTE, attachReasoningEfforts, surfaceOf, type RouteReadResponse } from './route-domain.ts'

/** `GET /cost-panel/route`：结论直读内存态（仅首帧补算一次），候选 / 损坏判据 / 补算共用同一份发现快照；思考等级缺失降级为不带 efforts，不回 500。 */
export function makeRouteReadRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['GET'])

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return
    const surface = surfaceOf(deps)
    if (surface === undefined) {
      sendError(res, 'internal-error')
      return
    }
    try {
      const config = surface.routeConfig.readRouteConfig()
      const discovery = deps.getDiscovery?.() ?? { ...deps.getActive(), models: [] }
      const verdict = surface.routeStore.current() ?? surface.routeStore.update(surface.evaluate(config, discovery))
      let models: ModelCandidate[] = [...discovery.models]
      if (deps.getModelCatalog !== undefined) {
        try {
          models = attachReasoningEfforts(models, await deps.getModelCatalog())
        } catch {}
      }
      const payload: RouteReadResponse = {
        config,
        verdict,
        tier: verdict.tier,
        models,
        instances: (deps.getConfig().configProviders ?? []).map((instance) => ({
          id: instance.id,
          label: instance.label,
          sourceProviderId: instance.sourceProviderId,
          kind: instance.kind,
          broken: !isInstanceDiscovered(instance, discovery),
        })),
      }
      writeJson(res, 200, payload)
    } catch {
      sendError(res, 'internal-error')
    }
  }
  return { kind: 'exact', path: PATH_ROUTE, handler }
}
