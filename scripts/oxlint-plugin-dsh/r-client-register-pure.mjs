/**
 * 规则名称：R-CLIENT-REGISTER-PURE · 注册模块只导出助手函数，顶层无副作用
 *
 * 条款：
 * 注册模块遵守以下纯度规则：
 *
 * - 只定义并导出注册助手函数与所需类型、常量。
 * - 模块顶层不得产生副作用；注册、订阅、`ctx.*` 访问与网络请求只能在助手函数被 `apply` 调用后发生。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-register-pure.mjs
 */

import { toRepoPath } from '../base/rules/targets.mjs'
import { ESTREE_SKIPPED_KEYS, lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CLIENT-REGISTER-PURE'

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'TSDeclareFunction',
])
const CLASS_TYPES = new Set(['ClassDeclaration', 'ClassExpression'])
const SIDE_EFFECT_CALLS = new Set(['setInterval', 'setTimeout', 'addEventListener', 'fetch'])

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

function isLocaleRegisterCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return false
  if (callee.property?.type !== 'Identifier' || callee.property.name !== 'register') return false
  const owner = callee.object
  if (owner?.type === 'Identifier') return owner.name === 'locale'
  return (
    owner?.type === 'MemberExpression' &&
    owner.computed !== true &&
    owner.property?.type === 'Identifier' &&
    owner.property.name === 'locale'
  )
}

function sideEffectOf(node) {
  if (node.type === 'MemberExpression' && node.computed !== true) {
    if (node.object?.type === 'Identifier' && node.object.name === 'ctx') return 'ctx 服务访问'
  }
  if (node.type !== 'CallExpression') return undefined
  if (isSlotRegistrationCall(node)) return '槽注册调用'
  if (isLocaleRegisterCall(node)) return '字典注册调用'
  const callee = node.callee
  if (callee?.type === 'MemberExpression' && callee.computed !== true) {
    if (callee.property?.type === 'Identifier' && callee.property.name === 'subscribe') return '订阅调用'
    if (callee.property?.type === 'Identifier' && SIDE_EFFECT_CALLS.has(callee.property.name)) {
      return '定时器 / 监听 / 网络请求'
    }
  }
  if (callee?.type === 'Identifier' && SIDE_EFFECT_CALLS.has(callee.name)) return '定时器 / 监听 / 网络请求'
  return undefined
}

function hasSlotRegistration(node) {
  let found = false
  walkEstree(node, (child) => {
    if (!found && isSlotRegistrationCall(child)) found = true
  })
  return found
}

function isRegistrationHelper(program) {
  return program.body.some(
    (statement) =>
      statement.type === 'ExportNamedDeclaration' &&
      statement.declaration?.type === 'FunctionDeclaration' &&
      statement.declaration.id?.name?.startsWith('register') &&
      hasSlotRegistration(statement.declaration),
  )
}

function topLevelSideEffects(program) {
  const hits = new Map()
  const scan = (node) => {
    if (node === null || node === undefined) return
    if (Array.isArray(node)) {
      for (const item of node) scan(item)
      return
    }
    if (typeof node !== 'object' || typeof node.type !== 'string') return
    if (FUNCTION_TYPES.has(node.type) || CLASS_TYPES.has(node.type)) return
    const what = sideEffectOf(node)
    if (what !== undefined) {
      const line = lineOf(node)
      if (!hits.has(line)) hits.set(line, what)
    }
    for (const [key, value] of Object.entries(node)) {
      if (ESTREE_SKIPPED_KEYS.has(key)) continue
      if (value === null || typeof value !== 'object') continue
      scan(value)
    }
  }
  scan(program.body)
  return hits
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `注册模块顶层不得出现副作用（${RULE_NAME}）` },
    messages: {
      sideEffect: `注册模块顶层出现副作用（{{what}}），副作用只能在 apply 调用的助手函数内发生（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const basename = rel.split('/').pop() ?? ''
    if (!basename.startsWith('register') && !isRegistrationHelper(context.sourceCode.ast)) return {}
    const hits = topLevelSideEffects(context.sourceCode.ast)
    if (hits.size === 0) return {}
    return {
      Program(node) {
        for (const [line, what] of [...hits.entries()].sort((left, right) => left[0] - right[0])) {
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'sideEffect',
            data: { what },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
