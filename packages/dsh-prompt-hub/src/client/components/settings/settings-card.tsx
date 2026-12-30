/**
 * dsh-prompt-hub — 包详情页的配置卡（三项字段：两开关 + 一方向下拉，均用共享字段行）。
 *
 * @module dsh-prompt-hub/client/components/settings/settings-card
 */
import type { JSX } from 'react'
import {
  booleanOnlyFieldRowLabels,
  SettingsFieldRow,
  type ConfigCardProps,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'

/** 渲染配置卡：遍历字段表，逐行渲染共享字段行并按字段形态转换编辑值。 */
export function SettingsCard({ state, actions, t }: ConfigCardProps): JSX.Element {
  const labels = booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))
  const disabled = !state.writable || state.saving

  return (
    <div data-prompt-hub-settings-card="">
      {FIELDS.map((spec) => {
        const field = spec.field
        if (field === undefined) return null
        const draft = state.field(field)
        return (
          <SettingsFieldRow
            key={field}
            spec={spec}
            value={state.value[field]}
            text={draft.text}
            invalid={draft.invalid}
            disabled={disabled}
            labels={labels}
            t={t}
            onEdit={(next: unknown) => {
              actions.edit(field, spec.kind === 'boolean' ? next === 'true' : String(next))
            }}
            onReset={() => {
              actions.reset(field)
            }}
          />
        )
      })}
    </div>
  )
}
