/**
 * `pnpm check:repo` —— `R-REPO` 组仓库基线规则入口。
 *
 * 规则文件由本入口直接静态导入，按规则文件名顺序执行；可传规则名过滤。
 *
 * @module scripts/check/r-repo
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rRepoLayout } from './r-repo-layout.mjs'
import { check as rRepoNameKebab } from './r-repo-name-kebab.mjs'
import { check as rRepoPathDepth } from './r-repo-path-depth.mjs'
import { check as rRepoPathNoRepeat } from './r-repo-path-no-repeat.mjs'
import { check as rRepoPkgDirName } from './r-repo-pkg-dir-name.mjs'
import { check as rRepoPkgName } from './r-repo-pkg-name.mjs'

const CHECKS = [rRepoLayout, rRepoNameKebab, rRepoPathDepth, rRepoPathNoRepeat, rRepoPkgDirName, rRepoPkgName]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:repo 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:repo', violations, `扫描 ${names.length} 项`))
