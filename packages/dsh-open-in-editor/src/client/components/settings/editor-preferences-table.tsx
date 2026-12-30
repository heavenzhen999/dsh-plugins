/**
 * dsh-open-in-editor — 已安装软件表格：只列本机已安装软件的逐行显示开关与上下移动，
 * 以及块级恢复默认；状态由调用方传入，变更只经回调交给设置卡草稿。
 *
 * @module dsh-open-in-editor/client/components/settings/editor-preferences-table
 */
import type { JSX } from 'react'
import { SettingsResetButton, type ConfigPageTranslate } from '@heavenzhen999/dsh-plugin-shared/client'
import { Button, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import { resolveEditorPreferences } from '../../../shared/editor-preferences.ts'
import type { BuiltinEditorStatus, EditorId } from '../../../shared/protocol.ts'
import type { EditorPreference } from '../../../shared/types/index.ts'
import { KEY } from '../../i18n/index.ts'
import { appLabelKeyOf } from '../menu/app-labels.ts'
import css from './editor-preferences-table.module.css'

/** 已安装软件列表的探测状态：加载中 / 可用 / 探测失败。 */
export type EditorListStatus = 'loading' | 'ready' | 'error'

/** 表格 props：探测结果、状态、当前偏好与只读旗标；两个回调分别承接行变更与整块复位。 */
export interface EditorPreferencesTableProps {
  /** 本机已安装条目（只含已安装项）。 */
  readonly installed: readonly BuiltinEditorStatus[]
  readonly status: EditorListStatus
  /** 当前生效偏好（已保存值或卡面草稿，由调用方决定）。 */
  readonly value: readonly EditorPreference[]
  /** 整页只读：行开关、行操作与恢复默认一并禁用。 */
  readonly disabled: boolean
  readonly t: ConfigPageTranslate
  /** 行开关与上下移动产出新的完整偏好数组（顺序即表格顺序）。 */
  readonly onChange: (next: readonly EditorPreference[]) => void
  /** 块级恢复默认。 */
  readonly onReset: () => void
}

/** 表格行：名册 id 与当前显示值。 */
type TableRow = { readonly id: EditorId; readonly visible: boolean }

/** 非 ready 状态或无行时的单行状态文案键；正常有行时返回 `null`。 */
function emptyStateTextOf(status: EditorListStatus, empty: boolean, t: ConfigPageTranslate): string | null {
  if (status === 'loading') return t(KEY.editorPreferencesLoading)
  if (status === 'error') return t(KEY.editorPreferencesError)
  return empty ? t(KEY.editorPreferencesEmpty) : null
}

/** 已安装软件表格：一行一个已安装软件，行内显示开关 + 上移/下移，块头带恢复默认。 */
export function EditorPreferencesTable(props: EditorPreferencesTableProps): JSX.Element {
  const { installed, status, value, disabled, t, onChange, onReset } = props
  const rows: readonly TableRow[] = resolveEditorPreferences(
    installed.map((entry) => entry.id),
    value,
  )
  const stateText = emptyStateTextOf(status, rows.length === 0, t)
  const resetDisabled = disabled || status !== 'ready' || value.length === 0

  const nameOf = (id: string): string => {
    const labelKey = appLabelKeyOf(id)
    return labelKey === null ? id : t(labelKey)
  }

  const emit = (next: readonly TableRow[]): void => {
    onChange(next)
  }

  const toggle = (index: number): void => {
    emit(rows.map((row, current) => ({ id: row.id, visible: current === index ? !row.visible : row.visible })))
  }

  const move = (index: number, offset: 1 | -1): void => {
    const target = index + offset
    if (target < 0 || target >= rows.length) return
    const next = rows.map((row) => ({ id: row.id, visible: row.visible }))
    const moving = next[index]
    const swapped = next[target]
    if (moving === undefined || swapped === undefined) return
    next[index] = swapped
    next[target] = moving
    emit(next)
  }

  return (
    <div className={css.block}>
      <div className={css.head}>
        <div className={css.title}>{t(KEY.editorPreferencesLabel)}</div>
        <SettingsResetButton label={t(KEY.settingsResetDefault)} disabled={resetDisabled} onClick={onReset} />
      </div>
      <p className={css.hint}>{disabled ? t(KEY.editorPreferencesReadOnly) : t(KEY.editorPreferencesDescription)}</p>
      <table className={css.table}>
        <thead>
          <tr>
            <th scope="col">{t(KEY.editorPreferencesColumnApp)}</th>
            <th scope="col">{t(KEY.editorPreferencesColumnVisible)}</th>
            <th scope="col" className={css.actions}>
              {t(KEY.editorPreferencesColumnOrder)}
            </th>
          </tr>
        </thead>
        <tbody>
          {stateText === null ? (
            rows.map((row, index) => (
              <tr key={row.id}>
                <td>{nameOf(row.id)}</td>
                <td>
                  <Switch
                    checked={row.visible}
                    onChange={() => {
                      toggle(index)
                    }}
                    label={t(KEY.editorPreferencesShowApp, { app: nameOf(row.id) })}
                    disabled={disabled}
                  />
                </td>
                <td className={css.actions}>
                  <span className={css.moveButtons}>
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      disabled={disabled || index === 0}
                      onClick={() => {
                        move(index, -1)
                      }}
                    >
                      {t(KEY.editorPreferencesMoveUp)}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      disabled={disabled || index === rows.length - 1}
                      onClick={() => {
                        move(index, 1)
                      }}
                    >
                      {t(KEY.editorPreferencesMoveDown)}
                    </Button>
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3} className={css.stateText}>
                {stateText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
