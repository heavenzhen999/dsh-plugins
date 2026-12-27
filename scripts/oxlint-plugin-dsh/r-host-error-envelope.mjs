/**
 * 规则名称：R-HOST-ERROR-ENVELOPE · 错误信封固定形状，状态码满键映射
 *
 * 条款：
 * 错误响应遵守以下形态：
 *
 * - 一律为 `{ error: { code, detail? } }` 信封。
 * - `code` 为包内封闭联合类型，状态码映射声明为 `Readonly<Record<Code, number>>` 满键形态。
 * - 禁止 `?? 500` 等兜底取值。
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-error-envelope.mjs
 */

// 规则 `R-HOST-ERROR-ENVELOPE`：状态映射兜底与错误响应体首键。

import { routeShapeHits } from '../base/scans/route-scan.mjs'

const RULE_NAME = 'R-HOST-ERROR-ENVELOPE'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `状态映射兜底与错误响应体首键（${RULE_NAME}）` },
    messages: {
      statusFallback: `状态映射取值用了 \`?? <数字>\` 兜底；新增码须先在满键表补齐，缺键由编译期报出（${RULE_NAME}）`,
      envelopeShape: `错误响应体首键不是 \`error\`；错误信封固定为 \`{ error: { code, detail? } }\`（${RULE_NAME}）`,
    },
  },
  create(context) {
    const { hits } = routeShapeHits(context.sourceCode.ast)
    return {
      Program(node) {
        for (const hit of hits) {
          if (hit.kind !== 'status-fallback' && hit.kind !== 'envelope-shape') continue
          context.report({
            node,
            loc: { start: { line: hit.line, column: 0 }, end: { line: hit.line, column: 1 } },
            messageId: hit.kind === 'status-fallback' ? 'statusFallback' : 'envelopeShape',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
