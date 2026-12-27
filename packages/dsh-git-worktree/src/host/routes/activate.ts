/**
 * 路由面动作文件（`dsh-git-worktree`）：`POST /api/dsh-git-worktree/activate`。
 *
 * 顺序铁律：`bindExisting` 抛错 → 不 arm（未落盘的绑定武装无意义）。
 *
 * @module dsh-git-worktree/host/routes/activate
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { WorktreeError } from '../behaviors/manager.ts'
import { GIT_WORKTREE_API, type WorktreeActivateRequest } from '../../shared/protocol.ts'
import { guardCommon, writeAdminError, writeError, type WorktreeRoutesDeps } from './route-face.ts'

/** 错误归一：unknown → 可读短串（优先进 WorktreeError 的码 + message）；两处各自本地实现，不跨模块导出。 */
function describeError(error: unknown): string {
  if (error instanceof WorktreeError) {
    return error.message === '' ? error.code : `${error.code}: ${error.message}`
  }
  return String(error)
}

/** 单条路由装配：`POST /activate` → 200 绑定信封（本动作唯一路由定义）。 */
export function makeActivateRoute(deps: WorktreeRoutesDeps): WebRoute {
  return {
    kind: 'exact',
    path: GIT_WORKTREE_API.activate,
    handler: async (req, res): Promise<void> => {
      // 1-3. 信任围栏 → body(objectOnly) → cwd 非空 string（guardCommon 内写失败响应）。
      const body = await guardCommon(req, res)
      if (body === null) return

      const { sessionId, cwd, name, path: targetPath } = body as Partial<WorktreeActivateRequest>

      // 4. 业务字段：sessionId / name / path 均须非空 string（cwd 已由 guardCommon 保证）。
      if (
        typeof sessionId !== 'string' ||
        sessionId === '' ||
        typeof name !== 'string' ||
        name === '' ||
        typeof targetPath !== 'string' ||
        targetPath === ''
      ) {
        writeError(res, 'missing-fields')
        return
      }

      // 5. sessionId 存在性（防任意写）——装配层回调；未知会话不新增第 7 码，归 missing-fields。
      if (!deps.sessionExists(sessionId)) {
        writeError(res, 'missing-fields', { cwd: cwd as string })
        return
      }

      if (!deps.dirExists(cwd as string)) {
        writeError(res, 'dir-missing', { cwd: cwd as string })
        return
      }

      // 7. 业务：先落盘绑定（幂等），成功后才武装 reuse。
      try {
        const bound = await deps.manager.bindExisting({
          name: name as string,
          path: targetPath as string,
          cwd: cwd as string,
          createdBy: sessionId,
        })
        // 顺序铁律：只有落盘成功才 arm（抛错走 catch，永不 arm）。
        deps.armMode(sessionId, { kind: 'reuse', name: bound.worktree.name, path: bound.worktree.path })
        writeJson(res, 200, {
          result: {
            sessionId,
            name: bound.worktree.name,
            path: bound.worktree.path,
            appended: bound.appended,
          },
        })
      } catch (error) {
        // 提示失败绝不能影响 HTTP 响应（回调自身兜底不抛）。
        deps.notifyFailure(
          sessionId,
          `git-worktree：本次「分叉新会话」已创建会话，但未能绑定 worktree 归属（原因：${describeError(error)}）。如需在该 worktree 内继续，请执行 /worktree mode-on reuse <name> <path>。`,
        )
        writeAdminError(res, error)
      }
    },
  }
}
