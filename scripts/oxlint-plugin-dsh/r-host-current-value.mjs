/**
 * 规则名称：R-HOST-CURRENT-VALUE · 读取当前值当次现取，或每次调用重新快照
 *
 * 条款：
 * 当前配置值须在每次使用时现取：
 *
 * - volatile 字段的 `.get()` 结果不得绑定到变量、对象字段或数组元素（`src/shared/config-runtime.ts` 配置投影实现除外）。
 * - `readConfigValues` 只允许在 Node 入口 `src/host/index.ts` 的读取函数内直接返回。
 * - `getConfig()` 的整份快照结果不得绑定到变量或字段。
 * - 其它源码不得导入、再导出或调用 `readConfigValues`。
 *
 *
 * 范围：`packages/* /src/host/index.ts`、`packages/* /src/host/** /*.{ts,tsx}`、`packages/* /src/shared/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-current-value.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'
import { toRepoPath } from '../base/rules/targets.mjs'

const RULE_NAME = 'R-HOST-CURRENT-VALUE'
const READ_VALUES = 'readConfigValues'
const ENTRY_FILE = /^packages\/[^/]+\/src\/host\/index\.ts$/
const CONFIG_RUNTIME_FILE = /(?:^|\/)src\/shared\/config-runtime\.ts$/
const TRANSPARENT = new Set([
  'ChainExpression',
  'ParenthesizedExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
])
const STORING_PARENTS = new Set([
  'VariableDeclarator',
  'AssignmentExpression',
  'Property',
  'PropertyDefinition',
  'ArrayExpression',
])

/** 从 ESTree 标识符 / 字面量节点取名称。 */
function nameOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string') return node
  if (node.type === 'Identifier') return node.name
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  return ''
}

/** 去掉透明包装，返回表达式本体。 */
function unwrap(node) {
  let current = node
  while (current !== null && current !== undefined && TRANSPARENT.has(current.type)) {
    current = current.expression
  }
  return current
}

/** 沿成员访问链找到根标识符。 */
function rootName(node) {
  let current = node
  while (current !== null && current !== undefined) {
    if (TRANSPARENT.has(current.type)) {
      current = current.expression
      continue
    }
    if (current.type === 'MemberExpression') {
      current = current.object
      continue
    }
    break
  }
  return current?.type === 'Identifier' ? current.name : ''
}

function isRuntimeSource(source) {
  return typeof source === 'string' && /(?:^|\/)config-runtime\.(?:ts|js)$/.test(source)
}

/** 调用是否指向 `readConfigValues`（含具名别名与命名空间成员调用）。 */
function isReadValuesCall(call, named, namespaces) {
  const callee = call.callee
  if (callee?.type === 'Identifier') return named.has(callee.name)
  if (
    callee?.type === 'MemberExpression' &&
    callee.computed === false &&
    callee.object?.type === 'Identifier' &&
    callee.property?.type === 'Identifier' &&
    callee.property.name === READ_VALUES
  ) {
    return namespaces.has(callee.object.name)
  }
  return false
}

/** 是否对 config / cfg 根上的 volatile ref 调用 `.get()`。 */
function isConfigGetCall(call) {
  const callee = unwrap(call.callee)
  if (
    callee?.type !== 'MemberExpression' ||
    callee.computed !== false ||
    callee.property?.type !== 'Identifier' ||
    callee.property.name !== 'get'
  ) {
    return false
  }
  const root = rootName(callee.object)
  return root === 'config' || root === 'cfg'
}

/** 是否调用 `getConfig()`。 */
function isGetConfigCall(call) {
  const callee = unwrap(call.callee)
  if (callee?.type === 'Identifier') return callee.name === 'getConfig'
  return (
    callee?.type === 'MemberExpression' &&
    callee.computed === false &&
    callee.property?.type === 'Identifier' &&
    callee.property.name === 'getConfig'
  )
}

/** 读取结果是否被直接落到变量、字段或数组元素。 */
function isStored(call) {
  let current = call
  let parent = call.parent
  while (parent !== null && parent !== undefined && TRANSPARENT.has(parent.type) && parent.expression === current) {
    current = parent
    parent = parent.parent
  }
  if (parent === null || parent === undefined || !STORING_PARENTS.has(parent.type)) return false
  if (parent.type === 'VariableDeclarator') return parent.init === current
  if (parent.type === 'AssignmentExpression') return parent.operator === '=' && parent.right === current
  if (parent.type === 'Property' || parent.type === 'PropertyDefinition') return parent.value === current
  return (parent.elements ?? []).includes(current)
}

/** 调用结果是否直接作为函数返回值。 */
function isDirectReturn(call) {
  let current = call
  let parent = call.parent
  while (parent !== null && parent !== undefined && TRANSPARENT.has(parent.type) && parent.expression === current) {
    current = parent
    parent = parent.parent
  }
  if (parent?.type === 'ReturnStatement' && parent.argument === current) return true
  if (parent?.type === 'ArrowFunctionExpression' && parent.body === current) return true
  return false
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `当前配置值必须在使用点现取（${RULE_NAME}）` },
    messages: {
      outside: `readConfigValues 只允许在 Node 入口 src/host/index.ts 的配置读取函数内使用，其它源码不得导入、转出或调用（${RULE_NAME}）`,
      binding: `readConfigValues 必须直接作为 Node 入口读取函数的返回值，不得先绑定或转存（${RULE_NAME}）`,
      cached: `配置值必须在读取点使用，读取结果不得绑定到变量、对象字段或数组元素（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const entry = ENTRY_FILE.test(rel)
    const configRuntime = CONFIG_RUNTIME_FILE.test(rel)
    const program = context.sourceCode.ast
    const named = new Set()
    const namespaces = new Set()
    const problems = []
    const report = (line, messageId) => problems.push({ line: line > 0 ? line : 1, messageId })

    walkEstree(program, (node) => {
      if (node.type === 'ImportDeclaration') {
        for (const specifier of node.specifiers ?? []) {
          if (specifier.type === 'ImportSpecifier' && nameOf(specifier.imported) === READ_VALUES) {
            if (!entry) report(lineOf(node), 'outside')
            else named.add(nameOf(specifier.local))
            continue
          }
          if (specifier.type === 'ImportNamespaceSpecifier' && isRuntimeSource(node.source?.value)) {
            namespaces.add(nameOf(specifier.local))
          }
        }
        return
      }
      if (node.type === 'ExportNamedDeclaration' && node.source !== null && node.source !== undefined) {
        if (!entry && (node.specifiers ?? []).some((specifier) => nameOf(specifier.local) === READ_VALUES)) {
          report(lineOf(node), 'outside')
        }
        return
      }
      if (node.type === 'ExportAllDeclaration' && !entry && isRuntimeSource(node.source?.value)) {
        report(lineOf(node), 'outside')
      }
    })

    walkEstree(program, (node) => {
      if (node.type !== 'CallExpression') return
      if (isReadValuesCall(node, named, namespaces)) {
        if (!entry) {
          report(lineOf(node), 'outside')
          return
        }
        if (!isDirectReturn(node)) report(lineOf(node), 'binding')
        return
      }
      if (isGetConfigCall(node)) {
        if (isStored(node)) report(lineOf(node), 'cached')
        return
      }
      if (!configRuntime && isConfigGetCall(node) && isStored(node)) report(lineOf(node), 'cached')
    })

    if (problems.length === 0) return {}
    return {
      Program(node) {
        for (const problem of problems) {
          context.report({
            node,
            loc: { start: { line: problem.line, column: 0 }, end: { line: problem.line, column: 1 } },
            messageId: problem.messageId,
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
