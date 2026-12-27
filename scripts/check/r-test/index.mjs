/**
 * `pnpm check:test` —— `R-TEST` 组测试规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-test
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rTestStubsIsolation } from './r-test-stubs-isolation.mjs'
import { check as rTestStubsTable } from './r-test-stubs-table.mjs'
import { check as rTestImportFace } from './r-test-import-face.mjs'
import { check as rTestRootPlacement } from './r-test-root-placement.mjs'
import { check as rTestDegradeCoverage } from './r-test-degrade-coverage.mjs'

const CHECKS = [rTestStubsIsolation, rTestStubsTable, rTestImportFace, rTestRootPlacement, rTestDegradeCoverage]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:test 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:test', violations, `扫描 ${names.length} 项`))
