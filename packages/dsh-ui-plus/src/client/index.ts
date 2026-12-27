/**
 * dsh-ui-plus — the plugin's client face: runtime style injection + the settings card.
 *
 * @module dsh-ui-plus/client
 */
// 现行红线：client 半区不得值导入 CLIENT_EXTERNALS 冻结表以外的 @deepseek-ai/* 包（冻结表见 tsdown.config.ts）。
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS, en, zh } from './i18n/index.ts'
import { registerSettingsCard } from './components/settings/register.ts'
import { installUiPlusStyles } from './behaviors/styles.ts'
import { CONFIG_DEFAULTS } from '../shared/config.ts'
import type { ConfigValues } from '../shared/types/index.ts'

/** 需要的服务：slots（配置页注册）、locale（本包字典）、configForms（读开关初始值）。 */
export const inject = ['slots', 'locale', 'configForms']

/** 空 disposer（`ctx.effect` 的回调必须返回 disposer；字典回收由平台承接）。 */
const NOOP = (): void => {}

/** 本入口触达的 ctx 服务面（本地声明，避免对两个未安装的包产生类型依赖）。 */
interface UiPlusClientServices {
  locale?: {
    register(namespace: string, dictionaries: { zh: Record<string, string>; en: Record<string, string> }): unknown
  }
  configForms?: {
    get(entryId: string): UiPlusScopeLike
  }
}

/** settings scope 的结构面：`configForms.get(entryId)` 的返回（入口只取一次快照）。 */
interface UiPlusScopeLike {
  getSnapshot?(): { value?: ConfigValues } | undefined
}

/** Client plugin body：字典注册 → 样式开关 → 设置卡注册。 */
export function apply(ctx: ClientContext): void {
  const services = ctx as unknown as UiPlusClientServices

  // 字典必须先注册：配置页注册的 locale: NS 依赖它；shared 通用层自动垫在 { zh, en } 底下，本包只写自定义层。
  // body 仍要返回 disposer：ctx.effect 只接受 Disposable | Iterable<Disposable>。
  if (services.locale !== undefined) {
    const locale = services.locale
    ctx.effect(() => {
      void registerPluginLocale(locale, NS, { zh, en })
      return NOOP
    }, 'dsh-ui-plus: dictionaries')
  }

  // scope 可能缺 ui-settings（fail-open）：ctx.effect 的 body 只跑一次，故样式初始值在 apply 期读一次快照，此后由卡内开关同步。
  const scope = services.configForms?.get(NS)
  const config = scope?.getSnapshot?.()?.value ?? CONFIG_DEFAULTS

  // 样式开关：静态 CSS，按 apply 期快照决定是否挂激活类名。
  installUiPlusStyles(ctx, config)

  // 设置卡在早退之前注册：缺 configForms 时仍注册（页面按字段默认值成页），值变化由卡内开关同步。
  ctx.effect(() => registerSettingsCard(ctx), 'dsh-ui-plus: settings card')
}
