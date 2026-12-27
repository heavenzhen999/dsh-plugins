/**
 * 官方 keyed 槽 `settings.plugin.item` 的类型座位——四包逐字相同的镜像文件：槽声明者不在 node_modules，直接写槽名必 TS2345/TS2322。
 *
 * @module dsh-session-notification/client/contracts/slot-contract
 */
import type { SettingsPluginItemOwnerProps } from '@heavenzhen999/dsh-plugin-shared/client'
export { SETTINGS_PLUGIN_ITEM_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
// 显式 type-only import：模块合并增强要求被增强的模块在 program 内，只写 `declare module` 会报 `TS2664`。
import type {} from '@deepseek-ai/dsh-client-ui-slots'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface SlotMap {
    /** 插件配置区里本插件的一张卡（keyed by Host settings 命名空间）。 */
    'settings.plugin.item': {
      kind: 'keyed'
      scope: 'root'
      owner: SettingsPluginItemOwnerProps
    }
  }
}
