/**
 * dsh-open-in-editor — 上下文菜单编辑器行图标组件（普通/默认变体）。
 *
 * @module dsh-open-in-editor/client/components/menu/editor-menu-icon
 */
import type { JSX } from 'react'
import { IconCheckOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { EditorIcon } from './editor-icon.tsx'
import css from './editor-menu-icon.module.css'

/** 编辑器菜单图标变体：普通图标或带默认态对勾的图标。 */
export type EditorMenuIconVariant = 'regular' | 'default'

/** 编辑器行菜单图标参数。 */
export interface EditorMenuIconProps {
  readonly id: string
  /** 内联图标数据（PNG/SVG data URI）；缺省、空串或加载失败时回落随包线稿。 */
  readonly icon?: string | null
  readonly variant?: EditorMenuIconVariant
}

const MENU_ICON_SIZE = 14
const DEFAULT_MARK_SIZE = 8

/** 编辑器行图标：内联图像优先、缺失或失败回落线稿；默认变体在同一图标位附宿主对勾图标。 */
export function EditorMenuIcon({ id, icon, variant = 'regular' }: EditorMenuIconProps): JSX.Element {
  if (variant === 'regular') return <EditorIcon id={id} icon={icon} size={MENU_ICON_SIZE} />
  return (
    <span className={css.defaultIcon} aria-hidden="true">
      <EditorIcon id={id} icon={icon} size={MENU_ICON_SIZE} />
      <span className={css.defaultMark}>
        <IconCheckOutlineRegular size={DEFAULT_MARK_SIZE} />
      </span>
    </span>
  )
}
