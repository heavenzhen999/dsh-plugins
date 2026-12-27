/**
 * 规则名称：R-TEST-NAME-SPEC-FILE · 用例文件 `*.spec.ts` / `*.spec.tsx`
 *
 * 条款：
 * 含用例调用（`describe` / `it` / `test`）的测试文件一律使用 `*.spec.ts` / `*.spec.tsx`；非用例辅助文件不受 `.spec` 约束，文件命名与目录布局按 `R-REPO-LAYOUT`。
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`、`!packages/* /tests/** /*.spec.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-test-name-spec-file.mjs
 */

import { walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-TEST-NAME-SPEC-FILE'

const TEST_CALLEES = new Set(['describe', 'it', 'test'])
const TEST_MODIFIERS = new Set(['each', 'skip', 'only', 'todo', 'concurrent', 'fails', 'sequential'])

function isTestCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type === 'Identifier') return TEST_CALLEES.has(callee.name)
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return false
  if (callee.object?.type !== 'Identifier' || !TEST_CALLEES.has(callee.object.name)) return false
  return callee.property?.type === 'Identifier' && TEST_MODIFIERS.has(callee.property.name)
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `含用例调用的测试文件须带 .spec 后缀（${RULE_NAME}）` },
    messages: {
      suffix: `用例文件必须是 *.spec.ts / *.spec.tsx，出现非 .spec 后缀的用例文件（${RULE_NAME}）`,
    },
  },
  create(context) {
    let hasTestCall = false
    walkEstree(context.sourceCode.ast, (node) => {
      if (!hasTestCall && isTestCall(node)) hasTestCall = true
    })
    if (!hasTestCall) return {}
    return {
      Program(node) {
        context.report({
          node,
          loc: { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } },
          messageId: 'suffix',
        })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
