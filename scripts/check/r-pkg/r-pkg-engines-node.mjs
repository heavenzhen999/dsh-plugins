/**
 * 规则名称：R-PKG-ENGINES-NODE · Node 版本真源与 engines.node 相容
 *
 * 条款：
 * 各包 `package.json` 的 Node 引擎声明：
 *
 * - `engines.node` 未声明
 * - `engines.node` 的 … 无法解析（必须为合法 npm semver range）
 * - `engines.node` 的 … 与 `.nvmrc` 的 … 不相容
 *
 * 范围：`.nvmrc`、`packages/* /package.json`
 *
 * @module scripts/check/r-pkg/r-pkg-engines-node.mjs
 */

import { join } from 'node:path'
import semver from 'semver'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-ENGINES-NODE'
const NODE_VERSION_FILE = '.nvmrc'

function run() {
  const versionPath = join(REPO_ROOT, NODE_VERSION_FILE)
  if (!fileExists(versionPath)) {
    addUnableToJudge(RULE_NAME, NODE_VERSION_FILE, '缺少 .nvmrc，无法判定 Node 版本相容性（判定无法执行）')
    return
  }
  const version = semver.valid(readText(versionPath).trim())
  if (version === null) {
    addUnableToJudge(
      RULE_NAME,
      NODE_VERSION_FILE,
      '`.nvmrc` 的开发版号无法解析，无法判定 Node 版本相容性（判定无法执行）',
    )
    return
  }
  const majorRange = `${semver.major(version)}.x`
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/package.json`
    const range = pkg.pkg.engines?.node
    if (typeof range !== 'string' || range.trim() === '') {
      addViolation(RULE_NAME, file, '`engines.node` 未声明')
      continue
    }
    const trimmed = range.trim()
    const validRange = semver.validRange(trimmed)
    if (validRange === null) {
      addViolation(RULE_NAME, file, `\`engines.node\` 的 ${trimmed} 无法解析（必须为合法 npm semver range）`)
      continue
    }
    if (!semver.intersects(validRange, majorRange)) {
      addViolation(RULE_NAME, file, `\`engines.node\` 的 ${trimmed} 与 .nvmrc 的 ${version} 不相容`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
