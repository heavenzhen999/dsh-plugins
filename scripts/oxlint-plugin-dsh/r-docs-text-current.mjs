/**
 * 规则名称：R-DOCS-TEXT-CURRENT · 代码文本只描述当前形态：禁变更史与计划期坐标
 *
 * 条款：
 * 代码注释、字符串字面量与模板字符串静态片段只描述当前形态，不得出现变更史叙述或计划期坐标。
 *
 * 范围：`packages/** /*.{ts,tsx}`、`scripts/** /*.mjs`
 *
 * @module scripts/oxlint-plugin-dsh/r-docs-text-current.mjs
 */

import { hasNonCurrentText } from '../base/core/text.mjs'

const RULE_NAME = 'R-DOCS-TEXT-CURRENT'

function collectComments(sourceCode) {
  return sourceCode.getAllComments().map((comment) => ({
    text: comment.value,
    line: comment.loc.start.line,
  }))
}

/**
 * `dsh(R-DOCS-TEXT-CURRENT)` —— `R-DOCS-TEXT-CURRENT`：注释、字符串与模板字符串静态片段
 * 只描述当前形态，禁写变更史叙述与计划期坐标。
 *
 * 测试用例的 `describe` / `it` 标题是字符串，不是注释，因此同时检查字符串与模板字面量。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `代码文本只描述当前形态，禁变更史与计划期坐标（${RULE_NAME}）` },
    messages: { banned: `文本包含变更史或计划期坐标，改为只描述当前形态（${RULE_NAME}）` },
  },
  create(context) {
    return {
      Program(node) {
        for (const c of collectComments(context.sourceCode)) {
          if (hasNonCurrentText(c.text)) {
            context.report({
              node,
              loc: { start: { line: c.line, column: 0 }, end: { line: c.line, column: 1 } },
              messageId: 'banned',
            })
            return
          }
        }
      },
      Literal(node) {
        if (typeof node.value === 'string' && hasNonCurrentText(node.value)) {
          context.report({ node, messageId: 'banned' })
        }
      },
      TemplateLiteral(node) {
        for (const quasi of node.quasis) {
          if (hasNonCurrentText(quasi.value.raw)) {
            context.report({ node, messageId: 'banned' })
            return
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
