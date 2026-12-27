/**
 * 规则名称：R-PKG-SHARED-CONFIG-FILE · `shared/config.ts` 与配置类型的文件契约
 *
 * 条款：
 * `shared/config.ts` 的文件契约：
 *
 * - 缺少 `import type { ConfigValues } from './types/config.ts'`
 * - shared/config.ts 只允许纯类型导入（import type）
 * - shared/config.ts 只允许导出 ENTRY_ID 与 CONFIG_DEFAULTS
 * - … 不得写类型注解，统一用 satisfies ConfigValues
 * - ENTRY_ID 必须写成 `export const ENTRY_ID = '<字符串字面量>'`
 * - CONFIG_DEFAULTS 必须写成 `export const CONFIG_DEFAULTS = { ... } satisfies ConfigValues`
 * - shared/config.ts 出现未允许的导出「…」
 * - ENTRY_ID 必须声明在 CONFIG_DEFAULTS 之前
 * - shared/config.ts 只允许类型导入、ENTRY_ID 与 CONFIG_DEFAULTS
 * - shared/config.ts 必须恰好声明一次「…」
 * - shared/config.ts 的值导出只能按 ENTRY_ID、CONFIG_DEFAULTS 顺序声明
 * - ConfigValues 缺少配置默认值键：…
 * - ConfigValues 多出配置默认值未声明的键：…
 *
 * 范围：`packages/* /src/shared/config.ts`、`packages/* /src/shared/types/config.ts`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-pkg/r-pkg-shared-config-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { importRecords, isExported, lineOf, unwrap } from '../../base/scans/module-shape.mjs'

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

function defaultsKeys(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (
        !ts.isIdentifier(declaration.name) ||
        declaration.name.text !== 'CONFIG_DEFAULTS' ||
        declaration.initializer === undefined
      )
        continue
      const initializer = unwrap(declaration.initializer)
      if (!ts.isObjectLiteralExpression(initializer)) return undefined
      const keys = []
      for (const property of initializer.properties) {
        if (property.name === undefined) return undefined
        if (
          ts.isIdentifier(property.name) ||
          ts.isStringLiteral(property.name) ||
          ts.isNoSubstitutionTemplateLiteral(property.name)
        ) {
          keys.push(property.name.text)
        }
      }
      return keys
    }
  }
  return undefined
}

function configValueKeys(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isInterfaceDeclaration(statement) || statement.name.text !== 'ConfigValues') continue
    return statement.members
      .filter((member) => ts.isPropertySignature(member))
      .map((member) => (member.name && ts.isIdentifier(member.name) ? member.name.text : undefined))
      .filter((item) => item !== undefined)
  }
  return undefined
}

const RULE_NAME = 'R-PKG-SHARED-CONFIG-FILE'

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/src/shared/config.ts`
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, '缺少 src/shared/config.ts，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(file, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `共享配置无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const imports = importRecords(sf)
    const configTypeImport = imports.find(
      (item) => item.moduleSpecifier === './types/config.ts' && item.importedName === 'ConfigValues' && item.typeOnly,
    )
    if (configTypeImport === undefined) {
      addViolation(RULE_NAME, file, "缺少 `import type { ConfigValues } from './types/config.ts'`")
    }
    const entries = []
    let lastValueOffset = -1
    for (const statement of sf.statements) {
      if (ts.isImportDeclaration(statement)) {
        if (!isPureTypeImport(statement)) {
          addViolation(RULE_NAME, file, 'shared/config.ts 只允许纯类型导入（import type）', lineOf(sf, statement))
        }
        continue
      }
      if (ts.isVariableStatement(statement) && isExported(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name) || declaration.initializer === undefined) {
            addViolation(
              RULE_NAME,
              file,
              'shared/config.ts 只允许导出 ENTRY_ID 与 CONFIG_DEFAULTS',
              lineOf(sf, statement),
            )
            continue
          }
          const name = declaration.name.text
          entries.push({ name, statement, offset: statement.getStart(sf) })
          if (declaration.type !== undefined) {
            addViolation(
              RULE_NAME,
              file,
              `${name} 不得写类型注解，统一用 satisfies ConfigValues`,
              lineOf(sf, declaration),
            )
          }
          if (name === 'ENTRY_ID') {
            if (!ts.isStringLiteral(declaration.initializer)) {
              addViolation(
                RULE_NAME,
                file,
                "ENTRY_ID 必须写成 `export const ENTRY_ID = '<字符串字面量>'`",
                lineOf(sf, declaration),
              )
            }
          } else if (name === 'CONFIG_DEFAULTS') {
            const initializer = declaration.initializer
            const ok =
              ts.isSatisfiesExpression(initializer) &&
              ts.isObjectLiteralExpression(initializer.expression) &&
              initializer.type.getText(sf).replace(/\s+/g, '') === 'ConfigValues'
            if (!ok) {
              addViolation(
                RULE_NAME,
                file,
                'CONFIG_DEFAULTS 必须写成 `export const CONFIG_DEFAULTS = { ... } satisfies ConfigValues`',
                lineOf(sf, declaration),
              )
            }
          } else {
            addViolation(RULE_NAME, file, `shared/config.ts 出现未允许的导出「${name}」`, lineOf(sf, declaration))
          }
        }
        if (statement.getStart(sf) < lastValueOffset) {
          addViolation(RULE_NAME, file, 'ENTRY_ID 必须声明在 CONFIG_DEFAULTS 之前', lineOf(sf, statement))
        }
        lastValueOffset = statement.getStart(sf)
        continue
      }
      addViolation(
        RULE_NAME,
        file,
        'shared/config.ts 只允许类型导入、ENTRY_ID 与 CONFIG_DEFAULTS',
        lineOf(sf, statement),
      )
    }
    const names = entries.map((entry) => entry.name)
    for (const required of ['ENTRY_ID', 'CONFIG_DEFAULTS']) {
      const count = names.filter((name) => name === required).length
      if (count !== 1) addViolation(RULE_NAME, file, `shared/config.ts 必须恰好声明一次「${required}」`)
    }
    if (names[0] !== 'ENTRY_ID' || names[1] !== 'CONFIG_DEFAULTS' || names.length !== 2) {
      addViolation(RULE_NAME, file, 'shared/config.ts 的值导出只能按 ENTRY_ID、CONFIG_DEFAULTS 顺序声明')
    }

    const typeFile = `packages/${pkg.dir}/src/shared/types/config.ts`
    const typeAbs = join(REPO_ROOT, typeFile)
    if (!fileExists(typeAbs)) {
      addUnableToJudge(RULE_NAME, typeFile, '缺少 src/shared/types/config.ts，无法判定文件契约（判定无法执行）')
      continue
    }
    const typeParsed = parseFile(typeFile, readText(typeAbs))
    if (!typeParsed.ok) {
      addUnableToJudge(RULE_NAME, typeFile, `共享配置类型无法解析：${typeParsed.message}`, typeParsed.line)
      continue
    }
    const defaultKeys = defaultsKeys(sf)
    const valueKeys = configValueKeys(typeParsed.sourceFile)
    if (defaultKeys === undefined || valueKeys === undefined) continue
    const defaults = new Set(defaultKeys)
    const values = new Set(valueKeys)
    const missing = [...defaults].filter((key) => !values.has(key))
    const extra = [...values].filter((key) => !defaults.has(key))
    if (missing.length > 0) addViolation(RULE_NAME, typeFile, `ConfigValues 缺少配置默认值键：${missing.join('、')}`)
    if (extra.length > 0)
      addViolation(RULE_NAME, typeFile, `ConfigValues 多出配置默认值未声明的键：${extra.join('、')}`)
  }
}

export const name = RULE_NAME
export const check = { name, run }
