/**
 * dsh-open-in-editor — 会话菜单贡献：为会话行/标题菜单与会话头「更多」菜单注册同一「在应用中打开」贡献。
 *
 * @module dsh-open-in-editor/client/components/menu/session-menu-contribution
 */
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import type { BuiltinEditorStatus } from '../../../shared/protocol.ts'
import type { EditorPreference } from '../../../shared/types/editor-preference.ts'
import { resolveWorkspacePath } from '../../behaviors/session-path.ts'
import { appLabelKeyOf } from './app-labels.ts'
import { buildEditorMenuActions, type EditorMenuSeparatorOptions, type MenuTranslate } from './editor-actions.ts'
import { listInstalledEditors } from './editors-api.ts'

/** 会话菜单贡献的固定 id。 */
export const SESSION_MENU_CONTRIBUTION_ID = 'dsh-open-in-editor.openWith'

/** 会话菜单贡献排序：与官方打开插件同级。 */
export const SESSION_MENU_CONTRIBUTION_ORDER = 500

/** 宿主会话列表快照的窄结构面：按会话 id 读取 cwd。 */
export interface SessionListSnapshotLike {
  readonly byId?: Readonly<Record<string, { readonly cwd?: string } | undefined>>
}

/** 会话列表可观察源：会话 cwd 变化时触发菜单重新解析。 */
export interface SessionListSourceLike extends ContextMenuObservableSnapshot<unknown> {
  getSnapshot(): SessionListSnapshotLike
}

/** 会话菜单贡献的任务文案翻译座。 */
export type SessionMenuTranslate = MenuTranslate

/** 单次解析读取的设置面：两个开关互不控制对方，偏好决定子项顺序与显隐。 */
export interface SessionMenuSettings {
  /** 打开入口开关（`showMenuItems`）。 */
  readonly openEntry: boolean
  /** 复制目录行开关（`showCopyDirectory`）。 */
  readonly copyEntry: boolean
  /** 已安装软件的显隐与顺序偏好（`editorPreferences`）。 */
  readonly preferences: readonly EditorPreference[]
}

/** 注册会话菜单贡献所需的依赖面。 */
export interface SessionMenuContributionDeps {
  /** 已判空的宿主上下文菜单服务。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: SessionMenuTranslate
  /** 语言切换可观察源；提供时作为 `observe` 的触发源。 */
  readonly localeSource?: ContextMenuObservableSnapshot<unknown>
  /** 会话列表可观察源；提供时作为 `observe` 的触发源。 */
  readonly sessionsSource?: SessionListSourceLike
  /** 设置读取：每次解析现取最新快照；缺省按默认值（父项与复制行同开、偏好为空）。 */
  readonly readSettings?: () => SessionMenuSettings
  /** 设置可观察源：提供时并入 `observe`，设置变化时重新解析。 */
  readonly settingsSource?: ContextMenuObservableSnapshot<unknown>
}

type SessionMenuTargetKind = 'session' | 'sessionHeader'

/** 缺省设置：两开关同开、偏好为空，直接引用值与 host schema 同源的 `CONFIG_DEFAULTS`。 */
const DEFAULT_SETTINGS: SessionMenuSettings = Object.freeze({
  openEntry: CONFIG_DEFAULTS.showMenuItems,
  copyEntry: CONFIG_DEFAULTS.showCopyDirectory,
  preferences: CONFIG_DEFAULTS.editorPreferences,
})

/** 两个目标的分隔线口径：会话头保留父项前分隔线；复制行按顶层行带分隔线。 */
const SEPARATOR_BY_TARGET: Readonly<Record<SessionMenuTargetKind, EditorMenuSeparatorOptions>> = {
  session: { parent: false, copy: true },
  sessionHeader: { parent: true, copy: true },
}

/** 注册会话行/标题菜单与会话头两个目标的「在应用中打开」贡献；返回幂等的注销函数。 */
export function registerSessionMenuContribution(deps: SessionMenuContributionDeps): () => void {
  let disposed = false
  const inFlight = new Set<string>()

  const observableSources = (): readonly ContextMenuObservableSnapshot<unknown>[] => {
    const sources: ContextMenuObservableSnapshot<unknown>[] = []
    if (deps.localeSource !== undefined) sources.push(deps.localeSource)
    if (deps.sessionsSource !== undefined) sources.push(deps.sessionsSource)
    if (deps.settingsSource !== undefined) sources.push(deps.settingsSource)
    return sources
  }

  const settingsOf = (): SessionMenuSettings => deps.readSettings?.() ?? DEFAULT_SETTINGS

  const labelOf = (entry: BuiltinEditorStatus): string => {
    const labelKey = appLabelKeyOf(entry.id)
    return labelKey === null ? entry.id : deps.t(labelKey)
  }

  const resolveActions = async (
    targetKind: SessionMenuTargetKind,
    sessionId: string,
    signal: AbortSignal,
  ): Promise<readonly ContextMenuAction[]> => {
    if (disposed) return []
    signal.throwIfAborted()
    const settings = settingsOf()
    if (!settings.openEntry && !settings.copyEntry) return []
    const directory = await resolveWorkspacePath({ sessionId })
    if (disposed) return []
    signal.throwIfAborted()
    if (directory === null) return []
    // 打开入口关闭时无需探测已装编辑器：复制行不依赖探测结果。
    const installed = settings.openEntry ? await listInstalledEditors(signal) : []
    if (disposed) return []
    signal.throwIfAborted()
    return buildEditorMenuActions(
      { contextMenus: deps.contextMenus, t: deps.t, inFlight, isDisposed: () => disposed },
      {
        installed,
        preferences: settings.preferences,
        directory,
        openEntry: settings.openEntry,
        copyEntry: settings.copyEntry,
        labelOf,
        separator: SEPARATOR_BY_TARGET[targetKind],
      },
    )
  }

  const sessionContribution: ContextMenuContribution<'session'> = {
    id: SESSION_MENU_CONTRIBUTION_ID,
    target: 'session',
    order: SESSION_MENU_CONTRIBUTION_ORDER,
    observe: () => observableSources(),
    resolve: (target, signal) => resolveActions('session', target.sessionId, signal),
  }
  const sessionHeaderContribution: ContextMenuContribution<'sessionHeader'> = {
    id: SESSION_MENU_CONTRIBUTION_ID,
    target: 'sessionHeader',
    order: SESSION_MENU_CONTRIBUTION_ORDER,
    observe: () => observableSources(),
    resolve: (target, signal) => resolveActions('sessionHeader', target.sessionId, signal),
  }
  const hostDisposers = [
    deps.contextMenus.register(sessionContribution),
    deps.contextMenus.register(sessionHeaderContribution),
  ]

  return (): void => {
    if (disposed) return
    disposed = true
    for (const dispose of hostDisposers) dispose()
  }
}
