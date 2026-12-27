/**
 * 规则名称：R-REPO-PATH-NO-REPEAT · 相邻目录名不得重复
 *
 * 条款：
 * 同一路径中相邻的目录名不得相同（文件名不参与判定）。
 *
 * 范围：`** /*`
 *
 * @module scripts/check/r-repo/r-repo-path-no-repeat.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'

const RULE_NAME = 'R-REPO-PATH-NO-REPEAT'

function run() {
  for (const file of scopedFiles(RULE_NAME)) {
    const segments = file.split('/')
    for (let index = 1; index < segments.length - 1; index += 1) {
      const previous = segments[index - 1]
      if (previous === segments[index]) {
        addViolation(RULE_NAME, file, `路径「${file}」出现相邻重复目录「${previous}」`)
        break
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
