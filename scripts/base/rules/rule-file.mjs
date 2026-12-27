/**
 * 规则文件的路径识别与顶层常量声明助手。
 *
 * @module scripts/base/rules/rule-file
 */

import { basename } from 'node:path'
import ts from 'typescript'

/** 规则文件名形态：`r-<小写条款编号>.mjs`。 */
export const RULE_FILE_NAME = /^r-([a-z0-9-]+)\.mjs$/

/** 组入口文件名。 */
export const RULE_INDEX_FILE = /^index\.mjs$/

/**
 * 是否属于规则文件（`.mjs` 且不是组入口文件）。
 *
 * @param {string} path - 文件路径。
 * @returns {boolean} 规则文件时为 true。
 */
export function isRuleFilePath(path) {
  return path.endsWith('.mjs') && !RULE_INDEX_FILE.test(basename(path))
}

/**
 * 从规则文件名推导条款编号；文件名不符合 `r-<小写条款编号>.mjs` 时返回 null。
 *
 * @param {string} path - 规则文件路径。
 * @returns {string | null} 大写条款编号或 null。
 */
export function ruleIdOfPath(path) {
  const match = RULE_FILE_NAME.exec(basename(path))
  return match === null ? null : `R-${match[1].toUpperCase()}`
}

function hasModifier(node, kind) {
  return ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === kind)
}

function isConstDeclaration(statement) {
  return (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
}

/**
 * 顶层语句里声明指定名字的 `const` 变量。
 *
 * @param {import('typescript').SourceFile} sourceFile - 源文件 AST。
 * @param {string} name - 变量名。
 * @returns {Array<{ statement: import('typescript').VariableStatement, declaration: import('typescript').VariableDeclaration, exported: boolean }>} 声明列表。
 */
export function topLevelConstDeclarations(sourceFile, name) {
  const found = []
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement) || !isConstDeclaration(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== name) continue
      found.push({ statement, declaration, exported: hasModifier(statement, ts.SyntaxKind.ExportKeyword) })
    }
  }
  return found
}
