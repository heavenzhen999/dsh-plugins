/**
 * 规则名称：R-HOST-ON-AUTO-UNBIND · `ctx.on` 由 fiber 自动解绑，不额外包 effect
 *
 * 条款：
 * `ctx.on` 事件订阅由 fiber 自动解绑，直接调用即可，不得再包一层 `ctx.effect`。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-on-auto-unbind.mjs
 */

// 规则 `R-HOST-ON-AUTO-UNBIND`：文件名与条款编号一致；实现从原插件单体拆分（独立文件）。

import { insideEffectCallback, isCtxMethodCall } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-HOST-ON-AUTO-UNBIND'

/**
 * `dsh(R-HOST-ON-AUTO-UNBIND)` —— `R-HOST-ON-AUTO-UNBIND`：`ctx.on` 由 fiber 自动解绑，不额外包 effect。
 *
 * 判 `ctx.on(` 调用写在 `ctx.effect(…)` 回调的词法体内——条款点名的违规形态是
 * `ctx.effect(() => ctx.on(...))`。经自定义函数或变量间接包裹的写法在语法层判不到，
 * 判定面只到这一形态。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `ctx.on 由 fiber 自动解绑，不额外包 effect（${RULE_NAME}）` },
    messages: {
      wrappedOn: `\`ctx.on(\` 写在 \`ctx.effect\` 回调内，\`ctx.on\` 由 fiber 自动解绑，直接调用即可（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isCtxMethodCall(node, 'on')) return
        if (!insideEffectCallback(node)) return
        context.report({ node, messageId: 'wrappedOn' })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
