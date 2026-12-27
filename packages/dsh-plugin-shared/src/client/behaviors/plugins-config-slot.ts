/**
 * 按包配置槽注册器：一次调用完成「取配置命名空间 → 造表单模型 → 包装卡组件 → 注入整包配置槽」。
 *
 * @module dsh-plugin-shared/client/behaviors/plugins-config-slot
 */

import { createElement, type ComponentType, type ReactNode } from 'react'
import { SettingsFormModel, type SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { PLUGINS_BUNDLE_CONFIG_SLOT } from '../contracts/slot-names.ts'
import { hostFieldSpecsOf, type ConfigFieldSpec } from '../components/settings/config-field-specs.ts'
import {
  configPageModelOf,
  PluginConfigPage,
  projectConfigScope,
  type BundleConfigPageProps,
  type ConfigCardProps,
  type ConfigPageModel,
  type PluginConfigPageProps,
  type SavePreparer,
} from '../components/settings/plugin-config-page.tsx'

/** 包装组件与注册器共用的卡面类型都在 `settings/plugin-config-page.tsx`（单一真源），此处只转出。 */
export type {
  BundleConfigPageProps,
  ConfigCardActions,
  ConfigCardProps,
  ConfigCardState,
  PluginConfigPageProps,
} from '../components/settings/plugin-config-page.tsx'

/** 字段规格面在 `settings/config-field-specs.ts`（单一出处），此处只为既有导入路径转出。 */
export type { ConfigFieldBase, ConfigFieldKind, ConfigFieldSpec } from '../components/settings/config-field-specs.ts'

/** 注册器需要的宿主服务结构面（本地声明，不 import 平台类型）。 */
export interface ConfigSlotContext {
  slots: {
    /** 等宿主声明槽后落地注册；返回注销函数。 */
    inject(name: string, register: () => unknown): () => void
    register(meta: Readonly<Record<string, unknown>>, component: unknown): unknown
  }
  configForms?: {
    get<T>(namespace: string): SettingsFormScope<T> | undefined
  }
  locale?: unknown
}

/** 注册点选项：包名、配置命名空间、字段规格表、卡组件与可选的保存前准备入口。 */
export interface BundleConfigPageOptions {
  packageName: string
  namespace: string
  fields: readonly ConfigFieldSpec[]
  card: ComponentType<ConfigCardProps>
  prepareSave?: SavePreparer
}

/** 已注册包名 → **外层注销函数**：同一 ctx 上同包只落一条（宿主 keyed 槽对重复 key 抛错）。 */
const registrations = new WeakMap<ConfigSlotContext, Map<string, () => void>>()

/** 把一张包配置卡接到宿主整包配置槽；并清掉去重键，之后再注册会重新构造模型并重新注入。 */
export function registerBundleConfigPage(ctx: ConfigSlotContext, options: BundleConfigPageOptions): () => void {
  const registry = registrations.get(ctx) ?? new Map<string, () => void>()
  registrations.set(ctx, registry)
  const existing = registry.get(options.packageName)
  if (existing !== undefined) return existing

  const raw = ctx.configForms?.get<Record<string, unknown>>(options.namespace)
  const scope = raw === undefined ? undefined : projectConfigScope(raw, options.fields)
  const model = scope === undefined ? undefined : new SettingsFormModel(scope, hostFieldSpecsOf(options.fields))
  const config =
    model === undefined || scope === undefined ? undefined : configPageModelOf(model, scope, options.fields)
  const page = makePageComponent(options.fields, options.card, config, options.prepareSave)
  const disposeInjection = ctx.slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT, () =>
    ctx.slots.register(
      {
        name: PLUGINS_BUNDLE_CONFIG_SLOT,
        key: options.packageName,
        // 注册项的命名空间同时是配置取数位与字典 NS：宿主据此给组件合成 `t`。
        locale: options.namespace,
      },
      page,
    ),
  )
  const unregister = (): void => {
    registry.delete(options.packageName)
    model?.dispose()
    disposeInjection()
  }
  registry.set(options.packageName, unregister)
  return unregister
}

function makePageComponent(
  fields: readonly ConfigFieldSpec[],
  card: ComponentType<ConfigCardProps>,
  config: ConfigPageModel | undefined,
  prepareSave: SavePreparer | undefined,
): ComponentType<BundleConfigPageProps> {
  const pageProps: PluginConfigPageProps = {
    fields,
    card,
    ...(config === undefined ? {} : { config }),
    ...(prepareSave === undefined ? {} : { prepareSave }),
  }
  function BundleConfigPage(injected: BundleConfigPageProps): ReactNode {
    return createElement(PluginConfigPage, { ...injected, ...pageProps })
  }
  return BundleConfigPage
}
