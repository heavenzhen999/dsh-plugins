/**
 * 规则名称：R-CODE-BARREL-EXPORTS · barrel（`index.ts`）的导出形态与跨面再导出
 *
 * 条款：
 * barrel 导出形态：
 *
 * - 只允许具名导出或具名再导出，禁止 `export *` / `export * as`（包根 `src/index.ts` 的 `export * from './host/index.ts'` 例外）。
 * - 禁止 `export =`。
 * - 面 barrel 不得导入或再导出同包其它面的文件。
 *
 * 范围：`packages/* /src/** /index.ts`
 *
 * @module scripts/check/r-code/r-code-barrel-exports.mjs
 */

import { join } from 'node:path'
import ts from 'typescript'
import { CLIENT_TABLE_DIRS, HOST_FACE_DIRS, resolveImporterTarget } from '../../base/scans/source-layout.mjs'
import { parseImports, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-CODE-BARREL-EXPORTS'

const CLIENT_ROLE_DIRS = CLIENT_TABLE_DIRS.filter((dir) => dir !== 'components')

/** 把 `src/` 相对路径投影成面键；`shared/` 与根文件不参与跨面判定。 */
function faceKeyOf(srcRel) {
  const parts = srcRel.split('/')
  if (parts[0] === 'host' && parts.length >= 2 && HOST_FACE_DIRS.includes(parts[1])) {
    return `host/${parts[1]}`
  }
  if (parts[0] === 'client' && parts.length >= 2) {
    return CLIENT_TABLE_DIRS.includes(parts[1]) ? `client/${parts[1]}` : 'client'
  }
  return undefined
}

/** 面 barrel 路径 → 面键；不是面 barrel 时返回 undefined。 */
function barrelFaceKey(local) {
  const parts = local.split('/')
  if (parts.length !== 3 || parts[2] !== 'index.ts') return undefined
  if (parts[0] === 'host' && HOST_FACE_DIRS.includes(parts[1])) return `host/${parts[1]}`
  if (parts[0] === 'client' && CLIENT_ROLE_DIRS.includes(parts[1])) return `client/${parts[1]}`
  return undefined
}

function run() {
  const entries = scopedFiles(RULE_NAME)
  for (const pkg of packages) {
    const srcPrefix = `packages/${pkg.dir}/src/`
    for (const entry of entries) {
      if (!entry.startsWith(srcPrefix)) continue
      const local = entry.slice(srcPrefix.length)
      const text = readText(join(REPO_ROOT, entry))
      const sourceFile = ts.createSourceFile(entry, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
      const lineOf = (node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
      for (const statement of sourceFile.statements) {
        if (ts.isExportDeclaration(statement)) {
          const isStar = statement.exportClause === undefined || ts.isNamespaceExport(statement.exportClause)
          if (isStar) {
            const isRootProxy =
              !pkg.isShared &&
              local === 'index.ts' &&
              statement.isTypeOnly !== true &&
              statement.exportClause === undefined &&
              statement.moduleSpecifier !== undefined &&
              ts.isStringLiteral(statement.moduleSpecifier) &&
              statement.moduleSpecifier.text === './host/index.ts'
            if (isRootProxy) continue
            addViolation(
              RULE_NAME,
              entry,
              'barrel 使用星号再导出（export *），导出面无法静态核对；改为具名导出或具名再导出',
              lineOf(statement),
            )
            continue
          }
        }
        if (ts.isExportAssignment(statement) && statement.isExportEquals) {
          addViolation(
            RULE_NAME,
            entry,
            'barrel 使用 export = 整体导出，导出面无法静态核对；改为具名导出',
            lineOf(statement),
          )
        }
      }

      if (pkg.isShared) continue
      const ownKey = barrelFaceKey(local)
      if (ownKey === undefined) continue
      for (const { specifier, line } of parseImports(join(REPO_ROOT, entry))) {
        const target = resolveImporterTarget(entry, specifier)
        if (target === undefined || target.pkgDir !== pkg.dir) continue
        const targetKey = faceKeyOf(target.srcRel)
        if (targetKey === undefined || targetKey === ownKey) continue
        addViolation(RULE_NAME, entry, `面 barrel 不收同包其它面的导入：说明符 ${specifier} 指向 ${targetKey} 面`, line)
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
