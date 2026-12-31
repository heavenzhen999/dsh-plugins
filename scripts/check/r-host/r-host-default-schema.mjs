/**
 * 规则名称：R-HOST-DEFAULT-SCHEMA · 默认值真源在 schema 的 default
 *
 * 条款：
 * 字段默认值以 schema 的 `.default(...)` 为唯一真源；`src/host/behaviors/config.ts` 与 `src/shared/config.ts` 之外，以 `config` / `cfg` 或 `readConfigValues(...)` 为根取配置字段时不得写 `??` / `||` 回退或解构默认；不得把非空 `defaultConfig` 传给 `ConfigSchema`，只认调用名 `ConfigSchema` 且首参为标识符 `defaultConfig` 的直接形态，不解析 import 别名也不追踪数据流，`ConfigSchema({})` 合法，带字段的对象字面量（含测试解析夹具）不在本规则判定面。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`!packages/dsh-plugin-shared/src/**`
 *
 * @module scripts/check/r-host/r-host-default-schema.mjs
 */

import ts from 'typescript'
import {
  analyzeConfigSchema,
  collectFieldNames,
  lineOf,
  propertyKeyText,
  unwrap,
} from '../../base/ast/config-schema.mjs'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT, srcFiles } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-HOST-DEFAULT-SCHEMA'

const SCHEMA_TARGET = 'src/host/behaviors/config.ts'
const SHARED_CONFIG_TARGET = 'src/shared/config.ts'
const READ_CONFIG_VALUES = 'readConfigValues'

/** 取表达式链的根：`config` / `cfg` 变量名、`readConfigValues` 调用，或 `null`。 */
function chainRoot(expression) {
  let current = unwrap(expression)
  for (;;) {
    if (ts.isPropertyAccessExpression(current) || ts.isElementAccessExpression(current)) {
      current = unwrap(current.expression)
      continue
    }
    if (ts.isCallExpression(current)) {
      const callee = unwrap(current.expression)
      if (ts.isIdentifier(callee) && callee.text === READ_CONFIG_VALUES) return READ_CONFIG_VALUES
      if (ts.isPropertyAccessExpression(callee)) {
        current = unwrap(callee.expression)
        continue
      }
      return null
    }
    if (ts.isIdentifier(current) && (current.text === 'config' || current.text === 'cfg')) return current.text
    return null
  }
}

/** 左子树里取一个「配置根 + schema 字段」的字段名；找不到给 `null`。 */
function fallbackFieldOf(node, fieldNames) {
  const visit = (current) => {
    const expression = unwrap(current)
    if (ts.isPropertyAccessExpression(expression)) {
      if (fieldNames.has(expression.name.text) && chainRoot(expression) !== null) return expression.name.text
      return visit(expression.expression)
    }
    if (ts.isElementAccessExpression(expression)) {
      const argument = unwrap(expression.argumentExpression)
      if (
        (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) &&
        fieldNames.has(argument.text) &&
        chainRoot(expression) !== null
      ) {
        return argument.text
      }
      return visit(expression.expression)
    }
    return null
  }
  return visit(node)
}

/** 解构初始值是否落在配置根上。 */
function isConfigRoot(expression) {
  const node = unwrap(expression)
  if (ts.isIdentifier(node)) return node.text === 'config' || node.text === 'cfg'
  if (ts.isCallExpression(node)) {
    const callee = unwrap(node.expression)
    return ts.isIdentifier(callee) && callee.text === READ_CONFIG_VALUES
  }
  return false
}

/** 单文件扫描：收集 `??` / `||` 回退与解构默认的位置。 */
function collectFallbacks(sourceFile, fieldNames) {
  const reported = new Set()
  const found = []
  const report = (line, name) => {
    const key = `${line}:${name}`
    if (reported.has(key)) return
    reported.add(key)
    found.push({ line, name })
  }
  const visit = (node) => {
    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken.kind
      if (operator === ts.SyntaxKind.QuestionQuestionToken || operator === ts.SyntaxKind.BarBarToken) {
        const name = fallbackFieldOf(node.left, fieldNames)
        if (name !== null) report(lineOf(sourceFile, node), name)
      }
    }
    if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer !== undefined) {
      if (isConfigRoot(node.initializer)) {
        for (const element of node.name.elements) {
          if (element.initializer === undefined) continue
          const name = propertyKeyText(element.propertyName ?? element.name)
          if (name !== undefined && fieldNames.has(name)) report(lineOf(sourceFile, element), name)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return found
}

/** 单文件扫描：收集 `ConfigSchema(defaultConfig)` 组合入口违规行。 */
function collectDefaultConfigMisuse(sourceFile) {
  const lines = []
  const seen = new Set()
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const callee = unwrap(node.expression)
      const argument = node.arguments[0]
      const firstArgument = argument === undefined ? undefined : unwrap(argument)
      if (
        ts.isIdentifier(callee) &&
        callee.text === 'ConfigSchema' &&
        firstArgument !== undefined &&
        ts.isIdentifier(firstArgument) &&
        firstArgument.text === 'defaultConfig'
      ) {
        const line = lineOf(sourceFile, node)
        if (!seen.has(line)) {
          seen.add(line)
          lines.push(line)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return lines
}

/**
 * 按包跑 R-HOST-DEFAULT-SCHEMA：schema 外不得对配置字段写回退。
 */
function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const dir = `packages/${pkg.dir}`
    const schemaPath = `${dir}/${SCHEMA_TARGET}`
    const absSchema = `${REPO_ROOT}/${schemaPath}`
    if (!fileExists(absSchema)) {
      addUnableToJudge(RULE_NAME, schemaPath, '配置 schema 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(schemaPath, readText(absSchema))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, schemaPath, `AST 解析失败，判定无法执行：${parsed.message}`, parsed.line)
      continue
    }
    const analysis = analyzeConfigSchema(parsed.sourceFile)
    const fieldNames = analysis.model === undefined ? new Set() : collectFieldNames(analysis.model)
    for (const path of srcFiles(pkg)) {
      if (path === schemaPath || path === `${dir}/${SHARED_CONFIG_TARGET}`) continue
      const abs = `${REPO_ROOT}/${path}`
      if (!fileExists(abs)) continue
      const parsedFile = parseFile(path, readText(abs))
      if (!parsedFile.ok) {
        addUnableToJudge(RULE_NAME, path, `AST 解析失败，判定无法执行：${parsedFile.message}`, parsedFile.line)
        continue
      }
      const findings = [
        ...(fieldNames.size === 0
          ? []
          : collectFallbacks(parsedFile.sourceFile, fieldNames).map(({ line, name }) => ({
              kind: 'fallback',
              line,
              name,
            }))),
        ...collectDefaultConfigMisuse(parsedFile.sourceFile).map((line) => ({
          kind: 'composition',
          line,
          name: 'defaultConfig',
        })),
      ]
      for (const finding of findings) {
        addViolation(
          RULE_NAME,
          path,
          finding.kind === 'composition'
            ? `ConfigSchema 收到非空 ${finding.name} 组合入口（默认值唯一真源为 schema 的 .default(...)）`
            : `字段 ${finding.name} 在 schema 外再写回退（默认值唯一真源为 schema 的 .default(...)）`,
          finding.line,
        )
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
