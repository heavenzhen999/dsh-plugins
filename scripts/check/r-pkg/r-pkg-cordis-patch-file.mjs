/**
 * 规则名称：R-PKG-CORDIS-PATCH-FILE · 插件包 `cordis.patch.yml` 的文件契约
 *
 * 条款：
 * 插件包 `cordis.patch.yml` 的结构契约：
 *
 * - `cordis.patch.yml` 顶层必须为非空对象数组
 * - `insert` 必须为对象数组
 * - 必须恰有一条 `name` 为本包名的 insert 条目（当前 … 条）
 *
 * 范围：`packages/!(dsh-plugin-shared)/cordis.patch.yml`
 *
 * @module scripts/check/r-pkg/r-pkg-cordis-patch-file.mjs
 */

import { join } from 'node:path'
import { parse } from 'yaml'
import { fileExists, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-CORDIS-PATCH-FILE'
const PATCH_FILE = 'cordis.patch.yml'

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/${PATCH_FILE}`
    const abs = join(REPO_ROOT, 'packages', pkg.dir, PATCH_FILE)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, '缺少 cordis.patch.yml，无法判定 patch 文件契约（判定无法执行）')
      continue
    }
    let operations
    try {
      operations = parse(readText(abs))
    } catch {
      addUnableToJudge(RULE_NAME, file, '`cordis.patch.yml` 解析失败，无法判定 patch 文件契约（判定无法执行）')
      continue
    }
    if (!Array.isArray(operations) || operations.length === 0 || !operations.every(isPlainObject)) {
      addViolation(RULE_NAME, file, '`cordis.patch.yml` 顶层必须为非空对象数组')
      continue
    }
    let invalidInsert = false
    for (const operation of operations) {
      if (!Object.prototype.hasOwnProperty.call(operation, 'insert')) continue
      if (!Array.isArray(operation.insert) || !operation.insert.every(isPlainObject)) invalidInsert = true
    }
    if (invalidInsert) addViolation(RULE_NAME, file, '`insert` 必须为对象数组')
    let ownEntryCount = 0
    for (const operation of operations) {
      if (!Array.isArray(operation.insert)) continue
      for (const entry of operation.insert) {
        if (isPlainObject(entry) && entry.name === pkg.name) ownEntryCount += 1
      }
    }
    if (ownEntryCount !== 1) {
      addViolation(RULE_NAME, file, `必须恰有一条 \`name\` 为本包名的 insert 条目（当前 ${ownEntryCount} 条）`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
