/**
 * dsh-open-in-editor 配置卡（宿主按包配置槽 `plugins.bundle.config`）。
 *
 * @module dsh-open-in-editor/client/components/settings/settings-card
 */
import type { JSX } from 'react'
import {
  SettingsFieldRow,
  booleanOnlyFieldRowLabels,
  type ConfigCardProps,
  type ConfigFieldSpec,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'

type BooleanFieldSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

/** 两项字段（键序即屏序）：只收布尔形态且带字段名的项，故长度恒为 2。 */
const CARD_FIELDS: readonly BooleanFieldSpec[] = FIELDS.filter(
  (spec): spec is BooleanFieldSpec => spec.kind === 'boolean' && spec.field !== undefined,
)

/** 配置卡：两个布尔字段行（会话菜单打开方式 / 工作区菜单打开行）。 */
export function SettingsCard({ state, actions, t }: ConfigCardProps): JSX.Element {
  const editable = state.writable && !state.saving

  const labels = booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))

  return (
    <>
      {CARD_FIELDS.map((spec) => {
        const field = state.field(spec.field)
        return (
          <SettingsFieldRow
            key={spec.field}
            spec={spec}
            value={state.value[spec.field]}
            text={field.text}
            invalid={field.invalid}
            disabled={!editable}
            labels={labels}
            t={t}
            onEdit={(next) => {
              // 字段行的布尔形态交回 `'true' | 'false'`，配置面要布尔值。
              actions.edit(spec.field, next === 'true')
            }}
            onReset={() => {
              // 复位只改该字段的宿主草稿，不写盘。
              actions.reset(spec.field)
            }}
          />
        )
      })}
    </>
  )
}
