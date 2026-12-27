/**
 * 规则名称：R-CODE-SHARED-TYPES-FORMAT · 共享类型目录的纯类型格式
 *
 * 条款：
 * 共享类型目录只承载纯类型内容：
 *
 * - 旧单文件 shared/types.ts 必须删除
 * - shared/types 目录只允许纯类型导入（import type）
 * - shared/types 目录只允许类型导入与 type / interface 声明（纯类型文件，零运行时值）
 *
 * 范围：`packages/* /src/shared/types/** /*.ts`、`packages/* /src/shared/types.ts`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-code/r-code-shared-types-format.mjs
 */

import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { fileExists, packages, readText, REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { lineOf } from '../../base/scans/module-shape.mjs'

const RULE_NAME = 'R-CODE-SHARED-TYPES-FORMAT'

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

function isPureTypeExport(statement) {
  if (!ts.isExportDeclaration(statement)) return false
  if (statement.isTypeOnly) return true
  const clause = statement.exportClause
  if (clause === undefined || !ts.isNamedExports(clause)) return false
  return clause.elements.every((element) => element.isTypeOnly)
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const legacy = `packages/${pkg.dir}/src/shared/types.ts`
    if (fileExists(join(REPO_ROOT, legacy))) addViolation(RULE_NAME, legacy, '旧单文件 shared/types.ts 必须删除')
    for (const required of ['index.ts', 'config.ts']) {
      const file = `packages/${pkg.dir}/src/shared/types/${required}`
      if (!fileExists(join(REPO_ROOT, file)))
        addUnableToJudge(RULE_NAME, file, `缺少 src/shared/types/${required}，无法判定文件契约（判定无法执行）`)
    }
  }

  const files = trackableFiles(REPO_ROOT, (path) => /^packages\/[^/]+\/src\/shared\/types\/.+\.ts$/.test(path))
  for (const file of files) {
    const parsed = parseFile(file, readText(join(REPO_ROOT, file)))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `共享类型文件无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    for (const statement of sf.statements) {
      if (ts.isImportDeclaration(statement)) {
        if (!isPureTypeImport(statement)) {
          addViolation(RULE_NAME, file, 'shared/types 目录只允许纯类型导入（import type）', lineOf(sf, statement))
        }
        continue
      }
      if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) continue
      if (isPureTypeExport(statement)) continue
      addViolation(
        RULE_NAME,
        file,
        'shared/types 目录只允许类型导入与 type / interface 声明（纯类型文件，零运行时值）',
        lineOf(sf, statement),
      )
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
