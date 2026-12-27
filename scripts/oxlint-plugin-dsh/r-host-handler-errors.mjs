/**
 * 规则名称：R-HOST-HANDLER-ERRORS · handler 异常不得穿出到宿主
 *
 * 条款：
 * handler 内错误处理遵守以下规则：
 *
 * - 抛出不得穿出到宿主，抛出点必须就地捕获并转为错误信封。
 * - 契约码经状态表映射到对应状态与 `code`，非契约异常归一为 500 系 `code`。
 * - `src/host/routes/**` 内的 `throw` 必须落在同一文件的 `try { … } catch` 词法包络内。
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-handler-errors.mjs
 */

import { routeShapeHits } from '../base/scans/route-scan.mjs'

const RULE_NAME = 'R-HOST-HANDLER-ERRORS'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `路由抛出点须就地捕获并转为错误信封（${RULE_NAME}）` },
    messages: {
      unwrappedThrow: `\`throw\` 不在就地 \`try\` / \`catch\` 内；抛出点须就地捕获并转为错误信封（${RULE_NAME}）`,
      unreliableMask: `文件结构掩码不可信（字符串 / 块注释未闭合或花括号未配平），路由四类判定无法执行：修正后复跑（${RULE_NAME}）`,
    },
  },
  create(context) {
    const { reliable, hits } = routeShapeHits(context.sourceCode.ast)
    return {
      Program(node) {
        if (!reliable) {
          context.report({
            node,
            loc: { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } },
            messageId: 'unreliableMask',
          })
        }
        for (const hit of hits) {
          if (hit.kind !== 'unwrapped-throw') continue
          context.report({
            node,
            loc: { start: { line: hit.line, column: 0 }, end: { line: hit.line, column: 1 } },
            messageId: 'unwrappedThrow',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
