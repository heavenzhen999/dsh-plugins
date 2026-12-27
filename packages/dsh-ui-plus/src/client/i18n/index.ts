/**
 * dsh-ui-plus 客户端半区的 locale 字典 —— **只含本包自定义层**。
 *
 * @module dsh-ui-plus/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'

/** 本插件 locale 命名空间（= profile 条目 id `heavenzhen999-dsh-ui-plus`）。 */
export const NS = ENTRY_ID

/** 本包自定义层的键（`UiPlusKey` 真源；值即平台 locale 键）。 */
export const KEY = {
  /** 卡标题（覆盖通用层兜底值）。 */
  title: 'settings.title',
  /** 卡描述（覆盖通用层兜底值）。 */
  description: 'settings.description',
  enabledLabel: 'settings.enabledLabel',
  /** 启用字段的**常态**说明（启用为真时渲染）。 */
  enabledHint: 'settings.enabled.hint',
  /** 启用字段的**假态**说明（启用为假时渲染）：工具未注册给模型 + 打开启用字段并保存的恢复动作。 */
  enabledOffHint: 'settings.enabled.offHint',
  /** 字段行的常驻复位文字按钮（沿用宿主词典原文「恢复默认」）。 */
  settingsResetDefault: 'settingsResetDefault',
  /** 草稿非法时字段行说明位的文案。 */
  settingsInvalidValue: 'settingsInvalidValue',
} as const

/** 本包自定义层的键联合。 */
export type UiPlusKey = (typeof KEY)[keyof typeof KEY]

/** 本包简体中文字典，键集真源。 */
export const zh = {
  [KEY.title]: '界面增强',
  [KEY.description]: '侧栏展开态的几何与槽排布修正（logo 行、New Session 按钮、脚部动作槽「一插件一排」）',
  [KEY.enabledLabel]: '启用侧栏样式修正',
  [KEY.enabledHint]: '开启后修正侧栏展开态的几何与槽排布（logo 行、New Session 按钮、脚部动作槽）',
  [KEY.enabledOffHint]: '启用关闭时，本插件的工具未注册给模型；把启用字段打开并保存后恢复。',
  [KEY.settingsResetDefault]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_ZH[SHELL_KEY.invalidValue],
} satisfies Record<UiPlusKey, string>

/** 本包英文字典，与 `zh` 键集一一对应。 */
export const en = {
  [KEY.title]: 'UI Plus',
  [KEY.description]:
    'Sidebar expanded-state geometry and slot-layout fixes (logo row, New Session button, one plugin per row in the footer action slot)',
  [KEY.enabledLabel]: 'Enable sidebar style fixes',
  [KEY.enabledHint]:
    'Fixes sidebar expanded-state geometry and slot layout (logo row, New Session button, footer action slot)',
  [KEY.enabledOffHint]:
    'While this is off, the plugin tools are not registered to the model; turn the enabled field on and save to restore them.',
  [KEY.settingsResetDefault]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_EN[SHELL_KEY.invalidValue],
} satisfies Record<UiPlusKey, string>
