/**
 * 路由面清单：组合 `status` / `test` 两条路由（共用助手在 `packages/dsh-figma-mcp/src/host/routes/route-face.ts`，不是动作文件）。纯工厂，不触碰 `ctx.webServer`，响应体不含任何 Token。
 *
 * @module dsh-figma-mcp/host/routes
 */
import type { WebRoute, WebRouteKind } from '@deepseek-ai/dsh-host-webserver'
import type { FigmaMcpRouteName } from '../../shared/protocol.ts'
import { makeStatusRoute } from './status.ts'
import { makeTestRoute } from './test.ts'
import { ROUTES } from './route-face.ts'
import type { FigmaMcpRouteDeps } from './route-face.ts'

/** 路径常量（= 跨半区契约的真源）原样再导出。 */
export { ROUTES }

/** 路由面依赖面（组合根注入）：与共用助手的 `FigmaMcpRouteDeps` 同一份。 */
export type { FigmaMcpRouteDeps } from './route-face.ts'

/** 路由注册表（顺序 = status、test；元数据与 `makeRoutes` 同源）。 */
export const ROUTE_DEFS: readonly { name: FigmaMcpRouteName; kind: WebRouteKind; path: string }[] = [
  { name: 'status', kind: 'exact', path: ROUTES.status },
  { name: 'test', kind: 'exact', path: ROUTES.test },
]

/** 面清单：组合本面全部路由（顺序 = status、test）。 */
export function makeRoutes(deps: FigmaMcpRouteDeps): { routes: readonly WebRoute[] } {
  return { routes: [makeStatusRoute(deps), makeTestRoute(deps)] }
}
