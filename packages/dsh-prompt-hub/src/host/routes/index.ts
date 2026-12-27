/**
 * 路由面清单（`dsh-prompt-hub`）：本面一条路由一个文件，本清单导出组合后的 `makeRoutes`。
 *
 * @module dsh-prompt-hub/host/routes
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { makePromptItemRoute } from './prompt-item.ts'
import { makePromptsCollectionRoute } from './prompts.ts'
import type { PromptsRouteDeps } from './prompt-face.ts'

/** 路由面依赖面（组合根注入）：动作文件各自声明所需，清单取并集。 */
export type PromptHubRoutesDeps = PromptsRouteDeps

/** 面清单：组合本面全部路由；顺序 = 集合端点（`exact`）先、单条端点（`prefix`）后：`prefix /prompts` 也匹配集合路径本身，集合请求必须由 `exact` 那条承接。 */
export function makeRoutes(deps: PromptHubRoutesDeps): { routes: readonly WebRoute[] } {
  return {
    routes: [makePromptsCollectionRoute(deps), makePromptItemRoute(deps)],
  }
}
