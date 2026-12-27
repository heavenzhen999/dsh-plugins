/**
 * 模块顶层声明与导出形态的扫描助手（只读 AST，不读盘）。
 *
 * 供入口/面清单/i18n 的格式与内容规则共用；只返回结构信息，不生成违规条目。
 *
 * @module scripts/base/scans/module-shape
 */
import ts from 'typescript'

/** 节点起始行（1 基）。 */
export function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

/** 是否带 `export` 修饰符。 */
export function isExported(node) {
  if (!ts.canHaveModifiers(node)) return false
  return (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
}

/** 去掉括号 / 断言 / satisfies 等透明包装。 */
export function unwrap(node) {
  let current = node
  while (
    current !== undefined &&
    (ts.isParenthesizedExpression(current) ||
      ts.isAsExpression(current) ||
      ts.isTypeAssertionExpression(current) ||
      ts.isNonNullExpression(current) ||
      ts.isSatisfiesExpression(current))
  ) {
    current = current.expression
  }
  return current
}

/** 字符串字面量取值；非字面量返回 `undefined`。 */
export function stringLiteralValue(node) {
  const current = unwrap(node)
  if (current === undefined) return undefined
  if (ts.isStringLiteral(current) || ts.isNoSubstitutionTemplateLiteral(current)) return current.text
  return undefined
}

/** 顶层导出（值面）条目。 */
export function exportedValueDeclarations(sourceFile) {
  const out = []
  for (const statement of sourceFile.statements) {
    if (ts.isVariableStatement(statement) && isExported(statement)) {
      const constLike = (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || declaration.initializer === undefined) continue
        out.push({
          name: declaration.name.text,
          kind: constLike ? 'const' : 'let',
          statement,
          declaration,
          initializer: declaration.initializer,
          node: declaration,
        })
      }
      continue
    }
    if (ts.isFunctionDeclaration(statement) && isExported(statement) && statement.name !== undefined) {
      out.push({ name: statement.name.text, kind: 'function', statement, declaration: statement, node: statement })
      continue
    }
    if (ts.isClassDeclaration(statement) && isExported(statement) && statement.name !== undefined) {
      out.push({ name: statement.name.text, kind: 'class', statement, declaration: statement, node: statement })
      continue
    }
    if (ts.isExportDeclaration(statement) && statement.isTypeOnly !== true) {
      const clause = statement.exportClause
      if (clause !== undefined && ts.isNamedExports(clause)) {
        for (const element of clause.elements) {
          if (element.isTypeOnly) continue
          out.push({
            name: element.name.text,
            kind: 'named-export',
            statement,
            declaration: element,
            node: element,
            importedName: (element.propertyName ?? element.name).text,
            moduleSpecifier: statement.moduleSpecifier?.text,
          })
        }
      } else {
        out.push({ name: '*', kind: 'star-export', statement, declaration: statement, node: statement })
      }
      continue
    }
    if (ts.isExportAssignment(statement)) {
      out.push({ name: 'default', kind: 'default-export', statement, declaration: statement, node: statement })
    }
  }
  return out
}

/** 顶层导出的类型声明（`export type` / `export interface` / `export type { … }`）。 */
export function exportedTypeDeclarations(sourceFile) {
  const out = []
  for (const statement of sourceFile.statements) {
    if (ts.isTypeAliasDeclaration(statement) && isExported(statement)) {
      out.push({ name: statement.name.text, kind: 'type', statement, node: statement })
    } else if (ts.isInterfaceDeclaration(statement) && isExported(statement)) {
      out.push({ name: statement.name.text, kind: 'interface', statement, node: statement })
    } else if (ts.isExportDeclaration(statement) && statement.isTypeOnly === true) {
      const clause = statement.exportClause
      if (clause !== undefined && ts.isNamedExports(clause)) {
        for (const element of clause.elements) {
          out.push({
            name: element.name.text,
            kind: 'type-reexport',
            statement,
            node: element,
            importedName: (element.propertyName ?? element.name).text,
            moduleSpecifier: statement.moduleSpecifier?.text,
          })
        }
      } else {
        out.push({ name: '*', kind: 'type-star-export', statement, node: statement })
      }
    } else if (
      ts.isExportDeclaration(statement) &&
      statement.exportClause !== undefined &&
      ts.isNamedExports(statement.exportClause)
    ) {
      for (const element of statement.exportClause.elements) {
        if (!element.isTypeOnly) continue
        out.push({
          name: element.name.text,
          kind: 'type-reexport',
          statement,
          node: element,
          importedName: (element.propertyName ?? element.name).text,
          moduleSpecifier: statement.moduleSpecifier?.text,
        })
      }
    }
  }
  return out
}

/** 从 `export [type] { … } from '…'` 的导入来源集合中取本地导入绑定（源模块 + 导入名）。 */
export function importRecords(sourceFile) {
  const out = []
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    const clause = statement.importClause
    if (clause === undefined) continue
    const moduleSpecifier = statement.moduleSpecifier.text
    if (clause.name !== undefined) {
      out.push({
        moduleSpecifier,
        importedName: 'default',
        localName: clause.name.text,
        typeOnly: clause.isTypeOnly,
        node: statement,
      })
    }
    const bindings = clause.namedBindings
    if (bindings === undefined) continue
    if (ts.isNamespaceImport(bindings)) {
      out.push({
        moduleSpecifier,
        importedName: '*',
        localName: bindings.name.text,
        typeOnly: clause.isTypeOnly,
        node: statement,
      })
      continue
    }
    for (const element of bindings.elements) {
      out.push({
        moduleSpecifier,
        importedName: (element.propertyName ?? element.name).text,
        localName: element.name.text,
        typeOnly: clause.isTypeOnly || element.isTypeOnly,
        node: element,
      })
    }
  }
  return out
}
