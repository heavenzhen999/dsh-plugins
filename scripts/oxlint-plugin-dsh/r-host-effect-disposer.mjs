/**
 * 规则名称：R-HOST-EFFECT-DISPOSER · `ctx.effect` 内创建 / 注册资源与路由并返回 disposer
 *
 * 条款：
 * `ctx.effect` 内创建或注册的资源与路由遵守以下规则：
 *
 * - 必须返回 disposer，effect 卸载或重入时随之释放。
 * - 不得在 effect 外、模块顶层或组合根直接创建资源或注册路由。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-effect-disposer.mjs
 */

// 规则 `R-HOST-EFFECT-DISPOSER`：合并自 `R-1-HS-ROUTE-6` 与 `R-1-HS-LIFE-1`（文件名与条款编号一致）。

import { insideEffectCallback, isApplyFunction, isCtxMethodCall, nearestFunction } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-HOST-EFFECT-DISPOSER'

const RESOURCE_IDENTIFIERS = new Set(['setInterval', 'setTimeout'])
const FUNCTION_NODE_TYPES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

function isFunctionNode(node) {
  return node !== null && node !== undefined && FUNCTION_NODE_TYPES.has(node.type)
}

function effectiveParent(node) {
  let parent = node?.parent
  while (
    parent !== null &&
    parent !== undefined &&
    (parent.type === 'ChainExpression' ||
      parent.type === 'TSAsExpression' ||
      parent.type === 'TSNonNullExpression' ||
      parent.type === 'ParenthesizedExpression')
  ) {
    parent = parent.parent
  }
  return parent
}

function hasReturnValue(block) {
  let found = false
  const visit = (node) => {
    if (found) return
    if (node === null || node === undefined || typeof node !== 'object') return
    if (Array.isArray(node)) {
      for (const item of node) visit(item)
      return
    }
    if (isFunctionNode(node) || node.type === 'ClassDeclaration' || node.type === 'ClassExpression') return
    if (node.type === 'ReturnStatement' && node.argument !== null) {
      found = true
      return
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'parent' || key === 'loc' || key === 'range' || key === 'start' || key === 'end' || key === 'type')
        continue
      visit(value)
    }
  }
  visit(block)
  return found
}

function resourceNameOf(node) {
  const callee = node?.callee
  if (callee?.type === 'Identifier') return RESOURCE_IDENTIFIERS.has(callee.name) ? callee.name : null
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return null
  const property = callee.property?.name
  if (property === 'addEventListener') return 'addEventListener'
  if (property !== 'register') return null
  const receiver = callee.object
  if (receiver?.type !== 'MemberExpression' || receiver.computed === true) return null
  if (receiver.property?.name !== 'webServer') return null
  if (receiver.object?.type !== 'Identifier' || receiver.object.name !== 'ctx') return null
  return 'ctx.webServer.register'
}

/**
 * `dsh(R-HOST-EFFECT-DISPOSER)` —— `R-HOST-EFFECT-DISPOSER`：`ctx.effect` 内创建 / 注册资源与路由并返回 disposer。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `ctx.effect 内创建/注册资源与路由并返回 disposer（${RULE_NAME}）` },
    messages: {
      outsideEffect: `「{{name}}」写在 \`ctx.effect\` 之外，资源获取须在 \`ctx.effect\` 内并交出 disposer（${RULE_NAME}）`,
      noReturn: `\`ctx.effect\` 的块体回调没有带值的 \`return\`，effect 必须返回 disposer（${RULE_NAME}）`,
      notInEffect: `\`{{name}}\` 写在 \`ctx.effect\` 之外，路由注册须在 effect 回调内完成以便随 fiber 摘除（${RULE_NAME}）`,
      noDisposer: `\`ctx.effect\` 的块体回调没有带值的 \`return\`，effect 必须返回 disposer（${RULE_NAME}）`,
    },
  },
  create(context) {
    const registerNameOf = (node) => {
      if (node?.type !== 'MemberExpression' || node.computed === true) return null
      if (node.property?.name !== 'register') return null
      const receiver = node.object
      if (receiver?.type === 'Identifier' && receiver.name === 'webServer') return 'webServer.register'
      if (
        receiver?.type === 'MemberExpression' &&
        receiver.computed !== true &&
        receiver.property?.name === 'webServer'
      ) {
        return 'ctx.webServer.register'
      }
      return null
    }
    return {
      CallExpression(node) {
        if (isCtxMethodCall(node, 'effect')) {
          const callback = node.arguments?.[0]
          if (callback?.type !== 'ArrowFunctionExpression' && callback?.type !== 'FunctionExpression') return
          if (callback.generator === true) return
          if (callback.body?.type !== 'BlockStatement') return
          if (!hasReturnValue(callback.body)) context.report({ node: callback, messageId: 'noDisposer' })
          return
        }
        const resource = resourceNameOf(node)
        if (resource !== null) {
          if (insideEffectCallback(node)) return
          const enclosing = nearestFunction(node)
          if (enclosing === null || isApplyFunction(enclosing)) {
            context.report({ node, messageId: 'outsideEffect', data: { name: resource } })
          }
          return
        }
        const name = registerNameOf(node)
        if (name === null) return
        if (insideEffectCallback(node)) return
        context.report({ node, messageId: 'notInEffect', data: { name } })
      },
      MemberExpression(node) {
        const parent = effectiveParent(node)
        if (parent?.type === 'CallExpression' && parent.callee === node) return
        if (parent?.type === 'UnaryExpression' || parent?.type === 'BinaryExpression') return
        const name = registerNameOf(node)
        if (name === null) return
        if (insideEffectCallback(node)) return
        context.report({ node, messageId: 'notInEffect', data: { name } })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
