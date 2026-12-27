/**
 * dsh-open-in-editor — client cordis service `openInEditorMenu` 的服务面常量与形状。
 *
 * @module dsh-open-in-editor/client/components/menu/service
 */
import type { ComponentType } from 'react'
import type { OpenInAppMenuProps } from './open-in-app-menu.tsx'

/** client cordis service 名（跨插件唯一入口，冻结）。 */
export const OPEN_IN_EDITOR_MENU_SERVICE = 'openInEditorMenu' as const

/** 服务面形状：只暴露组件，不暴露内部实现（冻结）。 */
export interface OpenInEditorMenuFace {
  OpenInAppMenu: ComponentType<OpenInAppMenuProps>
}
