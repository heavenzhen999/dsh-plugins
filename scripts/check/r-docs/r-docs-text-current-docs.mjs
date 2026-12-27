/**
 * 规则名称：R-DOCS-TEXT-CURRENT-DOCS · 样式表与文档只描述当前形态：禁变更史与计划期坐标
 *
 * 条款：
 * 样式表、根与包 README 及 `docs/limits/**` 只描述当前形态，不得出现变更史叙述或计划期坐标。
 *
 * 范围：`README*.md`、`packages/* /README*.md`、`packages/** /*.css`、`docs/limits/** /*.md`
 *
 * @module scripts/check/r-docs/r-docs-text-current-docs.mjs
 */

import { join } from 'node:path'
import { hasNonCurrentText } from '../../base/core/text.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-DOCS-TEXT-CURRENT-DOCS'

function run() {
  for (const file of scopedFiles(RULE_NAME)) {
    const lines = readText(join(REPO_ROOT, file)).split('\n')
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]
      if (!hasNonCurrentText(line)) continue
      addViolation(RULE_NAME, file, `非当前形态文本：${line.trim().slice(0, 60)}`, index + 1)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
