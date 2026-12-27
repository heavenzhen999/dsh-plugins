/**
 * 规则名称：R-CLIENT-INDEX-FILE · `client/index.ts` 的文件契约
 *
 * 条款：
 * 插件包 `client/index.ts` 的文件契约：
 *
 * - client 入口不得默认导出
 * - client 入口不得使用星号导出
 * - client 入口只允许导出 inject / apply（类型导出除外），发现「…」
 * - client 入口重复导出「…」
 * - client 入口缺少 `export const inject = [...]`
 * - inject 必须写成 `export const inject = ['<服务名>', …]`（纯字符串数组字面量，禁注解与断言）
 * - client 入口缺少 `export function apply(...)`
 * - apply 必须写成 `export function apply(...)`
 * - inject 服务「…」重复声明
 * - inject 服务名不得为空
 *
 * 范围：`packages/* /src/client/index.ts`、`!packages/dsh-plugin-shared/src/client/index.ts`
 *
 * @module scripts/check/r-client/r-client-index-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, lineOf, stringLiteralValue } from '../../base/scans/module-shape.mjs'

const ALLOWED_EXPORTS = new Set(['inject', 'apply'])

function isStringArrayLiteral(node) {
  return (
    ts.isArrayLiteralExpression(node) &&
    node.elements.every((element) => ts.isStringLiteral(element) || ts.isNoSubstitutionTemplateLiteral(element))
  )
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const entry = `packages/${pkg.dir}/src/client/index.ts`
    const abs = join(REPO_ROOT, entry)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, entry, 'client 入口不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(entry, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, entry, `client 入口无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const values = exportedValueDeclarations(sf)
    const byName = new Map()
    for (const value of values) {
      if (value.kind === 'default-export') {
        addViolation(RULE_NAME, entry, 'client 入口不得默认导出', lineOf(sf, value.node))
        continue
      }
      if (value.kind === 'star-export') {
        addViolation(RULE_NAME, entry, 'client 入口不得使用星号导出', lineOf(sf, value.node))
        continue
      }
      if (!ALLOWED_EXPORTS.has(value.name)) {
        addViolation(
          RULE_NAME,
          entry,
          `client 入口只允许导出 inject / apply（类型导出除外），发现「${value.name}」`,
          lineOf(sf, value.node),
        )
        continue
      }
      const list = byName.get(value.name) ?? []
      list.push(value)
      byName.set(value.name, list)
    }
    for (const [name, list] of byName) {
      if (list.length > 1) addViolation(RULE_NAME, entry, `client 入口重复导出「${name}」`, lineOf(sf, list[1].node))
    }
    const inject = byName.get('inject')?.[0]
    if (inject === undefined) {
      addViolation(RULE_NAME, entry, 'client 入口缺少 `export const inject = [...]`')
    } else if (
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
    const apply = byName.get('apply')?.[0]
    if (apply === undefined) {
      addViolation(RULE_NAME, entry, 'client 入口缺少 `export function apply(...)`')
    } else if (apply.kind !== 'function') {
      addViolation(RULE_NAME, entry, 'apply 必须写成 `export function apply(...)`', lineOf(sf, apply.node))
    }
    const injectDecl = values.find((value) => value.name === 'inject' && value.kind === 'const')
    if (injectDecl === undefined || !ts.isArrayLiteralExpression(injectDecl.initializer)) continue
    const seen = new Set()
    for (const element of injectDecl.initializer.elements) {
      const service = stringLiteralValue(element)
      if (service === undefined) continue
      if (seen.has(service)) addViolation(RULE_NAME, entry, `inject 服务「${service}」重复声明`, lineOf(sf, element))
      seen.add(service)
      if (service.trim() === '') addViolation(RULE_NAME, entry, 'inject 服务名不得为空', lineOf(sf, element))
    }
  }
}

const RULE_NAME = 'R-CLIENT-INDEX-FILE'

export const name = RULE_NAME
export const check = { name, run }
