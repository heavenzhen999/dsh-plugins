/**
 * 规则名称：R-CLIENT-ONE-COMPONENT · 一个文件只导出一个对外组件
 *
 * 条款：
 * 一个组件文件只导出一个对外组件；内部子组件（卡体、行、cell 等）可定义于同一文件，但不得导出（不带 `export` 关键字，仅本文件内部引用）。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-one-component.mjs
 */

import { viewShapeHits } from '../base/ast/view.mjs'

const RULE_NAME = 'R-CLIENT-ONE-COMPONENT'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `组件文件须恰有一个对外组件（${RULE_NAME}）` },
    messages: {
      componentCount: `本文件对外组件数为 {{count}}（须恰为 1）：{{names}}（${RULE_NAME}）`,
    },
  },
  create(context) {
    const { components } = viewShapeHits(context.sourceCode)
    if (components.length === 1) return {}
    const names = components.map((component) => component.name).join(' / ') || '无对外组件'
    return {
      Program(node) {
        const line = components[0]?.line ?? 1
        context.report({
          node,
          loc: { start: { line, column: 0 }, end: { line, column: 1 } },
          messageId: 'componentCount',
          data: { count: components.length, names },
        })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
