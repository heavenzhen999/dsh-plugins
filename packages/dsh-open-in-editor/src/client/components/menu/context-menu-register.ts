/**
 * dsh-open-in-editor — 上下文菜单图标槽注册助手：单次注入 `contextMenu.icon` 并注册编辑器、复制行与父动作图标 key。
 *
 * @module dsh-open-in-editor/client/components/menu/context-menu-register
 */
import { createElement, type ComponentType, type ReactElement } from 'react'
import { IconRightUpOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { CONTEXT_MENU_ICON_SLOT, type ContextMenuIcon } from '@heavenzhen999/dsh-plugin-shared/client'
import { EDITOR_ORDER } from '../../../shared/editor-catalog.ts'
import { CopyPathMenuIcon } from './copy-path-menu-icon.tsx'
import { EditorMenuIcon, type EditorMenuIconVariant } from './editor-menu-icon.tsx'

/** 图标 key：编辑器行（普通或默认变体）。 */
export function editorMenuIconKey(id: string, variant: EditorMenuIconVariant = 'regular'): string {
  return variant === 'default' ? `dsh-open-in-editor.editor.default.${id}` : `dsh-open-in-editor.editor.${id}`
}

/** 图标 key：复制目录行。 */
export const COPY_PATH_MENU_ICON_KEY = 'dsh-open-in-editor.copy-path'

/** 图标 key：父动作行（官方同款右上方箭头图标）。 */
export const OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'

/** 菜单行图标边长（与编辑器行、复制目录行一致）。 */
const MENU_ICON_SIZE = 14

/** 宿主 keyed 图标槽传给注册组件的渲染参数。 */
export interface ContextMenuIconSlotProps {
  /** 宿主注入的图标描述；槽组件取其中的 `src`（内联 data URI）传给菜单图标组件。 */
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

function slotComponentOf(id: string, variant: EditorMenuIconVariant): ComponentType<ContextMenuIconSlotProps> {
  return function ContextMenuEditorIcon({ icon }: ContextMenuIconSlotProps): ReactElement {
    return createElement(EditorMenuIcon, { id, variant, icon: icon?.src })
  }
}

function CopyPathSlotComponent(): ReactElement {
  return createElement(CopyPathMenuIcon)
}

function OpenWithSlotComponent(): ReactElement {
  return createElement(IconRightUpOutlineRegular, { size: MENU_ICON_SIZE })
}

function iconEntries(): readonly ContextMenuIconEntry[] {
  const entries: ContextMenuIconEntry[] = []
  for (const id of EDITOR_ORDER) {
    entries.push(
      { key: editorMenuIconKey(id, 'regular'), component: slotComponentOf(id, 'regular') },
      { key: editorMenuIconKey(id, 'default'), component: slotComponentOf(id, 'default') },
    )
  }
  entries.push({ key: COPY_PATH_MENU_ICON_KEY, component: CopyPathSlotComponent })
  entries.push({ key: OPEN_WITH_MENU_ICON_KEY, component: OpenWithSlotComponent })
  return entries
}

/** 在 `contextMenu.icon` 槽注册名册全部编辑器普通/默认 key、复制目录 key 与父动作 key，返回 disposer。 */
export function registerContextMenuIcons(slots: ContextMenuSlotsLike): () => void {
  return slots.inject(CONTEXT_MENU_ICON_SLOT, function* () {
    for (const entry of iconEntries()) {
      yield slots.register({ name: CONTEXT_MENU_ICON_SLOT, key: entry.key }, entry.component)
    }
  })
}
