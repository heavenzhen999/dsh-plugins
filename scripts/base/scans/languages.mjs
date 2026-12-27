/**
 * 全局语言集合与共享运行期语言支持面的判定助手。
 *
 * 全局语言集合由 README 文件名与包 locale 文件名的并集得到；基准 `README.md` 记为 `zh`。
 * 共享运行期支持的语言取共享壳层 `SHELL_TEXT` 的键集合。
 *
 * @module scripts/base/scans/languages
 */

import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../ast/typescript.mjs'
import { fileExists, readText, REPO_ROOT, trackableFiles } from '../core/repo.mjs'
import { readmeLanguageOf } from './readme.mjs'

/** 中文基准语言码。 */
export const BASE_LANGUAGE = 'zh'

/** 共享壳层字典唯一真源文件。 */
export const SHARED_SHELL_TEXT_FILE = 'packages/dsh-plugin-shared/src/client/i18n/shell-text.ts'

const ROOT_README = /^README[^/]*\.md$/
const PACKAGE_README = /^packages\/[^/]+\/README[^/]*\.md$/
const PACKAGE_LOCALE = /^packages\/[^/]+\/locale\/([^/]+)\.json$/

/** 语言码排序：基准语言 `zh` 优先，其余按字典序。 */
export function sortLanguageCodes(codes) {
  const languages = new Set(codes)
  const ordered = languages.has(BASE_LANGUAGE) ? [BASE_LANGUAGE] : []
  for (const code of [...languages].filter((code) => code !== BASE_LANGUAGE).sort()) ordered.push(code)
  return ordered
}

/** README 语言码：全局语言码 `zh` 对应基准文件名 `README.md`。 */
export function readmeCodeForLanguage(language) {
  return language === BASE_LANGUAGE ? '' : language
}

/** 全仓语言集合：README 文件名与包 locale 文件名的并集。 */
export function repositoryLanguages() {
  const languages = new Set([BASE_LANGUAGE])
  for (const path of trackableFiles(REPO_ROOT)) {
    if (ROOT_README.test(path) || PACKAGE_README.test(path)) {
      const code = readmeLanguageOf(path)
      if (code !== undefined) languages.add(code === '' ? BASE_LANGUAGE : code)
    } else {
      const match = PACKAGE_LOCALE.exec(path)
      if (match !== null) languages.add(match[1])
    }
  }
  return sortLanguageCodes(languages)
}

/** 共享壳层 `SHELL_TEXT` 声明的运行期语言；文件或结构无法解析时返回 null。 */
export function runtimeSupportedLanguages() {
  const abs = join(REPO_ROOT, SHARED_SHELL_TEXT_FILE)
  if (!fileExists(abs)) return null
  const parsed = parseFile(SHARED_SHELL_TEXT_FILE, readText(abs))
  if (!parsed.ok) return null
  for (const statement of parsed.sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== 'SHELL_TEXT') continue
      if (declaration.initializer === undefined) return null
      let value = declaration.initializer
      if (ts.isAsExpression(value) || ts.isSatisfiesExpression(value)) value = value.expression
      if (!ts.isObjectLiteralExpression(value)) return null
      const codes = []
      for (const property of value.properties) {
        if (ts.isShorthandPropertyAssignment(property)) {
          codes.push(property.name.text)
        } else if (ts.isPropertyAssignment(property)) {
          if (!ts.isIdentifier(property.name) && !ts.isStringLiteral(property.name)) return null
          codes.push(property.name.text)
        } else {
          return null
        }
      }
      return sortLanguageCodes(codes)
    }
  }
  return null
}
