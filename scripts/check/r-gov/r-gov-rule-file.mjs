/**
 * 规则名称：R-GOV-RULE-FILE · 规则文件的契约
 *
 * 条款：
 * 规则文件契约：
 *
 * - 规则文件名必须为 r-<条款编号>.mjs（当前 …）
 * - 规则文件须放在 scripts/check/r-…/ 目录（…）
 * - 规则文件须位于 scripts/check 或 scripts/oxlint-plugin-dsh
 * - 规则文件头部须以 JSDoc 声明 @module
 * - 规则文件头部 JSDoc 缺少 @module
 * - oxlint 规则文件头部注释须含规则名称、条款、范围
 * - 规则文件头部缺少规则名称
 * - 规则文件头部缺少条款
 * - 规则文件头部缺少范围
 * - 规则文件头部不得包含判定方式
 * - 规则文件头部规则名称、条款、范围须按序排列
 * - 规则文件头部规则名称与标准标题不一致
 * - 规则文件头部条款与标准条款不一致
 * - 规则文件头部范围与标准范围不一致
 * - 规则文件必须声明恰好一处 const RULE_NAME = '…'
 * - 规则文件必须通过 export const name = RULE_NAME 导出
 * - 文件内重复书写当前规则编号「…」，请改用 RULE_NAME
 * - oxlint 规则文件必须默认导出规则对象
 * - 规则文件必须声明非导出的 function run()
 * - 规则文件必须导出 export const check = { name, run }
 * - 规则文件不得导出其它值「…」（…）
 * - 规则文件不得导出其它函数「…」（…）
 * - addViolation / addUnableToJudge 调用必须直接位于 run 函数体内，不得写在辅助函数或回调中
 * - 规则文件不得用数组收集报错项：改用每条件独立 addViolation（…）
 * - 条款细则 … 项与规则文件 addViolation 调用点 … 处不一致（…）
 * - 机械判据 … 找不到同名规则文件
 * - 机械条款 … 对应 … 个同名规则文件，必须一一对应：…
 * - 规则文件没有对应机械条款 …
 *
 * 范围：`docs/standards/*.md`、`scripts/check/** /*.mjs`、`scripts/oxlint-plugin-dsh/** /*.mjs`、`!docs/standards/README.md`
 *
 * @module scripts/check/r-gov/r-gov-rule-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { basename, join } from 'node:path'
import ts from 'typescript'
import { readStandardStructure, clauseDetailVector } from '../../base/ast/standards.mjs'
import { parseFile } from '../../base/ast/typescript.mjs'
import { readText, REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { lineOf } from '../../base/scans/module-shape.mjs'
import { isRuleFilePath, ruleIdOfPath, topLevelConstDeclarations } from '../../base/rules/rule-file.mjs'

/** 非本地规则文件承载的条款。 */
const EXTERNAL_RULES = new Set(['R-CODE-IMPORT-TYPE', 'R-REPO-OXLINT-BASELINE', 'R-GOV-COMMIT-HEADER'])

function hasModifier(node, kind) {
  return ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === kind)
}

function isExported(node) {
  return hasModifier(node, ts.SyntaxKind.ExportKeyword)
}

function ruleFilePaths() {
  return [
    ...trackableFiles(join(REPO_ROOT, 'scripts/check'), isRuleFilePath),
    ...trackableFiles(join(REPO_ROOT, 'scripts/oxlint-plugin-dsh'), isRuleFilePath),
  ]
}

function carrierOf(path) {
  if (path.startsWith('scripts/check/')) return 'check'
  if (path.startsWith('scripts/oxlint-plugin-dsh/')) return 'oxlint'
  return undefined
}

function headerCommentOf(text) {
  const trimmed = text.trimStart()
  if (trimmed.startsWith('/**')) {
    const end = trimmed.indexOf('*/')
    if (end === -1) return undefined
    return trimmed
      .slice(3, end)
      .split('\n')
      .map((line) => line.replace(/^\s*\*\s?/, '').trim())
      .join('\n')
  }
  const lines = []
  for (const line of trimmed.split('\n')) {
    const match = /^\s*\/\/\s?(.*)$/.exec(line)
    if (match === null) break
    lines.push(match[1].trim())
  }
  return lines.length > 0 ? lines.join('\n') : undefined
}

function normalizeHeaderText(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .replace(/\*\s+\//g, '*/')
    .trim()
}

function findFieldLine(lines, name) {
  const pattern = new RegExp(`^(?:\\*\\*)?${name}(?:\\*\\*)?\\s*[：:]`)
  return lines.findIndex((line) => pattern.test(line))
}

function fieldValue(line, name) {
  return line.replace(new RegExp(`^(?:\\*\\*)?${name}(?:\\*\\*)?\\s*[：:]`), '').trim()
}

function headerContractFacts(header, info) {
  const { rule, document } = info
  const lines = header.split('\n').map((line) => line.trim())
  const ruleNameLine = findFieldLine(lines, '规则名称')
  const clauseLine = findFieldLine(lines, '条款')
  const scopeLine = findFieldLine(lines, '范围')
  const forbiddenLine = findFieldLine(lines, '判定方式')
  if (ruleNameLine === -1 || clauseLine === -1 || scopeLine === -1) {
    return {
      ruleNameLine,
      clauseLine,
      scopeLine,
      forbiddenLine,
      nameMatches: false,
      clauseMatches: false,
      scopeMatches: false,
    }
  }
  const expectedName = document.lines[rule.line - 1].replace(/^##\s+/, '').trim()
  const expectedClause = (rule.sections['条款']?.lines ?? []).join('\n').trim()
  const expectedScope = rule.scopeField?.raw?.trim() ?? ''
  const clauseBody = [fieldValue(lines[clauseLine], '条款'), ...lines.slice(clauseLine + 1, scopeLine)]
    .filter((line) => line !== '')
    .join('\n')
  return {
    ruleNameLine,
    clauseLine,
    scopeLine,
    forbiddenLine,
    nameMatches: normalizeHeaderText(fieldValue(lines[ruleNameLine], '规则名称')) === normalizeHeaderText(expectedName),
    clauseMatches: normalizeHeaderText(clauseBody) === normalizeHeaderText(expectedClause),
    scopeMatches: normalizeHeaderText(fieldValue(lines[scopeLine], '范围')) === normalizeHeaderText(expectedScope),
  }
}

function collectRepeatedIdLines(sourceFile, id, allowedLiteral) {
  const lines = []
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (node === allowedLiteral) return
      if (node.text.includes(id)) lines.push(lineOf(sourceFile, node))
      return
    }
    if (ts.isTemplateExpression(node)) {
      const quasis = [node.head, ...node.templateSpans.map((span) => span.literal)]
      if (quasis.some((quasi) => quasi.text.includes(id))) lines.push(lineOf(sourceFile, node))
      for (const span of node.templateSpans) visit(span.expression)
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return lines
}

function collectReportPushLines(sourceFile) {
  const lines = []
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'push'
    ) {
      const argument = node.arguments[0]
      if (
        argument !== undefined &&
        ts.isObjectLiteralExpression(argument) &&
        argument.properties.some(
          (property) =>
            ts.isPropertyAssignment(property) && ts.isIdentifier(property.name) && property.name.text === 'message',
        )
      ) {
        lines.push(lineOf(sourceFile, node))
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return lines
}

function nearestFunctionNode(node) {
  let current = node.parent
  while (current !== undefined) {
    if (
      ts.isFunctionDeclaration(current) ||
      ts.isFunctionExpression(current) ||
      ts.isArrowFunction(current) ||
      ts.isMethodDeclaration(current) ||
      ts.isConstructorDeclaration(current) ||
      ts.isGetAccessorDeclaration(current) ||
      ts.isSetAccessorDeclaration(current)
    ) {
      return current
    }
    current = current.parent
  }
  return undefined
}

function collectMisplacedReportLines(sourceFile, runDecl) {
  const lines = []
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ['addViolation', 'addUnableToJudge'].includes(node.expression?.getText?.(sourceFile))
    ) {
      if (runDecl === undefined || nearestFunctionNode(node) !== runDecl) {
        lines.push(lineOf(sourceFile, node))
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return lines
}

function countAddViolation(sourceFile) {
  let count = 0
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression?.getText?.(sourceFile) === 'addViolation') count += 1
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return count
}

const RULE_NAME = 'R-GOV-RULE-FILE'

function run() {
  const entries = [...readStandardStructure().values()]
  const mechanicalEntries = entries.filter(({ rule }) => rule.type === '机械' && !EXTERNAL_RULES.has(rule.id))
  const mechanical = mechanicalEntries.map(({ rule }) => rule)
  const infos = new Map()
  for (const { rule, document } of mechanicalEntries) {
    infos.set(rule.id, { rule, document })
  }
  const contentRules = new Map()
  for (const { rule } of entries) {
    if (rule.type !== '机械') continue
    const family = rule.id.split('-')[1].toLowerCase()
    const path = `scripts/check/r-${family}/${rule.id.toLowerCase()}.mjs`
    contentRules.set(path, { rule, expected: clauseDetailVector(rule).details.length })
  }
  const files = ruleFilePaths()
  const filesById = new Map()
  for (const path of files) {
    const id = ruleIdOfPath(path)
    if (id === null) {
      addViolation(RULE_NAME, path, `规则文件名必须为 r-<条款编号>.mjs（当前 ${basename(path)}）`, 1)
      continue
    }
    const family = id.split('-')[1].toLowerCase()
    if (path.startsWith('scripts/check/') && !path.startsWith(`scripts/check/r-${family}/`)) {
      addViolation(RULE_NAME, path, `规则文件须放在 scripts/check/r-${family}/ 目录（${id}）`, 1)
    }
    const carrier = carrierOf(path)
    if (carrier === undefined) {
      addViolation(RULE_NAME, path, '规则文件须位于 scripts/check 或 scripts/oxlint-plugin-dsh', 1)
      continue
    }
    const list = filesById.get(id) ?? []
    list.push(path)
    filesById.set(id, list)

    const text = readText(join(REPO_ROOT, path))
    const parsed = parseFile(path, text)
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, path, `AST 解析失败，判定无法执行：${parsed.message}`, parsed.line ?? 1)
      continue
    }
    const sourceFile = parsed.sourceFile
    const header = headerCommentOf(text)
    if (carrier === 'check') {
      if (header === undefined) {
        addViolation(RULE_NAME, path, '规则文件头部须以 JSDoc 声明 @module', 1)
      } else if (!header.includes('@module')) {
        addViolation(RULE_NAME, path, '规则文件头部 JSDoc 缺少 @module', 1)
      }
    } else if (header === undefined) {
      addViolation(RULE_NAME, path, 'oxlint 规则文件头部注释须含规则名称、条款、范围', 1)
    }
    const info = infos.get(id)
    if (header !== undefined && info !== undefined) {
      const facts = headerContractFacts(header, info)
      if (facts.ruleNameLine === -1) addViolation(RULE_NAME, path, '规则文件头部缺少规则名称', 1)
      if (facts.clauseLine === -1) addViolation(RULE_NAME, path, '规则文件头部缺少条款', 1)
      if (facts.scopeLine === -1) addViolation(RULE_NAME, path, '规则文件头部缺少范围', 1)
      if (facts.forbiddenLine !== -1) addViolation(RULE_NAME, path, '规则文件头部不得包含判定方式', 1)
      const fieldsPresent = facts.ruleNameLine !== -1 && facts.clauseLine !== -1 && facts.scopeLine !== -1
      if (fieldsPresent && !(facts.ruleNameLine < facts.clauseLine && facts.clauseLine < facts.scopeLine)) {
        addViolation(RULE_NAME, path, '规则文件头部规则名称、条款、范围须按序排列', 1)
      }
      if (fieldsPresent) {
        if (!facts.nameMatches) addViolation(RULE_NAME, path, '规则文件头部规则名称与标准标题不一致', 1)
        if (!facts.clauseMatches) addViolation(RULE_NAME, path, '规则文件头部条款与标准条款不一致', 1)
        if (!facts.scopeMatches) addViolation(RULE_NAME, path, '规则文件头部范围与标准范围不一致', 1)
      }
    }
    const ruleNameDecls = topLevelConstDeclarations(sourceFile, 'RULE_NAME')
    const initializer = ruleNameDecls[0]?.declaration.initializer
    if (
      ruleNameDecls.length !== 1 ||
      initializer === undefined ||
      (ts.isStringLiteral(initializer) || ts.isNoSubstitutionTemplateLiteral(initializer)) === false ||
      initializer.text !== id
    ) {
      addViolation(
        RULE_NAME,
        path,
        `规则文件必须声明恰好一处 const RULE_NAME = '${id}'`,
        initializer === undefined ? 1 : lineOf(sourceFile, initializer),
      )
    }
    const nameDecls = topLevelConstDeclarations(sourceFile, 'name')
    const exportedName = nameDecls.find((item) => item.exported)
    if (
      exportedName === undefined ||
      exportedName.declaration.initializer === undefined ||
      !ts.isIdentifier(exportedName.declaration.initializer) ||
      exportedName.declaration.initializer.text !== 'RULE_NAME'
    ) {
      addViolation(
        RULE_NAME,
        path,
        '规则文件必须通过 export const name = RULE_NAME 导出',
        exportedName === undefined ? 1 : lineOf(sourceFile, exportedName.declaration),
      )
    }
    const allowedLiteral =
      initializer !== undefined && ts.isStringLiteral(initializer) && initializer.text === id ? initializer : undefined
    for (const line of collectRepeatedIdLines(sourceFile, id, allowedLiteral)) {
      addViolation(RULE_NAME, path, `文件内重复书写当前规则编号「${id}」，请改用 RULE_NAME`, line)
    }
    if (carrier === 'oxlint') {
      const hasDefault = sourceFile.statements.some(
        (statement) => ts.isExportAssignment(statement) && !statement.isExportEquals,
      )
      if (!hasDefault) addViolation(RULE_NAME, path, 'oxlint 规则文件必须默认导出规则对象', 1)
    } else {
      const runDecl = sourceFile.statements.find(
        (statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === 'run',
      )
      if (runDecl === undefined || isExported(runDecl)) {
        addViolation(RULE_NAME, path, '规则文件必须声明非导出的 function run()', 1)
      }
      const checkDecl = topLevelConstDeclarations(sourceFile, 'check').find((item) => item.exported)
      let validCheck = false
      if (checkDecl !== undefined) {
        const checkInitializer = checkDecl.declaration.initializer
        if (checkInitializer !== undefined && ts.isObjectLiteralExpression(checkInitializer)) {
          const names = checkInitializer.properties.flatMap((property) => {
            if (!ts.isShorthandPropertyAssignment(property)) return []
            return [property.name.text]
          })
          validCheck =
            checkInitializer.properties.length === 2 &&
            names.includes('name') &&
            names.includes('run') &&
            checkInitializer.properties.every((property) => ts.isShorthandPropertyAssignment(property))
        }
      }
      if (!validCheck) {
        addViolation(RULE_NAME, path, '规则文件必须导出 export const check = { name, run }', 1)
      }
      for (const statement of sourceFile.statements) {
        if (ts.isVariableStatement(statement) && isExported(statement)) {
          for (const declaration of statement.declarationList.declarations) {
            if (!ts.isIdentifier(declaration.name)) continue
            if (declaration.name.text !== 'name' && declaration.name.text !== 'check') {
              addViolation(
                RULE_NAME,
                path,
                `规则文件不得导出其它值「${declaration.name.text}」（${id}）`,
                lineOf(sourceFile, declaration),
              )
            }
          }
        }
        if (ts.isFunctionDeclaration(statement) && isExported(statement)) {
          addViolation(
            RULE_NAME,
            path,
            `规则文件不得导出其它函数「${statement.name?.text ?? '(匿名)'}」（${id}）`,
            lineOf(sourceFile, statement),
          )
        }
      }
      for (const line of collectMisplacedReportLines(sourceFile, runDecl)) {
        addViolation(
          RULE_NAME,
          path,
          'addViolation / addUnableToJudge 调用必须直接位于 run 函数体内，不得写在辅助函数或回调中',
          line,
        )
      }
      for (const line of collectReportPushLines(sourceFile)) {
        addViolation(RULE_NAME, path, `规则文件不得用数组收集报错项：改用每条件独立 addViolation（${id}）`, line)
      }
    }
    const content = contentRules.get(path)
    if (content !== undefined) {
      const actual = countAddViolation(sourceFile)
      if (actual !== content.expected) {
        addViolation(
          RULE_NAME,
          content.rule.file,
          `条款细则 ${content.expected} 项与规则文件 addViolation 调用点 ${actual} 处不一致（${content.rule.id}）`,
          content.rule.line,
        )
      }
    }
  }
  for (const rule of mechanical) {
    const matched = filesById.get(rule.id) ?? []
    if (matched.length === 0) {
      addViolation(RULE_NAME, rule.file, `机械判据 ${rule.id} 找不到同名规则文件`, rule.line)
    } else if (matched.length > 1) {
      addViolation(
        RULE_NAME,
        matched[0],
        `机械条款 ${rule.id} 对应 ${matched.length} 个同名规则文件，必须一一对应：${matched.join('、')}`,
        1,
      )
    }
  }
  const mechanicalIds = new Set(mechanical.map((rule) => rule.id))
  for (const [id, matched] of filesById) {
    if (mechanicalIds.has(id)) continue
    for (const path of matched) {
      addViolation(RULE_NAME, path, `规则文件没有对应机械条款 ${id}`, 1)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
