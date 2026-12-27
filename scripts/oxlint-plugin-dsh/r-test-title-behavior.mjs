/**
 * 规则名称：R-TEST-TITLE-BEHAVIOR · 用例标题描述行为（场景 + 期望）
 *
 * 条款：
 * 用例标题描述行为，写清「什么场景下应当产生什么期望」。禁止无言信息标题：`should work`、`test 1`、`basic` 等。
 *
 * 范围：`packages/* /tests/** /*.spec.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-test-title-behavior.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-TEST-TITLE-BEHAVIOR'

const TEST_CALLEES = new Set(['describe', 'it', 'test'])
const TEST_MODIFIERS = new Set(['each', 'concurrent', 'fails', 'sequential'])
const PLACEHOLDER_TITLES = [/\bshould work\b/i, /^test \d+$/i, /\bbasic\b/i]

function isTestCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type === 'Identifier') return TEST_CALLEES.has(callee.name)
  if (callee?.type !== 'MemberExpression' || callee.computed === true || callee.optional === true) return false
  if (callee.object?.type !== 'Identifier' || !TEST_CALLEES.has(callee.object.name)) return false
  return callee.property?.type === 'Identifier' && TEST_MODIFIERS.has(callee.property.name)
}

function titleOf(node) {
  if (!isTestCall(node)) return undefined
  const argument = node.arguments?.[0]
  if (argument === undefined) return undefined
  if (argument.type === 'Literal' && typeof argument.value === 'string') return argument.value
  if (argument.type === 'TemplateLiteral' && argument.expressions.length === 0) {
    return argument.quasis[0]?.value.cooked ?? argument.quasis[0]?.value.raw ?? ''
  }
  return undefined
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `用例标题非空且不含占位词（${RULE_NAME}）` },
    messages: {
      empty: `用例标题为空，写清什么场景下应当产生什么期望（${RULE_NAME}）`,
      placeholder: `用例标题含占位词「{{title}}」，写清什么场景下应当产生什么期望（${RULE_NAME}）`,
    },
  },
  create(context) {
    const reports = []
    walkEstree(context.sourceCode.ast, (node) => {
      const title = titleOf(node)
      if (title === undefined) return
      const trimmed = title.trim()
      if (trimmed === '') {
        reports.push({ line: lineOf(node), messageId: 'empty' })
        return
      }
      if (!PLACEHOLDER_TITLES.some((pattern) => pattern.test(trimmed))) return
      reports.push({ line: lineOf(node), messageId: 'placeholder', data: { title: trimmed.slice(0, 40) } })
    })
    if (reports.length === 0) return {}
    return {
      Program(node) {
        for (const report of reports) {
          context.report({
            node,
            loc: { start: { line: report.line, column: 0 }, end: { line: report.line, column: 1 } },
            messageId: report.messageId,
            data: report.data,
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
