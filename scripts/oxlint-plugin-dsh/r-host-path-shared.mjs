/**
 * 规则名称：R-HOST-PATH-SHARED · 路径字面量只落在 `src/shared/`
 *
 * 条款：
 * 路由路径字面量遵守以下规则：
 *
 * - 必须定义在 `packages/<pkg>/src/shared/` 下并以 `as const` 导出，handler 与注册点引用常量。
 * - `src/host/routes/**` 不得出现以 `/` 起头的路径字符串字面量。
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`、`packages/* /src/shared/** /*.ts`
 *
 * @module scripts/oxlint-plugin-dsh/r-host-path-shared.mjs
 */

// 规则 `R-HOST-PATH-SHARED`：路由路径字面量不得落在 src/host/routes 内。

import { toRepoPath } from '../base/rules/targets.mjs'
import { lineOf, walkEstree } from '../base/ast/estree.mjs'
import { routePathLiteralValue, routeShapeHits } from '../base/scans/route-scan.mjs'

const RULE_NAME = 'R-HOST-PATH-SHARED'

/** `src/shared` 内的完整路由路径：`/api/dsh-<pkg>/<action>`。 */
const SHARED_ROUTE_PATH = /^\/api\/dsh-[a-z0-9-]+\/.+$/

/** 路径字面量所在声明必须是顶层 `export const ... as const`。 */
function isExportedAsConst(node, sourceCode) {
  let current = node.parent
  while (current !== undefined && current !== null) {
    if (current.type === 'VariableDeclaration') {
      const parent = current.parent
      if (current.kind !== 'const' || parent?.type !== 'ExportNamedDeclaration' || parent.declaration !== current) {
        return false
      }
      return /\bas\s+const\s*$/.test(sourceCode.getText(current).trim())
    }
    current = current.parent
  }
  return false
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `路由路径字面量不得落在 src/host/routes 内（${RULE_NAME}）` },
    messages: {
      pathLiteral: `路由路径字面量落在 src/host/routes/ 内；路径常量须以 \`as const\` 定义在 src/shared/ 下，handler 与注册点引用常量（${RULE_NAME}）`,
      sharedPathLiteral: `路由路径字面量须以 \`as const\` 导出在 src/shared/ 下（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const inRoutes = rel.includes('/src/host/routes/')
    if (inRoutes) {
      const { hits } = routeShapeHits(context.sourceCode.ast)
      return {
        Program(node) {
          for (const hit of hits) {
            if (hit.kind !== 'path-literal') continue
            context.report({
              node,
              loc: { start: { line: hit.line, column: 0 }, end: { line: hit.line, column: 1 } },
              messageId: 'pathLiteral',
            })
          }
        },
      }
    }
    const reports = []
    walkEstree(context.sourceCode.ast, (node) => {
      const value = routePathLiteralValue(node)
      if (value === undefined || !SHARED_ROUTE_PATH.test(value)) return
      if (isExportedAsConst(node, context.sourceCode)) return
      reports.push({ node, line: lineOf(node) })
    })
    if (reports.length === 0) return {}
    return {
      Program(node) {
        for (const report of reports) {
          context.report({
            node,
            loc: { start: { line: report.line, column: 0 }, end: { line: report.line, column: 1 } },
            messageId: 'sharedPathLiteral',
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
