/**
 * 规则名称：R-PKG-ENTRY-INDEX-FILE · Node 入口 `src/host/index.ts` 与根代理 `src/index.ts` 的文件契约
 *
 * 条款：
 * 入口与根代理遵守以下契约：
 *
 * - 根入口缺少 `export * from './host/index.ts'`
 * - 根入口重复 `export * from './host/index.ts'`
 * - 根入口只允许一条 `export * from './host/index.ts'`，不得出现 import、其它导出或语句
 * - 包入口不得默认导出
 * - 包入口不得使用星号导出
 * - Node 入口只允许导出 inject / apply / Config，发现「…」
 * - Node 入口重复导出「…」
 * - inject 必须写成 `export const inject = ['<服务名>', …]`（纯字符串数组字面量，禁注解与断言）
 * - Node 入口缺少 `export function apply(...)`
 * - apply 必须写成 `export function apply(...)` 或 `export async function apply(...)`
 * - Node 入口缺少 `export { Config } from '…'`
 * - Config 必须原样从 '…' 再导出（不得别名或换来源）
 * - inject 声明的服务「…」在 host 半区没有消费形态（ctx.… / ctx.get('…') / ctx.inject(['…']) 之一）
 *
 * 范围：`packages/* /src/host/index.ts`、`packages/* /src/index.ts`、`!packages/dsh-plugin-shared/**`
 *
 * 检查细则：
 * `inject` 的服务在本包 host 半区须有 `ctx.<服务名>`、`ctx.get('<服务名>')` 或 `ctx.inject(['<服务名>'])` 消费形态；`client/**` 不计。
 *
 * @module scripts/check/r-pkg/r-pkg-entry-index-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT, srcFiles } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, lineOf, stringLiteralValue } from '../../base/scans/module-shape.mjs'
import { escapeRegExp } from '../../base/core/text.mjs'

const CONFIG_MODULE = './behaviors/config.ts'
const ALLOWED_EXPORTS = new Set(['inject', 'apply', 'Config'])
const ROOT_PROXY_MODULE = './host/index.ts'

function isStringArrayLiteral(node) {
  return (
    ts.isArrayLiteralExpression(node) &&
    node.elements.every((element) => ts.isStringLiteral(element) || ts.isNoSubstitutionTemplateLiteral(element))
  )
}

/** 根入口唯一允许的语句：`export * from './host/index.ts'`（值再导出）。 */
function isRootProxyStatement(statement) {
  return (
    ts.isExportDeclaration(statement) &&
    statement.isTypeOnly !== true &&
    statement.exportClause === undefined &&
    statement.moduleSpecifier !== undefined &&
    ts.isStringLiteral(statement.moduleSpecifier) &&
    statement.moduleSpecifier.text === ROOT_PROXY_MODULE
  )
}

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
}

function usedInHost(text, service) {
  const escaped = escapeRegExp(service)
  return [
    new RegExp(`\\bctx\\.${escaped}\\b`),
    new RegExp(`\\bctx\\.get\\(\\s*['"]${escaped}['"]`),
    new RegExp(`\\bctx\\.inject\\(\\s*\\[[^\\]]*['"]${escaped}['"]`),
  ].some((pattern) => pattern.test(text))
}

const RULE_NAME = 'R-PKG-ENTRY-INDEX-FILE'

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const entry = `packages/${pkg.dir}/src/host/index.ts`
    const abs = join(REPO_ROOT, entry)
    let sf
    let entryText
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, entry, 'Node 入口不存在，无法判定文件契约（判定无法执行）')
    } else {
      entryText = readText(abs)
      const parsed = parseFile(entry, entryText)
      if (!parsed.ok) {
        addUnableToJudge(RULE_NAME, entry, `入口无法解析：${parsed.message}`, parsed.line)
      } else {
        sf = parsed.sourceFile
        const values = exportedValueDeclarations(sf)
        const byName = new Map()
        for (const value of values) {
          if (value.kind === 'default-export') {
            addViolation(RULE_NAME, entry, '包入口不得默认导出', lineOf(sf, value.node))
            continue
          }
          if (value.kind === 'star-export') {
            addViolation(RULE_NAME, entry, '包入口不得使用星号导出', lineOf(sf, value.node))
            continue
          }
          if (!ALLOWED_EXPORTS.has(value.name)) {
            addViolation(
              RULE_NAME,
              entry,
              `Node 入口只允许导出 inject / apply / Config，发现「${value.name}」`,
              lineOf(sf, value.node),
            )
            continue
          }
          const list = byName.get(value.name) ?? []
          list.push(value)
          byName.set(value.name, list)
        }
        for (const [name, list] of byName) {
          if (list.length > 1) addViolation(RULE_NAME, entry, `Node 入口重复导出「${name}」`, lineOf(sf, list[1].node))
        }
        const inject = byName.get('inject')?.[0]
        if (inject !== undefined) {
          if (
            inject.kind !== 'const' ||
            inject.declaration.type !== undefined ||
            !isStringArrayLiteral(inject.initializer)
          ) {
            addViolation(
              RULE_NAME,
              entry,
              "inject 必须写成 `export const inject = ['<服务名>', …]`（纯字符串数组字面量，禁注解与断言）",
              lineOf(sf, inject.node),
            )
          }
        }
        const apply = byName.get('apply')?.[0]
        if (apply === undefined) {
          addViolation(RULE_NAME, entry, 'Node 入口缺少 `export function apply(...)`')
        } else if (apply.kind !== 'function') {
          addViolation(
            RULE_NAME,
            entry,
            'apply 必须写成 `export function apply(...)` 或 `export async function apply(...)`',
            lineOf(sf, apply.node),
          )
        }
        const config = byName.get('Config')?.[0]
        if (config === undefined) {
          addViolation(RULE_NAME, entry, `Node 入口缺少 \`export { Config } from '${CONFIG_MODULE}'\``)
        } else if (
          config.kind !== 'named-export' ||
          config.moduleSpecifier !== CONFIG_MODULE ||
          config.importedName !== 'Config'
        ) {
          addViolation(
            RULE_NAME,
            entry,
            `Config 必须原样从 '${CONFIG_MODULE}' 再导出（不得别名或换来源）`,
            lineOf(sf, config.node),
          )
        }
      }
    }

    const rootEntry = `packages/${pkg.dir}/src/index.ts`
    const rootAbs = join(REPO_ROOT, rootEntry)
    let rootText
    if (!fileExists(rootAbs)) {
      addUnableToJudge(RULE_NAME, rootEntry, '根入口不存在，无法判定文件契约（判定无法执行）')
    } else {
      rootText = readText(rootAbs)
      const rootParsed = parseFile(rootEntry, rootText)
      if (!rootParsed.ok) {
        addUnableToJudge(RULE_NAME, rootEntry, `根入口无法解析：${rootParsed.message}`, rootParsed.line)
      } else {
        const rootSf = rootParsed.sourceFile
        const statements = rootSf.statements
        if (statements.length === 0) {
          addViolation(RULE_NAME, rootEntry, "根入口缺少 `export * from './host/index.ts'`")
        } else {
          let seenProxy = false
          for (const statement of statements) {
            if (isRootProxyStatement(statement)) {
              if (!seenProxy) {
                seenProxy = true
                continue
              }
              addViolation(
                RULE_NAME,
                rootEntry,
                "根入口重复 `export * from './host/index.ts'`",
                lineOf(rootSf, statement),
              )
              continue
            }
            addViolation(
              RULE_NAME,
              rootEntry,
              "根入口只允许一条 `export * from './host/index.ts'`，不得出现 import、其它导出或语句",
              lineOf(rootSf, statement),
            )
          }
        }
      }
    }

    if (sf !== undefined) {
      const values = exportedValueDeclarations(sf)
      let injectDecl
      for (const value of values) {
        if (value.name === 'inject' && value.kind === 'const') {
          injectDecl = value
          break
        }
      }
      if (injectDecl !== undefined && ts.isArrayLiteralExpression(injectDecl.initializer)) {
        const clientPrefix = `packages/${pkg.dir}/src/client/`
        let hostText = ''
        for (const path of srcFiles(pkg)) {
          if (path.startsWith(clientPrefix)) continue
          let text
          if (path === entry && entryText !== undefined) text = entryText
          else if (path === rootEntry && rootText !== undefined) text = rootText
          else text = readText(join(REPO_ROOT, path))
          hostText += `${stripComments(text)}\n`
        }
        for (const element of injectDecl.initializer.elements) {
          const service = stringLiteralValue(element)
          if (service === undefined) continue
          if (usedInHost(hostText, service)) continue
          addViolation(
            RULE_NAME,
            entry,
            `inject 声明的服务「${service}」在 host 半区没有消费形态（ctx.${service} / ctx.get('${service}') / ctx.inject(['${service}']) 之一）`,
            lineOf(sf, element),
          )
        }
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
