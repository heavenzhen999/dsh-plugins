/**
 * 规则名称：R-CLIENT-SHARED-STYLES · 共享组件 chrome 自持于其同名 `.module.css`，消费包不得以 `:global()` 命中共享类名
 *
 * 条款：
 * 共享组件的视觉只能由共享组件自身的同名同目录 `.module.css` 承载；消费包不得用 `:global(.dsh-plugin-shared-*)` 复制或局部覆盖共享组件节点，调整视觉须使用组件显式输出的数据属性并通过本包局部类名限定作用域。
 *
 * 范围：`packages/* /src/** /*.module.css`
 *
 * @module scripts/check/r-client/r-client-shared-styles.mjs
 */

import { join } from 'node:path'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-CLIENT-SHARED-STYLES'

const SHARED_CHROME_COPY_MESSAGE =
  '消费包不得在自身 .module.css 里以 :global(.dsh-plugin-shared-*) 复制共享组件 chrome，共享组件视觉由其自身 .module.css 承载'

function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const hits = readText(join(REPO_ROOT, path)).split(':global(.dsh-plugin-shared-').length - 1
    if (hits > 0) addViolation(RULE_NAME, path, SHARED_CHROME_COPY_MESSAGE)
  }
}

export const name = RULE_NAME
export const check = { name, run }
