/**
 * vitest-only 替身 for `@deepseek-ai/dsh-host-webserver`：保留注册表捕获与生产 `WebRoute` 形状；测试以相对路径 import 本文件取替身专用值，避免与真实 d.ts 的导出面冲突。
 *
 * @module dsh-open-design-mcp/tests/stubs/dsh-host-webserver
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

/** Route match kind（与生产 d.ts 一致）。 */
export type WebRouteKind = 'exact' | 'prefix'

/** One named route registration（与生产 d.ts 一致）。 */
export interface WebRoute {
  kind: WebRouteKind
  path: string
  handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
}

/** 最小 webServer 替身：保留注册顺序、拒绝重复 (kind,path)、dispose 可摘除。 */
export function createWebServerStub(): {
  routes: WebRoute[]
  register(route: WebRoute): () => void
} {
  const routes: WebRoute[] = []
  return {
    routes,
    register(route: WebRoute): () => void {
      if (routes.some((existing) => existing.kind === route.kind && existing.path === route.path)) {
        throw new Error(`duplicate route: ${route.kind} ${route.path}`)
      }
      routes.push(route)
      return () => {
        const index = routes.indexOf(route)
        if (index >= 0) routes.splice(index, 1)
      }
    },
  }
}
