/**
 * 卡的「宿主草稿面」替身（用例夹具）：`field()` 随编辑更新、`state.value` 恒是已保存取值——与宿主 `SettingsFormModel.field` 同语义，只镜像这一点（不实现保存、越界与凭据）。
 *
 * @module dsh-open-design-mcp/tests/stubs/draft-harness
 */
import { createElement, useState } from 'react'
import type { JSX } from 'react'
import type { ConfigCardActions, ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import { SettingsCard } from '../../src/client/components/settings/settings-card.tsx'
import { ENABLED_FIELD, RAW_CONFIG_FIELD } from '../../src/client/components/settings/fields.ts'
import type { Translate } from '../../src/client/components/settings/card-model.ts'
import type { SaveGate } from '../../src/client/components/settings/save-gate.ts'

/** 复位后各字段的草稿文本（= 宿主模型按默认值格式化出来的文本）。 */
export const DEFAULT_TEXTS: Readonly<Record<string, string>> = {
  [RAW_CONFIG_FIELD.field]: '',
  [ENABLED_FIELD.field]: 'false',
}

function textOf(value: unknown): string {
  if (value === true) return 'true'
  if (value === false) return 'false'
  return String(value)
}

/** 夹具 props：已保存取值、初始草稿文本、整页状态覆写、文案与写回通道、动作替身。 */
export interface CardHarnessProps {
  value: Record<string, unknown>
  texts?: Readonly<Record<string, string>>
  stateOverrides?: Partial<ConfigCardState>
  t: Translate
  actions?: Partial<ConfigCardActions>
  pluginRowEnabled?: boolean
  saveGate?: SaveGate
}

/** 卡的夹具：`field()` 随编辑更新、`state.value` 保持已保存取值。 */
export function CardHarness({
  value,
  texts,
  stateOverrides,
  t,
  actions,
  pluginRowEnabled,
  saveGate,
}: CardHarnessProps): JSX.Element {
  const [drafts, setDrafts] = useState<Record<string, string>>({
    [RAW_CONFIG_FIELD.field]: textOf(value[RAW_CONFIG_FIELD.field] ?? DEFAULT_TEXTS[RAW_CONFIG_FIELD.field]),
    [ENABLED_FIELD.field]: textOf(value[ENABLED_FIELD.field] ?? DEFAULT_TEXTS[ENABLED_FIELD.field]),
    ...texts,
  })

  const state: ConfigCardState = {
    status: 'ready',
    value,
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field: string) => ({ text: drafts[field] ?? '', overridden: false, invalid: false }),
    ...stateOverrides,
  }

  const draftActions: ConfigCardActions = {
    edit: (field, next) => {
      actions?.edit?.(field, next)
      setDrafts((previous) => ({ ...previous, [field]: textOf(next) }))
    },
    reset: (field) => {
      actions?.reset?.(field)
      setDrafts((previous) => ({ ...previous, [field]: DEFAULT_TEXTS[field] ?? '' }))
    },
    save: () => {
      actions?.save?.()
    },
  }

  return createElement(SettingsCard, {
    state,
    actions: draftActions,
    t,
    ...(pluginRowEnabled === undefined ? {} : { pluginRowEnabled }),
    ...(saveGate === undefined ? {} : { saveGate }),
  })
}
