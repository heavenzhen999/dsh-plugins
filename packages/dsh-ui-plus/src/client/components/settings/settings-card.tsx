/**
 * dsh-ui-plus — 单字段配置卡（宿主按包配置槽 `plugins.bundle.config`，草稿 + 单一保存）。
 *
 * @module dsh-ui-plus/client/components/settings/settings-card
 */
import { useEffect } from 'react'
import type { JSX } from 'react'
import {
  SettingsFieldRow,
  booleanOnlyFieldRowLabels,
  type ConfigCardProps,
  type ConfigCardState,
  type ConfigFieldSpec,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { KEY } from '../../i18n/index.ts'
import { setUiPlusStylesEnabled } from '../../behaviors/styles.ts'
import { FIELDS } from './fields.ts'

/** 布尔行列：字段表恰一项启用，过滤只保序、不重排。 */
type BooleanRowSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

/** 本卡渲染的行（单字段表里唯一一项）。 */
const ROWS: readonly BooleanRowSpec[] = FIELDS.filter(
  (spec): spec is BooleanRowSpec => spec.kind === 'boolean' && spec.field !== undefined,
)

/** 启用字段名：假态说明键只归它。 */
const ENABLED_FIELD = 'enabled'

function draftSpecOf(spec: BooleanRowSpec, draft: string): BooleanRowSpec {
  if (spec.field !== ENABLED_FIELD || draft !== 'false') return spec
  return { ...spec, hintKey: KEY.enabledOffHint }
}

/** 已保存的启用取值：缺键时回落到 `CONFIG_DEFAULTS`（默认值不在本卡写第二份字面量）。 */
function savedEnabledOf(value: ConfigCardState['value']): boolean {
  const saved = value[ENABLED_FIELD]
  return typeof saved === 'boolean' ? saved : CONFIG_DEFAULTS.enabled
}

/** 渲染单字段配置卡。 */
export function SettingsCard(props: ConfigCardProps): JSX.Element {
  const { state, actions, t } = props
  // 行内文案只用到「恢复默认」与「取值不合法」两键，凭据四项由共享工厂给空串。
  const labels = booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))
  const disabled = !state.writable || state.saving
  // 样式只跟已保存取值走：写入被接受后快照推新，本 effect 随之纠偏（幂等）。
  const enabled = savedEnabledOf(state.value)
  useEffect(() => {
    setUiPlusStylesEnabled(enabled)
  }, [enabled])

  return (
    <div data-ui-plus-settings-card="">
      {ROWS.map((spec) => {
        const field = spec.field
        const draft = state.field(field)
        return (
          <SettingsFieldRow
            key={field}
            spec={draftSpecOf(spec, draft.text)}
            value={state.value[field]}
            text={draft.text}
            invalid={draft.invalid}
            disabled={disabled}
            labels={labels}
            t={t}
            onEdit={(next) => {
              actions.edit(field, next === 'true')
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
