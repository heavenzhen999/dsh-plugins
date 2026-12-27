/**
 * dsh-git-worktree — 会话头菜单分叉贡献：按会话 worktree 归属提供「分叉新会话」「分叉会话」两行。
 *
 * @module dsh-git-worktree/client/components/menu/fork-entry-contribution
 */
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenusLike,
  SessionHeaderMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { fetchLookupPath } from '../../behaviors/session-lookup.ts'
import { createForkEntryActions, type ForkEntryActionsDeps } from './fork-entry-actions.ts'
import { FORK_ENTRY_MENU_ICON_KEY } from './context-menu-register.ts'

/** 会话头分叉贡献的固定 id。 */
export const FORK_ENTRY_CONTRIBUTION_ID = 'dsh-git-worktree.fork-entry'

/** 会话头分叉贡献排序：位于工作区管理贡献之后。 */
export const FORK_ENTRY_CONTRIBUTION_ORDER = 600

/** 会话头分叉贡献的任务文案翻译座。 */
export type ForkEntryTranslate = (key: string) => string

/** 注册会话头分叉贡献所需的依赖面。 */
export interface ForkEntryContributionDeps {
  /** 已判空的宿主上下文菜单服务。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: ForkEntryTranslate
  /** 分叉动作所需会话服务面。 */
  readonly sessions: ForkEntryActionsDeps['sessions']
  /** 打开子会话或既有会话的导航入口。 */
  readonly openSession: ForkEntryActionsDeps['openSession']
  /** 分叉动作所需工作区只读面。 */
  readonly workspaces: ForkEntryActionsDeps['workspaces']
  /** 官方导航服务（inject 的必需服务；开新会话的唯一入口）。 */
  readonly uiWorkspace: ForkEntryActionsDeps['uiWorkspace']
  /** 新会话复用态声明面。 */
  readonly store: ForkEntryActionsDeps['store']
  /** 会话归属查询；缺省走本包 lookup 接口。 */
  readonly lookupPath?: (sessionId: string, signal?: AbortSignal) => Promise<string | null>
  /** 分叉会话继承 worktree 的开关读取面；缺省关闭。 */
  readonly inheritWorktree?: () => boolean
}

/** 注册会话头分叉贡献；返回幂等的注销函数。 */
export function registerForkEntryContribution(deps: ForkEntryContributionDeps): () => void {
  let disposed = false
  const forkActions = createForkEntryActions({
    sessions: deps.sessions,
    openSession: deps.openSession,
    workspaces: deps.workspaces,
    uiWorkspace: deps.uiWorkspace,
    t: deps.t,
    showError: (message: string): void => {
      deps.contextMenus.notify(message)
    },
    showNotice: (message: string): void => {
      deps.contextMenus.notify(message, true)
    },
    store: deps.store,
    ...(deps.inheritWorktree === undefined ? {} : { inheritWorktree: deps.inheritWorktree }),
  })
  const lookupPath = deps.lookupPath ?? fetchLookupPath
  const contribution: ContextMenuContribution<'sessionHeader'> = {
    id: FORK_ENTRY_CONTRIBUTION_ID,
    target: 'sessionHeader',
    order: FORK_ENTRY_CONTRIBUTION_ORDER,
    resolve: async (target: SessionHeaderMenuTarget, signal: AbortSignal): Promise<readonly ContextMenuAction[]> => {
      if (disposed) return []
      let path: string | null
      try {
        path = await lookupPath(target.sessionId, signal)
      } catch {
        return []
      }
      if (disposed) return []
      if (path === null) return []
      signal.throwIfAborted()
      const name = path.split('/').filter(Boolean).at(-1) ?? path
      const sessionId = target.sessionId
      return [
        {
          id: 'fork-new',
          label: deps.t('menuForkNew'),
          icon: { key: FORK_ENTRY_MENU_ICON_KEY },
          failureLabel: deps.t('errorForkFailed'),
          run: async (): Promise<void> => {
            if (disposed) return
            await forkActions.forkNewSession(sessionId, { name, path })
          },
        },
        {
          id: 'fork-current',
          label: deps.t('menuForkCurrent'),
          icon: { key: FORK_ENTRY_MENU_ICON_KEY },
          failureLabel: deps.t('errorForkFailed'),
          run: async (): Promise<void> => {
            if (disposed) return
            await forkActions.forkSession(sessionId, { name, path })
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
