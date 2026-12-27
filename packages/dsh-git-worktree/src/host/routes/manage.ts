/**
 * 路由面动作文件（`dsh-git-worktree`）：`GET /api/dsh-git-worktree/manage`。
 *
 * @module dsh-git-worktree/host/routes/manage
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { GIT_WORKTREE_API } from '../../shared/protocol.ts'
import { guardedHandler, type WorktreeRoutesDeps } from './route-face.ts'

/** 单条路由装配：`GET /manage` → 200 `ManageResult`（本动作唯一路由定义）。 */
export function makeManageRoute(deps: WorktreeRoutesDeps): WebRoute {
  return {
    kind: 'exact',
    path: GIT_WORKTREE_API.manage,
    // sessionCount 由 core 按 path 级绑定记录合成，不走 workspaceRegistry overlay（常态恒 0）。
    handler: guardedHandler(deps, (cwd) => deps.manager.listManagement(cwd)),
  }
}
