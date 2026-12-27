/**
 * 宿主按包配置槽 `plugins.bundle.config` 的注册点：槽 key 逐字等于包名，配置取数按命名空间 `NS`；字段表只有 `enabled`，草稿 / 保存 / 复位由宿主 `SettingsForm` 承担，缺 `configForms` 时仍注册并按默认值回退。
 *
 * @module dsh-figma-mcp/client/components/settings/register
 */
import { registerBundleConfigPage, type ConfigSlotContext } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../i18n/index.ts'
import { SettingsCard } from './settings-card.tsx'
import { FIELDS } from './fields.ts'

/** 本插件的包名（= `package.json` 的 `name`）：宿主按包配置槽的槽 key，与命名空间 `NS` 不同名。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-figma-mcp'

/** 把一级页配置卡注册到宿主按包配置槽，返回槽注册的 disposer。 */
export function registerSettingsCard(ctx: ConfigSlotContext): () => void {
  return registerBundleConfigPage(ctx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: SettingsCard,
  })
}
