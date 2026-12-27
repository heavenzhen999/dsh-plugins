/**
 * 视图形态的 ESTree 扫描助手。
 *
 * 识别组件文件中的取数/副作用/宿主访问等形态，返回结构化命中与导出组件清单；只消费 oxlint AST。
 *
 * @module scripts/base/ast/view
 */

import { ESTREE_SKIPPED_KEYS, lineOf, walkEstree } from './estree.mjs'
import { PASCAL } from '../rules/targets.mjs'

const JSX_TYPE_NAMES = new Set(['ReactNode', 'ReactElement', 'ReactPortal'])
const VIEW_FACTORY_NAMES = new Set(['createElement', 'h'])

/** 自建 REST client 的类名形态（`R-CLIENT-INJECTED-API` 的负例 `new ApiClient(...)`）：`<…>Client`。 */
const CLIENT_CONSTRUCTOR = /^[A-Z][A-Za-z0-9]*Client$/

/** 可承载宿主命名空间的运行时全局对象（`R-CLIENT-INJECTED-API`）。 */
const HOST_GLOBAL_OBJECTS = new Set(['window', 'globalThis'])

/** 宿主注入命名空间的属性前缀：宿主契约把注入面挂在双下划线名下（`window.__ModuleLoader__`）。 */
const HOST_NAMESPACE_PREFIX = '__'

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'TSDeclareFunction',
])

function isFunctionBoundary(node) {
  return FUNCTION_TYPES.has(node.type) || node.type === 'MethodDefinition'
}

function containsView(root) {
  let found = false
  const visit = (node, isRoot) => {
    if (found || node === null || node === undefined) return
    if (Array.isArray(node)) {
      for (const item of node) visit(item, false)
      return
    }
    if (typeof node !== 'object' || typeof node.type !== 'string') return
    if (!isRoot && isFunctionBoundary(node)) return
    if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
      found = true
      return
    }
    if (
      node.type === 'CallExpression' &&
      node.callee?.type === 'Identifier' &&
      VIEW_FACTORY_NAMES.has(node.callee.name)
    ) {
      found = true
      return
    }
    for (const [key, value] of Object.entries(node)) {
      if (ESTREE_SKIPPED_KEYS.has(key)) continue
      if (value === null || typeof value !== 'object') continue
      visit(value, false)
    }
  }
  visit(root, true)
  return found
}

function typeNameText(node) {
  if (node?.type === 'Identifier') return node.name
  if (node?.type === 'TSQualifiedName') {
    const left = typeNameText(node.left)
    const right = node.right?.name
    return left === undefined || right === undefined ? undefined : `${left}.${right}`
  }
  return undefined
}

function isJsxTypeReference(node) {
  if (node?.type !== 'TSTypeReference') return false
  const name = typeNameText(node.typeName)
  if (name === undefined) return false
  if (name === 'JSX.Element') return true
  if (name.startsWith('React.')) return JSX_TYPE_NAMES.has(name.slice('React.'.length))
  return JSX_TYPE_NAMES.has(name)
}

function typeHasJsx(node) {
  let found = false
  walkEstree(node, (current) => {
    if (!found && isJsxTypeReference(current)) found = true
  })
  return found
}

function isComponentFunction(node) {
  if (node === null || node === undefined || !FUNCTION_TYPES.has(node.type)) return false
  const annotation = node.returnType?.typeAnnotation
  if (annotation !== undefined) {
    if (annotation.type === 'TSFunctionType' || annotation.type === 'TSConstructorType') return false
    return typeHasJsx(annotation)
  }
  return containsView(node.body)
}

function bindingNamesOf(node, out) {
  if (node === null || node === undefined) return
  switch (node.type) {
    case 'Identifier':
      out.add(node.name)
      return
    case 'ObjectPattern':
      for (const property of node.properties ?? []) {
        if (property.type === 'RestElement') bindingNamesOf(property.argument, out)
        else bindingNamesOf(property.value, out)
      }
      return
    case 'ArrayPattern':
      for (const element of node.elements ?? []) bindingNamesOf(element, out)
      return
    case 'AssignmentPattern':
      bindingNamesOf(node.left, out)
      return
    case 'RestElement':
      bindingNamesOf(node.argument, out)
      return
    case 'TSParameterProperty':
      bindingNamesOf(node.parameter, out)
      return
    default:
      return
  }
}

function declaredNames(program) {
  const names = new Set()
  walkEstree(program, (node) => {
    if (node.type === 'VariableDeclarator') bindingNamesOf(node.id, names)
    else if (FUNCTION_TYPES.has(node.type)) {
      for (const parameter of node.params ?? []) bindingNamesOf(parameter, names)
    } else if (
      node.type === 'ImportSpecifier' ||
      node.type === 'ImportDefaultSpecifier' ||
      node.type === 'ImportNamespaceSpecifier'
    ) {
      bindingNamesOf(node.local, names)
    } else if (
      (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') &&
      node.id?.type === 'Identifier'
    ) {
      names.add(node.id.name)
    }
  })
  return names
}

function functionBindingOf(statement) {
  if (statement?.type === 'FunctionDeclaration' && statement.id?.type === 'Identifier') {
    return [{ name: statement.id.name, node: statement }]
  }
  if (statement?.type !== 'VariableDeclaration') return []
  const bindings = []
  for (const declaration of statement.declarations ?? []) {
    if (declaration.id?.type !== 'Identifier') continue
    const init = declaration.init
    if (init?.type !== 'ArrowFunctionExpression' && init?.type !== 'FunctionExpression') continue
    bindings.push({ name: declaration.id.name, node: init })
  }
  return bindings
}

function exportedComponents(program) {
  const bindings = new Map()
  for (const statement of program.body ?? []) {
    const declaration =
      statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
        ? statement.declaration
        : statement
    if (declaration === null || declaration === undefined) continue
    for (const binding of functionBindingOf(declaration)) bindings.set(binding.name, binding.node)
  }
  const exported = []
  const push = (exportName, node) => {
    if (!PASCAL.test(exportName) || !isComponentFunction(node)) return
    exported.push({ name: exportName, line: lineOf(node) })
  }
  for (const statement of program.body ?? []) {
    if (statement.type === 'ExportNamedDeclaration') {
      if (statement.source !== null && statement.source !== undefined) continue
      if (statement.declaration?.type === 'FunctionDeclaration') {
        const name = statement.declaration.id?.name
        if (name !== undefined) push(name, statement.declaration)
        continue
      }
      if (statement.declaration?.type === 'VariableDeclaration') {
        for (const binding of functionBindingOf(statement.declaration)) push(binding.name, binding.node)
        continue
      }
      for (const specifier of statement.specifiers ?? []) {
        const local = specifier.local?.name
        const exportedName = specifier.exported?.name
        if (local === undefined || exportedName === undefined) continue
        const binding = bindings.get(local)
        if (binding !== undefined) push(exportedName, binding)
      }
      continue
    }
    if (statement.type === 'ExportDefaultDeclaration' && statement.declaration?.type === 'FunctionDeclaration') {
      const name = statement.declaration.id?.name
      if (name !== undefined) push(name, statement.declaration)
    }
  }
  return exported
}

function hostAccessKindOf(node, boundNames) {
  if (node.type !== 'MemberExpression') return null
  const receiver = node.object
  if (receiver?.type !== 'Identifier') return null
  if (receiver.name === 'ctx') return boundNames.has('ctx') ? null : 'ctx-access'
  if (!HOST_GLOBAL_OBJECTS.has(receiver.name)) return null
  if (node.computed === true) return 'host-namespace'
  return node.property?.type === 'Identifier' && node.property.name.startsWith(HOST_NAMESPACE_PREFIX)
    ? 'host-namespace'
    : null
}

function requestKindOf(node) {
  if (node.type === 'CallExpression') {
    const callee = node.callee
    if (callee?.type === 'Identifier') return callee.name === 'fetch' ? 'fetch-call' : null
    if (callee?.type !== 'MemberExpression' || callee.computed === true) return null
    if (callee.property?.type !== 'Identifier' || callee.property.name !== 'fetch') return null
    return HOST_GLOBAL_OBJECTS.has(callee.object?.name) ? 'fetch-call' : null
  }
  if (node.type !== 'NewExpression') return null
  const callee = node.callee
  if (callee?.type !== 'Identifier') return null
  if (callee.name === 'XMLHttpRequest') return 'xhr'
  return CLIENT_CONSTRUCTOR.test(callee.name) ? 'client-construction' : null
}

function sortHits(hits) {
  return [...hits].sort((a, b) => a.line - b.line)
}

/**
 * `views` 段（`R-CLIENT-INJECTED-API` / `R-CLIENT-ONE-COMPONENT`）的 ESTree 形态判定。
 *
 * - `R-CLIENT-INJECTED-API`：组件文件内的请求构造与宿主全局访问；
 * - `R-CLIENT-ONE-COMPONENT`：本文件的对外组件清单。
 *
 * @param {object} sourceCode - `context.sourceCode`。
 * @returns {{ hits: Array<{ kind: string, line: number }>, components: Array<{ name: string, line: number }> }}
 *   命中与导出组件，按出现顺序。
 */
export function viewShapeHits(sourceCode) {
  const program = sourceCode.ast
  /** @type {Array<{ kind: string, line: number }>} */
  const hits = []
  const push = (kind, node) => {
    const line = lineOf(node)
    if (hits.some((hit) => hit.kind === kind && hit.line === line)) return
    hits.push({ kind, line })
  }
  const boundNames = declaredNames(program)
  walkEstree(program, (node) => {
    const host = hostAccessKindOf(node, boundNames)
    if (host !== null) push(host, node)
    const request = requestKindOf(node)
    if (request !== null) push(request, node)
  })
  return { hits: sortHits(hits), components: exportedComponents(program) }
}
