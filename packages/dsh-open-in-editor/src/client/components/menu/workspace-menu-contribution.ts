/**
 * dsh-open-in-editor — 工作区菜单贡献：按工作区开关把编辑器行折叠进父项，并把复制目录行放在顶层。
 *
 * @module dsh-open-in-editor/client/components/menu/workspace-menu-contribution
 */
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenusLike,
  WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import type { EditorPreference } from '../../../shared/types/editor-preference.ts'
import { fmt } from '../../i18n/index.ts'
import { appLabelKeyOf } from './app-labels.ts'
import { buildEditorMenuActions, type EditorMenuSeparatorOptions, type MenuTranslate } from './editor-actions.ts'
import { listInstalledEditors } from './editors-api.ts'

/** 工作区菜单贡献的任务文案翻译座。 */
export type WorkspaceMenuTranslate = MenuTranslate

/** 单次解析读取的设置面：两个开关互不控制对方，偏好决定子项顺序与显隐。 */
export interface WorkspaceMenuSettings {
  /** 打开入口开关（`showWorkspaceMenu`）。 */
  readonly showWorkspaceMenu: boolean
  /** 复制目录行开关（`showCopyDirectory`）。 */
  readonly showCopyDirectory: boolean
  /** 已安装软件的显隐与顺序偏好（`editorPreferences`）。 */
  readonly editorPreferences: readonly EditorPreference[]
}

/** 注册工作区菜单贡献所需的依赖面。 */
export interface WorkspaceMenuContributionDeps {
  /** 已判空的宿主上下文菜单服务。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: WorkspaceMenuTranslate
  /** 语言切换可观察源；提供时作为 `observe` 的触发源。 */
  readonly localeSource?: ContextMenuObservableSnapshot<unknown>
  /** 设置读取：每次解析现取最新快照；缺省直接引用 `CONFIG_DEFAULTS`（与 host schema 同源）。 */
  readonly readSettings?: () => WorkspaceMenuSettings
  /** 设置可观察源：提供时并入 `observe`，设置变化时重新解析。 */
  readonly settingsSource?: ContextMenuObservableSnapshot<unknown>
}

/** 工作区菜单贡献的固定 id。 */
export const WORKSPACE_MENU_CONTRIBUTION_ID = 'dsh-open-in-editor.workspace'

/** 工作区菜单贡献排序：位于宿主官方 rename（100）/ delete（300）之后。 */
export const WORKSPACE_MENU_CONTRIBUTION_ORDER = 400

/** 工作区分隔线口径：插件首行（父项，或父项缺席时的首项复制行）与复制行各带一条。 */
const WORKSPACE_SEPARATOR: EditorMenuSeparatorOptions = { parent: true, copy: true }

function editorActionLabel(editorId: string, t: WorkspaceMenuTranslate): string {
  const key = appLabelKeyOf(editorId)
  const name = key === null ? editorId : t(key)
  return fmt(t('open.workspaceIn'), { name })
}

/** 注册工作区菜单贡献；返回幂等的注销函数。 */
export function registerWorkspaceMenuContribution(deps: WorkspaceMenuContributionDeps): () => void {
  let disposed = false
  const inFlight = new Set<string>()

  const observableSources = (): readonly ContextMenuObservableSnapshot<unknown>[] => {
    const sources: ContextMenuObservableSnapshot<unknown>[] = []
    if (deps.localeSource !== undefined) sources.push(deps.localeSource)
    if (deps.settingsSource !== undefined) sources.push(deps.settingsSource)
    return sources
  }

  const settingsOf = (): WorkspaceMenuSettings => deps.readSettings?.() ?? CONFIG_DEFAULTS

  const resolveActions = async (
    target: WorkspaceMenuTarget,
    signal: AbortSignal,
  ): Promise<readonly ContextMenuAction[]> => {
    if (disposed) return []
    signal.throwIfAborted()
    const settings = settingsOf()
    if (!settings.showWorkspaceMenu && !settings.showCopyDirectory) return []
    // 打开入口关闭时无需探测已装编辑器：复制行不依赖探测结果。
    const installed = settings.showWorkspaceMenu ? await listInstalledEditors(signal) : []
    if (disposed) return []
    signal.throwIfAborted()
    return buildEditorMenuActions(
      { contextMenus: deps.contextMenus, t: deps.t, inFlight, isDisposed: () => disposed },
      {
        installed,
        preferences: settings.editorPreferences,
        directory: target.path,
        openEntry: settings.showWorkspaceMenu,
        copyEntry: settings.showCopyDirectory,
        labelOf: (entry) => editorActionLabel(entry.id, deps.t),
        separator: WORKSPACE_SEPARATOR,
      },
    )
  }

  const contribution: ContextMenuContribution<'workspace'> = {
    id: WORKSPACE_MENU_CONTRIBUTION_ID,
    target: 'workspace',
    order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    observe: () => observableSources(),
    resolve: (target, signal) => resolveActions(target, signal),
  }
  const dispose = deps.contextMenus.register(contribution)
  return (): void => {
    if (disposed) return
    disposed = true
    dispose()
  }
}
