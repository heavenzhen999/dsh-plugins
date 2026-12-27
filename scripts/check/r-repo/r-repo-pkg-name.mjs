/**
 * 规则名称：R-REPO-PKG-NAME · 包目录名与 `package.json.name` 同源
 *
 * 条款：
 * 包目录名与 `package.json` 的 `name` 同源：
 *
 * - 包目录名必须与去掉 `@heavenzhen999/` 前缀的 `name` 逐字相同。
 * - 源码直出共享库目录固定为 `dsh-plugin-shared`。
 *
 * 范围：`packages/* /package.json`
 *
 * @module scripts/check/r-repo/r-repo-pkg-name.mjs
 */

import { packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-REPO-PKG-NAME'

const PACKAGE_SCOPE_PREFIX = '@heavenzhen999/'

function run() {
  for (const pkg of packages) {
    const manifest = pkg.pkg
    if (typeof manifest?.name !== 'string' || manifest.name.trim() === '') {
      addUnableToJudge(RULE_NAME, `packages/${pkg.dir}/package.json`, 'package.json 无法读取或缺少 name，判定无法执行')
      continue
    }
    const expected = manifest.name.startsWith(PACKAGE_SCOPE_PREFIX)
      ? manifest.name.slice(PACKAGE_SCOPE_PREFIX.length)
      : manifest.name
    if (expected === pkg.dir) continue
    if (expected === 'dsh-plugin-shared') {
      addViolation(
        RULE_NAME,
        `packages/${pkg.dir}`,
        `源码直出共享库目录固定为 dsh-plugin-shared（实为 packages/${pkg.dir}）`,
      )
      continue
    }
    addViolation(
      RULE_NAME,
      `packages/${pkg.dir}`,
      `包目录名须与 package.json.name 去 ${PACKAGE_SCOPE_PREFIX} 前缀后逐字相同：目录 ${pkg.dir}，包名 ${manifest.name}`,
    )
  }
}

export const name = RULE_NAME
export const check = { name, run }
