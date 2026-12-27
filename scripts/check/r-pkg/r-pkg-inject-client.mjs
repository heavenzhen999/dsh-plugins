/**
 * 规则名称：R-PKG-INJECT-CLIENT · inject 与客户端值导入对齐
 *
 * 条款：
 * 插件包 `dsh.client.inject` 与客户端值导入对齐：
 *
 * - `dsh.client.inject` 只列 `@deepseek-ai/dsh-client-*` 客户端平台包。
 * - `src/client/**` 的值导入必须出现在 `dsh.client.inject`（type-only 导入不计）。
 *
 *
 * 范围：`packages/!(dsh-plugin-shared)/package.json`、`packages/!(dsh-plugin-shared)/src/client/** /*.{ts,tsx}`
 *
 *
 * @module scripts/check/r-pkg/r-pkg-inject-client.mjs
 */

import { join } from 'node:path'
import { dirExists, listTrackableFiles, parseImports, REPO_ROOT, TS_FILE, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-INJECT-CLIENT'

const PLATFORM_PREFIX = '@deepseek-ai/dsh-'
const CLIENT_PLATFORM_PREFIX = `${PLATFORM_PREFIX}client-`

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/package.json`
    const { pkg: json } = pkg
    for (const dep of json.dsh?.client?.inject ?? []) {
      if (!dep.startsWith(CLIENT_PLATFORM_PREFIX)) {
        addViolation(RULE_NAME, file, `\`dsh.client.inject\` 出现非客户端平台包 ${dep}`)
      }
    }
    if (json.dsh?.client === undefined) continue
    const clientDir = join(REPO_ROOT, 'packages', pkg.dir, 'src', 'client')
    if (!dirExists(clientDir)) continue
    const declared = new Set(json.dsh?.client?.inject ?? [])
    const missing = new Map()
    for (const path of listTrackableFiles(clientDir)) {
      if (!TS_FILE.test(path)) continue
      for (const found of parseImports(join(REPO_ROOT, path))) {
        if (found.typeOnly || !found.specifier.startsWith(CLIENT_PLATFORM_PREFIX)) continue
        if (declared.has(found.specifier) || missing.has(found.specifier)) continue
        missing.set(found.specifier, `${path}:${found.line}`)
      }
    }
    for (const [dep, at] of missing) {
      addViolation(RULE_NAME, file, `\`${dep}\` 在客户端面被值导入（${at}），未出现在 \`dsh.client.inject\``)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
