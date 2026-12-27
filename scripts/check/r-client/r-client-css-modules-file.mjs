/**
 * 规则名称：R-CLIENT-CSS-MODULES-FILE · `css-modules.d.ts` 的文件契约
 *
 * 条款：
 * `css-modules.d.ts` 的文件契约：
 *
 * - css-modules.d.ts 顶层只允许 declare module 声明
 * - css-modules.d.ts 必须恰好包含两个 declare module 声明块
 * - 两个声明必须依次为 '*.module.css' 与 '*.css'
 * - `'*.module.css'` 必须声明 `const classes: Record<string, string>` 并 `export default classes`
 * - `'*.css'` 必须是无模块体的 side-effect 声明
 *
 * 范围：`packages/* /src/client/contracts/css-modules.d.ts`
 *
 * @module scripts/check/r-client/r-client-css-modules-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { lineOf } from '../../base/scans/module-shape.mjs'

function isModuleDeclaration(statement) {
  return (
    ts.isModuleDeclaration(statement) &&
    statement.name !== undefined &&
    (ts.isStringLiteral(statement.name) || ts.isNoSubstitutionTemplateLiteral(statement.name))
  )
}

function moduleName(statement) {
  return statement.name.text
}

function validModuleCssBody(statement) {
  if (!statement.body || !ts.isModuleBlock(statement.body)) return false
  const statements = statement.body.statements
  if (statements.length !== 2) return false
  const [variable, exportAssignment] = statements
  if (!ts.isVariableStatement(variable)) return false
  if (variable.declarationList.declarations.length !== 1) return false
  const declaration = variable.declarationList.declarations[0]
  if (!ts.isIdentifier(declaration.name) || declaration.name.text !== 'classes') return false
  if (declaration.type === undefined) return false
  const typeText = declaration.type.getText(statement.getSourceFile()).replace(/\s+/g, '')
  if (typeText !== 'Record<string,string>') return false
  if (!ts.isExportAssignment(exportAssignment) || exportAssignment.isExportEquals) return false
  return ts.isIdentifier(exportAssignment.expression) && exportAssignment.expression.text === 'classes'
}

function run() {
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/src/client/contracts/css-modules.d.ts`
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, '缺少 src/client/contracts/css-modules.d.ts，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(file, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `CSS 模块声明无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const modules = []
    for (const statement of sf.statements) {
      if (isModuleDeclaration(statement)) {
        modules.push(statement)
        continue
      }
      addViolation(RULE_NAME, file, 'css-modules.d.ts 顶层只允许 declare module 声明', lineOf(sf, statement))
    }
    if (modules.length !== 2) {
      addViolation(RULE_NAME, file, 'css-modules.d.ts 必须恰好包含两个 declare module 声明块')
      continue
    }
    const [moduleCss, css] = modules
    if (moduleName(moduleCss) !== '*.module.css' || moduleName(css) !== '*.css') {
      addViolation(RULE_NAME, file, "两个声明必须依次为 '*.module.css' 与 '*.css'")
    }
    if (!validModuleCssBody(moduleCss)) {
      addViolation(
        RULE_NAME,
        file,
        "`'*.module.css'` 必须声明 `const classes: Record<string, string>` 并 `export default classes`",
      )
    }
    if (css.body !== undefined) {
      addViolation(RULE_NAME, file, "`'*.css'` 必须是无模块体的 side-effect 声明")
    }
  }
}

const RULE_NAME = 'R-CLIENT-CSS-MODULES-FILE'

export const name = RULE_NAME
export const check = { name, run }
