/**
 * 规则名称：R-PKG-PUBLISH-FILES · files 发布清单：必选路径、可选路径与禁止条目
 *
 * 条款：
 * `package.json` 的 `files` 约束：
 *
 * - 条目只允许路径字符串，数字等非字符串或未登记条目均不允许
 * - 非共享包必须直接包含必选路径 `lib`、`locale`、`cordis.patch.yml`、`LICENSE`、`THIRD-PARTY-NOTICES.md`、`icon.svg`、`screenshots.json`、`assets`
 * - 包根存在的 `README.md` 与 `README.*.md` 必须直接列入
 * - `SKILL.md` 是唯一可选路径，包根存在 `SKILL.md` 时必须直接列入
 *
 * 范围：`packages/* /package.json`
 *
 * @module scripts/check/r-pkg/r-pkg-publish-files.mjs
 */

import { join } from 'node:path'
import { isReadmeFilename } from '../../base/scans/readme.mjs'
import { REPO_ROOT, trackableFiles, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-PUBLISH-FILES'

const REQUIRED_FILES = [
  'lib',
  'locale',
  'cordis.patch.yml',
  'LICENSE',
  'THIRD-PARTY-NOTICES.md',
  'icon.svg',
  'screenshots.json',
  'assets',
]
const ALLOWED_FILES = new Set([...REQUIRED_FILES, 'SKILL.md'])

function run() {
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/package.json`
    const { pkg: json } = pkg
    const files = Array.isArray(json.files) ? json.files : []
    for (const item of files) {
      if (typeof item !== 'string' || (!ALLOWED_FILES.has(item) && !isReadmeFilename(item))) {
        addViolation(RULE_NAME, file, `\`files\` 出现不允许的条目 ${String(item)}`)
      }
    }
    if (pkg.isShared) continue
    for (const required of REQUIRED_FILES) {
      if (!files.includes(required)) addViolation(RULE_NAME, file, `\`files\` 缺少必选路径 ${required}`)
    }
    const packagePrefix = `packages/${pkg.dir}/`
    const packagePaths = trackableFiles(join(REPO_ROOT, 'packages', pkg.dir))
    const readmeNames = new Set(['README.md'])
    for (const path of packagePaths) {
      if (!path.startsWith(packagePrefix)) continue
      const name = path.slice(packagePrefix.length)
      if (!name.includes('/') && isReadmeFilename(name)) readmeNames.add(name)
    }
    for (const name of [...readmeNames].sort()) {
      if (!files.includes(name)) addViolation(RULE_NAME, file, `\`files\` 缺少 README 路径 ${name}`)
    }
    if (packagePaths.includes(`${packagePrefix}SKILL.md`) && !files.includes('SKILL.md')) {
      addViolation(RULE_NAME, file, '`files` 缺少 `SKILL.md`（包根存在时必须列入）')
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
