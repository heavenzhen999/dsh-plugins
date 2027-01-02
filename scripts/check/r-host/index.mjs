/**
 * `pnpm check:host` —— `R-HOST` 组主机运行时规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-host
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rHostCredentialEgress } from './r-host-credential-egress.mjs'
import { check as rHostDefaultSchema } from './r-host-default-schema.mjs'
import { check as rHostConfigValuePurity } from './r-host-config-value-purity.mjs'
import { check as rHostConfigFile } from './r-host-config-file.mjs'
import { check as rHostCommandsIndexFile } from './r-host-commands-index-file.mjs'
import { check as rHostRoutesIndexFile } from './r-host-routes-index-file.mjs'
import { check as rHostToolsIndexFile } from './r-host-tools-index-file.mjs'

const CHECKS = [
  rHostCredentialEgress,
  rHostDefaultSchema,
  rHostConfigValuePurity,
  rHostConfigFile,
  rHostCommandsIndexFile,
  rHostRoutesIndexFile,
  rHostToolsIndexFile,
]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:host 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:host', violations, `扫描 ${names.length} 项`))
