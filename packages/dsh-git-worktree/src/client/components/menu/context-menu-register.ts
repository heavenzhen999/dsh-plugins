/**
 * dsh-git-worktree — 上下文菜单图标槽注册助手：单次注入 `contextMenu.icon` 并注册工作区管理与分叉两行图标 key。
 *
 * @module dsh-git-worktree/client/components/menu/context-menu-register
 */
import { createElement, type ComponentType, type ReactElement } from 'react'
import { CONTEXT_MENU_ICON_SLOT, type ContextMenuIcon } from '@heavenzhen999/dsh-plugin-shared/client'
import { ForkEntryMenuIcon } from './fork-entry-menu-icon.tsx'
import { WorkspaceManageMenuIcon } from './workspace-manage-menu-icon.tsx'

/** 图标 key：工作区菜单「Worktree 管理」行。 */
export const WORKSPACE_MANAGE_MENU_ICON_KEY = 'dsh-git-worktree.workspace-manage'

/** 图标 key：会话头菜单分叉两行。 */
export const FORK_ENTRY_MENU_ICON_KEY = 'dsh-git-worktree.fork'

/** 宿主 keyed 图标槽传给注册组件的渲染参数。 */
export interface ContextMenuIconSlotProps {
  /** 动作上捕获的图标描述；组件按注册 key 取用自身图标，不依赖此字段。 */
  readonly icon?: ContextMenuIcon
}

/** 宿主 keyed 槽服务在本包用到的窄结构面。 */
export interface ContextMenuSlotsLike {
  /** 等槽声明后安装一次注册回调，返回可回收的 disposer。 */
  inject(name: string, callback: () => Iterable<() => void>): () => void
  /** 注册一个 keyed 图标组件，返回该注册项的 disposer。 */
  register(
    spec: { readonly name: string; readonly key: string },
    component: ComponentType<ContextMenuIconSlotProps>,
  ): () => void
}

interface ContextMenuIconEntry {
  readonly key: string
  readonly component: ComponentType<ContextMenuIconSlotProps>
}

function WorkspaceManageSlotIcon(): ReactElement {
  return createElement(WorkspaceManageMenuIcon)
}

function ForkEntrySlotIcon(): ReactElement {
  return createElement(ForkEntryMenuIcon)
}

function iconEntries(): readonly ContextMenuIconEntry[] {
  return [
    { key: WORKSPACE_MANAGE_MENU_ICON_KEY, component: WorkspaceManageSlotIcon },
    { key: FORK_ENTRY_MENU_ICON_KEY, component: ForkEntrySlotIcon },
  ]
}

/** 在 `contextMenu.icon` 槽注册工作区管理与分叉两个图标 key，返回 disposer。 */
export function registerContextMenuIcons(slots: ContextMenuSlotsLike): () => void {
  return slots.inject(CONTEXT_MENU_ICON_SLOT, function* () {
    for (const entry of iconEntries()) {
      yield slots.register({ name: CONTEXT_MENU_ICON_SLOT, key: entry.key }, entry.component)
    }
  })
}
