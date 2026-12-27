/**
 * 路由面清单：五个动作文件组合成七条路由（集合面与单项面同路径不同 kind）。
 *
 * @module dsh-cost-panel/host/routes
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { makeInstanceCollectionRoute } from './instance-collection.ts'
import { makeInstanceItemRoute } from './instance-item.ts'
import { makeRefreshRoute } from './refresh.ts'
import { makeRouteEntriesRoute } from './entries.ts'
import { makeRouteLimitModeRoute } from './limit-mode.ts'
import { makeRouteReadRoute } from './route.ts'
import { makeStateRoute } from './state.ts'
import type { CostPanelRoutesDeps } from './route-face.ts'

/** 路由面依赖面（组合根注入）：与共用助手的 `CostPanelRoutesDeps` 同一份。 */
export type { CostPanelRoutesDeps, CredentialStateSource } from './route-face.ts'

/** 面清单：组合本面全部路由。顺序 = 状态视图、主动取数、实例集合面、实例单项面、额度路由三条（**追加在尾部**：既有装配断言与 `routes[0..3]` 的下标语义不受影响）。 */
export function makeRoutes(deps: CostPanelRoutesDeps): { routes: readonly WebRoute[] } {
  return {
    routes: [
      makeStateRoute(deps),
      makeRefreshRoute(deps),
      makeInstanceCollectionRoute(deps),
      makeInstanceItemRoute(deps),
      makeRouteReadRoute(deps),
      makeRouteEntriesRoute(deps),
      makeRouteLimitModeRoute(deps),
    ],
  }
}
