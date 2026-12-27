/**
 * 布尔单行配置卡工厂 `createBooleanOnlySettingsCard`。
 *
 * @module dsh-plugin-shared/client/components/settings/boolean-only-settings-card
 */

import { createElement, type ComponentType, type ReactElement } from 'react'
import type { ConfigFieldSpec } from './config-field-specs.ts'
import type { ConfigCardProps } from './plugin-config-page.tsx'
import { SettingsFieldRow, booleanOnlyFieldRowLabels } from './settings-field-row.tsx'

type BooleanFieldSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

/** 布尔单行卡工厂的入参。 */
export interface BooleanOnlySettingsCardOptions {
  fields: readonly ConfigFieldSpec[]
  /** 根元素的 `data-*` 定位属性名（值恒空串），由消费包保持既有卡面契约。 */
  rootAttribute: string
  /** 复位按钮文案的本包字典键（宿主词典「恢复默认」）。 */
  resetLabelKey: string
  invalidLabelKey: string
}

function isBooleanFieldSpec(spec: ConfigFieldSpec): spec is BooleanFieldSpec {
  return spec.kind === 'boolean' && spec.field !== undefined
}

/** 造一张「布尔单行」按包配置卡，组件吃共享卡面 `{ state, actions, t }`。 */
export function createBooleanOnlySettingsCard(options: BooleanOnlySettingsCardOptions): ComponentType<ConfigCardProps> {
  const rows = options.fields.filter(isBooleanFieldSpec)
  const rootProps: Record<string, string> = { [options.rootAttribute]: '' }

  function BooleanOnlySettingsCard({ state, actions, t }: ConfigCardProps): ReactElement {
    const labels = booleanOnlyFieldRowLabels(t(options.resetLabelKey), t(options.invalidLabelKey))
    const disabled = !state.writable || state.saving

    return createElement(
      'div',
      rootProps,
      ...rows.map((spec) => {
        const field = spec.field
        const draft = state.field(field)
        return createElement(SettingsFieldRow, {
          key: field,
          spec,
          value: state.value[field],
          text: draft.text,
          invalid: draft.invalid,
          disabled,
          labels,
          t,
          onEdit: (next: unknown) => {
            actions.edit(field, next === 'true')
          },
          onReset: () => {
            actions.reset(field)
          },
        })
      }),
    )
  }

  return BooleanOnlySettingsCard
}
