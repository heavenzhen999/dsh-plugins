/**
 * dsh-open-in-editor — 包内字段表：声明配置键、形态、默认值与取词键。
 *
 * @module dsh-open-in-editor/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'

/** 三项布尔配置（键序即屏序）：会话菜单打开入口、工作区菜单打开入口、复制目录行（默认全开）。 */
export const BOOLEAN_FIELDS: readonly ConfigFieldSpec[] = [
  {
    kind: 'boolean',
    field: 'showMenuItems',
    labelKey: KEY.showMenuItemsLabel,
    hintKey: KEY.showMenuItemsDescription,
    defaultValue: CONFIG_DEFAULTS.showMenuItems,
  },
  {
    kind: 'boolean',
    field: 'showWorkspaceMenu',
    labelKey: KEY.showWorkspaceMenuLabel,
    hintKey: KEY.showWorkspaceMenuDescription,
    defaultValue: CONFIG_DEFAULTS.showWorkspaceMenu,
  },
  {
    kind: 'boolean',
    field: 'showCopyDirectory',
    labelKey: KEY.showCopyDirectoryLabel,
    hintKey: KEY.showCopyDirectoryDescription,
    defaultValue: CONFIG_DEFAULTS.showCopyDirectory,
  },
]

/** 已安装软件表格的偏好数组配置键：由表格草稿经保存桥写入，不作标准字段行。 */
export const EDITOR_PREFERENCES_KEY = 'editorPreferences'

/**
 * 已安装软件表格草稿在宿主表单模型里的标记字段：只表达「表格有草稿」，
 * 保存时由设置 scope 包装层剥掉，不落盘。
 */
export const EDITOR_PREFERENCES_DRAFT_FIELD = '__editorPreferencesDraft'

/** 注册进按包配置槽的字段表：配置字段 + 表格草稿标记字段（后者不配置任何值）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [
  ...BOOLEAN_FIELDS,
  {
    kind: 'number',
    field: EDITOR_PREFERENCES_DRAFT_FIELD,
    labelKey: KEY.showMenuItemsLabel,
    defaultValue: 0,
    min: 0,
    max: 1,
  },
]
