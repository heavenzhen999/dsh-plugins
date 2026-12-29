/**
 * dsh-git-worktree — 上下文菜单「Worktree 管理」行图标组件。
 *
 * @module dsh-git-worktree/client/components/menu/workspace-manage-menu-icon
 */
import type { JSX } from 'react'
import { IconFolderOpenRegular } from '@deepseek-ai/dsh-client-ui-primitives'

const MENU_ICON_SIZE = 14

/** Worktree 管理行图标：复用宿主文件夹图标。 */
export function WorkspaceManageMenuIcon(): JSX.Element {
  return <IconFolderOpenRegular size={MENU_ICON_SIZE} />
}
