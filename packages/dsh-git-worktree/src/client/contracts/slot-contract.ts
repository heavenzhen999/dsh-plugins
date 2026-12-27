/**
 * 官方 keyed 槽 `settings.plugin.item` 的类型座位（四包逐字相同的镜像文件）；槽名字面量唯一来源 = 共享包 `SETTINGS_PLUGIN_ITEM_SLOT`。
 *
 * @module dsh-git-worktree/client/contracts/slot-contract
 */
import type { SettingsPluginItemOwnerProps } from '@heavenzhen999/dsh-plugin-shared/client'
export { SETTINGS_PLUGIN_ITEM_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
// 显式 type-only import：模块**合并**增强要求被增强的模块在 program 内，否则 TS 报 TS2664。
import type {} from '@deepseek-ai/dsh-client-ui-slots'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface SlotMap {
    'settings.plugin.item': {
      kind: 'keyed'
      scope: 'root'
      owner: SettingsPluginItemOwnerProps
    }
  }
}
