/**
 * dsh-ui-plus — 宿主按包配置槽 `plugins.bundle.config` 的设置卡注册点。
 *
 * @module dsh-ui-plus/client/components/settings/register
 */
import { registerBundleConfigPage, type ConfigSlotContext } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'
import { SettingsCard } from './settings-card.tsx'

/** 本插件在 profile 里的包名（= `cordis.patch.yml` 插入行的 `name` = `package.json` 的 `name`）。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-ui-plus'

/** 把单字段卡注册到宿主按包配置槽 `plugins.bundle.config`。 */
export function registerSettingsCard(ctx: ConfigSlotContext): () => void {
  return registerBundleConfigPage(ctx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: SettingsCard,
  })
}
