/**
 * 规则名称：R-CODE-NAMED-EXPORT · 禁默认导出，一律具名导出
 *
 * 条款：
 * 源码与测试一律具名导出：
 *
 * - 禁止 `export default`（含匿名与对象默认导出）。
 * - 禁止以 `default` 为导出名的再导出（`export { default }`、`export { x as default }`）。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-named-export.mjs
 */

const RULE_NAME = 'R-CODE-NAMED-EXPORT'

/** 导出名是否为 `default`：覆盖 `export { default } from` 与 `export { x as default }`。 */
function isDefaultExportName(node) {
  return (
    (node?.type === 'Identifier' && node.name === 'default') || (node?.type === 'Literal' && node.value === 'default')
  )
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁止默认导出（${RULE_NAME}）` },
    messages: { banned: `禁止默认导出，改为具名导出（${RULE_NAME}）` },
  },
  create(context) {
    return {
      ExportDefaultDeclaration(node) {
        context.report({ node, messageId: 'banned' })
      },
      ExportNamedDeclaration(node) {
        for (const specifier of node.specifiers ?? []) {
          if (specifier.type !== 'ExportSpecifier' || !isDefaultExportName(specifier.exported)) continue
          context.report({ node: specifier, messageId: 'banned' })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
