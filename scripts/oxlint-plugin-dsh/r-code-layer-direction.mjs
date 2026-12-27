/**
 * 规则名称：R-CODE-LAYER-DIRECTION · 模块层方向矩阵：index 可导入各层，其余层只可导入自身与 shared
 *
 * 条款：
 * 同包源码按 `index`、`host`、`client`、`shared` 四层依赖：
 *
 * - `index` 可导入任意层。
 * - `host` 只可导入 `host` / `shared`。
 * - `client` 只可导入 `client` / `shared`。
 * - `shared` 只可导入 `shared`。
 * - 反向与 `host`/`client` 互导违规；`host/index.ts` 归 `host`；只判同包相对导入、再导出、动态 import 与类型导入。
 *
 *
 * 范围：`packages/* /src/index.ts`、`packages/* /src/host/index.ts`、`packages/* /src/{host,client,shared}/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-layer-direction.mjs
 */

// 规则 `R-CODE-LAYER-DIRECTION`：同包源码按 index / host / client / shared 四层判定依赖方向。

import { toRepoPath } from '../base/rules/targets.mjs'
import { importRecordsOf } from '../base/ast/estree.mjs'
import { resolveImporterTarget } from '../base/scans/source-layout.mjs'

const RULE_NAME = 'R-CODE-LAYER-DIRECTION'

const LAYER_LABELS = {
  index: '入口层',
  host: '主机侧',
  client: '浏览器侧',
  shared: '共用层',
}

/** 各层允许导入的目标层；未列出的目标层一律禁止。 */
const ALLOWED_TARGETS = {
  index: new Set(['index', 'host', 'client', 'shared']),
  host: new Set(['host', 'shared']),
  client: new Set(['client', 'shared']),
  shared: new Set(['shared']),
}

/** 相对本包 `src/` 的路径投影到层；非四层路径返回 undefined。 */
function layerOf(srcRel) {
  if (srcRel === 'index.ts') return 'index'
  if (srcRel === 'host/index.ts') return 'host'
  const top = srcRel.split('/')[0]
  return top === 'host' || top === 'client' || top === 'shared' ? top : undefined
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `同包源码按模块层方向依赖（${RULE_NAME}）` },
    messages: {
      forbidden: `{{from}}不得 import {{to}}（{{specifier}}）（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const importerLayer = layerOf(rel.split('/').slice(3).join('/'))
    return {
      Program(node) {
        for (const { specifier, line } of importRecordsOf(node)) {
          const target = resolveImporterTarget(rel, specifier)
          if (target === undefined) continue
          const targetLayer = layerOf(target.srcRel)
          if (targetLayer === undefined || ALLOWED_TARGETS[importerLayer].has(targetLayer)) continue
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'forbidden',
            data: { from: LAYER_LABELS[importerLayer], to: LAYER_LABELS[targetLayer], specifier },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
