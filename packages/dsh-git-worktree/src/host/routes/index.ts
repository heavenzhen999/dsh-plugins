/**
 * 路由面清单：7 条 host 端点各自独立成文件，本清单导出组合后的 `makeRoutes`。
 *
 * 七条 exact：worktrees + branches + manage + admin/remove + admin/prune + lookup + activate；纯工厂，注册由组合根在 `ctx.effect` 内完成。
 *
 * @module dsh-git-worktree/host/routes
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { makeActivateRoute } from './activate.ts'
import { makeBranchesRoute } from './branches.ts'
import { makeLookupRoute } from './lookup.ts'
import { makeManageRoute } from './manage.ts'
import { makeAdminPruneRoute } from './prune.ts'
import { makeAdminRemoveRoute } from './remove.ts'
import { makeWorktreesRoute } from './worktrees.ts'
import type { WorktreeRoutesDeps } from './route-face.ts'

/** 路由面依赖面（组合根注入）：与共用助手的 `WorktreeRoutesDeps` 同一份。 */
export type { WorktreeRoutesDeps } from './route-face.ts'

/** 面清单：组合本面全部路由（顺序 = worktrees、branches、manage、admin/remove、admin/prune、lookup、activate）。 */
export function makeRoutes(deps: WorktreeRoutesDeps): { routes: readonly WebRoute[] } {
  return {
    routes: [
      makeWorktreesRoute(deps),
      makeBranchesRoute(deps),
      makeManageRoute(deps),
      makeAdminRemoveRoute(deps),
      makeAdminPruneRoute(deps),
      makeLookupRoute(deps),
      makeActivateRoute(deps),
    ],
  }
}
