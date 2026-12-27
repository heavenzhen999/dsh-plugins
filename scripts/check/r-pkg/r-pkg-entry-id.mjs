/**
 * 规则名称：R-PKG-ENTRY-ID · 包身份命名空间由 `ENTRY_ID` 单一承载，与包名及 patch 条目 id 一致
 *
 * 条款：
 * 插件包身份命名空间遵守以下规则：
 *
 * - package.json 的 name「…」不是 @heavenzhen999/dsh-<短名> 形态，命名空间无法与包名匹配
 * - 缺 cordis.patch.yml 的条目 id，ENTRY_ID 无从比对
 * - 固定落点必须恰有一处 export const ENTRY_ID = '<字符串字面量>' 声明（实为 … 处）
 * - ENTRY_ID 必须具名导出（export const）
 * - ENTRY_ID 初值必须是单一字符串字面量（不得用模板串、拼接、引用或其它表达式）
 * - client/i18n 必须从 ../../shared/config.ts 值导入 ENTRY_ID，NS 不得自写字面量
 * - NS 必须写成 export const NS = ENTRY_ID（引用 shared/config 的固定常量）
 * - 命名空间字面量只能由 src/shared/config.ts 的 ENTRY_ID 单处承载，其它位置须引用常量
 * - ENTRY_ID「…」与 cordis.patch.yml 条目 id「…」不一致
 * - ENTRY_ID「…」与包名推导的命名空间「…」不一致
 *
 * 范围：`packages/!(dsh-plugin-shared)/cordis.patch.yml`、`packages/!(dsh-plugin-shared)/package.json`、`packages/!(dsh-plugin-shared)/src/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-pkg/r-pkg-entry-id.mjs
 */

import { join } from 'node:path'
import ts from 'typescript'
import { fileExists, patchEntryId, REPO_ROOT, packages, srcFiles } from '../../base/core/repo.mjs'
import { parseOnce } from '../../base/scans/config-source.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-ENTRY-ID'

/** 包名形态：`@heavenzhen999/dsh-<短名>`；命名空间由此去掉 scope 与斜杠前缀。 */
const PACKAGE_NAME = /^@heavenzhen999\/(dsh-[a-z0-9-]+)$/

/** 命名空间字面量的值形态。 */
const NAMESPACE_VALUE = /^heavenzhen999-/

/** 固定承载文件路径。 */
function configPathOf(dir) {
  return `packages/${dir}/src/shared/config.ts`
}

/** 客户端 locale 命名空间文件路径。 */
function i18nPathOf(dir) {
  return `packages/${dir}/src/client/i18n/index.ts`
}

/** 是否为顶层 `const` 声明中的指定标识符。 */
function topLevelConsts(sourceFile, name) {
  const found = []
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    if ((statement.declarationList.flags & ts.NodeFlags.Const) === 0) continue
    const exported = (ts.getModifiers(statement) ?? []).some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    )
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === name) {
        found.push({ declaration, exported })
      }
    }
  }
  return found
}

/** 语法树节点所在行（1 基）。 */
function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const configPath = configPathOf(pkg.dir)
    const configExists = fileExists(join(REPO_ROOT, configPath))
    if (!configExists) {
      addUnableToJudge(RULE_NAME, configPath, '缺少固定落点 src/shared/config.ts，ENTRY_ID 无从判定（判定无法执行）', 1)
    }

    const manifestName = pkg.pkg?.name
    const nameMatch = typeof manifestName === 'string' ? PACKAGE_NAME.exec(manifestName) : null
    let expected
    if (nameMatch === null) {
      addViolation(
        RULE_NAME,
        `packages/${pkg.dir}/package.json`,
        `package.json 的 name「${typeof manifestName === 'string' ? manifestName : '(缺失)'}」不是 @heavenzhen999/dsh-<短名> 形态，命名空间无法与包名匹配`,
        1,
      )
    } else {
      expected = `heavenzhen999-${nameMatch[1]}`
    }

    const patchPath = `packages/${pkg.dir}/cordis.patch.yml`
    const patchAbs = join(REPO_ROOT, patchPath)
    let patchId
    if (!fileExists(patchAbs)) {
      addUnableToJudge(RULE_NAME, patchPath, 'cordis.patch.yml 不存在，ENTRY_ID 无从比对（判定无法执行）', 1)
    } else {
      patchId = patchEntryId(patchAbs)
      if (patchId === undefined) {
        addViolation(RULE_NAME, patchPath, '缺 cordis.patch.yml 的条目 id，ENTRY_ID 无从比对', 1)
      }
    }

    const i18nPath = i18nPathOf(pkg.dir)
    const sourcePaths = srcFiles(pkg)
    const srcSet = new Set(sourcePaths)
    const paths = []
    const seen = new Set()
    if (configExists) {
      paths.push(configPath)
      seen.add(configPath)
    }
    if (fileExists(join(REPO_ROOT, i18nPath)) && !seen.has(i18nPath)) {
      paths.push(i18nPath)
      seen.add(i18nPath)
    }
    for (const path of sourcePaths) {
      if (seen.has(path)) continue
      seen.add(path)
      paths.push(path)
    }

    let entry
    for (const path of paths) {
      const result = parseOnce(path)
      if (!result.ok) {
        addUnableToJudge(RULE_NAME, result.file, `AST 解析失败，判定无法执行：${result.message}`, result.line)
        continue
      }
      const sourceFile = result.sourceFile
      if (path === configPath) {
        const declarations = topLevelConsts(sourceFile, 'ENTRY_ID')
        if (declarations.length !== 1) {
          addViolation(
            RULE_NAME,
            path,
            `固定落点必须恰有一处 export const ENTRY_ID = '<字符串字面量>' 声明（实为 ${declarations.length} 处）`,
            1,
          )
        }
        if (declarations.length !== 0) {
          const { declaration, exported } = declarations[0]
          const line = lineOf(sourceFile, declaration)
          if (!exported) {
            addViolation(RULE_NAME, path, 'ENTRY_ID 必须具名导出（export const）', line)
          } else if (declaration.initializer === undefined || !ts.isStringLiteral(declaration.initializer)) {
            addViolation(
              RULE_NAME,
              path,
              'ENTRY_ID 初值必须是单一字符串字面量（不得用模板串、拼接、引用或其它表达式）',
              line,
            )
          } else {
            entry = { value: declaration.initializer.text, literal: declaration.initializer, line }
          }
        }
      }
      if (path === i18nPath) {
        let importsEntryId = false
        for (const statement of sourceFile.statements) {
          if (!ts.isImportDeclaration(statement)) continue
          if (
            !ts.isStringLiteral(statement.moduleSpecifier) ||
            statement.moduleSpecifier.text !== '../../shared/config.ts'
          ) {
            continue
          }
          const clause = statement.importClause
          if (clause === undefined || clause.isTypeOnly) continue
          const bindings = clause.namedBindings
          if (bindings === undefined || !ts.isNamedImports(bindings)) continue
          const imported = bindings.elements.some(
            (element) => !element.isTypeOnly && element.propertyName === undefined && element.name.text === 'ENTRY_ID',
          )
          if (imported) {
            importsEntryId = true
            break
          }
        }
        if (!importsEntryId) {
          addViolation(
            RULE_NAME,
            path,
            'client/i18n 必须从 ../../shared/config.ts 值导入 ENTRY_ID，NS 不得自写字面量',
            1,
          )
        }
        const declarations = topLevelConsts(sourceFile, 'NS')
        if (
          declarations.length !== 1 ||
          !declarations[0].exported ||
          declarations[0].declaration.initializer === undefined ||
          !ts.isIdentifier(declarations[0].declaration.initializer) ||
          declarations[0].declaration.initializer.text !== 'ENTRY_ID'
        ) {
          const line = declarations.length > 0 ? lineOf(sourceFile, declarations[0].declaration) : 1
          addViolation(RULE_NAME, path, 'NS 必须写成 export const NS = ENTRY_ID（引用 shared/config 的固定常量）', line)
        }
      }
      if (srcSet.has(path)) {
        const stack = [sourceFile]
        while (stack.length > 0) {
          const node = stack.pop()
          if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
            if (NAMESPACE_VALUE.test(node.text) && node !== entry?.literal) {
              addViolation(
                RULE_NAME,
                path,
                '命名空间字面量只能由 src/shared/config.ts 的 ENTRY_ID 单处承载，其它位置须引用常量',
                lineOf(sourceFile, node),
              )
            }
          }
          const children = node.getChildren(sourceFile)
          for (let index = children.length - 1; index >= 0; index -= 1) stack.push(children[index])
        }
      }
    }

    if (entry !== undefined) {
      if (patchId !== undefined && entry.value !== patchId) {
        addViolation(
          RULE_NAME,
          configPath,
          `ENTRY_ID「${entry.value}」与 cordis.patch.yml 条目 id「${patchId}」不一致`,
          entry.line,
        )
      }
      if (expected !== undefined && entry.value !== expected) {
        addViolation(
          RULE_NAME,
          configPath,
          `ENTRY_ID「${entry.value}」与包名推导的命名空间「${expected}」不一致`,
          entry.line,
        )
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
