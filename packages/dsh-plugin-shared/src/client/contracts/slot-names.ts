/**
 * 槽名字面量的**唯一落点**：13 条常量、零 import、零运行期逻辑，只登记「槽叫什么」。
 *
 * @module dsh-plugin-shared/client/contracts/slot-names
 */

/** 官方 `ui-settings-plugins` 声明；本仓仅作类型座位（4 份 `slot-contract.ts` 的合并键与 re-export）。 */
export const SETTINGS_PLUGIN_ITEM_SLOT = 'settings.plugin.item' as const

/** 官方 `ui-plugin-manager` 声明（keyed）；整包配置槽，key = 包名，由按包槽注册器（`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`）承载。 */
export const PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config' as const

/** 官方 `ui-conversation` 声明；`dsh-git-worktree` 的探针与 `dsh-open-in-editor` 的自建菜单消费。 */
export const CONVERSATION_SESSION_HEADER_UTILITIES_SLOT = 'conversation.session.header.utilities' as const

/** 官方 `ui-conversation` 声明；`dsh-git-worktree` 的徽章复用。 */
export const CONVERSATION_SESSION_HEADER_ACTIONS_SLOT = 'conversation.session.header.actions' as const

/** 官方 `ui-conversation` 声明。 */
export const CONVERSATION_VIEW_SLOT = 'conversation.view' as const

/** 官方 `ui-conversation` 声明；本仓当前无消费包注册于此，常量随共享导出面保留。 */
export const CONVERSATION_CHAT_NODE_SLOT = 'conversation.chat.node' as const

/** 官方 `ui-conversation` 声明；`dsh-prompt-hub` 的两个输入框按钮注册于此（`id` / `order` 与上游错开）。 */
export const CONVERSATION_INPUT_LEFT_SLOT = 'conversation.input.left' as const

/** 官方 `ui-conversation` 声明；`dsh-prompt-hub` 的选中文本剪藏入口注册于此。 */
export const CONVERSATION_CHAT_TEXT_INTERACTION_SLOT = 'conversation.chat.text-interaction' as const

/** 官方 `ui-layout` 声明；`dsh-cost-panel` 的余额入口注册于此（该包的 `slot-contract.ts` 另持合并声明）。 */
export const SIDEBAR_FOOTER_ACTION_SLOT = 'sidebar.footer.action' as const

/** 官方 `ui-context-menu` 声明（keyed）；`dsh-open-in-editor` 与 `dsh-git-worktree` 的菜单图标注册于此。 */
export const CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon' as const

/** 官方 `ui-conversation` 声明；输入区浮层槽，`dsh-prompt-hub` 的词库浮层注册于此。 */
export const CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay' as const

/** 官方 `ui-conversation` 声明；hero 行右侧选项区槽，`dsh-git-worktree` 的武装面板注册于此。 */
export const CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options' as const

/** 官方 `ui-layout` 声明；根级浮层槽，`dsh-git-worktree` 的工作区管理弹窗注册于此。 */
export const SHELL_OVERLAY_SLOT = 'shell.overlay' as const
