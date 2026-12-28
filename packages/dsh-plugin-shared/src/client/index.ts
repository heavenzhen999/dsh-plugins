/**
 * `@heavenzhen999/dsh-plugin-shared/client` —— client 入口（只 re-export）。
 *
 * @module dsh-plugin-shared/client
 */
import * as classes from './components/base/classes.ts'

export { Select, type SelectOption, type SelectProps } from './components/base/select.tsx'
export {
  SettingRow,
  rowStatusTextOf,
  type FieldStatus,
  type SettingRowProps,
  type SettingRowStatus,
} from './components/base/setting-row.tsx'
/** 配置作用域结构面：消费卡透传宿主 `configForms.get(NS)` 返回值时用到的四个类型。 */
export type {
  SettingsPathOp,
  SettingsPathTarget,
  SettingsScopeFace,
  SettingsScopeSnapshotFace,
} from './contracts/config-scope.ts'
/** 字段行：宿主字段组件 + 同级常驻复位按钮；`overridden` 恒假，覆盖徽章分支不渲染。 */
export {
  SettingsFieldRow,
  booleanOnlyFieldRowLabels,
  type SettingsFieldRowLabels,
  type SettingsFieldRowProps,
} from './components/settings/settings-field-row.tsx'
/** 常驻复位文字按钮：文案由调用方给，默认态禁用、偏离态可点，点击只改草稿。 */
export { SettingsResetButton, type SettingsResetButtonProps } from './components/settings/settings-reset-button.tsx'
/** 动作行：标题行 + 描述行（状态点与状态句）+ 行内唯一的动作按钮；按钮只写动作词，动作与状态分处两行；形态由共享 module 唯一产出。 */
export { ActionRow, type ActionRowAction, type ActionRowProps } from './components/settings/action-row.tsx'
/** 滑块字段规格：消费方声明 `kind: 'slider'` 字段时的具名类型。 */
export type { SliderFieldSpec } from './components/settings/config-field-specs.ts'
/** 布尔单行卡工厂：字段表 → 布尔字段行（草稿编辑、复位、禁用态）。 */
export {
  createBooleanOnlySettingsCard,
  type BooleanOnlySettingsCardOptions,
} from './components/settings/boolean-only-settings-card.ts'
/** 状态四档 → 状态点 / 徽章的宿主取值（同档同色的唯一映射源，消费包不各存一份档位表）。 */
export { DOT_STATE_OF_TIER, TAG_TONE_OF_TIER, type StatusTier } from './components/settings/status-tier.ts'
/** chrome 类名与官方 token 常量（消费包 CSS 的稳定选择器契约）。 */
export { classes }
export { SETTINGS_PLUGIN_ITEM_SLOT, type SettingsPluginItemOwnerProps } from './contracts/settings-slot.ts'
/** 槽名常量：本仓自持的 1 条 `settings.plugin.item` 经上面的 `contracts/settings-slot.ts` 转出，其余 12 条上游官方槽名由 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 提供（对外名与路径不变）。 */
export {
  CONTEXT_MENU_ICON_SLOT,
  CONVERSATION_CHAT_NODE_SLOT,
  CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
  CONVERSATION_HERO_OPTIONS_SLOT,
  CONVERSATION_INPUT_LEFT_SLOT,
  CONVERSATION_INPUT_OVERLAY_SLOT,
  CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  CONVERSATION_VIEW_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  SHELL_OVERLAY_SLOT,
  SIDEBAR_FOOTER_ACTION_SLOT,
} from './contracts/slot-names.ts'
/** 宿主上下文菜单窄契约类型（仅类型面，不新增运行时导出）。 */
export type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuIcon,
  ContextMenuObservableSnapshot,
  ContextMenuTargetKind,
  ContextMenuTargetMapLike,
  ContextMenusLike,
  SessionHeaderMenuTarget,
  SessionMenuTarget,
  WorkspaceMenuTarget,
} from './contracts/context-menu.ts'
/** 按包配置槽注册器：一次调用完成「取命名空间、造表单模型、包装卡组件、注入 `plugins.bundle.config`」。 */
export {
  registerBundleConfigPage,
  type BundleConfigPageOptions,
  type BundleConfigPageProps,
  type ConfigCardActions,
  type ConfigCardProps,
  type ConfigCardState,
  type ConfigFieldBase,
  type ConfigFieldKind,
  type ConfigFieldSpec,
  type ConfigSlotContext,
} from './behaviors/plugins-config-slot.ts'
/** 注册点包装组件：判摘要 / 整页两个视图分支，把表单模型派生成卡的自有 props，命名空间不可用时按字段默认值回退（不早退、不整页只读）。 */
export {
  PluginConfigPage,
  type ConfigPageModel,
  type PluginConfigPageProps,
  type SavePreparation,
  type SavePreparer,
} from './components/settings/plugin-config-page.tsx'
/** 包装组件的框架文案键与中文默认字典（各包字典命中同名键即整句覆盖，英文由此覆盖）。 */
export {
  CONFIG_PAGE_KEY,
  CONFIG_PAGE_TEXT_ZH,
  configPageText,
  type ConfigPageKey,
  type ConfigPageTranslate,
} from './i18n/plugin-config-page-text.ts'

/** 通用文案层：`settings.*` 5 个键 + 标题/描述默认值 + `registerPluginLocale`（自动垫底）。 */
export {
  SHELL_KEY,
  SHELL_TEXT,
  SHELL_TEXT_EN,
  SHELL_TEXT_ZH,
  registerPluginLocale,
  type PluginLocaleFace,
  type PluginLocaleText,
  type ShellKey,
} from './i18n/shell-text.ts'
