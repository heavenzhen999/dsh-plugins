/**
 * dsh-open-in-editor 配置卡（宿主按包配置槽 `plugins.bundle.config`）：三个布尔字段行与已安装软件表格；
 * 表格草稿只 stage 标记字段，数组与其余字段由保存桥在保存时一起写入。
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
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { BuiltinEditorStatus } from '../../../shared/protocol.ts'
import type { EditorPreference } from '../../../shared/types/index.ts'
import { KEY } from '../../i18n/index.ts'
import { refreshInstalledEditors } from '../menu/editors-api.ts'
import type { EditorPreferencesDraftControl } from './editor-preferences-draft.ts'
import { EditorPreferencesTable, type EditorListStatus } from './editor-preferences-table.tsx'
import { EDITOR_PREFERENCES_DRAFT_FIELD, EDITOR_PREFERENCES_KEY, FIELDS } from './fields.ts'

type BooleanFieldSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

/** 卡面的字段行：只收布尔形态且带字段名的项，表格草稿的标记字段不在其中。 */
const CARD_FIELDS: readonly BooleanFieldSpec[] = FIELDS.filter(
  (spec): spec is BooleanFieldSpec => spec.kind === 'boolean' && spec.field !== undefined,
)

/** 标记字段 stage 的取值：该字段不渲染，只用来把宿主表单标记成「有草稿」。 */
const DRAFT_MARKER_VALUE = 1

/** 卡片自有 props：共享卡面 + 注册期注入的表格草稿控制。 */
export interface SettingsCardProps extends ConfigCardProps {
  readonly draftControl?: EditorPreferencesDraftControl
}

/** 已保存的偏好数组：缺省或形状不合法时按默认空数组处理（fail-open）。 */
function savedPreferencesOf(value: unknown): readonly EditorPreference[] {
  return Array.isArray(value) ? (value as readonly EditorPreference[]) : []
}

/** 两份偏好是否同序同显隐：相等即「草稿相对已保存值无变化」。 */
function samePreferences(left: readonly EditorPreference[], right: readonly EditorPreference[]): boolean {
  if (left.length !== right.length) return false
  return left.every((entry, index) => entry.id === right[index]?.id && entry.visible === right[index]?.visible)
}

/** 配置卡：三个布尔字段行 + 已安装软件表格，表格变更只进本地草稿。 */
export function SettingsCard({ state, actions, t, draftControl }: SettingsCardProps): JSX.Element {
  const editable = state.writable && !state.saving

  const labels = booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))

  const saved = useMemo(() => savedPreferencesOf(state.value[EDITOR_PREFERENCES_KEY]), [state.value])
  const [draft, setDraft] = useState<readonly EditorPreference[] | null>(null)
  const [installed, setInstalled] = useState<readonly BuiltinEditorStatus[]>([])
  const [listStatus, setListStatus] = useState<EditorListStatus>('loading')

  // 挂载即绕过缓存重新探测（重开设置卡要看最新的已安装列表）；卸载时中止本次探测，且中止不判成错误态。
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setListStatus('loading')
    void refreshInstalledEditors(controller.signal).then((result) => {
      if (!active) return
      if (result === null) {
        setListStatus('error')
        return
      }
      setInstalled(result)
      setListStatus('ready')
    })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const pending = useCallback(
    () => (draft === null || samePreferences(draft, saved) ? undefined : draft),
    [draft, saved],
  )

  // 卡片把待写入读取器交给保存桥：宿主保存时由 scope 包装层取走并与其余字段合并成一次写入。
  useEffect(() => {
    if (draftControl === undefined) return
    draftControl.setPending(pending)
    return () => {
      draftControl.setPending(null)
    }
  }, [draftControl, pending])

  const stage = (next: readonly EditorPreference[]): void => {
    setDraft(next)
    // 表格变更只 stage 标记字段：数组与其余字段由保存桥在保存时一起写入，保存前不写盘。
    actions.edit(EDITOR_PREFERENCES_DRAFT_FIELD, DRAFT_MARKER_VALUE)
  }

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
      <EditorPreferencesTable
        installed={installed}
        status={listStatus}
        value={draft ?? saved}
        disabled={!editable}
        t={t}
        onChange={stage}
        onReset={() => {
          // 恢复默认把偏好草稿置为空数组，同样只 stage 标记字段。
          stage([])
        }}
      />
    </>
  )
}
