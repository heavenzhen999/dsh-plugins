/**
 * dsh-open-in-editor — 包内字段表：声明配置键、形态、默认值与取词键。
 *
 * @module dsh-open-in-editor/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'

/** 两项配置：会话头打开菜单覆盖、工作区菜单打开行（默认全开）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [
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
]
