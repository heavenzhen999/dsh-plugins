/**
 * 规则名称：R-CONFIG-SETTINGS-REGISTER-FILE · settings 注册点的文件契约
 *
 * 条款：
 * settings 注册点的文件契约：
 *
 * - settings 目录不得保留旧文件名「…」
 * - register.ts 必须导出一个 registerSettingsCard(ctx: ConfigSlotContext, ...) 函数
 * - PLUGIN_PACKAGE_NAME 必须等于 package.json 的 name（应为 …）
 * - fields.ts 必须导出 FIELDS
 * - register.ts 必须恰好调用一次 registerBundleConfigPage
 * - registerBundleConfigPage 第二个参数必须是 options 对象字面量
 * - 注册 options 缺少字段：…
 * - 注册 options 必须引用固定标识：…
 *
 * 范围：`packages/* /src/client/components/settings/** /*.{ts,tsx}`
 *
 * 检查细则：
 * 同目录须有 `settings-card.tsx`（不得带包名等前缀）；存在 `register.ts` 时另须有 `fields.ts`，且不得保留 `register-settings-card.ts` 或其它 `*-fields.ts` 旧文件名。
 * `registerBundleConfigPage` 的 options 四项为 `packageName` / `namespace` / `fields` / `card`，前三项依次引用 `PLUGIN_PACKAGE_NAME` / `NS` / `FIELDS`。
 *
 * @module scripts/check/r-config/r-config-settings-register-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { dirExists, fileExists, packages, readText, REPO_ROOT, readJson } from '../../base/core/repo.mjs'
import { isExported, lineOf, exportedValueDeclarations, stringLiteralValue } from '../../base/scans/module-shape.mjs'

function callOptions(sourceFile) {
  const calls = []
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'registerBundleConfigPage'
    ) {
      calls.push(node)
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return calls
}

function propertyNamed(object, name) {
  return object.properties.find(
    (property) =>
      ts.isPropertyAssignment(property) &&
      property.name !== undefined &&
      (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
      property.name.text === name,
  )
}

function run() {
  for (const pkg of packages) {
    const dir = `packages/${pkg.dir}/src/client/components/settings`
    const absDir = join(REPO_ROOT, dir)
    if (pkg.isShared || !dirExists(absDir)) continue
    const register = `${dir}/register.ts`
    const hasRegister = fileExists(join(absDir, 'register.ts'))
    const files = readdirSync(absDir).filter((name) => name.endsWith('.ts') || name.endsWith('.tsx'))
    const missing = []
    if (hasRegister && !files.includes('fields.ts')) missing.push('fields.ts')
    if (!files.includes('settings-card.tsx')) missing.push('settings-card.tsx')
    if (missing.length > 0) {
      addUnableToJudge(
        RULE_NAME,
        `${dir}/${hasRegister ? 'register.ts' : 'settings-card.tsx'}`,
        `settings 目录缺少必需文件：${missing.join('、')}，无法判定文件契约（判定无法执行）`,
      )
    }
    const forbidden = files.filter(
      (name) =>
        name === 'register-settings-card.ts' ||
        (name.endsWith('-fields.ts') && name !== 'fields.ts') ||
        name.endsWith('-settings-card.tsx'),
    )
    for (const name of forbidden) {
      addViolation(RULE_NAME, `${dir}/${name}`, `settings 目录不得保留旧文件名「${name}」`)
    }
    // 无 register.ts 的包只判目录内卡片文件名契约（如会话通知包的内联注册）。
    if (!hasRegister) continue
    const parsed = parseFile(register, readText(join(REPO_ROOT, register)))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, register, `注册点无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const registrars = sf.statements.filter(
      (statement) =>
        ts.isFunctionDeclaration(statement) &&
        statement.name !== undefined &&
        statement.name.text === 'registerSettingsCard',
    )
    const valid =
      registrars.length === 1 &&
      isExported(registrars[0]) &&
      registrars[0].parameters.length >= 1 &&
      registrars[0].parameters[0].type !== undefined &&
      registrars[0].parameters[0].type.getText(sf).replace(/\s+/g, '') === 'ConfigSlotContext'
    if (!valid) {
      addViolation(
        RULE_NAME,
        register,
        'register.ts 必须导出一个 registerSettingsCard(ctx: ConfigSlotContext, ...) 函数',
        lineOf(sf, sf.statements[0] ?? sf),
      )
    }
    const packageName = readJson(join(REPO_ROOT, 'packages', pkg.dir, 'package.json')).name
    const packageConst = exportedValueDeclarations(sf).find((item) => item.name === 'PLUGIN_PACKAGE_NAME')
    const actualPackageName = packageConst === undefined ? undefined : stringLiteralValue(packageConst.initializer)
    if (actualPackageName !== packageName) {
      addViolation(RULE_NAME, register, `PLUGIN_PACKAGE_NAME 必须等于 package.json 的 name（应为 ${packageName}）`)
    }
    const fieldsFile = `${dir}/fields.ts`
    if (fileExists(join(REPO_ROOT, fieldsFile))) {
      const fieldsParsed = parseFile(fieldsFile, readText(join(REPO_ROOT, fieldsFile)))
      if (!fieldsParsed.ok) {
        addUnableToJudge(RULE_NAME, fieldsFile, `fields.ts 无法解析：${fieldsParsed.message}`, fieldsParsed.line)
      } else if (!exportedValueDeclarations(fieldsParsed.sourceFile).some((item) => item.name === 'FIELDS')) {
        addViolation(RULE_NAME, fieldsFile, 'fields.ts 必须导出 FIELDS')
      }
    }
    const calls = callOptions(sf)
    if (calls.length !== 1) {
      addViolation(RULE_NAME, register, 'register.ts 必须恰好调用一次 registerBundleConfigPage')
      continue
    }
    const options = calls[0].arguments[1]
    if (options === undefined || !ts.isObjectLiteralExpression(options)) {
      addViolation(RULE_NAME, register, 'registerBundleConfigPage 第二个参数必须是 options 对象字面量')
      continue
    }
    const missingOptions = ['packageName', 'namespace', 'fields', 'card'].filter(
      (name) => propertyNamed(options, name) === undefined,
    )
    if (missingOptions.length > 0) {
      addViolation(RULE_NAME, register, `注册 options 缺少字段：${missingOptions.join('、')}`)
    }
    const expected = { packageName: 'PLUGIN_PACKAGE_NAME', namespace: 'NS', fields: 'FIELDS' }
    const wrong = Object.entries(expected).filter(([property, identifier]) => {
      const current = propertyNamed(options, property)
      return (
        current !== undefined &&
        (!ts.isPropertyAssignment(current) ||
          !ts.isIdentifier(current.initializer) ||
          current.initializer.text !== identifier)
      )
    })
    if (wrong.length > 0) {
      addViolation(
        RULE_NAME,
        register,
        `注册 options 必须引用固定标识：${wrong.map(([property, identifier]) => `${property}: ${identifier}`).join('、')}`,
      )
    }
  }
}
const RULE_NAME = 'R-CONFIG-SETTINGS-REGISTER-FILE'

export const name = RULE_NAME
export const check = { name, run }
