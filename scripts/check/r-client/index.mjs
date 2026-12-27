/**
 * `pnpm check:client` —— `R-CLIENT` 组客户端运行时与界面规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-client
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rClientCssModulesFile } from './r-client-css-modules-file.mjs'
import { check as rClientDisposerEffect } from './r-client-disposer-effect.mjs'
import { check as rClientI18nIndexFile } from './r-client-i18n-index-file.mjs'
import { check as rClientIndexFile } from './r-client-index-file.mjs'
import { check as rClientSharedStyles } from './r-client-shared-styles.mjs'
import { check as rClientSlotContractFile } from './r-client-slot-contract-file.mjs'
import { check as rClientSlotOnce } from './r-client-slot-once.mjs'
import { check as rClientStylesNoImportant } from './r-client-styles-no-important.mjs'

const CHECKS = [
  rClientCssModulesFile,
  rClientDisposerEffect,
  rClientI18nIndexFile,
  rClientIndexFile,
  rClientSharedStyles,
  rClientSlotContractFile,
  rClientSlotOnce,
  rClientStylesNoImportant,
]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:client 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:client', violations, `扫描 ${names.length} 项`))
