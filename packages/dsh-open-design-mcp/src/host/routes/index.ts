/**
 * 路由面清单：三条动作各自独立成文件，本清单导出组合后的 `makeRoutes`；`packages/dsh-open-design-mcp/src/host/routes/route-face.ts` 是面内共用助手，不是动作文件。纯工厂，不触碰 `ctx` / `ctx.webServer`。
 *
 * @module dsh-open-design-mcp/host/routes
 */
import type { WebRoute, WebRouteKind } from '@deepseek-ai/dsh-host-webserver'
import { OPEN_DESIGN_MCP_ROUTES } from '../../shared/routes.ts'
import type { OpenDesignMcpRouteName, OpenDesignRouteDeps } from '../../shared/routes.ts'
import { makeDetectRoute } from './detect.ts'
import { makeStatusRoute } from './status.ts'
import { makeTestRoute } from './test.ts'

/** 路径常量（= 跨半区契约的真源）原样再导出。 */
export { OPEN_DESIGN_MCP_ROUTES }

/** 路由面的注入契约（组合根构造，测试注入桩）。 */
export type { OpenDesignRouteDeps } from '../../shared/routes.ts'

/** 路由注册表（顺序 = status、test、detect；元数据与 `makeRoutes` 同源）。 */
export const ROUTE_DEFS: readonly { name: OpenDesignMcpRouteName; kind: WebRouteKind; path: string }[] = [
  { name: 'status', kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.status },
  { name: 'test', kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.test },
  { name: 'detect', kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.detect },
]

/** 面清单：组合本面全部路由（顺序 = status、test、detect）。 */
export function makeRoutes(deps: OpenDesignRouteDeps): { routes: readonly WebRoute[] } {
  return { routes: [makeStatusRoute(deps), makeTestRoute(deps), makeDetectRoute(deps)] }
}
