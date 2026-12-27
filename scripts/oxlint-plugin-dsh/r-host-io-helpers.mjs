/**
 * 规则名称：R-HOST-IO-HELPERS · 请求与响应经共享助手
 *
 * 条款：
 * 请求与响应 IO 使用共享包助手：
 *
 * - 请求体解析必须经共享包 `readJsonBody`，禁止手写请求流读取。
 * - 响应写必须经共享包的 `writeJson` / `writeEmpty` / `writeBytes` 之一，禁止 `res.writeHead` / 带负载 `res.end`。
 *
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`、`!packages/dsh-plugin-shared/src/host/routes/**`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-io-helpers.mjs
 */

// 规则 `R-HOST-IO-HELPERS`：手写流读取与手写响应。

import { routeShapeHits } from '../base/scans/route-scan.mjs'

const RULE_NAME = 'R-HOST-IO-HELPERS'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `路由不得手写流读取与手写响应（${RULE_NAME}）` },
    messages: {
      streamRead: `手写请求流读取；body 解析须经共享包 \`readJsonBody\`（${RULE_NAME}）`,
      handwrittenResponse: `手写响应（\`res.writeHead\` / 带负载的 \`res.end\`）；响应须经共享包写出口：\`writeJson\` / \`writeEmpty\` / \`writeBytes\`（${RULE_NAME}）`,
    },
  },
  create(context) {
    const { hits } = routeShapeHits(context.sourceCode.ast)
    return {
      Program(node) {
        for (const hit of hits) {
          if (hit.kind !== 'stream-read' && hit.kind !== 'handwritten-response') continue
          context.report({
            node,
            loc: { start: { line: hit.line, column: 0 }, end: { line: hit.line, column: 1 } },
            messageId: hit.kind === 'stream-read' ? 'streamRead' : 'handwrittenResponse',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
