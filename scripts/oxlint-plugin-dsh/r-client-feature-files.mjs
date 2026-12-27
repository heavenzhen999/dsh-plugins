/**
 * 规则名称：R-CLIENT-FEATURE-FILES · 特性内注册助手与视图组件分文件
 *
 * 条款：
 * `src/client/<feature>/` 内的文件承载遵守以下规则：
 *
 * - 视图组件与注册助手分文件承载，不混在同一 `.tsx` 中。
 * - 无注册或无样式需求的特性可缺对应类别。
 * - 不把两类内容塞进其它类文件。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-feature-files.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CLIENT-FEATURE-FILES'

function isSlotRegistrationCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return false
  if (callee.property?.type !== 'Identifier' || !['inject', 'register'].includes(callee.property.name)) return false
  const owner = callee.object
  if (owner?.type === 'Identifier') return owner.name === 'slots'
  return (
    owner?.type === 'MemberExpression' &&
    owner.computed !== true &&
    owner.property?.type === 'Identifier' &&
    owner.property.name === 'slots'
  )
}

function firstRegistrationLine(program) {
  let first = undefined
  walkEstree(program, (node) => {
    if (!isSlotRegistrationCall(node)) return
    const line = lineOf(node)
    if (first === undefined || line < first) first = line
  })
  return first
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `注册助手与视图组件不得混在同一 .tsx（${RULE_NAME}）` },
    messages: {
      mixed: `注册助手与视图组件混在同一 .tsx，注册助手须落在同目录 register.ts（${RULE_NAME}）`,
    },
  },
  create(context) {
    const line = firstRegistrationLine(context.sourceCode.ast)
    if (line === undefined) return {}
    return {
      Program(node) {
        context.report({
          node,
          loc: { start: { line, column: 0 }, end: { line, column: 1 } },
          messageId: 'mixed',
        })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
