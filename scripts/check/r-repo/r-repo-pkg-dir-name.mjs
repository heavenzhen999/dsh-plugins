/**
 * 规则名称：R-REPO-PKG-DIR-NAME · 包目录名形态：`dsh-` 前缀 kebab-case
 *
 * 条款：
 * `packages/` 下每个包目录名必须以 `dsh-` 开头且为 kebab-case（小写字母、数字、连字符）。
 *
 * 范围：`packages/* /package.json`
 *
 * @module scripts/check/r-repo/r-repo-pkg-dir-name.mjs
 */

import { packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-REPO-PKG-DIR-NAME'

const PACKAGE_DIR_NAME = /^dsh-[a-z0-9]+(?:-[a-z0-9]+)*$/

function run() {
  for (const pkg of packages) {
    if (PACKAGE_DIR_NAME.test(pkg.dir)) continue
    addViolation(RULE_NAME, `packages/${pkg.dir}`, `包目录名须以 dsh- 开头且为 kebab-case：packages/${pkg.dir}`)
  }
}

export const name = RULE_NAME
export const check = { name, run }
