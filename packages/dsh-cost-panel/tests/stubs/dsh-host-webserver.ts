/**
 * vitest-only stand-in for @deepseek-ai/dsh-host-webserver.
 * Production 由 DSH host 注入；测试环境替换为最小替身。
 *
 * 任务 05 扩展：补 `WebRoute` 形状（生产为 type-only import，运行时被擦除）
 * 与 `createWebServerStub()` 注册表捕获（routes.spec 用：验证注册路径/kind，
 * 以及 dispose 摘除）。测试请以**相对路径** import 本文件取用 stub 专用值，
 * 避免与真实 d.ts 的导出面冲突。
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
      if (routes.some((r) => r.kind === route.kind && r.path === route.path)) {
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
