/**
 * 插件设置区**通用文案层**：`settings.*` 7 个键 + 标题/描述默认值，含 zh/en 两份字典与注册包装函数 `registerPluginLocale`。
 *
 * @module dsh-plugin-shared/client/i18n/shell-text
 */

/** 通用文案层与标题的键（本文件是唯一真源；消费包不得再抄写这些字面量）。 */
export const SHELL_KEY = {
  title: 'settings.title',
  description: 'settings.description',
  updated: 'settings.updated',
  updateFailed: 'settings.updateFailed',
  loading: 'settings.loading',
  /** 字段行的常驻复位文字按钮（宿主词典原文「恢复默认」）。 */
  resetDefault: 'settings.resetDefault',
  invalidValue: 'settings.invalidValue',
} as const

/** 通用层的键集合（`SHELL_KEY` 的值）。 */
export type ShellKey = (typeof SHELL_KEY)[keyof typeof SHELL_KEY]

/** 通用层字典：中文。标题/描述只是兜底默认值，消费包一般覆盖。 */
export const SHELL_TEXT_ZH: Readonly<Record<ShellKey, string>> = {
  'settings.title': '插件设置',
  'settings.description': '此插件的设置项',
  'settings.updated': '已更新',
  'settings.updateFailed': '更新失败',
  'settings.loading': '加载中…',
  'settings.resetDefault': '恢复默认',
  'settings.invalidValue': '取值不合法',
}

/** 通用层字典：英文。 */
export const SHELL_TEXT_EN: Readonly<Record<ShellKey, string>> = {
  'settings.title': 'Plugin settings',
  'settings.description': 'Settings for this plugin',
  'settings.updated': 'Updated',
  'settings.updateFailed': 'Update failed',
  'settings.loading': 'Loading…',
  'settings.resetDefault': 'Restore default',
  'settings.invalidValue': 'Invalid value',
}

/** 通用层的 zh/en 双字典（`registerPluginLocale` 的垫底对象）。 */
export const SHELL_TEXT = { zh: SHELL_TEXT_ZH, en: SHELL_TEXT_EN } as const

/** 一个 locale NS 的字典对：各包只需给**自定义键**，标题/描述缺省落通用层。 */
export interface PluginLocaleText {
  zh: Readonly<Record<string, string>>
  en: Readonly<Record<string, string>>
}

/** `ctx.locale` 的最小结构面（只描述注册方法，不 import 平台类型）。 */
export interface PluginLocaleFace {
  register(ns: string, dicts: Readonly<Record<string, Readonly<Record<string, string>>>>): unknown
}

/** 把本包字典注册进平台，本包同名键覆盖通用层默认值。 */
export function registerPluginLocale(locale: PluginLocaleFace, ns: string, text: PluginLocaleText): unknown {
  return locale.register(ns, {
    zh: { ...SHELL_TEXT_ZH, ...text.zh },
    en: { ...SHELL_TEXT_EN, ...text.en },
  })
}
