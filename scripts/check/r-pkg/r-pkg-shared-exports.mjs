/**
 * 规则名称：R-PKG-SHARED-EXPORTS · 共享包出口面固定两个
 *
 * 条款：
 * 共享库 `dsh-plugin-shared` 的出口遵守以下规则：
 *
 * - `exports` 只允许 `"."` 与 `"./client"` 两个出口。
 * - Node 侧面入口不得再导出 `./client/**`。
 *
 * 范围：`packages/dsh-plugin-shared/package.json`、`packages/dsh-plugin-shared/src/index.ts`
 *
 * @module scripts/check/r-pkg/r-pkg-shared-exports.mjs
 */

import { join } from 'node:path'
import { parseImports, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SHARED-EXPORTS'

function run() {
  const shared = packages.find((pkg) => pkg.isShared)
  if (shared === undefined) return
  const keys = Object.keys(shared.pkg.exports ?? {})
  for (const key of keys) {
    if (!['.', './client'].includes(key)) {
      addViolation(
        RULE_NAME,
        `packages/${shared.dir}/package.json`,
        `共享包出现第三出口 ${key}（只允许 "." 与 "./client"）`,
      )
    }
  }
  const nodeEntry = `packages/${shared.dir}/src/index.ts`
  for (const { specifier } of parseImports(join(REPO_ROOT, nodeEntry))) {
    if (specifier.startsWith('./client')) {
      addViolation(RULE_NAME, nodeEntry, `Node 侧面入口不得 re-export ./client/（${specifier}）`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
