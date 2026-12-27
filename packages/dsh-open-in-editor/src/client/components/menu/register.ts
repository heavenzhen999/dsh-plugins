/**
 * dsh-open-in-editor — 槽注册 + 设置订阅的纯 TS 装配辅助（无 JSX）。
 *
 * @module dsh-open-in-editor/client/components/menu/register
 */
import type { SettingsScopeSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
// type-only：ctx.locale + LocaleNamespaceMap 合并 + 头部 utilities SlotMap 座位
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import { CONVERSATION_SESSION_HEADER_UTILITIES_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../i18n/index.ts'

/** 自建打开菜单的槽注册 id（槽名取自共享包常量表，官方 open-in-app 同槽位）。 */
export const OPEN_MENU_SLOT_ID = 'dsh-open-in-editor-open-menu' as const
/** 官方 client 行以 order:-10 注册；本项停用官方后为唯一可见项，仍留 0。 */
export const OPEN_MENU_SLOT_ORDER = 0

/** 本模块消费的设置值面（`index.ts` 的 `openInEditorSettings` 注入面）。 */
export interface HeaderSeatSettingsView {
  showMenuItems?: boolean
}

/** 工作区菜单的设置值面（host `Config` 的 `showWorkspaceMenu` 单键）。 */
export interface WorkspaceMenuSettingsView {
  showWorkspaceMenu?: boolean
}

/** 设置快照/scope 的最小读取面（与 `SettingsScopeSnapshot` 同形，fail-open 读取）。 */
export type SettingsScopeRead = {
  subscribe(listener: () => void): () => void
  getSnapshot(): SettingsScopeSnapshot<HeaderSeatSettingsView>
}
/** `readShowMenuItems` 的入参面（结构类型：真 scope 与上列读面都兼容）。 */
export type SettingsScopeLike<T = HeaderSeatSettingsView> = {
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

/** 槽注册 meta 的形状（`ctx.slots.register` 的 spec；`inject` 面收为宽类型便于 fake ctx 断言）。 */
export interface OpenInAppMenuSlotMeta {
  name: typeof CONVERSATION_SESSION_HEADER_UTILITIES_SLOT
  id: typeof OPEN_MENU_SLOT_ID
  order: number
  locale: typeof NS
  inject: () => { openInEditorSettings: SettingsScopeLike }
}

/**
 * 槽注册 meta 的**唯一构造点**（id/order/locale/inject 只在这里拼，`index.ts` 直接交给`ctx.slots.register`；
 * 禁止在别处再抄一份）。
 */
export function openInAppMenuSlotMeta(scope: SettingsScopeLike, locale: typeof NS): OpenInAppMenuSlotMeta {
  return {
    name: CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
    id: OPEN_MENU_SLOT_ID,
    order: OPEN_MENU_SLOT_ORDER,
    locale,
    inject: () => ({ openInEditorSettings: scope }),
  }
}

/** 组件 props 面（供注册点窄化：真 scope 读取面与最小读面双向兼容，契约冻结）。 */
export type OpenMenuSeatScope = SettingsScopeLike<HeaderSeatSettingsView> | SettingsSnapshotRead
