/**
 * 规则名称：R-CODE-SHARED-TYPES-CONFIG-FILE · `shared/types/config.ts` 的文件契约
 *
 * 条款：
 * `shared/types/config.ts` 的文件契约：
 *
 * - shared/types/config.ts 只允许纯类型导入（import type）
 * - 接口 … 必须导出
 * - shared/types/config.ts 只允许按序声明 ConfigValues 与 Config 两个接口
 * - shared/types/config.ts 必须按 ConfigValues → Config 顺序声明两个接口
 * - Config 缺少 ConfigValues 字段：…
 * - Config 多出 ConfigValues 未声明的字段：…
 *
 * 范围：`packages/* /src/shared/types/config.ts`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-code/r-code-shared-types-config-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { isExported, lineOf } from '../../base/scans/module-shape.mjs'

const ORDER = ['ConfigValues', 'Config']

function isPureTypeImport(statement) {
  if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return false
  const clause = statement.importClause
  if (clause === undefined) return false
  if (clause.isTypeOnly) return true
  if (clause.name !== undefined) return false
  const bindings = clause.namedBindings
  if (bindings === undefined || !ts.isNamedImports(bindings)) return false
  return bindings.elements.every((element) => element.isTypeOnly)
}

function interfaceFields(sourceFile, name) {
  for (const statement of sourceFile.statements) {
    if (!ts.isInterfaceDeclaration(statement) || statement.name.text !== name) continue
    return statement.members
      .filter((member) => ts.isPropertySignature(member))
      .map((member) => (member.name && ts.isIdentifier(member.name) ? member.name.text : undefined))
      .filter((item) => item !== undefined)
  }
  return undefined
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/src/shared/types/config.ts`
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, '缺少 src/shared/types/config.ts，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(file, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `配置类型文件无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const interfaces = []
    for (const statement of sf.statements) {
      if (ts.isImportDeclaration(statement)) {
        if (!isPureTypeImport(statement)) {
          addViolation(RULE_NAME, file, 'shared/types/config.ts 只允许纯类型导入（import type）', lineOf(sf, statement))
        }
        continue
      }
      if (ts.isInterfaceDeclaration(statement)) {
        interfaces.push(statement)
        if (!isExported(statement)) {
          addViolation(RULE_NAME, file, `接口 ${statement.name.text} 必须导出`, lineOf(sf, statement))
        }
        continue
      }
      addViolation(
        RULE_NAME,
        file,
        'shared/types/config.ts 只允许按序声明 ConfigValues 与 Config 两个接口',
        lineOf(sf, statement),
      )
    }
    const names = interfaces.map((item) => item.name.text)
    if (names.length !== ORDER.length || names.some((name, index) => name !== ORDER[index])) {
      addViolation(RULE_NAME, file, 'shared/types/config.ts 必须按 ConfigValues → Config 顺序声明两个接口')
    }
    const valueKeys = interfaceFields(sf, 'ConfigValues')
    const configKeys = interfaceFields(sf, 'Config')
    if (valueKeys === undefined || configKeys === undefined) continue
    const values = new Set(valueKeys)
    const configs = new Set(configKeys)
    const missing = [...values].filter((key) => !configs.has(key))
    const extra = [...configs].filter((key) => !values.has(key))
    if (missing.length > 0) addViolation(RULE_NAME, file, `Config 缺少 ConfigValues 字段：${missing.join('、')}`)
    if (extra.length > 0) addViolation(RULE_NAME, file, `Config 多出 ConfigValues 未声明的字段：${extra.join('、')}`)
  }
}
const RULE_NAME = 'R-CODE-SHARED-TYPES-CONFIG-FILE'

export const name = RULE_NAME
export const check = { name, run }
