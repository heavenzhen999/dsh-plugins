/**
 * `pnpm check:config` —— `R-CONFIG` 组配置页规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-config
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rConfigSettingsRegisterFile } from './r-config-settings-register-file.mjs'

const CHECKS = [rConfigSettingsRegisterFile]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:config 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:config', violations, `扫描 ${names.length} 项`))
