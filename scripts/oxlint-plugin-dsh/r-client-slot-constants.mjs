/**
 * 规则名称：R-CLIENT-SLOT-CONSTANTS · 槽名字面量唯一来源：共享包常量
 *
 * 条款：
 * 槽名字面量的唯一来源是 `@heavenzhen999/dsh-plugin-shared/client` 导出的槽名常量表；插件包内注册点、镜像文件与测试必须 import 引用该常量，不得包内自写字面量或本地别名。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`、`!packages/dsh-plugin-shared/**`、`!packages/* /src/client/** /slot-contract.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-slot-constants.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CLIENT-SLOT-CONSTANTS'

const SLOT_LITERALS = new Set([
  'settings.plugin.item',
  'heaven.plugins.settings.item',
  'settings.plugins.tab',
  'conversation.session.header.utilities',
])

function literalValue(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? node.quasis[0]?.value.raw ?? ''
  }
  return undefined
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `槽名字面量须引用共享包常量（${RULE_NAME}）` },
    messages: {
      literal: `出现槽名字面量 {{literal}}，改引共享包常量（${RULE_NAME}）`,
    },
  },
  create(context) {
    const found = new Map()
    walkEstree(context.sourceCode.ast, (node) => {
      const value = literalValue(node)
      if (value === undefined || !SLOT_LITERALS.has(value) || found.has(value)) return
      found.set(value, lineOf(node))
    })
    if (found.size === 0) return {}
    return {
      Program(node) {
        for (const [literal, line] of [...found.entries()].sort((left, right) => left[1] - right[1])) {
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'literal',
            data: { literal },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
