/**
 * 规则名称：R-HOST-OPTIONAL-SERVICE · 可选服务经 `ctx.get()` 惰性读取并 fail-open
 *
 * 条款：
 * 可选服务遵守以下调用规则：
 *
 * - 在调用期经 `ctx.get()` 惰性读取并 fail-open，取不到即走降级面，不抛出、不阻塞装配。
 * - 可选服务不得写进 `inject`。
 * - 加载期尚未挂载、调用期才可得的服务同样走这条。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-optional-service.mjs
 */

import { isCtxMethodCall, unwrapExpression } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-HOST-OPTIONAL-SERVICE'

/**
 * `dsh(R-HOST-OPTIONAL-SERVICE)` —— `R-HOST-OPTIONAL-SERVICE`：可选服务经 `ctx.get()` 惰性读取并 fail-open。
 *
 * 两个分支：
 * - `inInject`：`ctx.get('<name>')` 读取的服务名出现在同文件 `export const inject` 数组里
 *   ——按 `ctx.get` + 判空容错读取即是可选服务，可选服务不得写进 `inject`；
 * - `unsafeDeref`：`ctx.get(…)` 的结果直接成员访问（`.x` 而非 `?.x`），中间没有判空。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `可选服务经 ctx.get 惰性读取并 fail-open（${RULE_NAME}）` },
    messages: {
      inInject: `\`ctx.get({{name}})\` 读取的服务写进了 \`export const inject\`，可选服务不得写进 inject（${RULE_NAME}）`,
      unsafeDeref: `\`ctx.get({{name}})\` 的结果直接解引用，取值须判空后再用（${RULE_NAME}）`,
    },
  },
  create(context) {
    const injected = new Set()
    const serviceArgOf = (node) => {
      const arg = unwrapExpression(node.arguments?.[0])
      if (arg?.type !== 'Literal' || typeof arg.value !== 'string') return null
      return arg.value
    }
    return {
      Program(node) {
        for (const statement of node.body) {
          if (statement.type !== 'ExportNamedDeclaration') continue
          const declaration = statement.declaration
          if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') continue
          for (const declarator of declaration.declarations) {
            if (declarator.id?.type !== 'Identifier' || declarator.id.name !== 'inject') continue
            const array = unwrapExpression(declarator.init)
            if (array?.type !== 'ArrayExpression') continue
            for (const element of array.elements) {
              const item = unwrapExpression(element)
              if (item?.type === 'Literal' && typeof item.value === 'string') injected.add(item.value)
            }
          }
        }
      },
      CallExpression(node) {
        if (!isCtxMethodCall(node, 'get')) return
        const name = serviceArgOf(node)
        if (name === null || !injected.has(name)) return
        context.report({ node, messageId: 'inInject', data: { name: `'${name}'` } })
      },
      MemberExpression(node) {
        if (node.optional === true) return
        const object = node.object
        if (object?.type !== 'CallExpression' || !isCtxMethodCall(object, 'get')) return
        const name = serviceArgOf(object)
        context.report({ node, messageId: 'unsafeDeref', data: { name: name === null ? '…' : `'${name}'` } })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
