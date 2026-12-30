/**
 * dsh-open-in-editor — 设置读取的纯 TS 装配辅助（无 JSX）。
 *
 * @module dsh-open-in-editor/client/components/menu/register
 */
import type { ConfigFormSnapshot } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { ContextMenuObservableSnapshot } from '@heavenzhen999/dsh-plugin-shared/client'
import type { EditorPreference } from '../../../shared/types/editor-preference.ts'

/** 本模块消费的设置值面（会话菜单开关）。 */
export interface SessionMenuSettingsView {
  showMenuItems?: boolean
}

/** 工作区菜单的设置值面（host `Config` 的 `showWorkspaceMenu` 单键）。 */
export interface WorkspaceMenuSettingsView {
  showWorkspaceMenu?: boolean
}

/** 复制目录行的设置值面（host `Config` 的 `showCopyDirectory` 单键）。 */
export interface CopyDirectorySettingsView {
  showCopyDirectory?: boolean
}

/** 偏好数组的设置值面（host `Config` 的 `editorPreferences` 单键；值面按 unknown 校验后收窄）。 */
export interface EditorPreferencesSettingsView {
  editorPreferences?: unknown
}

/** 设置 scope 的完整读面（真实 `configForms.get` 返回值：快照 + 变更订阅）。 */
export type SettingsScopeLike<T = SessionMenuSettingsView> = {
  getSnapshot(): ConfigFormSnapshot<T>
  subscribe(listener: () => void): () => void
}

/** 读面入参的**最小**结构（只需 `status` + `value`；真 scope 与轻量测试面都兼容）。 */
export interface SettingsSnapshotRead {
  getSnapshot(): { readonly status: string; readonly value?: unknown }
}

/** fail-open 取值：缺 scope 或 `status !== 'ready'` 视为无值，由各读取函数落到默认值。 */
function readyValueOf(scope: SettingsSnapshotRead | undefined): unknown {
  if (scope === undefined) return undefined
  const snapshot = scope.getSnapshot()
  return snapshot.status === 'ready' ? snapshot.value : undefined
}

/** 读设置快照的开关：`undefined` → true；`status !== 'ready'` → 视为 true；**仅显式 false 关闭**。 */
export function readShowMenuItems(scope: SettingsScopeLike | undefined): boolean {
  const value = readyValueOf(scope) as SessionMenuSettingsView | undefined
  return value?.showMenuItems !== false
}

/** 工作区菜单读面的返回面（仅工作区开关是否开启，稳定引用）。 */
export interface WorkspaceMenuConfig {
  enabled: boolean
}

/**
 * 读工作区菜单配置（只含工作区开关），语义与 host schema 默认值对齐（`CONFIG_DEFAULTS` 为 `true`）：
 * `undefined` / 非 ready → `enabled: true`；**仅显式 `false` 关闭**；旧第三配置键不参与读取。
 */
export function readWorkspaceMenuConfig(scope: SettingsSnapshotRead): WorkspaceMenuConfig {
  const value = readyValueOf(scope) as WorkspaceMenuSettingsView | undefined
  const enabled = value?.showWorkspaceMenu !== false
  const cached = workspaceConfigCache
  if (cached !== undefined && cached.enabled === enabled) return cached
  workspaceConfigCache = { enabled }
  return workspaceConfigCache
}

/** 上一次返回的配置对象（同值时复用同一引用，保证 `useSyncExternalStore` 不抖动）。 */
let workspaceConfigCache: WorkspaceMenuConfig | undefined

/** 空偏好的共享只读实例（默认值不产生每次新分配；冻结以防下游误改）。 */
const EMPTY_EDITOR_PREFERENCES: readonly EditorPreference[] = Object.freeze([])

/**
 * 读「复制目录」顶层行的开关：缺 scope / 非 ready / 字段缺失或非布尔 → true（fail-open 默认开启）；
 * **仅显式 `false` 关闭**。
 */
export function readShowCopyDirectory(scope: SettingsSnapshotRead | undefined): boolean {
  const value = readyValueOf(scope) as CopyDirectorySettingsView | undefined
  return value?.showCopyDirectory !== false
}

/**
 * 读已安装软件偏好：缺 scope / 非 ready / 字段缺失或非数组 → 空数组（fail-open 默认）；
 * 数组内只保留 `{ id: string, visible: boolean }` 条目，非法条目忽略，重复 id 以首次出现为准。
 */
export function readEditorPreferences(scope: SettingsSnapshotRead | undefined): readonly EditorPreference[] {
  const value = readyValueOf(scope) as EditorPreferencesSettingsView | undefined
  const raw = value?.editorPreferences
  if (!Array.isArray(raw)) return EMPTY_EDITOR_PREFERENCES
  const preferences: EditorPreference[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue
    const { id, visible } = entry as { id?: unknown; visible?: unknown }
    if (typeof id !== 'string' || typeof visible !== 'boolean' || seen.has(id)) continue
    seen.add(id)
    preferences.push({ id, visible })
  }
  return preferences.length === 0 ? EMPTY_EDITOR_PREFERENCES : preferences
}

/**
 * 把设置 scope 适配为菜单贡献 `observe` 用的可观察源：`getSnapshot` 现读、`subscribe` 直通；
 * 供贡献在 locale / 会话列表之外把设置变化并入重新解析触发源，不缓存旧值。
 */
export function settingsObservableSource(scope: SettingsScopeLike): ContextMenuObservableSnapshot<unknown> {
  return {
    getSnapshot: () => scope.getSnapshot(),
    subscribe: (listener: () => void) => scope.subscribe(listener),
  }
}
