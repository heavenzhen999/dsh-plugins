/**
 * 规则名称：R-DOCS-README-LANGUAGES · README 语言集合与导航段一致
 *
 * 条款：
 * 根、插件包与共享库的 README 语言变体集合与语言导航段必须一致（全局语言集合由 README 文件名与 `packages/<dir>/locale/*.json` 文件名并集得到，基准 `README.md` 记为 `zh`）：
 *
 * - 各目录组缺少非基准语言变体 `README.<code>.md`（全局语言集合：…）
 * - 语言导航段与全局语言集合不一致（期望：…）
 *
 * 范围：`README*.md`、`packages/* /README*.md`
 *
 * @module scripts/check/r-docs/r-docs-readme-languages.mjs
 */

import { join } from 'node:path'
import { addViolation } from '../../base/core/violations.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import {
  parseReadmeDocument,
  readmeExpectedPath,
  readmeFilenameFor,
  readmeGroups,
  readmeHeader,
  readmeLanguageOf,
  readmeNavLine,
} from '../../base/scans/readme.mjs'
import { BASE_LANGUAGE, readmeCodeForLanguage, repositoryLanguages } from '../../base/scans/languages.mjs'

const RULE_NAME = 'R-DOCS-README-LANGUAGES'

function run() {
  const paths = scopedFiles(RULE_NAME)
  const { groups } = readmeGroups(paths)
  const languages = repositoryLanguages()
  const readmeCodes = languages.map(readmeCodeForLanguage)
  const names = readmeCodes.map((code) => readmeFilenameFor(code)).join('、')
  for (const group of groups) {
    for (const language of languages) {
      if (language === BASE_LANGUAGE) continue
      const code = readmeCodeForLanguage(language)
      if (group.filesByCode.has(code)) continue
      addViolation(
        RULE_NAME,
        readmeExpectedPath(group.dir, code),
        `缺少对应语言 ${readmeFilenameFor(code)}（全局语言集合：${names}）`,
      )
    }
  }
  for (const path of paths) {
    const code = readmeLanguageOf(path)
    if (code === undefined) continue
    const doc = parseReadmeDocument(readText(join(REPO_ROOT, path)))
    const header = readmeHeader(doc)
    if (header.navText === undefined) continue
    const expectedNav = readmeNavLine(code, readmeCodes)
    if (header.navText !== expectedNav) {
      addViolation(RULE_NAME, path, `语言导航段与全局语言集合不一致（期望：${expectedNav}）`, header.navLine)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
