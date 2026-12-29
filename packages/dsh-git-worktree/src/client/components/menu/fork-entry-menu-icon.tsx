/**
 * dsh-git-worktree — 上下文菜单分叉两行图标组件。
 *
 * @module dsh-git-worktree/client/components/menu/fork-entry-menu-icon
 */
import type { JSX } from 'react'
import { IconBranchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'

const MENU_ICON_SIZE = 14

/** 分叉两行图标：复用宿主分叉图标。 */
export function ForkEntryMenuIcon(): JSX.Element {
  return <IconBranchOutlineRegular size={MENU_ICON_SIZE} />
}
