/**
 * dsh-ui-plus — the plugin's client face: runtime style injection + the settings card.
 *
 * @module dsh-ui-plus/client
 */
// 现行红线：client 半区不得值导入 CLIENT_EXTERNALS 冻结表以外的 @deepseek-ai/* 包（冻结表见 tsdown.config.ts）。
import type { Context } from '@deepseek-ai/cordis'
// type-only：dsh-client-locale 的 `ctx.locale` 服务类型（值 import 会被客户端纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：ui-settings 的 `ctx.configForms` 服务类型（同上）。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// type-only：ui-renderer 的 `ctx.slots` 服务类型（配置页注册器按该服务面收窄）。
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS, en, zh } from './i18n/index.ts'
import { registerSettingsCard } from './components/settings/register.ts'
import { installUiPlusStyles } from './behaviors/styles.ts'
import { CONFIG_DEFAULTS } from '../shared/config.ts'
import type { ConfigValues } from '../shared/types/index.ts'

/** 必选服务：slots（配置页注册）、locale（本包字典）、configForms（读开关初始值）。三者写进服务级 inject，Cordis 在服务就绪后才执行 apply。 */
export const inject = ['slots', 'locale', 'configForms']

/** 空 disposer（`ctx.effect` 的回调必须返回 disposer；字典回收由平台承接）。 */
const NOOP = (): void => {}

/** Client plugin body：字典注册 → 样式开关 → 设置卡注册。 */
export function apply(ctx: Context): void {
  // 字典必须先注册：配置页注册的 locale: NS 依赖它；shared 通用层自动垫在 { zh, en } 底下，本包只写自定义层。
  // body 仍要返回 disposer：ctx.effect 只接受 Disposable | Iterable<Disposable>。
  const locale = ctx.locale
  if (locale !== undefined) {
    ctx.effect(() => {
      void registerPluginLocale(locale, NS, { zh, en })
      return NOOP
    }, 'dsh-ui-plus: dictionaries')
  }

  // 服务级 inject 保证 configForms 就绪后才进 apply；命名空间快照缺席（未就绪 / 宿主未暴露）仍按默认值成页。
  // ctx.effect 的 body 只跑一次，故样式初始值在 apply 期读一次快照，此后由卡内开关同步。
  const configForms = ctx.configForms
  const scope = configForms?.get<ConfigValues>(NS)
  const config = scope?.getSnapshot().value ?? CONFIG_DEFAULTS

  // 样式开关：静态 CSS，按 apply 期快照决定是否挂激活类名。
  installUiPlusStyles(ctx, config)

  // 设置卡在早退之前注册：缺 configForms 时仍注册（页面按字段默认值成页），值变化由卡内开关同步。
  ctx.effect(() => registerSettingsCard(ctx), 'dsh-ui-plus: settings card')
}
