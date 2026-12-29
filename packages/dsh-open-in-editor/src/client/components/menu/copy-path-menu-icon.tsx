/**
 * dsh-open-in-editor — 上下文菜单复制目录行图标组件。
 *
 * @module dsh-open-in-editor/client/components/menu/copy-path-menu-icon
 */
import type { JSX } from 'react'
import { IconCopyOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'

const MENU_ICON_SIZE = 14

/** 复制目录行图标：复用宿主复制图标。 */
export function CopyPathMenuIcon(): JSX.Element {
  return <IconCopyOutlineRegular size={MENU_ICON_SIZE} />
}
