/**
 * dsh-open-in-editor — 宿主按包配置槽 `plugins.bundle.config` 的设置卡注册点。
 *
 * @module dsh-open-in-editor/client/components/settings/register
 */
import {
  registerBundleConfigPage,
  type ConfigCardProps,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { createElement, type ComponentType, type ReactElement } from 'react'
import { NS } from '../../i18n/index.ts'
import { createEditorPreferencesDraftControl, type EditorPreferencesDraftControl } from './editor-preferences-draft.ts'
import { EDITOR_PREFERENCES_DRAFT_FIELD, EDITOR_PREFERENCES_KEY, FIELDS } from './fields.ts'
import { SettingsCard } from './settings-card.tsx'

/** 本插件在 profile 里的包名（= `cordis.patch.yml` 插入行的 `name`）。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-open-in-editor'

/**
 * 设置 scope 包装（`SettingsScopeBridge`）：把卡片 stage 的草稿标记 op 换成一次性的
 * `editorPreferences` 数组写入，并与其余字段 op 合并为**同一次** `mutate`（同一 revision）。
 *
 * 标记 op 只表达「表格有草稿」，从不进入宿主写入；无草稿变更时不追加数组 op，
 * 底层一次调用要么全部接受、要么全部拒绝，失败由调用方原样得到 `false`。
 */
export function wrapSettingsScope<T>(
  scope: SettingsFormScope<T>,
  draftControl: EditorPreferencesDraftControl,
): SettingsFormScope<T> {
  return {
    getSnapshot: () => scope.getSnapshot(),
    subscribe: (listener) => scope.subscribe(listener),
    mutate: async (ops, revision) => {
      const hasMarker = ops.some((op) => op.path[0] === EDITOR_PREFERENCES_DRAFT_FIELD)
      if (!hasMarker) return scope.mutate(ops, revision)

      const rest = ops.filter((op) => op.path[0] !== EDITOR_PREFERENCES_DRAFT_FIELD)
      const pending = draftControl.pending()
      if (pending === undefined) {
        return rest.length === 0 ? true : scope.mutate(rest, revision)
      }
      return scope.mutate([...rest, { op: 'set', path: [EDITOR_PREFERENCES_KEY], value: pending }], revision)
    },
  }
}

/** 把注册期创建的草稿控制绑进卡片：注册形状仍是共享卡面 `ConfigCardProps`，卡片额外拿到同一个草稿控制。 */
export function bindSettingsCard(draftControl: EditorPreferencesDraftControl): ComponentType<ConfigCardProps> {
  return function BoundSettingsCard(props: ConfigCardProps): ReactElement {
    return createElement(SettingsCard, { ...props, draftControl })
  }
}

/** 把配置字段卡注册到宿主按包配置槽 `plugins.bundle.config`，并包装设置 scope 承接表格草稿。 */
export function registerSettingsCard(ctx: ConfigSlotContext): () => void {
  const draftControl = createEditorPreferencesDraftControl()
  const rawConfigForms = ctx.configForms

  const wrappedCtx: ConfigSlotContext = {
    slots: ctx.slots,
    ...(rawConfigForms === undefined
      ? {}
      : {
          configForms: {
            get<S>(namespace: string): SettingsFormScope<S> | undefined {
              const scope = rawConfigForms.get<Record<string, unknown>>(namespace)
              return scope === undefined
                ? undefined
                : (wrapSettingsScope(scope, draftControl) as unknown as SettingsFormScope<S>)
            },
          },
        }),
  }

  return registerBundleConfigPage(wrappedCtx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: bindSettingsCard(draftControl),
  })
}
