/**
 * 路由面动作文件（`dsh-git-worktree`）：`POST /api/dsh-git-worktree/admin/prune`。
 *
 * 整仓失效清理（幂等安全）：真 git worktree prune + manifest 幽灵清理；只回 pruned 名单。
 *
 * @module dsh-git-worktree/host/routes/prune
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { GIT_WORKTREE_API, type WorktreeAdminRemoveRequest } from '../../shared/protocol.ts'
import { guardCommon, writeAdminError, writeError, type WorktreeRoutesDeps } from './route-face.ts'

/** 单条路由装配：`POST /admin/prune` → 200 pruned 名单（本动作唯一路由定义）。 */
export function makeAdminPruneRoute(deps: WorktreeRoutesDeps): WebRoute {
  return {
    kind: 'exact',
    path: GIT_WORKTREE_API.adminPrune,
    handler: async (req, res): Promise<void> => {
      const body = await guardCommon(req, res)
      if (body === null) return
      const { cwd } = body as Partial<WorktreeAdminRemoveRequest>
      if (!deps.dirExists(cwd as string)) {
        writeError(res, 'dir-missing', { cwd })
        return
      }
      try {
        const result = await deps.manager.prune({ cwd: cwd as string })
        // 清理后归档（wire 响应形状不变：仍只回 pruned 名单）。
        for (const entry of result.removedEntries ?? []) {
          await deps.archiveSessions?.(entry.path).catch(() => {})
        }
        writeJson(res, 200, { result: { pruned: result.pruned } })
      } catch (error) {
        writeAdminError(res, error)
      }
    },
  }
}
