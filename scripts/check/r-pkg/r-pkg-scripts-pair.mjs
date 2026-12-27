/**
 * 规则名称：R-PKG-SCRIPTS-PAIR · 包内 `scripts/` 的 `.d.mts` 与同名 `.mjs` 成对
 *
 * 条款：
 * 包内 `scripts/` 下的 `.d.mts` 必须与同名 `.mjs` 成对出现，缺同名 `.mjs` 即违规。平铺形态与后缀由 `.repo-lint.yaml` 判，文件名形态由
 * `R-REPO-NAME-KEBAB` 判，本条只判成对关系。
 *
 * 范围：`packages/* /scripts/** /*.{mjs,d.mts}`
 *
 * @module scripts/check/r-pkg/r-pkg-scripts-pair.mjs
 */

import { join } from 'node:path'
import { packages, REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SCRIPTS-PAIR'

function run() {
  for (const pkg of packages) {
    const prefix = `packages/${pkg.dir}/scripts/`
    const paths = trackableFiles(join(REPO_ROOT, 'packages', pkg.dir, 'scripts'))
    const pathSet = new Set(paths)
    for (const path of paths) {
      const rel = path.slice(prefix.length)
      if (!rel.endsWith('.d.mts')) continue
      const stem = rel.slice(0, -'.d.mts'.length)
      if (!pathSet.has(`${prefix}${stem}.mjs`)) {
        addViolation(RULE_NAME, path, '包内 scripts/ 的 .d.mts 必须与同名 .mjs 成对出现')
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
