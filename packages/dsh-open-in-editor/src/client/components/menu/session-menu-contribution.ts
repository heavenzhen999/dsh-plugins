/**
 * dsh-open-in-editor — 会话菜单贡献：为会话行/标题菜单与会话头「更多」菜单注册同一「打开方式」贡献。
 *
 * @module dsh-open-in-editor/client/components/menu/session-menu-contribution
 */
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { resolveWorkspacePath } from '../../behaviors/session-path.ts'
import { appLabelKeyOf } from './app-labels.ts'
import { COPY_PATH_MENU_ICON_KEY, editorMenuIconKey, OPEN_WITH_MENU_ICON_KEY } from './context-menu-register.ts'
import { openEditorFailureText } from './editor-failure.ts'
import { listInstalledEditors, openEditor } from './editors-api.ts'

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
export type SessionMenuTranslate = (key: string, params?: Record<string, string | number | undefined>) => string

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
}

type SessionMenuTargetKind = 'session' | 'sessionHeader'

/** 注册会话行/标题菜单与会话头两个目标的「打开方式」贡献；返回幂等的注销函数。 */
export function registerSessionMenuContribution(deps: SessionMenuContributionDeps): () => void {
  let disposed = false
  const inFlight = new Set<string>()

  const observableSources = (): readonly ContextMenuObservableSnapshot<unknown>[] => {
    const sources: ContextMenuObservableSnapshot<unknown>[] = []
    if (deps.localeSource !== undefined) sources.push(deps.localeSource)
    if (deps.sessionsSource !== undefined) sources.push(deps.sessionsSource)
    return sources
  }

  const copyActionOf = (directory: string, separatorBefore: boolean): ContextMenuAction => ({
    id: 'copy-path',
    label: deps.t('menu.item.copyPath'),
    icon: { key: COPY_PATH_MENU_ICON_KEY },
    ...(separatorBefore ? { separatorBefore: true } : {}),
    failureLabel: deps.t('copyPath.failed'),
    run: async (): Promise<void> => {
      if (disposed) return
      const ok = await writeClipboard(directory)
      if (disposed) return
      if (!ok) throw new Error(deps.t('copyPath.failed'))
    },
  })

  const resolveActions = async (
    targetKind: SessionMenuTargetKind,
    sessionId: string,
    signal: AbortSignal,
  ): Promise<readonly ContextMenuAction[]> => {
    if (disposed) return []
    signal.throwIfAborted()
    const directory = await resolveWorkspacePath({ sessionId })
    if (disposed) return []
    signal.throwIfAborted()
    if (directory === null) return []
    const installed = await listInstalledEditors(signal)
    if (disposed) return []
    signal.throwIfAborted()
    const headerTarget = targetKind === 'sessionHeader'
    if (installed.length === 0) return [copyActionOf(directory, headerTarget)]
    const editorActions = installed.map((entry): ContextMenuAction => {
      const editorId = entry.id
      const labelKey = appLabelKeyOf(editorId)
      return {
        id: `editor:${editorId}`,
        label: labelKey === null ? editorId : deps.t(labelKey),
        icon: {
          key: editorMenuIconKey(editorId, entry.default ? 'default' : 'regular'),
          ...(entry.icon === null ? {} : { src: entry.icon }),
        },
        run: async (): Promise<void> => {
          if (disposed || inFlight.has(editorId)) return
          inFlight.add(editorId)
          try {
            await openEditor(editorId, directory)
          } catch (cause: unknown) {
            if (!disposed) deps.contextMenus.notify(openEditorFailureText(cause, deps.t))
          } finally {
            inFlight.delete(editorId)
          }
        },
      }
    })
    return [
      {
        id: 'openWith',
        label: deps.t('menu.toggle'),
        icon: { key: OPEN_WITH_MENU_ICON_KEY },
        ...(headerTarget ? { separatorBefore: true } : {}),
        children: [...editorActions, copyActionOf(directory, true)],
      },
    ]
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
