/**
 * 共享 `SettingRow` 卡体一行组件（左 label / desc + 右 `status` + 右 `children`）。
 *
 * @module dsh-plugin-shared/client/components/base/setting-row
 */
import type { ReactNode } from 'react'
import type { JSX } from 'react'
import { SHELL_KEY, type ShellKey } from '../../i18n/shell-text.ts'
import css from './setting-row.module.css'

/** 一行写入反馈状态：`idle` 不渲染提示。 */
export type SettingRowStatus = 'idle' | 'saving' | 'saved' | 'error'

/** 一行写入后的行内反馈状态（= {@link SettingRowStatus} 的同形别名；卡面按字段记账时用它）。 */
export type FieldStatus = SettingRowStatus

/** 共享 `SettingRow` 的 props：`desc` / `onClick` + 首末行去线标记 + 行内写入反馈。 */
export interface SettingRowProps {
  label: string
  desc?: string
  onClick?: () => void
  first?: boolean
  /** 卡体末行（不画行线；避免与卡体下边线形成孤立线）。 */
  last?: boolean
  /** 行内写入反馈：`saved` =「已更新」，`error` =「更新失败」；`idle` / `saving` 不渲染文字（`saving` 期间保持静默，避免连点时文案闪烁）。 */
  status?: SettingRowStatus
  statusText?: string
  children: ReactNode
}

/** 左 label/desc、右控件（含行内写入提示）的通用行；视觉取自本组件的 `setting-row.module.css`。 */
export function SettingRow({
  label,
  desc,
  onClick,
  first,
  last,
  status = 'idle',
  statusText,
  children,
}: SettingRowProps): JSX.Element {
  const showStatus = statusText !== undefined && (status === 'saved' || status === 'error')
  return (
    <div
      className={css.row}
      data-first={first === true ? 'true' : undefined}
      data-last={last === true ? 'true' : undefined}
    >
      <div className={onClick === undefined ? css.rowText : `${css.rowText} ${css.rowTextClickable}`} onClick={onClick}>
        <span className={css.title}>{label}</span>
        {desc !== undefined && <span className={css.desc}>{desc}</span>}
      </div>
      {showStatus && (
        <span
          className={status === 'error' ? `${css.status} ${css.statusError}` : `${css.status} ${css.statusSaved}`}
          role={status === 'error' ? 'alert' : 'status'}
        >
          {statusText}
        </span>
      )}
      {children}
    </div>
  )
}

/** 行内写入状态 → 提示文案：`saved` →「已更新」、`error` →「更新失败」，其余不渲染。 */
export function rowStatusTextOf(t: (key: ShellKey) => string, status: FieldStatus): string | undefined {
  if (status === 'saved') return t(SHELL_KEY.updated)
  if (status === 'error') return t(SHELL_KEY.updateFailed)
  return undefined
}
