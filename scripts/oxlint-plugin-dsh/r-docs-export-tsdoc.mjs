/**
 * 规则名称：R-DOCS-EXPORT-TSDOC · 导出符号 TSDoc：至少含一行说明
 *
 * 条款：
 * 每个导出符号上方必须有 TSDoc：
 *
 * - 覆盖 `export const`、`export function`、`export class`、`export interface`、`export type`。
 * - 至少含一行非标签正文。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-docs-export-tsdoc.mjs
 */

import { jsdocBody } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-DOCS-EXPORT-TSDOC'

const DOC_TAG_LINE = /^@[A-Za-z]/

function isJsdocComment(comment) {
  return comment.type === 'Block' && comment.value.startsWith('*')
}

function precedingJsdoc(sourceCode, node) {
  const comments = sourceCode.getCommentsBefore(node)
  const comment = comments[comments.length - 1]
  if (comment === undefined || comment.loc.end.line >= node.loc.start.line) return undefined
  return isJsdocComment(comment) ? comment : undefined
}

/** 导出声明对应的具名符号；只认条款列出的 const / function / class / interface / type。 */
function exportedNames(declaration) {
  if (declaration === null) return []
  if (declaration.type === 'VariableDeclaration') {
    if (declaration.kind !== 'const') return []
    return declaration.declarations
      .map((item) => (item.id.type === 'Identifier' ? item.id.name : undefined))
      .filter((name) => name !== undefined)
  }
  if (
    declaration.type === 'FunctionDeclaration' ||
    declaration.type === 'TSDeclareFunction' ||
    declaration.type === 'ClassDeclaration' ||
    declaration.type === 'TSInterfaceDeclaration' ||
    declaration.type === 'TSTypeAliasDeclaration'
  ) {
    const id = declaration.id
    return id === null || id === undefined || id.type !== 'Identifier' ? [] : [id.name]
  }
  return []
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `导出符号 TSDoc（${RULE_NAME}）` },
    messages: {
      missingDoc: `导出符号 {{name}} 上方缺 TSDoc（${RULE_NAME}）`,
      missingProse: `导出符号 {{name}} 的 TSDoc 没有说明句（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      ExportNamedDeclaration(node) {
        for (const name of exportedNames(node.declaration)) {
          const doc = precedingJsdoc(context.sourceCode, node)
          if (doc === undefined) {
            context.report({ node, messageId: 'missingDoc', data: { name } })
            continue
          }
          const prose = jsdocBody(doc).filter((line) => !DOC_TAG_LINE.test(line))
          if (prose.length > 0) continue
          context.report({ node, messageId: 'missingProse', data: { name } })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
