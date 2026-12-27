/**
 * 官方 keyed 槽 `settings.plugin.item` 的类型座位（四包逐字相同的镜像文件：模块增强按声明文件所在目录解析，放进共享包不生效）。
 *
 * @module dsh-cost-panel/client/contracts/slot-contract
 */
import type { SettingsPluginItemOwnerProps } from '@heavenzhen999/dsh-plugin-shared/client'
export { SETTINGS_PLUGIN_ITEM_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
// 显式 type-only import：模块**合并**增强要求被增强的模块在 program 内——只写 `declare module` 而不 import 时 TS 报 `TS2664`（实测 dsh-git-worktree：该包其余文件不引用 ui-slots）。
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
