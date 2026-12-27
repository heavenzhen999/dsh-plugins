/**
 * 规则名称：R-HOST-LOOPBACK-GUARD · loopback 围栏先于请求体与头部读取
 *
 * 条款：
 * 涉及进程执行、文件写入、凭据读写的路由遵守 loopback 围栏：
 *
 * - handler 内先用共享包 `guardRoute` / `isTrustedRequest` 做围栏，再读取请求体或头部。
 * - 围栏不通过即以 403 拒绝。
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-loopback-guard.mjs
 */

// 规则 `R-HOST-LOOPBACK-GUARD`：文件名与条款编号一致；实现从原插件单体拆分（独立文件）。

import { ESTREE_SKIPPED_KEYS } from '../base/ast/estree.mjs'
import { nearestFunction } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-HOST-LOOPBACK-GUARD'

const TRUST_FENCE_HELPERS = new Set(['guardRoute', 'isLoopbackRequest', 'isTrustedRequest'])
const BODY_READ_CALLEES = new Set(['readJsonBody', 'readObjectBody'])
const FUNCTION_NODE_TYPES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

function isFunctionNode(node) {
  return node !== null && node !== undefined && FUNCTION_NODE_TYPES.has(node.type)
}

/**
 * `dsh(R-HOST-LOOPBACK-GUARD)` —— `R-HOST-LOOPBACK-GUARD`：loopback 围栏必须是 handler 的第一段。
 *
 * 判 `host/routes/**` 的同一函数体内「请求体或头部读取」出现在信任围栏调用之前。围栏按三个名字认
 * （`isTrustedRequest` 是共享包的导出名，`isLoopbackRequest` 是条款正文的写法，`guardRoute` 是
 * 把围栏与方法校验收拢后的共享助手）；读体按两个名字认（`readJsonBody` 与共享助手 `readObjectBody`）。
 * 只判词法同层：围栏经另一函数间接完成、或读取发生在围栏之后但经闭包延后执行的形态判不到。
 * 函数内一处围栏都没有时不判——缺围栏本身不是本条判的形态。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `loopback 围栏（含共享助手 guardRoute）必须是 handler 的第一段（${RULE_NAME}）` },
    messages: {
      notFirst: `「{{name}}」出现在信任围栏之前，围栏须是 handler 的第一段（${RULE_NAME}）`,
    },
  },
  create(context) {
    /** 已经报过的函数节点：同一 handler 只报第一处。 */
    const reported = new Set()
    /** 子树里信任围栏调用的起点（不进入嵌套函数体）。 */
    const fenceStarts = (root) => {
      const starts = []
      const visit = (node) => {
        if (node === null || node === undefined || typeof node !== 'object') return
        if (Array.isArray(node)) {
          for (const item of node) visit(item)
          return
        }
        if (node.type === 'CallExpression') {
          const callee = node.callee
          if (callee?.type === 'Identifier' && TRUST_FENCE_HELPERS.has(callee.name)) starts.push(node.start)
        }
        for (const [key, value] of Object.entries(node)) {
          if (ESTREE_SKIPPED_KEYS.has(key) || key === 'type') continue
          if (isFunctionNode(value)) continue
          visit(value)
        }
      }
      visit(root)
      return starts
    }
    /** 请求体 / 头部读取形态的名字；不是读取时返回 `null`。 */
    const readNameOf = (node) => {
      const callee = node?.callee
      if (callee?.type === 'Identifier') return BODY_READ_CALLEES.has(callee.name) ? callee.name : null
      if (callee?.type !== 'MemberExpression' || callee.computed === true) return null
      const property = callee.property?.name
      if (property !== 'headers' && property !== 'body') return null
      return `req.${property}`
    }
    return {
      CallExpression(node) {
        const name = readNameOf(node)
        if (name === null) return
        const owner = nearestFunction(node)
        if (owner === null) return
        if (reported.has(owner)) return
        const fences = fenceStarts(owner.body)
        if (fences.length === 0) return
        if (fences.some((start) => start < node.start)) return
        reported.add(owner)
        context.report({ node, messageId: 'notFirst', data: { name } })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
