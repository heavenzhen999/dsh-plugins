/**
 * 规则名称：R-HOST-CONFIG-VALUE-PURITY · `Config` 值面纯度与 Node 入口原样再导出
 *
 * 条款：
 * `Config` schema 归属：
 *
 * - `src/shared` 不导入 schemastery。
 * - schema 只在 `host/behaviors/config.ts`。
 * - 不引用或转出 `./defaults.ts`。
 * - Node 入口不内联 schema。
 * - 不带 `as` 别名导出。
 * - 值转出只来自配置模块。
 * - 不以 `export *` 裸转出。
 * - Node 入口有 `Config` 再导出。
 *
 * 范围：`packages/* /src/host/index.ts`、`packages/* /src/host/behaviors/config.ts`、`packages/* /src/shared/** /*.ts`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-host/r-host-config-value-purity.mjs
 */

import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'

const RULE_NAME = 'R-HOST-CONFIG-VALUE-PURITY'

const CONFIG_SCHEMA_MODULE = './behaviors/config.ts'
const SCHEMASTERY_IMPORT = '@deepseek-ai/schemastery'

/** 节点起始行（1 基）。 */
function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

/** 深度优先查找首个命中节点。 */
function firstNode(root, predicate) {
  let found
  const visit = (node) => {
    if (found !== undefined) return
    if (predicate(node)) {
      found = node
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(root)
  return found
}

/** 动态 import 调用：`import('@deepseek-ai/schemastery')`。 */
function isDynamicImport(node, specifier) {
  return (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword &&
    node.arguments.length > 0 &&
    ts.isStringLiteral(node.arguments[0]) &&
    node.arguments[0].text === specifier
  )
}

/** 是否出现 `@deepseek-ai/schemastery` 的 import / 再导出 / 动态 import 语句（含 type-only）。 */
function firstSchemasteryImport(sourceFile) {
  return firstNode(sourceFile, (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      return node.moduleSpecifier.text === SCHEMASTERY_IMPORT
    }
    if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      return node.moduleSpecifier.text === SCHEMASTERY_IMPORT
    }
    return isDynamicImport(node, SCHEMASTERY_IMPORT)
  })
}

/** 是否出现静态 `z.object(` 调用。 */
function firstZObject(sourceFile) {
  return firstNode(sourceFile, (node) => {
    if (!ts.isCallExpression(node)) return false
    const callee = node.expression
    if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'object') return false
    return ts.isIdentifier(callee.expression) && callee.expression.text === 'z'
  })
}

/** 包入口中是否出现 schemastery 字面量或标识符（内联/直接引入 schema 的旁证）。 */
function firstSchemasteryMention(sourceFile) {
  return firstNode(sourceFile, (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      return node.text.includes('schemastery')
    }
    return ts.isIdentifier(node) && node.text.includes('schemastery')
  })
}

/** 是否引用或转出 `./defaults.ts`。 */
function firstDefaultsSource(sourceFile) {
  return firstNode(sourceFile, (node) => {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) return false
    return (
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text === './defaults.ts'
    )
  })
}

/** 包入口对 `Config` 的值面再导出。 */
function configValueExports(sourceFile) {
  const out = []
  for (const statement of sourceFile.statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue
    if (statement.moduleSpecifier === undefined || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    if (statement.exportClause === undefined || !ts.isNamedExports(statement.exportClause)) continue
    for (const element of statement.exportClause.elements) {
      if (element.isTypeOnly) continue
      const local = (element.propertyName ?? element.name).text
      if (local !== 'Config') continue
      out.push({
        hasAlias: local !== element.name.text,
        from: statement.moduleSpecifier.text,
        line: lineOf(sourceFile, statement),
      })
    }
  }
  return out
}

/** 包入口第一个星号再导出（含 `export * as`）的行号。 */
function starExportLine(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isExportDeclaration(statement)) continue
    if (statement.exportClause === undefined || ts.isNamespaceExport(statement.exportClause)) {
      return lineOf(sourceFile, statement)
    }
  }
  return 0
}

/** 包入口第一个纯类型 `Config` 再导出的行号。 */
function typeConfigExportLine(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isExportDeclaration(statement)) continue
    if (statement.exportClause === undefined || !ts.isNamedExports(statement.exportClause)) continue
    const hasConfig = statement.exportClause.elements.some(
      (element) => (element.propertyName ?? element.name).text === 'Config',
    )
    if (!hasConfig) continue
    const typeOnly = statement.isTypeOnly || statement.exportClause.elements.every((element) => element.isTypeOnly)
    if (typeOnly) return lineOf(sourceFile, statement)
  }
  return 0
}

function run() {
  for (const rel of scopedFiles(RULE_NAME)) {
    const parts = rel.split('/')
    const dir = `packages/${parts[1]}`
    const entry = `${dir}/src/host/index.ts`
    const schemaTarget = `${dir}/src/host/behaviors/config.ts`
    const abs = join(REPO_ROOT, rel)
    const parsed = parseFile(rel, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, rel, `配置纯度判定无法解析文件：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    if (rel.startsWith(`${dir}/src/shared/`)) {
      const hit = firstSchemasteryImport(sf)
      if (hit !== undefined) {
        addViolation(RULE_NAME, rel, `src/shared 下不得出现 ${SCHEMASTERY_IMPORT} 的 import 语句`, lineOf(sf, hit))
      }
    }
    if (!rel.endsWith('.d.ts') && rel !== schemaTarget && rel !== entry) {
      const zObject = firstZObject(sf)
      if (zObject !== undefined) {
        addViolation(
          RULE_NAME,
          rel,
          `配置 schema 未落在 src/host/behaviors/config.ts（出现 z.object(）`,
          lineOf(sf, zObject),
        )
      }
    }
    if (!rel.endsWith('.d.ts') && rel === `${dir}/src/shared/config.ts`) {
      const defaults = firstDefaultsSource(sf)
      if (defaults !== undefined) {
        addViolation(RULE_NAME, rel, '仍引用或转出 ./defaults.ts（转出残留）', lineOf(sf, defaults))
      }
    }
    if (rel === entry) {
      const inline = firstZObject(sf) ?? firstSchemasteryMention(sf)
      if (inline !== undefined) {
        addViolation(RULE_NAME, rel, '模块根内联了配置 schema（内联）', lineOf(sf, inline))
      }
      const configExports = configValueExports(sf)
      for (const item of configExports) {
        if (item.hasAlias) {
          addViolation(RULE_NAME, rel, '`Config` 不得带 `as` 别名导出（导出形态）', item.line)
        } else if (item.from !== CONFIG_SCHEMA_MODULE) {
          addViolation(RULE_NAME, rel, `\`Config\` 的值转出必须来自 ${CONFIG_SCHEMA_MODULE}（导出形态）`, item.line)
        }
      }
      if (configExports.length === 0) {
        const starLine = starExportLine(sf)
        const typeLine = typeConfigExportLine(sf)
        if (starLine > 0) {
          addViolation(RULE_NAME, rel, 'Node 入口以 `export *` 裸转出，不算 `Config` 原样再导出（导出形态）', starLine)
        } else {
          addViolation(RULE_NAME, rel, 'Node 入口缺少 `Config` 的值再导出（导出形态）', typeLine > 0 ? typeLine : 1)
        }
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
