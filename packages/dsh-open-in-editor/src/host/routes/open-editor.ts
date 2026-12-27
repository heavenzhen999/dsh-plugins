/**
 * 路由面动作文件（`dsh-open-in-editor`）：POST /api/dsh-open-in-editor/open-editor。
 *
 * @module dsh-open-in-editor/host/routes/open-editor
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, readObjectBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { EditorLaunchError, type EditorRuntime } from '../behaviors/editors.ts'
import type { LastOpenedStore } from '../behaviors/last-opened-store.ts'
import { OPEN_IN_EDITOR_API, type OpenEditorRequest, type OpenEditorResult } from '../../shared/protocol.ts'
import { ROUTE_GUARD, writeRouteError } from './route-error.ts'

/** 打开路由依赖面（组合根注入；本层只声明目录存在性、运行时与最近打开项存储）。 */
export interface OpenEditorRouteDeps {
  dirExists: (p: string) => boolean
  /** 内置编辑器运行时：启动的唯一入口（未知 id / SSH / 解析失败均由其抛错）。 */
  editorRuntime: EditorRuntime
  /** 最近成功打开项存储：仅在启动成功后 best-effort 写入，失败不改变成功响应。 */
  lastOpenedStore: LastOpenedStore
}

/** 单路由装配：返回本动作唯一一条可直接 register 的 WebRoute（面清单一并组合）。 */
export function makeOpenEditorRoute(deps: OpenEditorRouteDeps): WebRoute {
  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    // 1. 信任围栏（spawn 进程的路由必须过此围栏，且必须是第一段）。
    if (!guardRoute(req, res, writeRouteError, ROUTE_GUARD)) return

    // 2. 有界 body 解析（objectOnly：非对象/非 JSON/空 body/超限 → null）。
    const body = await readObjectBody(req)
    if (body === null) {
      writeRouteError(res, 'body-invalid')
      return
    }

    // 3. 字段校验：editorId / cwd 均为非空 string。多余键不读取 = 静默忽略。
    const { editorId, cwd } = body as Partial<OpenEditorRequest>
    if (typeof editorId !== 'string' || editorId === '' || typeof cwd !== 'string' || cwd === '') {
      writeRouteError(res, 'missing-fields')
      return
    }

    if (!deps.dirExists(cwd)) {
      writeRouteError(res, 'dir-missing', { cwd })
      return
    }

    // 5. 交给运行时：命中内置表 → SSH 拒绝 → 定位（locator）→ detached 启动 → 观察窗。
    let result: OpenEditorResult
    try {
      result = await deps.editorRuntime.launch(editorId, cwd)
    } catch (error) {
      if (error instanceof EditorLaunchError) {
        writeRouteError(res, error.code, error.detail)
        return
      }
      // 非契约异常（编程错误）防御性归一为 500 spawn-failed。
      writeRouteError(res, 'spawn-failed', {
        reason: error instanceof Error ? error.message : String(error),
      })
      return
    }

    // 6. 启动成功后才记录默认项：best-effort 写入，忽略布尔结果与任何写入异常，保持原有 200 { result }。
    try {
      await deps.lastOpenedStore.write(result.editorId)
    } catch {
      // 持久化失败不影响开启成功语义（需求 2.8）。
    }

    writeJson(res, 200, { result })
  }

  return { kind: 'exact', path: OPEN_IN_EDITOR_API.openEditor, handler }
}
