/**
 * `pnpm check:pkg` —— `R-PKG` 组包与发布规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-pkg
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rPkgEntryIndexFile } from './r-pkg-entry-index-file.mjs'
import { check as rPkgEntryId } from './r-pkg-entry-id.mjs'
import { check as rPkgSrcFacets } from './r-pkg-src-facets.mjs'
import { check as rPkgDeps } from './r-pkg-deps.mjs'
import { check as rPkgTsconfigFile } from './r-pkg-tsconfig-file.mjs'
import { check as rPkgTsdownFile } from './r-pkg-tsdown-file.mjs'
import { check as rPkgVitestFile } from './r-pkg-vitest-file.mjs'
import { check as rPkgEnginesDsh } from './r-pkg-engines-dsh.mjs'
import { check as rPkgEnginesNode } from './r-pkg-engines-node.mjs'
import { check as rPkgInjectClient } from './r-pkg-inject-client.mjs'
import { check as rPkgCordisPatchFile } from './r-pkg-cordis-patch-file.mjs'
import { check as rPkgPublishFields } from './r-pkg-publish-fields.mjs'
import { check as rPkgPublishFiles } from './r-pkg-publish-files.mjs'
import { check as rPkgLocaleFiles } from './r-pkg-locale-files.mjs'
import { check as rPkgIconFile } from './r-pkg-icon-file.mjs'
import { check as rPkgScreenshotsFile } from './r-pkg-screenshots-file.mjs'
import { check as rPkgSharedConfigFile } from './r-pkg-shared-config-file.mjs'
import { check as rPkgMinimalNode } from './r-pkg-minimal-node.mjs'
import { check as rPkgSharedDedupe } from './r-pkg-shared-dedupe.mjs'
import { check as rPkgMirrorRegister } from './r-pkg-mirror-register.mjs'
import { check as rPkgSharedExports } from './r-pkg-shared-exports.mjs'
import { check as rPkgSharedUsage } from './r-pkg-shared-usage.mjs'
import { check as rPkgTsconfigBuildFile } from './r-pkg-tsconfig-build-file.mjs'
import { check as rPkgScriptsCommands } from './r-pkg-scripts-commands.mjs'
import { check as rPkgScriptsPair } from './r-pkg-scripts-pair.mjs'

const CHECKS = [
  rPkgEntryIndexFile,
  rPkgEntryId,
  rPkgSrcFacets,
  rPkgDeps,
  rPkgTsconfigFile,
  rPkgTsdownFile,
  rPkgVitestFile,
  rPkgEnginesDsh,
  rPkgEnginesNode,
  rPkgInjectClient,
  rPkgCordisPatchFile,
  rPkgPublishFields,
  rPkgPublishFiles,
  rPkgLocaleFiles,
  rPkgIconFile,
  rPkgScreenshotsFile,
  rPkgSharedConfigFile,
  rPkgMinimalNode,
  rPkgSharedDedupe,
  rPkgMirrorRegister,
  rPkgSharedExports,
  rPkgSharedUsage,
  rPkgTsconfigBuildFile,
  rPkgScriptsCommands,
  rPkgScriptsPair,
]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:pkg 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:pkg', violations, `扫描 ${names.length} 项`))
