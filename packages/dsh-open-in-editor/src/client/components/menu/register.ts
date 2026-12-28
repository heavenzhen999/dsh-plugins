/**
 * dsh-open-in-editor — 设置读取的纯 TS 装配辅助（无 JSX）。
 *
 * @module dsh-open-in-editor/client/components/menu/register
 */
import type { SettingsScopeSnapshot } from '@deepseek-ai/dsh-client-runtime/client'

/** 本模块消费的设置值面（会话菜单开关）。 */
export interface SessionMenuSettingsView {
  showMenuItems?: boolean
}

/** 工作区菜单的设置值面（host `Config` 的 `showWorkspaceMenu` 单键）。 */
export interface WorkspaceMenuSettingsView {
  showWorkspaceMenu?: boolean
}

/** 设置快照/scope 的最小读取面（与 `SettingsScopeSnapshot` 同形，fail-open 读取）。 */
export type SettingsScopeRead = {
  subscribe(listener: () => void): () => void
  getSnapshot(): SettingsScopeSnapshot<SessionMenuSettingsView>
}
/** `readShowMenuItems` 的入参面（结构类型：真 scope 与上列读面都兼容）。 */
export type SettingsScopeLike<T = SessionMenuSettingsView> = {
  getSnapshot(): SettingsScopeSnapshot<T>
}

/** 读面入参的**最小**结构（只需 `status` + `value`；真 scope 与轻量测试面都兼容）。 */
export interface SettingsSnapshotRead {
  getSnapshot(): { readonly status: string; readonly value?: unknown }
}

/** 读设置快照的开关：`undefined` → true；`status !== 'ready'` → 视为 true；**仅显式 false 关闭**。 */
export function readShowMenuItems(scope: SettingsScopeLike | undefined): boolean {
  if (scope === undefined) return true
  const snapshot = scope.getSnapshot()
  const value = snapshot.status === 'ready' ? snapshot.value : undefined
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
  const snapshot = scope.getSnapshot()
  const value = (snapshot.status === 'ready' ? snapshot.value : undefined) as WorkspaceMenuSettingsView | undefined
  const enabled = value?.showWorkspaceMenu !== false
  const cached = workspaceConfigCache
  if (cached !== undefined && cached.enabled === enabled) return cached
  workspaceConfigCache = { enabled }
  return workspaceConfigCache
}

/** 上一次返回的配置对象（同值时复用同一引用，保证 `useSyncExternalStore` 不抖动）。 */
let workspaceConfigCache: WorkspaceMenuConfig | undefined
