/**
 * 规则名称：R-CLIENT-STYLES-NO-IMPORTANT · 禁 `!important`
 *
 * 条款：
 * `.module.css` 中禁止以 `!important` 提升优先级（任何属性声明后）。
 *
 * 范围：`packages/* /src/** /*.module.css`
 *
 * @module scripts/check/r-client/r-client-styles-no-important.mjs
 */

import { join } from 'node:path'
import { transform } from 'lightningcss'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-CLIENT-STYLES-NO-IMPORTANT'

const IMPORTANT_MESSAGE = '用 !important 提升优先级，改为更具体的选择器或调整声明顺序'

function hasImportantInAst(value) {
  if (value === null || typeof value !== 'object') return false
  if (Array.isArray(value.importantDeclarations) && value.importantDeclarations.length > 0) return true
  if (ArrayBuffer.isView(value)) return false
  for (const child of Object.values(value)) {
    if (hasImportantInAst(child)) return true
  }
  return false
}

/**
 * 核心判据：CSS 语法树里是否存在 `!important` 声明。
 *
 * @param {string} text - CSS 源码。
 * @param {string} filename - 用于解析报错的文件名。
 * @returns {boolean} 存在至少一个 `!important` 声明时为 true。
 */
function hasImportantDeclaration(text, filename) {
  let stylesheet
  transform({
    filename,
    code: Buffer.from(text),
    visitor: {
      StyleSheet(sheet) {
        stylesheet = sheet
      },
    },
  })
  return hasImportantInAst(stylesheet)
}

/**
 * 报文件、不带行号——同一文件内多处只产出一条。
 */
function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const text = readText(join(REPO_ROOT, path))
    let hasImportant
    try {
      hasImportant = hasImportantDeclaration(text, path)
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      addUnableToJudge(RULE_NAME, path, `判定无法执行：CSS 解析失败（${detail}）`)
      continue
    }
    if (hasImportant) addViolation(RULE_NAME, path, IMPORTANT_MESSAGE)
  }
}

export const name = RULE_NAME
export const check = { name, run }
