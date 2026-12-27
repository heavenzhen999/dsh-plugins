/**
 * 路由面动作文件（`dsh-git-worktree`）：`POST /api/dsh-git-worktree/admin/remove`。
 *
 * 行级目标（kind 白名单 4 值）。GUI 删除 = path 级清光：忽略 body 里的 createdBy，
 * managed/ghost 一律下发 `scope='bindings-of-path'`。
 *
 * @module dsh-git-worktree/host/routes/remove
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import {
  GIT_WORKTREE_API,
  type WorktreeAdminRemoveKind,
  type WorktreeAdminRemoveRequest,
} from '../../shared/protocol.ts'
import { guardCommon, writeAdminError, writeError, type WorktreeRoutesDeps } from './route-face.ts'

/** 单条路由装配：`POST /admin/remove` → 200 删除信封（本动作唯一路由定义）。 */
export function makeAdminRemoveRoute(deps: WorktreeRoutesDeps): WebRoute {
  return {
    kind: 'exact',
    path: GIT_WORKTREE_API.adminRemove,
    handler: async (req, res): Promise<void> => {
      const body = await guardCommon(req, res)
      if (body === null) return

      const { cwd, kind, name, path: targetPath, force } = body as Partial<WorktreeAdminRemoveRequest>
      const kindOk = kind === 'managed' || kind === 'external' || kind === 'orphan' || kind === 'ghost'
      // kind 非法（含 main——白名单外即守卫层禁删）或按 kind 缺 name/path → missing-fields
      if (
        !kindOk ||
        ((kind === 'managed' || kind === 'ghost') && (typeof name !== 'string' || name === '')) ||
        ((kind === 'external' || kind === 'orphan') && (typeof targetPath !== 'string' || targetPath === ''))
      ) {
        writeError(res, 'missing-fields')
        return
      }
      if (!deps.dirExists(cwd as string)) {
        writeError(res, 'dir-missing', { cwd })
        return
      }

      try {
        const k = kind as WorktreeAdminRemoveKind
        // 分派（wire 只带契约字段 name/path，避免 branch/removedDir 等实现字段泄漏）
        let removed: { name?: string; path?: string }
        switch (k) {
          case 'managed': {
            const r = await deps.manager.remove({
              name: name as string,
              cwd: cwd as string,
              currentDir: cwd as string,
              force: force === true,
              sessionId: null,
              // path 级清光（同 path 全部记录一次清掉 + 物理拆除一次）。
              scope: 'bindings-of-path',
            })
            removed = { name: r.name, path: r.path }
            break
          }
          case 'external': {
            const r = await deps.manager.removeExternal({
              path: targetPath as string,
              cwd: cwd as string,
              currentDir: cwd as string,
              force: force === true,
            })
            removed = { path: r.path }
            break
          }
          case 'orphan': {
            const r = await deps.manager.purgeOrphanDir({ path: targetPath as string, cwd: cwd as string })
            removed = { path: r.path }
            break
          }
          case 'ghost': {
            const r = await deps.manager.clearGhostRecord({
              name: name as string,
              cwd: cwd as string,
              force: force === true,
              // ghost 行同样 path 级清光（无单条语义）。
              scope: 'bindings-of-path',
            })
            removed = { name: r.name, path: r.path }
            break
          }
        }
        // 顺序铁律：删除成功 → 归档 → unregister（unregister 后 entity 从 list() 消失）；两者皆 best-effort。
        if (removed.path !== undefined) {
          await deps.archiveSessions?.(removed.path).catch(() => {})
          await deps.unregister?.(removed.path).catch(() => {})
        }
        writeJson(res, 200, { result: { removed: { kind: k, ...removed } } })
      } catch (error) {
        writeAdminError(res, error)
      }
    },
  }
}
