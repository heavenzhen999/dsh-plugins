/**
 * 规则名称：R-PKG-SHARED-DEDUPE · 跨包重复逻辑必须收进共享包
 *
 * 条款：
 * 同一函数体、常量集或正则实现出现在两个及以上包时，必须收进 `dsh-plugin-shared`；各包只允许从共享包导入，不得复制实现。按 token 归一化比对（忽略注释与空白）：函数取块体且语句数 ≥3，常量集取项数 ≥3 的对象/数组字面量（`inject` 不取），正则取具名 `const` 字面量。
 *
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-pkg/r-pkg-shared-dedupe.mjs
 */

import { join } from 'node:path'
import { DUPLICATE_FORM_LABELS, duplicateFormFingerprints } from '../../base/ast/share.mjs'
import { REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SHARED-DEDUPE'

/** 按落点报 `R-PKG-SHARED-DEDUPE`：同一段逻辑出现在两个及以上包。 */
function run() {
  /** @type {Map<string, Array<{ pkg: string, file: string, line: number }>>} */
  const buckets = new Map()
  for (const path of scopedFiles(RULE_NAME)) {
    const pkg = path.split('/')[1]
    for (const fingerprint of duplicateFormFingerprints(join(REPO_ROOT, path))) {
      const key = `${fingerprint.kind}\u0000${fingerprint.key}`
      const members = buckets.get(key) ?? []
      members.push({ pkg, file: path, line: fingerprint.line })
      buckets.set(key, members)
    }
  }
  for (const [key, members] of buckets) {
    const [kind] = key.split('\u0000')
    const dirs = new Set(members.map((member) => member.pkg))
    if (dirs.size < 2) continue
    const label = DUPLICATE_FORM_LABELS[kind]
    for (const member of members) {
      const others = members.filter((other) => other.file !== member.file).map((other) => `${other.file}:${other.line}`)
      const shown = others.slice(0, 3).join('、')
      addViolation(
        RULE_NAME,
        member.file,
        `${label}与 ${shown}${others.length > 3 ? ' 等' : ''} 逐字相同（同一段逻辑出现在 ${dirs.size} 个包）；须收进 dsh-plugin-shared 并由各包导入`,
        member.line,
      )
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
