/**
 * 规则名称：R-REPO-PATH-DEPTH · 路径深度：自仓库根起不超过 7 段
 *
 * 条款：
 * 任一文件自仓库根起的路径段数（含文件名）不得超过 7；`host/` 与 `client/` 段计入层级，客户端组件路径按 `src/client/components/<目录>/<文件>` 计算，不得再加深路径。
 *
 * 范围：`** /*`
 *
 * @module scripts/check/r-repo/r-repo-path-depth.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'

const RULE_NAME = 'R-REPO-PATH-DEPTH'

const MAX_DEPTH = 7

function run() {
  for (const file of scopedFiles(RULE_NAME)) {
    const depth = file.split('/').length
    if (depth > MAX_DEPTH) {
      addViolation(RULE_NAME, file, `路径「${file}」自仓库根起 ${depth} 段，超过上限 ${MAX_DEPTH}`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
