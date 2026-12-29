/**
 * client 半区入口：注册 `locale` / `slots` / `configForms`，把配置页挂进宿主按包配置槽；注册由 tsdown banner 以包名完成，本文件不得自行注册（重复注册会让插件整块加载失败）。
 *
 * @module dsh-open-design-mcp/client
 */
import type { Context } from '@deepseek-ai/cordis'
// type-only：`ctx.locale` 服务类型 + LocaleNamespaceMap 声明合并基座（值 import 会被 tsdown 的 browser 纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：`ctx.slots` 服务类型（ui-renderer 的 Context 增强）。
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// type-only：`ctx.configForms` 服务类型（注册期按命名空间取 settings scope）。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS, en, zh } from './i18n/index.ts'
import { registerSettingsCard } from './components/settings/register.ts'

/** cordis 注入声明：apply 体内访问（含两个注册助手在同一 ctx 上消费）的服务集合。 */
export const inject = ['locale', 'slots', 'configForms']

/** 空 disposer：`registerPluginLocale` 不是 disposer 形态（平台按 fiber 回收）。 */
const NOOP = (): void => {}

/** apply：client 侧装配入口 —— 字典注册 + 设置卡挂载。 */
export function apply(ctx: Context): void {
  // 1) 字典注册（ctx.effect 保证 fiber 卸载回收）：通用层垫底、本包字典覆盖它。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, 'dsh-open-design-mcp: dictionaries')

  // 2) 配置页：注册点挂宿主按包槽；取数仍按本包 NS（由 shared 注册器在注册期完成）。
  const disposePage = registerSettingsCard(ctx)
  ctx.effect(() => disposePage, 'dsh-open-design-mcp: settings page')
}
