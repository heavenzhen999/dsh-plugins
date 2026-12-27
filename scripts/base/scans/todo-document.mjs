/**
 * todo 登记档的共用形态判定助手：文件名日期、状态头正则、围栏剥离。
 *
 * @module scripts/base/scans/todo-document
 */

import { posix } from 'node:path'

/** 文件名形态：`<YYYYMMDD>-<主题>.md`。 */
export const TODO_FILE_NAME = /^(\d{4})(\d{2})(\d{2})-[^/]+\.md$/

/** 首行状态标题形态。 */
export const TODO_TITLE = /^# (待决策|已裁决|已完成|已关闭)：(.*)$/u

/** 第三行状态行形态。 */
export const TODO_STATUS_LINE = /^> 状态：\*\*(待决策|已裁决|已完成|已关闭)\*\*（(\d{4}-\d{2}-\d{2})：(.+)）$/u

/** 第四行类型与落点行形态。 */
export const TODO_TYPE_LINE = /^> 类型：(议题|清单|承接) ｜ 落点：(.+)$/u

/** 条款编号形态（落点引用）。 */
export const TODO_CLAUSE_ID = /^R-[A-Z]+(?:-[A-Z0-9]+)+(?:[′'])?$/u

/** 议题骨架的固定前四节。 */
export const TODO_ISSUE_SECTIONS = ['前因', '现状', '需要考虑的点', '候选选项']

/**
 * 从登记档路径取文件名日期段；文件名不符合形态时返回 undefined。
 *
 * @param {string} path - 仓库根相对或任意路径。
 * @returns {string | undefined} `YYYY-MM-DD` 形态的日期段。
 */
export function todoFileNameDate(path) {
  const match = TODO_FILE_NAME.exec(posix.basename(path))
  return match === null ? undefined : `${match[1]}-${match[2]}-${match[3]}`
}

/**
 * 判断 `YYYY-MM-DD` 是否为合法日历日期。
 *
 * @param {string} text - 日期文本。
 * @returns {boolean} 合法时为 true。
 */
export function isLegalTodoDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(text)
  if (match === null) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
}

/**
 * 抹掉围栏代码块（``` 与 ~~~），返回参与判定的行。
 *
 * @param {string} text - 登记档原文。
 * @returns {string[]} 不围栏内的行。
 */
export function todoBodyLines(text) {
  const out = []
  let fence = null
  for (const line of text.split('\n')) {
    const trimmed = line.trimStart()
    if (fence === null) {
      const open = /^(```|~~~)/u.exec(trimmed)
      if (open !== null) {
        fence = open[1]
        continue
      }
      out.push(line)
      continue
    }
    if (trimmed.startsWith(fence)) fence = null
  }
  return out
}
