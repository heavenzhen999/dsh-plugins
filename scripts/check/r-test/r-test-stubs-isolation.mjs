/**
 * 规则名称：R-TEST-STUBS-ISOLATION · 测试替身只供本包测试导入
 *
 * 条款：
 * 测试文件不得 import 本包之外的 `tests/stubs/` 文件；替身只供本包测试使用。`tests/stubs/` 的落点与文件形态由 `.repo-lint.yaml` / `R-REPO-LAYOUT` 判，替身表与文件存在性由 `R-TEST-STUBS-TABLE` 判。
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-test/r-test-stubs-isolation.mjs
 */

import { join, posix } from 'node:path'
import { packages, parseImports, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-TEST-STUBS-ISOLATION'

function run() {
  const byDir = new Map(packages.map((pkg) => [pkg.dir, pkg]))
  for (const path of scopedFiles(RULE_NAME)) {
    const pkg = byDir.get(path.split('/')[1])
    if (pkg === undefined) continue
    const dir = posix.dirname(path)
    for (const { specifier, line } of parseImports(join(REPO_ROOT, path))) {
      const target = specifier.startsWith('.') ? posix.normalize(posix.join(dir, specifier)) : specifier
      const marker = '/tests/stubs/'
      const at = target.indexOf(marker)
      if (at === -1) continue
      const owner = target.slice(0, at).split('/')
      if (owner.length < 2 || owner[0] !== 'packages') continue
      if (owner[1] === pkg.dir) continue
      addViolation(RULE_NAME, path, `测试 import 了别包的 tests/stubs/（${specifier}），替身只供本包测试使用`, line)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
