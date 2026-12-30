/**
 * dsh-open-in-editor — 本包列表与打开两条路由的客户端数据面（纯 fetch 面：无 React、无 ctx、无本插件 locale）。
 *
 * @module dsh-open-in-editor/client/components/menu/editors-api
 */
import { editorSpecOf } from '../../../shared/editor-catalog.ts'
import {
  OPEN_IN_EDITOR_API,
  type BuiltinEditorStatus,
  type OpenEditorRequest,
  type OpenEditorsPayload,
} from '../../../shared/protocol.ts'

/** 单条载荷的结构判定：id 属于名册、name/resolved 为字符串、default 为布尔、icon 为字符串或 null，否则丢弃。 */
function isEditorStatus(value: unknown): value is BuiltinEditorStatus {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as {
    id?: unknown
    name?: unknown
    resolved?: unknown
    default?: unknown
    icon?: unknown
  }
  return (
    typeof entry.id === 'string' &&
    editorSpecOf(entry.id) !== undefined &&
    typeof entry.name === 'string' &&
    typeof entry.resolved === 'string' &&
    typeof entry.default === 'boolean' &&
    (entry.icon === null || typeof entry.icon === 'string')
  )
}

function toEditors(payload: unknown): readonly BuiltinEditorStatus[] {
  const editors = (payload as OpenEditorsPayload | null)?.editors
  const list: unknown = editors
  return Array.isArray(list) ? list.filter(isEditorStatus) : []
}

/** 单次探测（fail-open）：成功（含空表）→ 编辑器数组；失败 → `null`，绝不抛错、绝不阻塞菜单。 */
async function probeEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[] | null> {
  try {
    const response = await fetch(OPEN_IN_EDITOR_API.editors, {
      headers: { accept: 'application/json' },
      ...(signal === undefined ? {} : { signal }),
    })
    if (!response.ok) return null
    return toEditors((await response.json()) as unknown)
  } catch {
    return null
  }
}

/**
 * 对外探测 + **模块级记忆化**：- 无缓存时**并发/重复调用共享同一次请求**（两处菜单同屏只发一次），首个**非空**结果写入缓存后被复用；
 * - **空表不写缓存**（全败或一个都没装），下次打开菜单重新探测；- 调用方 `signal` 只作用于「本次等待」（abort → 本次立即得 `[]`），
 * **不取消**共享请求、不污染缓存。
 */
let editorsCache: readonly BuiltinEditorStatus[] | null = null
let editorsInFlight: Promise<readonly BuiltinEditorStatus[]> | null = null

/** 探测本机已装编辑器并缓存结果，返回只读清单。 */
export function listInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[]> {
  if (editorsCache !== null) return Promise.resolve(editorsCache)
  editorsInFlight ??= probeEditors().then((result) => {
    editorsInFlight = null
    if (editorsCache === null && result !== null && result.length > 0) {
      editorsCache = result // 非空结果才写缓存；空表不写，下次重新探测
    }
    return result ?? [] // 失败返回 [] 但不写缓存，允许后续重试
  })
  const pending = editorsInFlight
  if (signal === undefined) return pending
  return new Promise<readonly BuiltinEditorStatus[]>((resolve) => {
    if (signal.aborted) {
      resolve([])
      return
    }
    const onAbort = (): void => {
      resolve([])
    }
    signal.addEventListener('abort', onAbort, { once: true })
    void pending.then((editors) => {
      signal.removeEventListener('abort', onAbort)
      resolve(editors)
    })
  })
}

/**
 * 强制刷新探测（设置卡用）：**绕过缓存**重新请求，成功且非空 → 更新缓存并返回该数组；
 * 成功但空表 → 返回 `[]` 并保留旧缓存；失败或调用侧中止 → 返回 `null`，不抛错、不清空缓存。
 */
export async function refreshInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[] | null> {
  if (signal?.aborted) return null
  const result = await probeEditors(signal)
  if (result === null || signal?.aborted) return null
  if (result.length > 0) editorsCache = result
  return result
}

/** 清空模块级记忆化缓存（测试重置；下次调用重新探测）。 */
export function resetEditorsApiCache(): void {
  editorsCache = null
  editorsInFlight = null
}

/** 错误信封 `{ error: { code, detail } }` → 带状态码与错误码的 Error（体非 JSON 则只留状态码）。 */
async function openEditorErrorOf(response: Response): Promise<Error> {
  const payload = (await response.json().catch(() => null)) as {
    error?: { code?: unknown; detail?: unknown }
  } | null
  const code = typeof payload?.error?.code === 'string' ? payload.error.code : ''
  const detail = payload?.error?.detail
  const detailPart = detail === undefined ? '' : ` detail=${JSON.stringify(detail)}`
  return new Error(`open-editor: HTTP ${String(response.status)}${code === '' ? '' : ` (${code})`}${detailPart}`)
}

/** 打开：POST 本包 `open-editor` 路由；成功后把缓存条目 `default` 重写为仅本次 `editorId` 命中并返回更新后的列表（无缓存为 `null`）。 */
export async function openEditor(
  editorId: string,
  path: string,
  signal?: AbortSignal,
): Promise<readonly BuiltinEditorStatus[] | null> {
  const body: OpenEditorRequest = { editorId, cwd: path }
  const response = await fetch(OPEN_IN_EDITOR_API.openEditor, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    ...(signal === undefined ? {} : { signal }),
  })
  if (!response.ok) throw await openEditorErrorOf(response)
  if (editorsCache === null) return null
  editorsCache = editorsCache.map((entry) => ({ ...entry, default: entry.id === editorId }))
  return editorsCache
}
