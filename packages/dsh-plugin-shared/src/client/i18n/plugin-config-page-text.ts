/**
 * 注册点包装组件（`PluginConfigPage`）的框架文案：键、中文默认字典与取词兜底。
 *
 * @module dsh-plugin-shared/client/i18n/plugin-config-page-text
 */

import { SHELL_KEY, SHELL_TEXT_ZH } from '../i18n/shell-text.ts'

/** 包装组件渲染的全部框架文案键。 */
export const CONFIG_PAGE_KEY = {
  /** 摘要视图的一行摘要（宿主列表回退位）。 */
  summary: SHELL_KEY.description,
  /** 整页视图的配置节标题；没有可显示配置项时不渲染。 */
  sectionTitle: 'settings.configSection',
  unavailableScope: 'settings.namespaceUnavailable',
  /** 首个快照到达前的占位（宿主表单在未就绪时渲染的那一行）。 */
  loading: SHELL_KEY.loading,
  readOnly: 'settings.readOnly',
  /** 保存未被宿主接受时，底部保存键左侧的失败文案。 */
  saveFailed: 'settings.saveFailed',
  save: 'settings.save',
  saving: 'settings.saving',
} as const

/** 框架文案键的取值联合。 */
export type ConfigPageKey = (typeof CONFIG_PAGE_KEY)[keyof typeof CONFIG_PAGE_KEY]

/** 框架文案默认字典：中文。各包字典命中同名键时整句覆盖这里的取值。 */
export const CONFIG_PAGE_TEXT_ZH: Readonly<Record<ConfigPageKey, string>> = {
  [CONFIG_PAGE_KEY.summary]: SHELL_TEXT_ZH[SHELL_KEY.description],
  [CONFIG_PAGE_KEY.sectionTitle]: '配置',
  [CONFIG_PAGE_KEY.unavailableScope]:
    '宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。',
  [CONFIG_PAGE_KEY.loading]: SHELL_TEXT_ZH[SHELL_KEY.loading],
  [CONFIG_PAGE_KEY.readOnly]: '本部署把配置保存为只读，字段可以查看但不能保存。',
  [CONFIG_PAGE_KEY.saveFailed]: '本部署没有接受这些值，已保留供你修改。',
  [CONFIG_PAGE_KEY.save]: '保存',
  [CONFIG_PAGE_KEY.saving]: '保存中…',
}

/** 取词面：宿主合成给注册项的翻译函数。 */
export type ConfigPageTranslate = (key: string, vars?: Record<string, string | number>) => string

/** 取一句框架文案：`t` 解析成功就用 `t` 的结果，解析回键名（宿主缺键的规则）时落到中文默认值。 */
export function configPageText(t: ConfigPageTranslate, key: ConfigPageKey): string {
  const text = t(key)
  return text === key ? CONFIG_PAGE_TEXT_ZH[key] : text
}

/** 取一句字段文案（标签 / 说明 / 下拉项 / 不可用原因）：一律经宿主合成的 `t`，在**渲染期**取词。 */
export function configFieldText(t: ConfigPageTranslate, key: string | undefined): string {
  if (key === undefined) return ''
  const text = t(key)
  return text === key ? '' : text
}
