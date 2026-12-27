/**
 * 宿主按包配置槽 `plugins.bundle.config` 的五开关卡注册点：槽 key 逐字等于包名，取数用配置命名空间 NS。
 *
 * @module dsh-git-worktree/client/components/settings/register
 */
import { registerBundleConfigPage, type ConfigSlotContext } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'
import { SettingsCard } from './settings-card.tsx'

/** 本插件在 profile 里的包名（= `cordis.patch.yml` 插入行的 `name`），同时是按包配置槽的槽 key；与 NS 不同名。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-git-worktree'

/** `ctx.configForms` 服务面（dsh ≥ 0.1.7 的 settings scope 入口），与 shared `ConfigSlotContext` 同形。 */
export type ConfigFormsLike = NonNullable<ConfigSlotContext['configForms']>

/** 把五开关卡注册到按包配置槽；返回子槽 inject 的 disposer。 */
export function registerSettingsCard(ctx: ConfigSlotContext): () => void {
  return registerBundleConfigPage(ctx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: SettingsCard,
  })
}
