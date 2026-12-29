/**
 * client 半区入口：装配 `apply`（字典注册 + 整包配置页注册）；注册由 tsdown banner 以包名完成，本文件不得自行注册（重复注册会让插件整块加载失败）。
 *
 * @module dsh-figma-mcp/client
 */
import type { Context } from '@deepseek-ai/cordis'
// type-only：`ctx.locale` 服务类型 + LocaleNamespaceMap 声明合并基座（值 import 会被 tsdown 纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：`ctx.slots` 服务类型（ui-renderer 的 Context 增强）。
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// type-only：`ctx.configForms` 服务类型（注册期按命名空间取 settings scope）。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import { en, NS, zh } from './i18n/index.ts'
import { registerSettingsCard } from './components/settings/register.ts'

/** 需要的服务：`locale` 字典、`slots` 配置页、`configForms` 注册期取配置 scope。 */
export const inject = ['locale', 'slots', 'configForms']

/** noop disposer（`registerPluginLocale` 的返回值是不透明 `unknown`，effect 须自带 disposer）。 */
const NOOP = (): void => {}

/** apply：client 侧装配入口 —— 字典注册 + 配置页注册。 */
export function apply(ctx: Context): void {
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, `${NS}: dictionaries`)

  ctx.effect(() => registerSettingsCard(ctx), `${NS}: config page`)
}
