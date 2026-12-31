/**
 * 规则名称：R-HOST-CREDENTIAL-EGRESS · 凭据不得直接进入日志、错误响应或明文落盘
 *
 * 条款：
 * 凭据只以配置 schema 中 `role('secret')` 声明的字段识别；凭据值不得直接进入日志、错误响应的详情或消息或持久化明文数据：以 `ctx.logger.<方法>(...)` 或 `logger.<方法>(...)` 的实参引用凭据，以对象字面量 `detail` 或 `message` 属性的初始化式引用凭据，或以 `writeFileAtomic`、`writeFileAtomicSync`、`fs` 模块（含 `node:fs` / `node:fs/promises` 的具名、默认与命名空间导入及 `fs.promises`）的 `writeFile`/`writeFileSync`/`appendFile`/`appendFileSync` 的数据实参引用凭据，均属违规；`FileHandle` 与流对象的方法调用、经中间变量、解构重命名、跨文件传值或拼装后改变引用形态的凭据流向不判，该范围未被自动拦截，凭据不得进入日志、错误响应或明文落盘的行为要求不因自动判据未覆盖间接形态而放宽。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`!packages/dsh-plugin-shared/src/**`
 *
 * @module scripts/check/r-host/r-host-credential-egress.mjs
 */

import ts from 'typescript'
import { analyzeConfigSchema, lineOf, propertyKeyText, unwrap } from '../../base/ast/config-schema.mjs'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT, srcFiles } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-HOST-CREDENTIAL-EGRESS'

const SCHEMA_TARGET = 'src/host/behaviors/config.ts'
const WRITE_HELPERS = new Set(['writeFileAtomic', 'writeFileAtomicSync'])
const FS_WRITE_METHODS = new Set(['writeFile', 'writeFileSync', 'appendFile', 'appendFileSync'])
const FS_MODULE_SPECIFIERS = new Set(['fs', 'node:fs', 'node:fs/promises'])
const ERROR_KEYS = new Set(['detail', 'message'])
const SINK_LABELS = {
  log: '日志调用',
  error: '错误响应的 detail/message 属性',
  file: '持久化写数据',
}

/** 递归收集 schema 模型中带 role('secret') 的字段名。 */
function collectSecretFields(model) {
  const names = new Set()
  const seen = new Set()
  const visit = (node) => {
    if (node === undefined || seen.has(node)) return
    seen.add(node)
    if (node.kind === 'object' && node.fields !== undefined) {
      for (const [key, field] of node.fields) {
        if (field.schema?.secret === true) names.add(key)
        visit(field.schema)
      }
    }
    if (node.element !== undefined) visit(node.element)
    if (node.members !== undefined) for (const member of node.members) visit(member)
  }
  visit(model)
  return names
}

/** 在子树中找第一个直接引用凭据字段的标识符、属性访问或字符串下标访问。 */
function findSecretField(input, secretFields) {
  if (input === undefined) return undefined
  const node = unwrap(input)
  if (ts.isPropertyAccessExpression(node)) {
    if (secretFields.has(node.name.text)) return node.name.text
    return findSecretField(node.expression, secretFields)
  }
  if (ts.isElementAccessExpression(node)) {
    const key = unwrap(node.argumentExpression)
    if ((ts.isStringLiteral(key) || ts.isNoSubstitutionTemplateLiteral(key)) && secretFields.has(key.text)) {
      return key.text
    }
    return findSecretField(node.expression, secretFields) ?? findSecretField(node.argumentExpression, secretFields)
  }
  if (ts.isIdentifier(node)) return secretFields.has(node.text) ? node.text : undefined
  if (ts.isPropertyAssignment(node)) return findSecretField(node.initializer, secretFields)
  if (ts.isShorthandPropertyAssignment(node)) {
    return secretFields.has(node.name.text) ? node.name.text : undefined
  }
  let found
  ts.forEachChild(node, (child) => {
    if (found !== undefined) return
    found = findSecretField(child, secretFields)
  })
  return found
}

/** 调用是否为 `ctx.logger.<方法>(...)` 或 `logger.<方法>(...)`。 */
function isLoggerCall(node) {
  const callee = unwrap(node.expression)
  if (!ts.isPropertyAccessExpression(callee)) return false
  const receiver = unwrap(callee.expression)
  if (ts.isIdentifier(receiver) && receiver.text === 'logger') return true
  if (ts.isPropertyAccessExpression(receiver) && receiver.name.text === 'logger') {
    const root = unwrap(receiver.expression)
    return ts.isIdentifier(root) && root.text === 'ctx'
  }
  return false
}

/** 收集当前文件从 fs / node:fs / node:fs/promises 导入的本地写方法与命名空间。 */
function collectFsBindings(sourceFile) {
  const named = new Set()
  const namespaces = new Set()
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    if (!FS_MODULE_SPECIFIERS.has(statement.moduleSpecifier.text)) continue
    const clause = statement.importClause
    if (clause === undefined) continue
    if (clause.name !== undefined) namespaces.add(clause.name.text)
    const bindings = clause.namedBindings
    if (bindings === undefined) continue
    if (ts.isNamespaceImport(bindings)) {
      namespaces.add(bindings.name.text)
      continue
    }
    for (const element of bindings.elements) {
      const imported = (element.propertyName ?? element.name).text
      if (FS_WRITE_METHODS.has(imported)) named.add(element.name.text)
      else if (imported === 'promises') namespaces.add(element.name.text)
    }
  }
  return { named, namespaces }
}

/** 调用是否为共享原子写或来自 fs 模块的写方法。 */
function isFileWriteCall(node, fsBindings) {
  const callee = unwrap(node.expression)
  if (ts.isIdentifier(callee) && (WRITE_HELPERS.has(callee.text) || fsBindings.named.has(callee.text))) {
    return true
  }
  if (!ts.isPropertyAccessExpression(callee) || !FS_WRITE_METHODS.has(callee.name.text)) return false
  const receiver = unwrap(callee.expression)
  if (ts.isIdentifier(receiver)) return fsBindings.namespaces.has(receiver.text)
  if (ts.isPropertyAccessExpression(receiver) && receiver.name.text === 'promises') {
    const root = unwrap(receiver.expression)
    return ts.isIdentifier(root) && fsBindings.namespaces.has(root.text)
  }
  return false
}

/** 收集三类出口中的直接凭据引用。 */
function collectSinkFindings(sourceFile, secretFields) {
  const fsBindings = collectFsBindings(sourceFile)
  const findings = []
  const scan = (sink, expression, location) => {
    const field = findSecretField(expression, secretFields)
    if (field === undefined) return false
    findings.push({ sink, field, line: lineOf(sourceFile, location) })
    return true
  }
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      if (isLoggerCall(node)) {
        for (const argument of node.arguments) {
          if (scan('log', argument, node)) break
        }
      } else if (isFileWriteCall(node, fsBindings)) {
        const data = node.arguments[1]
        if (data !== undefined) scan('file', data, node)
      }
    }
    if (ts.isObjectLiteralExpression(node)) {
      for (const property of node.properties) {
        if (!ts.isPropertyAssignment(property)) continue
        const key = propertyKeyText(property.name)
        if (key !== undefined && ERROR_KEYS.has(key)) scan('error', property.initializer, property)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return findings
}

/** 按包跑 R-HOST-CREDENTIAL-EGRESS：凭据不得直接进入日志、错误详情/消息或持久化数据。 */
function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const dir = `packages/${pkg.dir}`
    const schemaPath = `${dir}/${SCHEMA_TARGET}`
    const absSchema = `${REPO_ROOT}/${schemaPath}`
    if (!fileExists(absSchema)) {
      addUnableToJudge(RULE_NAME, schemaPath, '配置 schema 不存在，无法判定凭据出口（判定无法执行）')
      continue
    }
    const parsed = parseFile(schemaPath, readText(absSchema))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, schemaPath, `AST 解析失败，判定无法执行：${parsed.message}`, parsed.line)
      continue
    }
    const analysis = analyzeConfigSchema(parsed.sourceFile)
    if (analysis.model === undefined) {
      addUnableToJudge(
        RULE_NAME,
        schemaPath,
        '配置 schema 未解析出 Config z.object 模型，无法判定凭据出口（判定无法执行）',
      )
      continue
    }
    const secretFields = collectSecretFields(analysis.model)
    if (secretFields.size === 0) continue
    for (const path of srcFiles(pkg)) {
      const abs = `${REPO_ROOT}/${path}`
      if (!fileExists(abs)) continue
      const parsedFile = parseFile(path, readText(abs))
      if (!parsedFile.ok) {
        addUnableToJudge(RULE_NAME, path, `AST 解析失败，判定无法执行：${parsedFile.message}`, parsedFile.line)
        continue
      }
      for (const finding of collectSinkFindings(parsedFile.sourceFile, secretFields)) {
        addViolation(
          RULE_NAME,
          path,
          `凭据字段 ${finding.field} 直接进入${SINK_LABELS[finding.sink]}（凭据不得进入日志、错误响应或明文落盘）`,
          finding.line,
        )
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
