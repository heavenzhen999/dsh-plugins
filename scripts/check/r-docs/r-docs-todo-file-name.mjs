/**
 * 规则名称：R-DOCS-TODO-FILE-NAME · TODO 登记档文件名与立档日期
 *
 * 条款：
 * `docs/todo/` 下的登记档文件名遵守以下规则：
 *
 * - 文件名为 `<YYYYMMDD>-<主题>.md`。
 * - 日期段为该档立档日且是合法日历日期。
 *
 * 范围：`docs/todo/*.md`
 *
 * @module scripts/check/r-docs/r-docs-todo-file-name.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { isLegalTodoDate, todoFileNameDate } from '../../base/scans/todo-document.mjs'

const RULE_NAME = 'R-DOCS-TODO-FILE-NAME'

function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const date = todoFileNameDate(path)
    if (date === undefined) {
      addViolation(RULE_NAME, path, '文件名不是「<YYYYMMDD>-<主题>.md」形态')
      continue
    }
    if (!isLegalTodoDate(date)) {
      addViolation(RULE_NAME, path, `文件名日期不合法：${date.replaceAll('-', '')}`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
