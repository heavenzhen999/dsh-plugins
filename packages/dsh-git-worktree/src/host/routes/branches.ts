/**
 * 路由面动作文件（`dsh-git-worktree`）：`GET /api/dsh-git-worktree/branches`。
 *
 * @module dsh-git-worktree/host/routes/branches
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { GIT_WORKTREE_API } from '../../shared/protocol.ts'
import { guardedHandler, type WorktreeRoutesDeps } from './route-face.ts'

/** 单条路由装配：`GET /branches` → 200 `WorktreeBranchesResult`（本动作唯一路由定义）。 */
export function makeBranchesRoute(deps: WorktreeRoutesDeps): WebRoute {
  return {
    kind: 'exact',
    path: GIT_WORKTREE_API.branches,
    handler: guardedHandler(deps, (cwd) => deps.manager.listBranches(cwd)),
  }
}
