/**
 * 规则名称：R-CODE-NAMING-VALUE · 值标识符命名：默认 camelCase，组件允许 PascalCase
 *
 * 条款：
 * 变量、函数与类方法名遵守以下规则：
 *
 * - 默认 camelCase。
 * - 禁止 snake_case（SCREAMING_SNAKE 常量除外，不用于函数）。
 * - 组件名允许 PascalCase：函数体含 JSX、调用 `createElement`/`h`、返回 JSX 类型，或同文件作组件使用且函数仅返回 `null` / 空 `return`。
 * - 导出契约名（`inject`、`apply`、`Config`）按契约位放行。
 *
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-naming-value.mjs
 */

// 规则 `R-CODE-NAMING-VALUE`：值标识符命名（camelCase 与组件 PascalCase，含组件使用启发式）。

import { isPrimitiveLiteral } from '../base/ast/node-shape.mjs'
import { walkEstree } from '../base/ast/estree.mjs'
import { PASCAL, SCREAMING_SNAKE } from '../base/rules/targets.mjs'

const RULE_NAME = 'R-CODE-NAMING-VALUE'

const FACADE_CONTRACT_NAMES = new Set(['inject', 'apply', 'Config'])
const SLOT_REGISTER_METHODS = new Set(['register', 'inject'])
const VIEW_FACTORY_NAMES = new Set(['createElement', 'h'])
const JSX_TYPE_NAMES = new Set(['ReactNode', 'ReactElement', 'ReactPortal'])

function isFunctionValue(node) {
  return node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression'
}

function isJsxTypeReference(node) {
  if (node?.type !== 'TSTypeReference') return false
  const typeName = node.typeName
  if (typeName?.type === 'Identifier') return JSX_TYPE_NAMES.has(typeName.name)
  if (typeName?.type !== 'TSQualifiedName') return false
  return typeName.left?.name === 'JSX' || JSX_TYPE_NAMES.has(typeName.right?.name)
}

function returnsJsxType(node) {
  if (node?.returnType === null || node?.returnType === undefined) return false
  let found = false
  walkEstree(node.returnType.typeAnnotation, (current) => {
    if (!found && isJsxTypeReference(current)) found = true
  })
  return found
}

function returnsOnlyNull(node) {
  const annotation = node?.returnType?.typeAnnotation
  if (annotation?.type === 'TSNullKeyword') return true
  const body = node?.body
  if (body === null || body === undefined) return false
  if (body.type !== 'BlockStatement') return body.type === 'Literal' && body.value === null
  const returns = body.body.filter((statement) => statement.type === 'ReturnStatement')
  if (returns.length === 0) return false
  return returns.every(
    (statement) => statement.argument === null || statement.argument === undefined || statement.argument.value === null,
  )
}

function subtreeProducesView(node) {
  if (node === null || node === undefined || typeof node !== 'object') return false
  let found = false
  walkEstree(node, (current) => {
    if (found) return
    if (current.type === 'JSXElement' || current.type === 'JSXFragment') {
      found = true
      return
    }
    if (
      current.type === 'CallExpression' &&
      current.callee?.type === 'Identifier' &&
      VIEW_FACTORY_NAMES.has(current.callee.name)
    ) {
      found = true
    }
  })
  return found
}

function producesView(node) {
  return returnsJsxType(node) || subtreeProducesView(node.body)
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `值标识符大小写与组件命名（${RULE_NAME}）` },
    messages: {
      banned: `标识符「{{name}}」用下划线连接词命名，改用 camelCase（${RULE_NAME}）`,
      notCamelCase: `标识符「{{name}}」不是 camelCase 形态，函数、方法与变量改用 camelCase（${RULE_NAME}）`,
    },
  },
  create(context) {
    const SNAKE = /^[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+$/
    const exportedDeclarators = new WeakSet()
    const exportedFunctions = new WeakSet()
    const primitiveConsts = new WeakSet()
    /** 同文件内的组件使用信号（放行条件只认当前文件）。 */
    const componentUses = new Set()
    /** 待判的 `notCamelCase` 项：结论要等整棵树扫完（组件使用信号可能出现在候选之后）。 */
    const candidates = []
    const checkSnake = (node) => {
      const name = node?.name
      if (typeof name !== 'string' || !SNAKE.test(name)) return
      // `SCREAMING_SNAKE` 是常量形态，不是 snake_case 命名（函数 / 方法面由名字面另行判）。
      if (SCREAMING_SNAKE.test(name)) return
      context.report({ node, messageId: 'banned', data: { name } })
    }
    /** 函数 / 方法面：PascalCase 与 SCREAMING_SNAKE 都算用错大小写。 */
    const checkFunctionLikeName = (node, candidate) => {
      const name = node?.name
      if (typeof name !== 'string') return
      if (!PASCAL.test(name) && !SCREAMING_SNAKE.test(name)) return
      if (candidate.exported && FACADE_CONTRACT_NAMES.has(name)) return
      candidates.push({ node, name, ...candidate })
    }
    /**
     * 变量面：只报 PascalCase。`SCREAMING_SNAKE` 是常量形态——变量也能绑数组 / 对象 / `new` 这类
     * 非字面量常量值（常量面不判它们，名字形态仍属常量），故变量面不报。
     */
    const checkVariablePascal = (node, candidate) => {
      const name = node?.name
      if (typeof name !== 'string' || !PASCAL.test(name) || SCREAMING_SNAKE.test(name)) return
      if (candidate.exported && FACADE_CONTRACT_NAMES.has(name)) return
      candidates.push({ node, name, ...candidate })
    }
    const recordComponentUse = (node) => {
      // JSX 里的元素名是 `JSXIdentifier`，其余三处是普通 `Identifier`。
      if (node?.type === 'Identifier' || node?.type === 'JSXIdentifier') componentUses.add(node.name)
    }
    return {
      Program(node) {
        const topLevel = new Map()
        for (const statement of node.body) {
          const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
          if (declaration?.type === 'VariableDeclaration') {
            for (const declarator of declaration.declarations) {
              if (declarator.id?.type !== 'Identifier') continue
              const entry = topLevel.get(declarator.id.name) ?? {}
              entry.declarator = declarator
              topLevel.set(declarator.id.name, entry)
              if (declaration.kind === 'const' && isPrimitiveLiteral(declarator.init)) primitiveConsts.add(declarator)
            }
          } else if (declaration?.type === 'FunctionDeclaration' && declaration.id?.type === 'Identifier') {
            const entry = topLevel.get(declaration.id.name) ?? {}
            entry.fn = declaration
            topLevel.set(declaration.id.name, entry)
          }
        }
        for (const statement of node.body) {
          if (statement.type !== 'ExportNamedDeclaration') continue
          if (statement.declaration?.type === 'VariableDeclaration') {
            for (const declarator of statement.declaration.declarations) {
              if (declarator.id?.type !== 'Identifier') continue
              const entry = topLevel.get(declarator.id.name)
              if (entry?.declarator === declarator) exportedDeclarators.add(declarator)
            }
          } else if (
            statement.declaration?.type === 'FunctionDeclaration' &&
            statement.declaration.id?.type === 'Identifier'
          ) {
            const entry = topLevel.get(statement.declaration.id.name)
            if (entry?.fn === statement.declaration) exportedFunctions.add(statement.declaration)
          }
          for (const specifier of statement.specifiers ?? []) {
            const exported = specifier.exported?.name
            const local = specifier.local?.name
            if (typeof exported !== 'string' || typeof local !== 'string') continue
            if (!FACADE_CONTRACT_NAMES.has(exported)) continue
            const entry = topLevel.get(local)
            if (entry?.declarator) exportedDeclarators.add(entry.declarator)
            if (entry?.fn) exportedFunctions.add(entry.fn)
          }
        }
      },
      VariableDeclarator(node) {
        if (primitiveConsts.has(node)) return
        checkSnake(node.id)
        checkVariablePascal(node.id, {
          fn: isFunctionValue(node.init) ? node.init : null,
          exported: exportedDeclarators.has(node),
        })
      },
      FunctionDeclaration(node) {
        checkSnake(node.id)
        checkFunctionLikeName(node.id, { fn: node, exported: exportedFunctions.has(node) })
      },
      MethodDefinition(node) {
        if (node.computed === true) return
        checkSnake(node.key)
        checkFunctionLikeName(node.key, { fn: node.value, exported: false })
      },
      Property(node) {
        // 槽位值位置：槽映射里以属性值身份给出的组件（`{ slotKey: Comp }`）。
        if (node.computed === true) return
        recordComponentUse(node.value)
      },
      JSXOpeningElement(node) {
        recordComponentUse(node.name)
        if (node.name?.type === 'JSXMemberExpression') recordComponentUse(node.name.object)
      },
      CallExpression(node) {
        const callee = node.callee
        if (callee?.type === 'Identifier' && VIEW_FACTORY_NAMES.has(callee.name)) {
          recordComponentUse(node.arguments[0])
          return
        }
        if (callee?.type !== 'MemberExpression' || callee.property?.type !== 'Identifier') return
        if (!SLOT_REGISTER_METHODS.has(callee.property.name)) return
        for (const argument of node.arguments) recordComponentUse(argument)
      },
      'Program:exit'() {
        for (const candidate of candidates) {
          const { node, name, fn } = candidate
          if (PASCAL.test(name)) {
            // 放行条件一：产出视图。
            if (fn !== null && producesView(fn)) continue
            // 放行条件二：同文件内确有组件使用，且形态本身不渲染或本身就是组件值。
            if (componentUses.has(name) && (fn === null || returnsOnlyNull(fn))) continue
          }
          context.report({ node, messageId: 'notCamelCase', data: { name } })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
