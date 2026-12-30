/**
 * 静音时段行编辑器：草稿文本与时段行列表互转；非法行与待填行都不进草稿，整段超长时整段提示且不写入。
 *
 * @module dsh-session-notification/client/components/settings/quiet-hours-editor
 */
import type { JSX } from 'react'
import { useEffect, useRef, useState } from 'react'
import { parseQuietHours, serializeQuietHours, type QuietRange } from '../../../shared/quiet-hours.ts'
import { KEY, type NotificationsKey } from '../../i18n/index.ts'
import css from './quiet-hours-editor.module.css'

/** 一行被拒的原因：格式不符，或起止相同。 */
type RowError = 'format' | 'equal'

/** 编辑器里的一组时段：起止保留用户输入原文，校验与序列化时才去首尾空白。 */
interface EditorRow {
  readonly start: string
  readonly end: string
}

/** 非法原因 → 行内文案键。 */
const ERROR_KEYS: Readonly<Record<RowError, NotificationsKey>> = {
  format: KEY.quietHoursFormat,
  equal: KEY.quietHoursEqual,
}

/** 两侧去空白后都为空的行：待填行，不提示也不序列化（序列化会写成 `-`）。 */
function isBlankRow(row: EditorRow): boolean {
  return row.start.trim() === '' && row.end.trim() === ''
}

/** 单行校验：待填行不提示；其余交给共享解析器判定，非法时用它给出的原因（不另立格式规则）。 */
function errorOf(row: EditorRow): RowError | null {
  if (isBlankRow(row)) return null
  const parsed = parseQuietHours(`${row.start.trim()}-${row.end.trim()}`)
  if (parsed.ranges.length === 1) return null
  return parsed.invalid[0]?.reason === 'equal' ? 'equal' : 'format'
}

/** 一行原文 → 时段行：按第一个连字符拆两侧；拆不出结束侧的整段留在开始侧，保住原文便于改正或删除。 */
function rowOfLine(line: string): EditorRow {
  const split = line.indexOf('-')
  return split === -1 ? { start: line, end: '' } : { start: line.slice(0, split), end: line.slice(split + 1) }
}

/** 草稿文本 → 行列表：超长整段拒绝（不逐行匹配）；其余逐行成行，已持久化的非法行必须可改可删、不能静默丢弃。 */
function rowsOf(text: string): { readonly rows: readonly EditorRow[]; readonly overLength: boolean } {
  const parsed = parseQuietHours(text)
  if (parsed.overLength) return { rows: [], overLength: true }
  // 空行忽略、其余逐行成行（与共享解析器同一口径，但保留行序与非法行）。
  const rows = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map(rowOfLine)
  return { rows, overLength: false }
}

/** 能进入草稿的行：待填行与非法行都不写入，只有合法时段按原顺序序列化。 */
function savableRangesOf(rows: readonly EditorRow[]): readonly QuietRange[] {
  return rows
    .filter((row) => !isBlankRow(row) && errorOf(row) === null)
    .map((row) => ({ start: row.start.trim(), end: row.end.trim() }))
}

/** 编辑器的入参面：草稿文本、只读态、草稿写入回执、输入框 id 前缀与取词函数（组件不写面向用户的字面量）。 */
export interface QuietHoursEditorProps {
  readonly text: string
  readonly disabled: boolean
  readonly idPrefix: string
  onChange(text: string): void
  readonly t: (key: NotificationsKey) => string
}

/** 多组静音时段的行编辑器：每行「开始 – 结束 + 删除」，行内错误 `role="status"`；只把合法行序列化回草稿。 */
export function QuietHoursEditor({ text, disabled, idPrefix, onChange, t }: QuietHoursEditorProps): JSX.Element {
  const initial = rowsOf(text)
  const [rows, setRows] = useState<readonly EditorRow[]>(initial.rows)
  const [overLength, setOverLength] = useState(initial.overLength)
  // 草稿被外部改写（复位 / 清空 / 快照刷新）时按新文本重建行；编辑器自己提交的文本不回灌，
  // 否则正在输入的非法行会被「只含合法行」的草稿当场清掉（已持久化的非法行也会消失）。
  const lastText = useRef(text)

  useEffect(() => {
    if (lastText.current === text) return
    lastText.current = text
    const next = rowsOf(text)
    setRows(next.rows)
    setOverLength(next.overLength)
  }, [text])

  /** 提交一次编辑：只序列化合法行；结果整段超长时只报整段错误、不写入草稿（该次改动不保存）。 */
  const commit = (next: readonly EditorRow[]): void => {
    setRows(next)
    const serialized = serializeQuietHours(savableRangesOf(next))
    if (parseQuietHours(serialized).overLength) {
      setOverLength(true)
      return
    }
    setOverLength(false)
    if (serialized === text) return
    lastText.current = serialized
    onChange(serialized)
  }

  const editRow = (index: number, part: 'start' | 'end', value: string): void => {
    commit(rows.map((row, current) => (current === index ? { ...row, [part]: value } : row)))
  }

  const removeRow = (index: number): void => {
    commit(rows.filter((_, current) => current !== index))
  }

  const controlIdOf = (index: number, part: 'start' | 'end'): string => `${idPrefix}-${part}-${index}`

  return (
    <div className={css['editor']}>
      {/* 字段标签关联第一行的开始输入（无行时不给 for，避免指空）。 */}
      <label
        data-settings-field-label=""
        className={css['label']}
        htmlFor={rows.length > 0 ? controlIdOf(0, 'start') : undefined}
      >
        {t(KEY.quietHours)}
      </label>
      {rows.length > 0 && (
        <ul className={css['list']}>
          {rows.map((row, index) => {
            const error = errorOf(row)
            return (
              <li key={index} className={css['item']} data-quiet-hours-row="">
                <input
                  id={controlIdOf(index, 'start')}
                  className={css['time']}
                  type="text"
                  aria-label={[t(KEY.quietHoursStart), index + 1].join(' ')}
                  placeholder={t(KEY.quietHoursTimeFormat)}
                  value={row.start}
                  disabled={disabled}
                  onChange={(event) => {
                    editRow(index, 'start', event.target.value)
                  }}
                />
                <span aria-hidden="true" className={css['separator']}>
                  –
                </span>
                <input
                  id={controlIdOf(index, 'end')}
                  className={css['time']}
                  type="text"
                  aria-label={[t(KEY.quietHoursEnd), index + 1].join(' ')}
                  placeholder={t(KEY.quietHoursTimeFormat)}
                  value={row.end}
                  disabled={disabled}
                  onChange={(event) => {
                    editRow(index, 'end', event.target.value)
                  }}
                />
                <button
                  type="button"
                  className={css['remove']}
                  disabled={disabled}
                  onClick={() => {
                    removeRow(index)
                  }}
                >
                  {t(KEY.quietHoursRemove)}
                </button>
                {error !== null && (
                  <p role="status" className={css['error']}>
                    {t(ERROR_KEYS[error])}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {overLength && (
        <p role="status" className={css['error']}>
          {t(KEY.quietHoursTooLong)}
        </p>
      )}
      <button
        type="button"
        className={css['add']}
        disabled={disabled}
        onClick={() => {
          commit([...rows, { start: '', end: '' }])
        }}
      >
        {t(KEY.quietHoursAdd)}
      </button>
    </div>
  )
}
