/**
 * 宿主按包配置槽 `plugins.bundle.config` 的设置卡注册点：槽 key 逐字等于包名。
 *
 * @module dsh-cost-panel/client/components/settings/register
 */
import { createElement, type ReactNode } from 'react'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  registerBundleConfigPage,
  type ConfigCardProps,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
// type-only：拉取 ui-settings 的 ctx.configForms + locale 的 ctx.locale / LocaleNamespaceMap（NS key 锁定）与 slots 类型合并基座；browser 纯度门禁止值 import（蓝本同款）。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：ui-slots 槽基座（`settings.plugin.item` 的类型座位仍由本包镜像提供）。
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type { ApiClient } from '../../behaviors/api.ts'
import type { RouteApiClient } from '../../behaviors/route-api.ts'
import { NS } from '../../i18n/index.ts'
import { FIELDS, INSTANCE_DRAFT_FIELD } from './fields.ts'
import { createInstanceDraftControl, type InstanceDraftControl } from './instance-draft.ts'
import { SettingsCard } from './settings-card.tsx'

/** 本插件在 profile 里的包名（= `cordis.patch.yml` 插入行的 `name`，也是插件设置面的寻址键）。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-cost-panel'

/** 注册所需 deps（由汇合点提供；组件/服务获取全部经工厂，便于替换替身）。 */
export interface SettingsCardDeps {
  /** 取 REST client（「刷新」按钮经 postRefresh 使用）。 */
  getApi(): ApiClient
  /** 可选：取额度路由 REST 面（缺省由卡内建真实 client）。 */
  getRoute?(): RouteApiClient
}

/** 实例草稿标记只驱动宿主表单模型；真实写面在保存时经包内卡片批量提交，标记 op 从写路径剥离。 */
function wrapScope(
  scope: SettingsFormScope<Record<string, unknown>>,
  draftControl: InstanceDraftControl,
): SettingsFormScope<Record<string, unknown>> {
  return {
    getSnapshot: () => scope.getSnapshot(),
    subscribe: (listener) => scope.subscribe(listener),
    mutate: async (ops, revision) => {
      const hasDraftMarker = ops.some((op) => op.path[0] === INSTANCE_DRAFT_FIELD)
      if (!hasDraftMarker) return scope.mutate(ops, revision)
      const rest = ops.filter((op) => op.path[0] !== INSTANCE_DRAFT_FIELD)
      const saved = await draftControl.save()
      if (!saved) return false
      if (rest.length === 0) return true
      return scope.mutate(rest, revision)
    },
  }
}

/** 注册设置卡到宿主按包配置槽 `plugins.bundle.config`。 */
export function registerSettingsCard(ctx: ConfigSlotContext, deps: SettingsCardDeps): () => void {
  const draftControl = createInstanceDraftControl()
  const route = deps.getRoute?.()
  const rawConfigForms = ctx.configForms

  const wrappedCtx: ConfigSlotContext = {
    slots: ctx.slots,
    ...(rawConfigForms === undefined
      ? {}
      : {
          configForms: {
            get<T>(namespace: string): SettingsFormScope<T> | undefined {
              const scope = rawConfigForms.get<Record<string, unknown>>(namespace)
              return scope === undefined
                ? undefined
                : (wrapScope(scope, draftControl) as unknown as SettingsFormScope<T>)
            },
          },
        }),
  }

  /** 卡的注入面适配层（**注册点适配，不改卡组件本体**）。 */
  function SettingsCardSeat(props: ConfigCardProps): ReactNode {
    return createElement(SettingsCard, {
      ...props,
      api: deps.getApi(),
      draftControl,
      ...(route === undefined ? {} : { route }),
    })
  }

  return registerBundleConfigPage(wrappedCtx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: SettingsCardSeat,
  })
}
