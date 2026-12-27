/**
 * 官方 keyed 槽 `settings.plugin.item` 的**共享单点出口**（常量转出 + owner 类型）。
 *
 * @module dsh-plugin-shared/client/contracts/settings-slot
 */

/** 官方 keyed 槽名（常量在 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`；消费包镜像与注册点一律引用本出口）。 */
export { SETTINGS_PLUGIN_ITEM_SLOT } from './slot-names.ts'

/** 插件卡 owner 面：官方配置区不下发任何 props。 */
export interface SettingsPluginItemOwnerProps {
  children?: never
}
