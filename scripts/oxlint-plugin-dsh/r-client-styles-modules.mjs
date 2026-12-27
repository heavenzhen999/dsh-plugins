/**
 * 规则名称：R-CLIENT-STYLES-MODULES · 样式一律 CSS Modules，禁运行期注入 `<style>` 与 JSX 内联静态样式
 *
 * 条款：
 * 组件样式遵守以下规则：
 *
 * - 走构建期 CSS Modules，禁止 JSX 内联样式对象承载静态样式。
 * - 禁止运行期拼 CSS 文本注入 `<style>`。
 * - 开关用根元素属性、宿主类名用属性选择器写进同名 `.module.css`。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-styles-modules.mjs
 */

// 规则 `R-CLIENT-STYLES-MODULES`：同一块内运行期注入样式。

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CLIENT-STYLES-MODULES'

function isStyleCreateCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  const name =
    callee?.type === 'Identifier'
      ? callee.name
      : callee?.type === 'MemberExpression' && callee.computed !== true && callee.property?.type === 'Identifier'
        ? callee.property.name
        : undefined
  if (name !== 'createElement') return false
  const argument = node.arguments?.[0]
  if (argument === undefined) return false
  const value =
    argument.type === 'Literal' && typeof argument.value === 'string'
      ? argument.value
      : argument.type === 'TemplateLiteral' && argument.expressions.length === 0
        ? argument.quasis[0]?.value.cooked
        : undefined
  return value === 'style'
}

function enclosingBlock(node) {
  let current = node.parent
  while (current !== undefined) {
    if (current.type === 'BlockStatement') return current
    current = current.parent
  }
  return undefined
}

function blockHasTextContent(block) {
  let found = false
  walkEstree(block, (node) => {
    if (node.type === 'Identifier' && node.name === 'textContent') found = true
  })
  return found
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `同一块内 createElement style 与 textContent 共现（${RULE_NAME}）` },
    messages: {
      injection: `同一块内 createElement('style') 与 textContent 共现（${RULE_NAME}）`,
    },
  },
  create(context) {
    const lines = new Set()
    walkEstree(context.sourceCode.ast, (node) => {
      if (!isStyleCreateCall(node)) return
      const block = enclosingBlock(node)
      if (block === undefined || !blockHasTextContent(block)) return
      lines.add(lineOf(node))
    })
    if (lines.size === 0) return {}
    return {
      Program(node) {
        for (const line of [...lines].sort((a, b) => a - b)) {
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'injection',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
