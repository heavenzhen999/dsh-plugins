/**
 * 规则名称：R-PKG-ENGINES-DSH · 顶层 engines.dsh 统一
 *
 * 条款：
 * 各插件包 `package.json` 的宿主引擎声明遵守以下规则：
 *
 * - 不得使用废弃的 `dsh.engines` 嵌套声明。
 * - 顶层 `engines.dsh` 必须声明区间。
 * - `engines.dsh` 取值必须与基准声明一致。
 *
 * 范围：`packages/* /package.json`、`!packages/dsh-plugin-shared/package.json`
 *
 * @module scripts/check/r-pkg/r-pkg-engines-dsh.mjs
 */

import { packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-ENGINES-DSH'

function run() {
  const declared = []
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/package.json`
    if (pkg.pkg.dsh?.engines !== undefined) {
      addViolation(RULE_NAME, file, '`dsh.engines` 为废弃的嵌套声明，兼容范围只能写在顶层 `engines.dsh`')
    }
    const range = pkg.pkg.engines?.dsh
    if (typeof range !== 'string' || range.trim() === '') {
      addViolation(RULE_NAME, file, '顶层 `engines.dsh` 未声明取值（判定无法执行：写成 `>=X.Y.Z <X.Y.Z` 形态的区间）')
      continue
    }
    declared.push({ file, value: range.trim() })
  }
  if (declared.length === 0) return
  declared.sort((left, right) => left.file.localeCompare(right.file))
  const canonical = declared[0]
  for (const { file, value } of declared.slice(1)) {
    if (value !== canonical.value) {
      addViolation(
        RULE_NAME,
        file,
        `顶层 \`engines.dsh\` 的取值 ${value} 与 ${canonical.file} 的 ${canonical.value} 不一致`,
      )
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
