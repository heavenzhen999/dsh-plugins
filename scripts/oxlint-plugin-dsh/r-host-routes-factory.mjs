/**
 * 规则名称：R-HOST-ROUTES-FACTORY · 路由一律经 `makeRoutes` 纯工厂产出
 *
 * 条款：
 * `src/host/routes/` 的路由由纯工厂产出：
 *
 * - 工厂为 `makeRoutes(deps): { routes }`，只声明 `deps` 依赖面并返回可注册路由列表。
 * - 不得以裸 `ctx` 触达宿主句柄或调用 `ctx.webServer.register`。
 * - 模块顶层不得有 import 时执行的调用。
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-routes-factory.mjs
 */

// 规则 `R-HOST-ROUTES-FACTORY`：文件名与条款编号一致；实现从原插件单体拆分（独立文件）。

import { ESTREE_SKIPPED_KEYS } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-HOST-ROUTES-FACTORY'

function hasTopLevelCall(statement) {
  const expression = statement?.type === 'ExpressionStatement' ? statement.expression : null
  if (expression === null) return false
  return expression.type === 'CallExpression' || expression.type === 'AwaitExpression'
}

function moduleLevelFunctions(declaration) {
  if (declaration?.type === 'FunctionDeclaration') {
    return [{ node: declaration, name: declaration.id?.name ?? '匿名函数' }]
  }
  if (declaration?.type !== 'VariableDeclaration') return []
  const found = []
  for (const declarator of declaration.declarations ?? []) {
    const value = declarator.init
    if (value?.type !== 'ArrowFunctionExpression' && value?.type !== 'FunctionExpression') continue
    found.push({ node: value, name: declarator.id?.name ?? '匿名函数' })
  }
  return found
}

function referencesCtx(root) {
  let found = false
  const isFunction = (node) =>
    node?.type === 'FunctionDeclaration' ||
    node?.type === 'FunctionExpression' ||
    node?.type === 'ArrowFunctionExpression'
  const visit = (node) => {
    if (found || node === null || node === undefined || typeof node !== 'object') return
    if (Array.isArray(node)) {
      for (const item of node) visit(item)
      return
    }
    if (typeof node.type !== 'string') return
    if (node.type === 'Identifier' && node.name === 'ctx') {
      const parent = node.parent
      const isPropertyName = parent?.type === 'MemberExpression' && parent.property === node && parent.computed !== true
      const isKey = parent?.type === 'Property' && parent.key === node && parent.computed !== true
      const isDeclared =
        (parent?.type === 'VariableDeclarator' && parent.id === node) ||
        (parent?.type === 'FunctionDeclaration' && parent.id === node) ||
        (isFunction(parent) && (parent.params ?? []).includes(node)) ||
        ((parent?.type === 'ImportSpecifier' || parent?.type === 'ImportDefaultSpecifier') && parent.local === node)
      if (!isPropertyName && !isKey && !isDeclared) {
        found = true
        return
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (ESTREE_SKIPPED_KEYS.has(key) || key === 'type') continue
      visit(value)
    }
  }
  visit(root)
  return found
}

/**
 * `dsh(R-HOST-ROUTES-FACTORY)` —— `R-HOST-ROUTES-FACTORY`：路由经纯工厂产出，工厂不触达 `ctx`。
 *
 * 判 `host/routes/**` 的两个形态：
 * - 模块级函数（工厂或工厂体内的 handler）里出现裸标识符 `ctx` 的引用，含 `ctx.webServer.register`；
 * - 模块顶层出现 import 之后即执行的调用（模块加载时就触发注册或其他副作用）。
 *
 * 判定面只看当前文件；工厂体内的嵌套 handler 归到该模块级函数报一次。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `路由经纯工厂产出，工厂不触达 ctx（${RULE_NAME}）` },
    messages: {
      ctxInFactory: `工厂函数 \`{{name}}\` 内触达 \`ctx\`，路由工厂只声明依赖面、不碰宿主句柄（${RULE_NAME}）`,
      topLevelCall: `模块顶层语句在 import 时即执行调用 \`{{name}}\`，路由面的注册与副作用只在组合根的 \`ctx.effect\` 内发生（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      Program(node) {
        for (const statement of node.body) {
          if (hasTopLevelCall(statement)) {
            const callee = statement.expression.callee ?? statement.expression.argument
            const name = callee?.type === 'Identifier' ? callee.name : (callee?.property?.name ?? '…')
            context.report({ node: statement, messageId: 'topLevelCall', data: { name } })
            continue
          }
          const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
          for (const { node: fn, name } of moduleLevelFunctions(declaration)) {
            if (!referencesCtx(fn)) continue
            context.report({ node: fn, messageId: 'ctxInFactory', data: { name } })
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
