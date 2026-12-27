/**
 * 规则名称：R-PKG-LOCALE-FILES · 插件包 locale 语言文件集合
 *
 * 条款：
 * 插件包 `locale` 目录的语言文件：
 *
 * - `locale` 缺少全局语言文件 `<lang>.json`（全局语言集合：…）
 *
 * 范围：`packages/!(dsh-plugin-shared)/locale/*.json`
 *
 * @module scripts/check/r-pkg/r-pkg-locale-files
 */

import { join } from 'node:path'
import { addViolation } from '../../base/core/violations.mjs'
import { fileExists, packages, REPO_ROOT } from '../../base/core/repo.mjs'
import { repositoryLanguages } from '../../base/scans/languages.mjs'

const RULE_NAME = 'R-PKG-LOCALE-FILES'

function run() {
  const languages = repositoryLanguages()
  const names = languages.map((language) => `${language}.json`).join('、')
  for (const pkg of packages) {
    if (pkg.isShared) continue
    for (const language of languages) {
      const path = `packages/${pkg.dir}/locale/${language}.json`
      if (!fileExists(join(REPO_ROOT, path))) {
        addViolation(RULE_NAME, path, `locale 缺少全局语言文件 ${language}.json（全局语言集合：${names}）`)
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
