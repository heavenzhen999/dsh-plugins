/**
 * browser half 装配：apply 体内访问的每个 ctx 服务都必须出现在 `inject` 里。
 *
 * @module dsh-cost-panel/client
 */
import type { Context } from '@deepseek-ai/cordis'
// type-only：ui-settings / locale / ui-renderer / ui-slots 的服务增强与 LocaleNamespaceMap 声明合并基座（值 import 会被 tsdown 纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：`ctx.slots` 服务类型由 ui-renderer 增强；槽表 / 命名空间表合并基座在 ui-slots/client。
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import { instanceReadingOf } from './behaviors/instance-quota.ts'
import { NS, en, zh, type CostPanelKey } from './i18n/index.ts'
import { createCostPanelStore, setCostPanelStore } from './behaviors/store.ts'
import { getApi, getStore } from './behaviors/runtime.ts'
// 接线：两个 UI 模块的纯注册函数（各自 file 不反向 import 本文件，无环）。
import { registerSidebarPanel } from './components/panels/register.ts'
import { PLUGIN_PACKAGE_NAME, registerSettingsCard } from './components/settings/register.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** dsh-cost-panel 字典命名空间（= profile 条目 id，见 `cordis.patch.yml`）。 */
    [NS]: CostPanelKey
  }
}

/** 需要的服务：- `locale`：字典注册 + 两个槽 label 的 thunk（余额面板与设置卡共用）；- `slots`：槽注册（`sidebar.footer.action` / 宿主按包配置槽 `plugins.bundle.config`）；两个 register 帮助函数接收同一 ctx，运行时经代理访问该服务；- `configForms`：设置卡注册器按 `get(NS)` 取 settings scope（dsh ≥ 0.1.7 的取值入口；NS = profile 条目 id；host 侧只导出 `Config` schema，设置表单由官方 `dsh-settings` 自动派生，无「注册」这一步）。 */
export const inject = ['locale', 'slots', 'configForms']

/** 空 disposer：`registerPluginLocale` 不是 disposer 形态（平台按 fiber 回收）。 */
const NOOP = (): void => {}

/** `pluginNavigation` 服务结构面（DSH 的跨插件导航口）：本包不在 devDependencies 带它（browser 纯度门只允 type-only），故按结构面读——服务缺席时导航退化为「点了不动」而不抛错。 */
interface PluginNavigationLike {
  /** 打开某个 bundle 的设置面（`packageName` = npm 包名）。 */
  openBundle(packageName: string): void
}

/** 读一个可选 cordis 服务（服务名不属于本包的类型面，故按结构面取）。 */
function optionalService<T>(ctx: Context, name: string): T | undefined {
  return ctx.get(name) as T | undefined
}

/** 「前往设置」/「打开设置」的落点：导航到本插件的设置面（纯导航，不改任何实例配置）。 */
function openSettingsSurface(ctx: Context): void {
  optionalService<PluginNavigationLike>(ctx, 'pluginNavigation')?.openBundle(PLUGIN_PACKAGE_NAME)
}

/** apply：client 侧装配入口 —— locale 字典注册 + store 单例生命周期。 */
export function apply(ctx: Context): void {
  // 1) 字典注册（ctx.effect 保证 fiber 卸载回收；照抄蓝本模式）。`registerPluginLocale` 把 shared 通用层（壳 chrome 5 键）垫在底下、本包字典覆盖它，故本包字典不再持有 `settings.updated` / `settings.loading` 一类 chrome 键。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, 'dsh-cost-panel: dictionaries')

  // 2) store 单例生命周期：apply 装配 + start 轮询；dispose 归还 disposer（stop + 卸载单例）。
  ctx.effect(() => {
    const store = createCostPanelStore(getApi())
    setCostPanelStore(store)
    store.start()
    return (): void => {
      store.stop()
      setCostPanelStore(undefined)
    }
  }, 'dsh-cost-panel: store')

  // 3) 接线：UI 槽注册（deps 由本模块的单例读取器提供；只有余额面板与设置卡两槽）。
  // 余额面板的注册助手返回 void —— 注册随本 fiber 的 `slots` 服务生命周期回收
  // （蓝本 session-notification / open-in-editor 同款，不额外包 effect）。
  // 生产通路：实例集合与逐实例额度读数都来自 store 快照（单一数据源）。
  // `quotaOf` 自 9.1 起**接线**：host 的取数缓存键已由 provider 改成实例，读数随实例投影
  // `quotaOf` 直接取该实例自己那一条（host 取数缓存键已由 provider 改成实例），三面共用 `packages/dsh-cost-panel/src/client/behaviors/instance-quota.ts` 的投影；取不到即 `undefined`（按无数据态渲染，不是 0）。
  // `t` 在调用点现绑，语言切换即时生效；`openSettings` 与空态「前往设置」共用同一落点。
  registerSidebarPanel(ctx, {
    getStore,
    quotaOf: (instanceId) =>
      instanceReadingOf((key) => ctx.locale.bind(NS)(key), getStore()?.getState().instances ?? [], instanceId),
    openSettings: () => {
      openSettingsSurface(ctx)
    },
  })

  // 设置卡的助手返回 disposer（缺 configForms 时仍注册，页面走不可用回退）→ 在 effect 内持有。
  const disposeSettingsCard = registerSettingsCard(ctx, { getApi })
  ctx.effect(() => disposeSettingsCard, 'dsh-cost-panel: settings card')
}
