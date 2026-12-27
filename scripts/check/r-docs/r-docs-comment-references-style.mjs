/**
 * 规则名称：R-DOCS-COMMENT-REFERENCES-STYLE · 样式表注释引用仓内路径的契约
 *
 * 条款：
 * 样式表注释引用仓内路径的契约：
 *
 * - 注释引用了机器绝对路径：…
 * - UP 引用须写宿主仓根全路径，出现裸名 …
 * - 注释里的仓内路径须基于仓根写全路径：…
 * - 注释里的仓内路径须基于仓根写全路径：… → packages/…
 * - 注释里的仓内路径须基于仓根写全路径：… → …
 * - 注释引用了不存在的路径：…
 *
 * 范围：`packages/* /src/** /*.{css,scss}`
 *
 * @module scripts/check/r-docs/r-docs-comment-references-style.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { join } from 'node:path'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import {
  findCommentReferenceFormatFacts,
  findCommentReferenceContentFacts,
} from '../../base/core/comment-references.mjs'

function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const text = readText(join(REPO_ROOT, path))
    for (const item of findCommentReferenceFormatFacts(text, path)) {
      if (item.kind === 'machine-path') {
        addViolation(RULE_NAME, path, `注释引用了机器绝对路径：${item.token}`, item.line)
      } else if (item.kind === 'up-ref') {
        addViolation(RULE_NAME, path, `UP 引用须写宿主仓根全路径，出现裸名 ${item.token}`, item.line)
      } else if (item.kind === 'relative-path') {
        addViolation(RULE_NAME, path, `注释里的仓内路径须基于仓根写全路径：${item.token}`, item.line)
      } else if (item.kind === 'package-path') {
        addViolation(
          RULE_NAME,
          path,
          `注释里的仓内路径须基于仓根写全路径：${item.token} → packages/${item.local}`,
          item.line,
        )
      } else if (item.kind === 'bare-file') {
        addViolation(RULE_NAME, path, `注释里的仓内路径须基于仓根写全路径：${item.token} → ${item.target}`, item.line)
      }
    }
    for (const item of findCommentReferenceContentFacts(text, path)) {
      if (item.kind === 'missing-path') {
        addViolation(RULE_NAME, path, `注释引用了不存在的路径：${item.token}`, item.line)
      }
    }
  }
}

const RULE_NAME = 'R-DOCS-COMMENT-REFERENCES-STYLE'

export const name = RULE_NAME
export const check = { name, run }
