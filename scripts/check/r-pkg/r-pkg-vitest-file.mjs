/**
 * 规则名称：R-PKG-VITEST-FILE · `vitest.config.ts` 由共享工厂产出
 *
 * 条款：
 * 各包入口形态：
 *
 * - 全部 import / 再导出 / 动态 import 指向 `packages/dsh-plugin-shared/vitest-base.ts`，仅一条非类型 import。
 * - 顶层仅 import 与一条 `export default`。
 * - 仅具名导入 `createPluginVitestConfig`。
 * - `export default` 直接调用它。
 *
 * 范围：`packages/* /vitest.config.ts`
 *
 * @module scripts/check/r-pkg/r-pkg-vitest-file.mjs
 */

import { join, posix } from 'node:path'
import ts from 'typescript'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, parseImports, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { importRecords, lineOf } from '../../base/scans/module-shape.mjs'

const RULE_NAME = 'R-PKG-VITEST-FILE'
const FACTORY_FILE = 'packages/dsh-plugin-shared/vitest-base.ts'
const FACTORY_NAME = 'createPluginVitestConfig'

function resolveSpecifier(file, specifier) {
  return specifier.startsWith('.') ? posix.normalize(posix.join(posix.dirname(file), specifier)) : undefined
}

function run() {
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/vitest.config.ts`
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, 'vitest.config.ts 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(file, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `vitest.config.ts 无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sourceFile = parsed.sourceFile
    const imports = parseImports(abs)
    if (imports.length !== 1 || imports[0].typeOnly || resolveSpecifier(file, imports[0].specifier) !== FACTORY_FILE) {
      addViolation(RULE_NAME, file, `文件内只允许一条指向 ${FACTORY_FILE} 的非类型 import`, imports[0]?.line ?? 1)
      continue
    }
    const [importDecl, exportDecl] = sourceFile.statements
    if (
      sourceFile.statements.length !== 2 ||
      !ts.isImportDeclaration(importDecl) ||
      !ts.isExportAssignment(exportDecl) ||
      exportDecl.isExportEquals
    ) {
      addViolation(
        RULE_NAME,
        file,
        '包内 vitest.config.ts 只允许共享工厂导入与 export default 调用',
        lineOf(sourceFile, importDecl ?? sourceFile),
      )
      continue
    }
    const bindings = importRecords(sourceFile)
    const binding = bindings.length === 1 ? bindings[0] : undefined
    if (
      binding === undefined ||
      binding.importedName !== FACTORY_NAME ||
      binding.typeOnly ||
      resolveSpecifier(file, binding.moduleSpecifier) !== FACTORY_FILE
    ) {
      addViolation(RULE_NAME, file, `必须具名导入 ${FACTORY_NAME}`, lineOf(sourceFile, binding?.node ?? importDecl))
      continue
    }
    const call = exportDecl.expression
    if (!ts.isCallExpression(call) || !ts.isIdentifier(call.expression) || call.expression.text !== binding.localName) {
      addViolation(
        RULE_NAME,
        file,
        `export default 必须直接调用共享工厂 ${FACTORY_NAME}`,
        lineOf(sourceFile, exportDecl),
      )
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
