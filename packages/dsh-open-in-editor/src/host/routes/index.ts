/**
 * 路由面清单：每个动作各成一个文件，本清单导出组合后的 `makeRoutes`。
 *
 * @module dsh-open-in-editor/host/routes
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { makeEditorsRoute } from './editors.ts'
import { makeOpenEditorRoute } from './open-editor.ts'
import type { RouteDeps } from './route-deps.ts'

export type { RouteDeps } from './route-deps.ts'

/** 面清单：组合本面**在册**动作路由（顺序即注册顺序：editors → openEditor）。 */
export function makeRoutes(deps: RouteDeps): { routes: readonly WebRoute[] } {
  return {
    routes: [
      // 图标存储由组合根装配后原样转发：缓存寿命 = fiber，路由重挂不重建。
      makeEditorsRoute({
        editorRuntime: deps.editorRuntime,
        iconStore: deps.iconStore,
        lastOpenedStore: deps.lastOpenedStore,
      }),
      makeOpenEditorRoute({
        dirExists: deps.dirExists,
        editorRuntime: deps.editorRuntime,
        lastOpenedStore: deps.lastOpenedStore,
      }),
    ],
  }
}
