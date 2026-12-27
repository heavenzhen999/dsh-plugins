/**
 * 规则名称：R-HOST-APPLY-REENTRANT · `apply` 可重入，不重复注册
 *
 * 条款：
 * `apply` 必须可重入：
 *
 * - 同一插件对同一 ctx 重复 apply，不得重复注册路由、命令、工具与订阅。
 * - 重复 apply 时，先前的注册面随 effect 清理后重建。
 * - 任何在 effect 外累积且不释放的注册即违规。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-apply-reentrant.mjs
 */

import { isApplyFunction, unwrapExpression } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-HOST-APPLY-REENTRANT'

const COLLECTION_WRITE_METHODS = new Set(['push', 'add', 'set', 'delete'])
const COLLECTION_CONSTRUCTORS = new Set(['Map', 'Set', 'WeakMap', 'WeakSet'])

function insideApply(node) {
  let current = node?.parent
  while (current !== null && current !== undefined) {
    if (isApplyFunction(current)) return true
    current = current.parent
  }
  return false
}

function isCollectionInit(node) {
  const inner = unwrapExpression(node)
  if (inner === null || inner === undefined) return false
  if (inner.type === 'ArrayExpression' || inner.type === 'ObjectExpression') return true
  if (inner.type !== 'NewExpression') return false
  const callee = inner.callee
  return callee?.type === 'Identifier' && COLLECTION_CONSTRUCTORS.has(callee.name)
}

/**
 * `dsh(R-HOST-APPLY-REENTRANT)` —— `R-HOST-APPLY-REENTRANT`：`apply` 可重入，不重复注册。
 *
 * 判 `apply` 函数体内对**本文件模块级集合**的写：`push(` / `add(` / `set(` / `delete(`
 * 与索引 / 属性赋值。重复 apply 时这些累积既不随 effect 清理也不释放，正是条款点名的
 * 违规形态。标量赋值、局部集合、`ctx.effect` 外的其它写不在判定面内。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `apply 内不写模块级集合（${RULE_NAME}）` },
    messages: {
      moduleCollectionWrite: `\`apply\` 内写模块级集合「{{name}}」，重复 apply 会累积且不释放（${RULE_NAME}）`,
    },
  },
  create(context) {
    const moduleCollections = new Set()
    const reportWrite = (node, name) => {
      if (!insideApply(node)) return
      context.report({ node, messageId: 'moduleCollectionWrite', data: { name } })
    }
    const collectionNameOf = (node) => {
      if (node?.type !== 'Identifier') return null
      return moduleCollections.has(node.name) ? node.name : null
    }
    return {
      Program(node) {
        for (const statement of node.body) {
          const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
          if (declaration?.type !== 'VariableDeclaration') continue
          for (const declarator of declaration.declarations) {
            if (declarator.id?.type !== 'Identifier') continue
            if (!isCollectionInit(declarator.init)) continue
            moduleCollections.add(declarator.id.name)
          }
        }
      },
      CallExpression(node) {
        const callee = node.callee
        if (callee?.type !== 'MemberExpression' || callee.computed === true) return
        if (!COLLECTION_WRITE_METHODS.has(callee.property?.name)) return
        const name = collectionNameOf(callee.object)
        if (name === null) return
        reportWrite(node, name)
      },
      AssignmentExpression(node) {
        const left = node.left
        if (left?.type !== 'MemberExpression') return
        const name = collectionNameOf(left.object)
        if (name === null) return
        reportWrite(node, name)
      },
    }
  },
}

export default rule

export const name = RULE_NAME
