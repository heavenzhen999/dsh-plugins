/**
 * dsh-git-worktree — 工作区菜单贡献：提供「Worktree 管理」行并打开对应工作区管理弹窗。
 *
 * @module dsh-git-worktree/client/components/menu/workspace-menu-contribution
 */
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenusLike,
  WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { WORKSPACE_MANAGE_MENU_ICON_KEY } from './context-menu-register.ts'

/** 工作区菜单贡献的任务文案翻译座。 */
export type WorkspaceMenuTranslate = (key: string) => string

/** 打开工作区管理弹窗的路径参数。 */
export interface WorkspaceManageRequest {
  readonly workspaceId: string
  readonly path: string
  readonly title: string
}

/** 注册工作区菜单贡献所需的依赖面。 */
export interface WorkspaceMenuContributionDeps {
  /** 已判空的宿主上下文菜单服务。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: WorkspaceMenuTranslate
  /** 执行管理动作时打开对应工作区管理弹窗。 */
  readonly onManage: (workspace: WorkspaceManageRequest) => void
  /** 语言切换可观察源；提供时作为 `observe` 的触发源。 */
  readonly localeSource?: ContextMenuObservableSnapshot<unknown>
}

/** 工作区菜单贡献的固定 id。 */
export const WORKSPACE_MENU_CONTRIBUTION_ID = 'dsh-git-worktree.workspace-manage'

/** 工作区菜单贡献排序：位于宿主官方 rename（100）/ delete（300）之后。 */
export const WORKSPACE_MENU_CONTRIBUTION_ORDER = 500

/** 注册工作区菜单贡献；返回幂等的注销函数。 */
export function registerWorkspaceMenuContribution(deps: WorkspaceMenuContributionDeps): () => void {
  let disposed = false
  const contribution: ContextMenuContribution<'workspace'> = {
    id: WORKSPACE_MENU_CONTRIBUTION_ID,
    target: 'workspace',
    order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    observe: () => (deps.localeSource === undefined ? [] : [deps.localeSource]),
    resolve: (target: WorkspaceMenuTarget, signal: AbortSignal): readonly ContextMenuAction[] => {
      if (disposed) return []
      signal.throwIfAborted()
      return [
        {
          id: 'manage',
          label: deps.t('menuWorktreeManage'),
          icon: { key: WORKSPACE_MANAGE_MENU_ICON_KEY },
          run: async (): Promise<void> => {
            if (disposed) return
            deps.onManage({
              workspaceId: target.workspaceId,
              path: target.path,
              title: target.displayTitle,
            })
          },
        },
      ]
    },
  }
  const dispose = deps.contextMenus.register(contribution)
  return (): void => {
    if (!disposed) {
      disposed = true
      dispose()
    }
  }
}
