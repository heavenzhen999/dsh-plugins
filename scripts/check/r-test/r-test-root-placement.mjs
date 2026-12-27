/**
 * 规则名称：R-TEST-ROOT-PLACEMENT · 留 `tests/` 根的唯一判据
 *
 * 条款：
 * spec 允许留在 `tests/` 根，当且仅当它的可归属面为 0 个（走替身或集成路径，或不 import `src/`）或两个及以上（横跨两个及以上面）。可归属面恰好 1 个的 spec 不得留根，必须下沉到该面目录。面集合与 `R-TEST-IMPORT-FACE` 同口径：包入口 `src/index.ts`、`src/host/index.ts` 与 `src/shared/` 不计。
 *
 * 范围：`packages/* /tests/*.spec.{ts,tsx}`
 *
 * @module scripts/check/r-test/r-test-root-placement.mjs
 */

import { specFaces } from '../../base/scans/test-faces.mjs'
import { packages } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-TEST-ROOT-PLACEMENT'

function run() {
  const byDir = new Map(packages.map((pkg) => [pkg.dir, pkg]))
  for (const path of scopedFiles(RULE_NAME)) {
    const pkg = byDir.get(path.split('/')[1])
    if (pkg === undefined) continue
    // 留在 tests/ 根：根 spec 可归属面恰好 1 个即违规，0 个（走替身或集成路径）或
    // ≥2 个（跨面）合法。
    if (specFaces(pkg, path).size === 1) {
      addViolation(RULE_NAME, path, '留在 tests/ 根但只 import 单一面，应下沉到该面目录')
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
