/**
 * 跨包共享判据的 TypeScript AST 与指纹扫描助手。
 *
 * 提供函数/常量/正则指纹、逐字镜像分组与共享出口使用面解析；只返回结构化结果，不拼消息。
 *
 * @module scripts/base/ast/share
 */

import { join, posix } from 'node:path'
import ts from 'typescript'

import { SCRIPT_TARGET } from './typescript.mjs'
import { fileExists, readText, REPO_ROOT } from '../core/repo.mjs'

/** `R-PKG-SHARED-DEDUPE` 的函数体档位：体内语句少于 3 条的守门 / 取值助手不构成共享逻辑。 */
export const MIN_FUNCTION_STATEMENTS = 3

/** `R-PKG-SHARED-DEDUPE` 的常量集档位：字面量项少于 3 项的常量不构成「集合」。 */
export const MIN_CONST_ITEMS = 3

/**
 * 不按常量集判定的契约声明位：各包对宿主的依赖声明是包**各自**的契约，
 * 值相同是依赖面巧合而非复制逻辑（抽取会把独立声明绑成一处）。
 */
export const CONTRACT_CONST_POSITIONS = Object.freeze(['inject'])

/**
 * 三种重复形态的显示名（`R-PKG-SHARED-DEDUPE`），键为指纹的 `kind`。
 */
export const DUPLICATE_FORM_LABELS = Object.freeze({
  function: '函数体',
  const: '常量集',
  regex: '正则',
})

/**
 * 把一段代码按 token 归一化：注释与空白不参与比对，字符串 / 正则 / 模板正文原样保留。
 *
 * @param {string} text - 待归一化的源码片段。
 * @param {boolean} [tsx] - 是否按 `.tsx` 词法（含 JSX）扫描。
 * @returns {string} 以单空格连接的 token 序列。
 */
export function normalizeCode(text, tsx = false) {
  const scanner = ts.createScanner(
    SCRIPT_TARGET,
    true,
    tsx ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard,
    text,
  )
  const tokens = []
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    tokens.push(scanner.getTokenText())
  }
  return tokens.join(' ')
}

/**
 * 一个文件的全部重复形态指纹（`R-PKG-SHARED-DEDUPE`）。
 *
 * 三形态的取面：
 * - `function`：函数声明 / 函数表达式 / 箭头函数 / 方法 / 访问器 / 构造器的**块体**，
 *   且体内语句数 ≥ `MIN_FUNCTION_STATEMENTS`；取的是体本身，故参数表不同不影响比对。
 * - `const`：`const <标识符> = {…}` / `[… ]` 的**字面量**，项数 ≥ `MIN_CONST_ITEMS`；
 *   契约声明位（`CONTRACT_CONST_POSITIONS`）不取。字面量嵌套在调用实参里（如 `Schema.object({…})`）
 *   不是「常量集」形态，不取。
 * - `regex`：`const <标识符> = /…/` 的**具名常量**；写在调用实参里的行内正则不取。
 *
 * @param {string} abs - 文件绝对路径。
 * @returns {Array<{ kind: 'function' | 'const' | 'regex', key: string, line: number }>}
 */
export function duplicateFormFingerprints(abs) {
  const text = readText(abs)
  const tsx = abs.endsWith('.tsx')
  const sourceFile = ts.createSourceFile(abs, text, SCRIPT_TARGET, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  /** @type {Array<{ kind: 'function' | 'const' | 'regex', key: string, line: number }>} */
  const fingerprints = []
  const lineOf = (node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
  const visit = (node) => {
    if (fnPredicates.some((predicate) => predicate(node)) && node.body !== undefined && ts.isBlock(node.body)) {
      if (node.body.statements.length >= MIN_FUNCTION_STATEMENTS) {
        fingerprints.push({
          kind: 'function',
          key: normalizeCode(node.body.getText(sourceFile), tsx),
          line: lineOf(node.body),
        })
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer !== undefined) {
      const name = ts.isIdentifier(node.name) ? node.name.text : ''
      const init = node.initializer
      if (ts.isObjectLiteralExpression(init) || ts.isArrayLiteralExpression(init)) {
        const items = ts.isObjectLiteralExpression(init) ? init.properties.length : init.elements.length
        if (items >= MIN_CONST_ITEMS && !CONTRACT_CONST_POSITIONS.includes(name)) {
          fingerprints.push({ kind: 'const', key: normalizeCode(init.getText(sourceFile), tsx), line: lineOf(init) })
        }
      } else if (name !== '' && ts.isRegularExpressionLiteral(init)) {
        fingerprints.push({ kind: 'regex', key: normalizeCode(init.getText(sourceFile), tsx), line: lineOf(init) })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return fingerprints
}

/** 函数形态的节点谓词集（`R-PKG-SHARED-DEDUPE` 的函数体面）。 */
const fnPredicates = [
  ts.isFunctionDeclaration,
  ts.isFunctionExpression,
  ts.isArrowFunction,
  ts.isMethodDeclaration,
  ts.isConstructorDeclaration,
  ts.isGetAccessorDeclaration,
  ts.isSetAccessorDeclaration,
]

/**
 * 把可入库源码面按「包根相对路径 + 归一化后文本」归组，取两个包以上的组（`R-PKG-MIRROR-REGISTER`）。
 *
 * 「逐字镜像」的判定口径：**去注释与空白后代码文本逐字相同**。文件头注释里的 `@module`
 * 与包名因此不参与比对——各包自持的镜像文件正是靠这一点才构成同一形态。
 *
 * @param {string[]} paths - 仓库根相对的可入库路径（限 `packages/<包>/src/**`）。
 * @returns {Array<{ relPath: string, members: Array<{ pkg: string, file: string }> }>}
 */
export function mirrorGroups(paths) {
  /** @type {Map<string, { relPath: string, byPkg: Map<string, string>, byText: Map<string, Set<string>> }>} */
  const groups = new Map()
  for (const path of paths) {
    const match = /^packages\/([^/]+)\/(.+)$/.exec(path)
    if (match === null) continue
    const [, pkg, relPath] = match
    const text = normalizeCode(readText(join(REPO_ROOT, path)), path.endsWith('.tsx'))
    let group = groups.get(relPath)
    if (group === undefined) {
      group = { relPath, byPkg: new Map(), byText: new Map() }
      groups.set(relPath, group)
    }
    group.byPkg.set(pkg, path)
    const sameText = group.byText.get(text) ?? new Set()
    sameText.add(pkg)
    group.byText.set(text, sameText)
  }
  const mirrored = []
  for (const group of groups.values()) {
    for (const pkgs of group.byText.values()) {
      if (pkgs.size < 2) continue
      mirrored.push({
        relPath: group.relPath,
        members: [...pkgs].sort().map((pkg) => ({ pkg, file: group.byPkg.get(pkg) })),
      })
    }
  }
  return mirrored.sort((a, b) => a.relPath.localeCompare(b.relPath))
}

/**
 * 共享包入口的值导出名（`R-PKG-SHARED-USAGE`）：`export { A, B as C }` / `export * as ns` /
 * `export const|function|class`，并递归展开 `export * from './x.ts'`。
 *
 * `export type { … }` 与 specifier 上的 `type` 前缀一律不计：编译期面没有运行时行为可断言，
 * 不在「对应 spec」的判定面内。
 *
 * @param {string[]} entryFiles - 仓库根相对的入口文件路径（共享包的两个出口源）。
 * @returns {Map<string, string>} 导出名 → 声明所在文件（仓库根相对）。
 */
export function valueExportNames(entryFiles) {
  /** @type {Map<string, string>} */
  const exports = new Map()
  const visited = new Set()
  const walk = (file) => {
    if (visited.has(file)) return
    visited.add(file)
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) return
    const sourceFile = ts.createSourceFile(abs, readText(abs), SCRIPT_TARGET, true, ts.ScriptKind.TS)
    for (const statement of sourceFile.statements) {
      if (ts.isExportDeclaration(statement)) {
        const clause = statement.exportClause
        if (clause === undefined) {
          const specifier = statement.moduleSpecifier?.text
          if (specifier !== undefined) walk(posix.normalize(posix.join(posix.dirname(file), specifier)))
          continue
        }
        if (ts.isNamedExports(clause)) {
          for (const element of clause.elements) {
            if (statement.isTypeOnly || element.isTypeOnly) continue
            exports.set(element.name.text, file)
          }
        } else if (ts.isNamespaceExport(clause)) {
          exports.set(clause.name.text, file)
        }
        continue
      }
      if (!hasExportModifier(statement)) continue
      if (ts.isVariableStatement(statement)) {
        if ((statement.declarationList.flags & ts.NodeFlags.Const) === 0) continue
        for (const declaration of statement.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name)) exports.set(declaration.name.text, file)
        }
      } else if (statement.name !== undefined && ts.isIdentifier(statement.name)) {
        exports.set(statement.name.text, file)
      }
    }
  }
  for (const entry of entryFiles) walk(entry)
  return exports
}

/** 语句是否带 `export` 修饰符（`valueExportNames()` 的本地声明面）。 */
function hasExportModifier(statement) {
  const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined
  return (modifiers ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
}

/**
 * 从一批文件里统计「从共享包导入了某个名字」的消费面（`R-PKG-SHARED-USAGE` 的使用方判据）。
 *
 * 计三种语句：`import { A } from '<共享包>'`、`import * as ns from '<共享包>'`（计 `ns`）、
 * `export { A } from '<共享包>'`（再导出同样构成使用方）。类型专用名字不计。
 *
 * @param {string[]} paths - 仓库根相对的文件面（消费包的 `src/**` 与 `tests/**`）。
 * @param {string[]} specifiers - 共享包的两个入口说明符。
 * @returns {Map<string, Set<string>>} 导入名 → 消费文件集合。
 */
export function sharedImportMap(paths, specifiers) {
  /** @type {Map<string, Set<string>>} */
  const byName = new Map()
  const record = (name, file) => {
    const files = byName.get(name) ?? new Set()
    files.add(file)
    byName.set(name, files)
  }
  const wanted = new Set(specifiers)
  for (const path of paths) {
    const abs = join(REPO_ROOT, path)
    if (!fileExists(abs)) continue
    const sourceFile = ts.createSourceFile(
      abs,
      readText(abs),
      SCRIPT_TARGET,
      true,
      abs.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )
    for (const statement of sourceFile.statements) {
      if (ts.isImportDeclaration(statement)) {
        if (!wanted.has(statement.moduleSpecifier.text)) continue
        const bindings = statement.importClause?.namedBindings
        if (bindings === undefined) continue
        if (ts.isNamespaceImport(bindings)) record(bindings.name.text, path)
        if (ts.isNamedImports(bindings)) {
          for (const element of bindings.elements) {
            if (element.isTypeOnly) continue
            record(element.propertyName?.text ?? element.name.text, path)
          }
        }
        continue
      }
      if (
        ts.isExportDeclaration(statement) &&
        statement.moduleSpecifier !== undefined &&
        wanted.has(statement.moduleSpecifier.text)
      ) {
        const clause = statement.exportClause
        if (clause === undefined || !ts.isNamedExports(clause)) continue
        for (const element of clause.elements) {
          if (statement.isTypeOnly || element.isTypeOnly) continue
          record(element.propertyName?.text ?? element.name.text, path)
        }
      }
    }
  }
  return byName
}

/**
 * 文件里声明的模块名与「其它顶层语句」计数（`R-PKG-MIRROR-REGISTER` 的 CSS 模块垫片伴随断言）。
 *
 * @param {string} abs - 文件绝对路径。
 * @returns {{ names: string[], otherStatements: number }} `declare module '<名>'` 的模块名集合与其余顶层语句数。
 */
export function declaredModuleNames(abs) {
  const sourceFile = ts.createSourceFile(abs, readText(abs), SCRIPT_TARGET, true, ts.ScriptKind.TS)
  const names = []
  let otherStatements = 0
  for (const statement of sourceFile.statements) {
    if (
      ts.isModuleDeclaration(statement) &&
      ts.isStringLiteral(statement.name) &&
      (statement.flags & ts.NodeFlags.GlobalAugmentation) === 0
    ) {
      names.push(statement.name.text)
      continue
    }
    otherStatements += 1
  }
  return { names, otherStatements }
}

/**
 * 文件从指定说明符导入或再导出的名字集合（`R-PKG-MIRROR-REGISTER` 的槽座位伴随断言）。
 *
 * @param {string} abs - 文件绝对路径。
 * @param {string[]} specifiers - 允许的说明符集合（共享包两个入口）。
 * @returns {Set<string>} 名字集合；`import type {}` 的空清单不产生名字。
 */
export function importedNames(abs, specifiers) {
  const wanted = new Set(specifiers)
  const sourceFile = ts.createSourceFile(abs, readText(abs), SCRIPT_TARGET, true, ts.ScriptKind.TS)
  const names = new Set()
  for (const statement of sourceFile.statements) {
    const moduleSpecifier = statement.moduleSpecifier
    if (moduleSpecifier === undefined || !ts.isStringLiteral(moduleSpecifier) || !wanted.has(moduleSpecifier.text))
      continue
    if (ts.isImportDeclaration(statement)) {
      const bindings = statement.importClause?.namedBindings
      if (bindings !== undefined && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) names.add(element.propertyName?.text ?? element.name.text)
      }
      if (bindings !== undefined && ts.isNamespaceImport(bindings)) names.add(bindings.name.text)
      continue
    }
    if (ts.isExportDeclaration(statement)) {
      const clause = statement.exportClause
      if (clause === undefined || !ts.isNamedExports(clause)) continue
      for (const element of clause.elements) names.add(element.propertyName?.text ?? element.name.text)
    }
  }
  return names
}
