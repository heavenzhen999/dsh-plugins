/**
 * dsh-open-in-editor — 工作区菜单贡献：解析全部已装条目与复制目录行并执行动作。
 *
 * @module dsh-open-in-editor/client/components/menu/workspace-menu-contribution
 */
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenusLike,
  WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { fmt } from '../../i18n/index.ts'
import { appLabelKeyOf } from './app-labels.ts'
import { COPY_PATH_MENU_ICON_KEY, editorMenuIconKey } from './context-menu-register.ts'
import { openEditorFailureText } from './editor-failure.ts'
import { listInstalledEditors, openEditor } from './editors-api.ts'

/** 工作区菜单贡献的任务文案翻译座。 */
export type WorkspaceMenuTranslate = (key: string, params?: Record<string, string | number | undefined>) => string

/** 注册工作区菜单贡献所需的依赖面。 */
export interface WorkspaceMenuContributionDeps {
  /** 已判空的宿主上下文菜单服务。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: WorkspaceMenuTranslate
  /** 语言切换可观察源；提供时作为 `observe` 的触发源。 */
  readonly localeSource?: ContextMenuObservableSnapshot<unknown>
}

/** 工作区菜单贡献的固定 id。 */
export const WORKSPACE_MENU_CONTRIBUTION_ID = 'dsh-open-in-editor.workspace'

/** 工作区菜单贡献排序：位于宿主官方 rename（100）/ delete（300）之后。 */
export const WORKSPACE_MENU_CONTRIBUTION_ORDER = 400

function editorActionLabel(editorId: string, t: WorkspaceMenuTranslate): string {
  const key = appLabelKeyOf(editorId)
  const name = key === null ? editorId : t(key)
  return fmt(t('open.workspaceIn'), { name })
}

/** 注册工作区菜单贡献；返回幂等的注销函数。 */
export function registerWorkspaceMenuContribution(deps: WorkspaceMenuContributionDeps): () => void {
  let disposed = false
  const inFlight = new Set<string>()
  const contribution: ContextMenuContribution<'workspace'> = {
    id: WORKSPACE_MENU_CONTRIBUTION_ID,
    target: 'workspace',
    order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    observe: () => (deps.localeSource === undefined ? [] : [deps.localeSource]),
    resolve: async (target: WorkspaceMenuTarget, signal: AbortSignal): Promise<readonly ContextMenuAction[]> => {
      const installed = await listInstalledEditors(signal)
      signal.throwIfAborted()
      const editorActions = installed.map((entry): ContextMenuAction => {
        const editorId = entry.id
        return {
          id: `editor:${editorId}`,
          label: editorActionLabel(editorId, deps.t),
          icon: {
            key: editorMenuIconKey(editorId, entry.default ? 'default' : 'regular'),
            ...(entry.icon === null ? {} : { src: entry.icon }),
          },
          run: async (): Promise<void> => {
            if (disposed || inFlight.has(editorId)) return
            inFlight.add(editorId)
            try {
              await openEditor(editorId, target.path)
            } catch (cause: unknown) {
              deps.contextMenus.notify(openEditorFailureText(cause, deps.t))
            } finally {
              inFlight.delete(editorId)
            }
          },
        }
      })
      const copyAction: ContextMenuAction = {
        id: 'copy-path',
        label: deps.t('menu.item.copyPath'),
        icon: { key: COPY_PATH_MENU_ICON_KEY },
        failureLabel: deps.t('copyPath.failed'),
        run: async (): Promise<void> => {
          if (disposed) return
          const ok = await writeClipboard(target.path)
          if (!ok) throw new Error(deps.t('copyPath.failed'))
        },
      }
      return [...editorActions, copyAction]
    },
  }
  const dispose = deps.contextMenus.register(contribution)
  return (): void => {
    if (disposed) return
    disposed = true
    dispose()
  }
}
