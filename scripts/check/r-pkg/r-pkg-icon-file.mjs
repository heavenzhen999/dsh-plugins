/**
 * 规则名称：R-PKG-ICON-FILE · 插件包图标固定为 `./icon.svg`
 *
 * 条款：
 * 插件包图标：
 *
 * - `icon` 必须为 `./icon.svg`
 * - `icon.svg` 文件不得超过 256 KiB
 *
 * 范围：`packages/* /package.json`、`packages/* /icon.svg`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-pkg/r-pkg-icon-file.mjs
 */

import { statSync } from 'node:fs'
import { join } from 'node:path'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { fileExists, packages, REPO_ROOT } from '../../base/core/repo.mjs'

const RULE_NAME = 'R-PKG-ICON-FILE'
const PUBLISH_ICON = './icon.svg'
const PUBLISH_ICON_MAX_BYTES = 256 * 1024

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/package.json`
    const iconPath = `packages/${pkg.dir}/icon.svg`
    if (pkg.pkg.icon !== PUBLISH_ICON) {
      addViolation(RULE_NAME, file, '`icon` 必须为 `./icon.svg`')
    }
    const abs = join(REPO_ROOT, iconPath)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, iconPath, '缺少 icon.svg，无法判定图标大小（判定无法执行）')
      continue
    }
    const stat = statSync(abs)
    if (stat.isFile() && stat.size > PUBLISH_ICON_MAX_BYTES) {
      addViolation(RULE_NAME, iconPath, '`icon.svg` 文件不得超过 256 KiB')
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
