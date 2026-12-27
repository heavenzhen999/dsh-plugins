/**
 * 规则名称：R-TEST-NO-SKIP · 禁 `.skip` / `.only` / `test.todo`
 *
 * 条款：
 * 提交后的用例禁止携带 `.skip`、`.only`、`test.todo` 等禁用 / 聚焦 / 待补标记，无论以代码还是注释形态出现。
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-test-no-skip.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-TEST-NO-SKIP'

const TEST_OWNERS = new Set(['describe', 'it', 'test', 'suite', 'context', 'bench'])
const DISABLED_METHODS = new Set(['skip', 'only', 'todo', 'fails'])

function isDisabledMarker(node) {
  if (node.type !== 'MemberExpression' || node.computed === true || node.optional === true) return false
  if (node.object?.type !== 'Identifier' || !TEST_OWNERS.has(node.object.name)) return false
  return node.property?.type === 'Identifier' && DISABLED_METHODS.has(node.property.name)
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `用例文件内不得出现禁用 / 聚焦 / 待补标记（${RULE_NAME}）` },
    messages: {
      disabled: `用例携带禁用 / 聚焦 / 待补标记（.skip / .only / .todo），提交前改为真用例或删除（${RULE_NAME}）`,
    },
  },
  create(context) {
    const lines = new Set()
    walkEstree(context.sourceCode.ast, (node) => {
      if (isDisabledMarker(node)) lines.add(lineOf(node))
    })
    if (lines.size === 0) return {}
    return {
      Program(node) {
        for (const line of [...lines].sort((a, b) => a - b)) {
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'disabled',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
