/**
 * 路由面动作文件（`dsh-open-in-editor`）：GET /api/dsh-open-in-editor/editors。
 *
 * @module dsh-open-in-editor/host/routes/editors
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type { EditorRuntime, ResolvedEditor } from '../behaviors/editors.ts'
import type { IconPayload, IconStore } from '../behaviors/icons.ts'
import type { LastOpenedStore } from '../behaviors/last-opened-store.ts'
import {
  OPEN_IN_EDITOR_API,
  type BuiltinEditorStatus,
  type EditorId,
  type OpenEditorsPayload,
} from '../../shared/protocol.ts'
import { GET_GUARD, NO_STORE, writeRouteError } from './route-error.ts'

/** 探测路由依赖面（组合根注入：运行时、图标存储与最近打开项存储）。 */
export interface EditorsRouteDeps {
  /** 内置编辑器运行时：探测的唯一入口（探测不缓存，每请求现探）。 */
  editorRuntime: EditorRuntime
  /** 图标存储：对每个已探测条目并行取图并转为内联 data URI。 */
  iconStore: IconStore
  /** 最近成功打开项存储；读取失败按无记录降级（全部条目 `default=false`）。 */
  lastOpenedStore: LastOpenedStore
}

function toIconDataUri(icon: IconPayload | null): string | null {
  if (icon === null) return null
  return `data:${icon.contentType};base64,${icon.bytes.toString('base64')}`
}

async function iconDataUriOf(iconStore: IconStore, editorId: string): Promise<string | null> {
  try {
    return toIconDataUri(await iconStore.load(editorId))
  } catch {
    return null
  }
}

async function readLastOpenedId(store: LastOpenedStore): Promise<string | null> {
  try {
    return await store.read()
  } catch {
    return null
  }
}

function statusOf(editor: ResolvedEditor, lastOpenedId: string | null, icon: string | null): BuiltinEditorStatus {
  return {
    id: editor.id as EditorId,
    name: editor.name,
    resolved: editor.resolved,
    default: lastOpenedId !== null && editor.id === lastOpenedId,
    icon,
  }
}

/** 单路由装配：返回本动作唯一一条可直接 register 的 WebRoute（面清单一并组合）。 */
export function makeEditorsRoute(deps: EditorsRouteDeps): WebRoute {
  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    // 1. 围栏（第一段）：本机 + 方法（只接受 GET）。405 不带错误信封：错误码集合是稳定契约
    //    （packages/dsh-open-in-editor/src/shared/protocol.ts 满键约束），不为此新增码。
    if (!guardRoute(req, res, writeRouteError, GET_GUARD)) return

    // 2. 委派探测并并行读取最近打开标识；任何异常（解析器爆炸 / 非契约错误）都归为「未装」→ 空表 200（fail-open）。
    let editors: readonly BuiltinEditorStatus[]
    try {
      const [resolved, lastOpenedId] = await Promise.all([
        deps.editorRuntime.detect(),
        readLastOpenedId(deps.lastOpenedStore),
      ])
      const icons = await Promise.all(resolved.map((editor) => iconDataUriOf(deps.iconStore, editor.id)))
      editors = resolved.map((editor, index) => statusOf(editor, lastOpenedId, icons[index] ?? null))
    } catch {
      editors = []
    }

    // 3. 成功信封：{ editors }（无 result 外层包装；空表合法）。
    writeJson(res, 200, { editors } satisfies OpenEditorsPayload, NO_STORE)
  }

  return { kind: 'exact', path: OPEN_IN_EDITOR_API.editors, handler }
}
