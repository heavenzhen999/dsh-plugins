/**
 * 宿主 `ctx.contextMenus` 的窄结构契约：只声明本仓菜单贡献用到的目标值、动作、贡献、图标与可选服务读取面。
 *
 * @module dsh-plugin-shared/client/contracts/context-menu
 */

/** 宿主工作区菜单目标值。 */
export interface WorkspaceMenuTarget {
  readonly workspaceId: string
  readonly path: string
  readonly displayTitle: string
}

/** 宿主会话头菜单目标值。 */
export interface SessionHeaderMenuTarget {
  readonly sessionId: string
}

/** 宿主会话行或标题菜单目标值。 */
export interface SessionMenuTarget {
  readonly sessionId: string
  readonly displayTitle: string
}

/** 本仓消费的上下文菜单目标种类与目标值形状映射。 */
export interface ContextMenuTargetMapLike {
  workspace: WorkspaceMenuTarget
  session: SessionMenuTarget
  sessionHeader: SessionHeaderMenuTarget
}

/** 本仓消费的上下文菜单目标种类。 */
export type ContextMenuTargetKind = keyof ContextMenuTargetMapLike

/** 宿主菜单图标：按 `key` 匹配 `contextMenu.icon` 槽，`src` 为可选图片地址。 */
export interface ContextMenuIcon {
  readonly key: string
  readonly src?: string
}

/** 宿主菜单动作的窄结构面。 */
export interface ContextMenuAction {
  readonly id: string
  readonly label: string
  readonly icon?: ContextMenuIcon
  readonly disabled?: boolean
  readonly separatorBefore?: boolean
  readonly failureLabel?: string
  readonly children?: readonly ContextMenuAction[]
  readonly run?: () => void | Promise<void>
}

/** 供 `observe` 返回的可观察源最小结构面。 */
export interface ContextMenuObservableSnapshot<T = unknown> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
}

/** 宿主菜单贡献的窄结构面。 */
export interface ContextMenuContribution<K extends ContextMenuTargetKind> {
  readonly id: string
  readonly target: K
  readonly order: number
  observe?(target: ContextMenuTargetMapLike[K]): readonly ContextMenuObservableSnapshot<unknown>[]
  resolve(
    target: ContextMenuTargetMapLike[K],
    signal: AbortSignal,
  ): readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]>
}

/** 可选上下文菜单服务读取面：只声明本仓用到的注册与通知。 */
export interface ContextMenusLike {
  register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void
  notify(text: string, success?: boolean): void
}
