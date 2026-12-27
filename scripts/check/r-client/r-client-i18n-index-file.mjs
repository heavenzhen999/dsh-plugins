/**
 * 规则名称：R-CLIENT-I18N-INDEX-FILE · `client/i18n/index.ts` 的文件契约
 *
 * 条款：
 * `client/i18n/index.ts` 的文件契约：
 *
 * - 缺少共享壳文案导入「…」（来自 …）
 * - ENTRY_ID 必须从 '…' 值导入
 * - 缺少固定导出「…」
 * - 固定导出「…」重复出现
 * - 缺少 `export type XxxKey = (typeof KEY)[keyof typeof KEY]`
 * - NS 必须写成 `export const NS = ENTRY_ID`
 * - KEY 必须写成 `export const KEY = { ... } as const`
 * - 语言字典「…」必须写成 `export const … = { ... } satisfies Record<…, string>`
 * - 语言字典「…」不在全局语言集合内（全局语言集合：…）
 * - NS → KEY → XxxKey → 全局语言集合中的各语言字典必须按序声明
 * - 额外导出「…」必须排在语言字典之后
 * - KEY 只允许静态属性赋值
 * - KEY 的属性名必须是静态字面量
 * - KEY.… 的值必须是字符串字面量
 * - 无法识别的属性名形态
 * - KEY.… 未在 KEY 中声明
 * - KEY['…'] 未在 KEY 中声明
 * - 计算属性键无法静态解析为 KEY.x
 * - 字典展开项必须是同文件顶层对象常量
 * - 字典展开项「…」出现循环引用
 * - 字典只允许属性赋值与同文件对象展开
 * - … 缺少文案键：…
 * - … 出现 KEY 未声明的键：…
 * - 全局语言「…」未被共享运行期支持（SHELL_TEXT：…）
 *
 * 范围：`packages/* /src/client/i18n/index.ts`、`!packages/dsh-plugin-shared/src/client/i18n/index.ts`
 *
 *
 * @module scripts/check/r-client/r-client-i18n-index-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, importRecords, lineOf, unwrap } from '../../base/scans/module-shape.mjs'
import { SHARED_SHELL_TEXT_FILE, repositoryLanguages, runtimeSupportedLanguages } from '../../base/scans/languages.mjs'

const SHELL_MODULE = '@heavenzhen999/dsh-plugin-shared/client'
const CONFIG_MODULE = '../../shared/config.ts'

function isAsConst(node) {
  return ts.isAsExpression(node) && node.type.getText() === 'const' && ts.isObjectLiteralExpression(node.expression)
}

function isRecordSatisfies(node, keyAlias) {
  if (!ts.isSatisfiesExpression(node) || !ts.isObjectLiteralExpression(node.expression)) return false
  return node.type.getText().replace(/\s+/g, '') === `Record<${keyAlias},string>`
}

function propertyNameText(name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name)) return name.text
  return undefined
}

function collectBindings(sf) {
  const bindings = new Map()
  for (const statement of sf.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.initializer === undefined) continue
      let value = declaration.initializer
      if (ts.isSatisfiesExpression(value) || ts.isAsExpression(value)) value = value.expression
      if (ts.isObjectLiteralExpression(value)) bindings.set(declaration.name.text, value)
    }
  }
  return bindings
}

function findConstObject(sf, name) {
  for (const statement of sf.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== name || declaration.initializer === undefined)
        continue
      let value = declaration.initializer
      if (ts.isAsExpression(value) || ts.isSatisfiesExpression(value)) value = value.expression
      if (ts.isObjectLiteralExpression(value)) return { value, statement }
    }
  }
  return undefined
}

function run() {
  const languages = repositoryLanguages()
  const runtimeLanguages = runtimeSupportedLanguages()
  if (runtimeLanguages === null) {
    addUnableToJudge(RULE_NAME, SHARED_SHELL_TEXT_FILE, '共享壳层 SHELL_TEXT 无法解析，无法判定运行期语言支持')
  }
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const file = `packages/${pkg.dir}/src/client/i18n/index.ts`
    const abs = join(REPO_ROOT, file)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, file, 'client/i18n/index.ts 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(file, readText(abs))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, file, `字典入口无法解析：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const imports = importRecords(sf)
    for (const name of ['SHELL_KEY', 'SHELL_TEXT_ZH', 'SHELL_TEXT_EN']) {
      if (!imports.some((item) => item.moduleSpecifier === SHELL_MODULE && item.importedName === name)) {
        addViolation(RULE_NAME, file, `缺少共享壳文案导入「${name}」（来自 ${SHELL_MODULE}）`)
      }
    }
    const entryImport = imports.find((item) => item.importedName === 'ENTRY_ID')
    if (entryImport === undefined || entryImport.moduleSpecifier !== CONFIG_MODULE || entryImport.typeOnly) {
      addViolation(RULE_NAME, file, `ENTRY_ID 必须从 '${CONFIG_MODULE}' 值导入`)
    }
    const values = exportedValueDeclarations(sf)
    const find = (name) => values.filter((value) => value.name === name)
    const ns = find('NS')[0]
    const key = find('KEY')[0]
    const languageDecls = new Map(languages.map((language) => [language, find(language)[0]]))
    for (const label of ['NS', 'KEY', ...languages]) {
      const decl = find(label)[0]
      if (decl === undefined) addViolation(RULE_NAME, file, `缺少固定导出「${label}」`)
      else if (find(label).length > 1) addViolation(RULE_NAME, file, `固定导出「${label}」重复出现`)
    }
    const typeDecl = sf.statements.find(
      (statement) =>
        ts.isTypeAliasDeclaration(statement) &&
        ts.canHaveModifiers(statement) &&
        (ts.getModifiers(statement) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) &&
        statement.name.text.endsWith('Key') &&
        statement.type.getText(sf).replace(/\s+/g, '').includes('typeofKEY') &&
        statement.type.getText(sf).replace(/\s+/g, '').includes('keyoftypeofKEY'),
    )
    if (typeDecl === undefined)
      addViolation(RULE_NAME, file, '缺少 `export type XxxKey = (typeof KEY)[keyof typeof KEY]`')
    const keyAlias = typeDecl?.name.text ?? 'XxxKey'
    if (ns !== undefined) {
      if (ns.kind !== 'const' || !ts.isIdentifier(ns.initializer) || ns.initializer.text !== 'ENTRY_ID') {
        addViolation(RULE_NAME, file, 'NS 必须写成 `export const NS = ENTRY_ID`', lineOf(sf, ns.node))
      }
    }
    if (
      key !== undefined &&
      (key.kind !== 'const' || key.declaration.type !== undefined || !isAsConst(key.initializer))
    ) {
      addViolation(RULE_NAME, file, 'KEY 必须写成 `export const KEY = { ... } as const`', lineOf(sf, key.node))
    }
    for (const language of languages) {
      const decl = languageDecls.get(language)
      if (decl === undefined) continue
      const ok =
        decl.kind === 'const' && decl.declaration.type === undefined && isRecordSatisfies(decl.initializer, keyAlias)
      if (!ok) {
        addViolation(
          RULE_NAME,
          file,
          `语言字典「${language}」必须写成 \`export const ${language} = { ... } satisfies Record<${keyAlias}, string>\``,
          lineOf(sf, decl.node),
        )
      }
    }
    for (const value of values) {
      if (languages.includes(value.name) || value.kind !== 'const' || value.declaration.type !== undefined) continue
      if (!isRecordSatisfies(value.initializer, keyAlias)) continue
      addViolation(
        RULE_NAME,
        file,
        `语言字典「${value.name}」不在全局语言集合内（全局语言集合：${languages.join('、')}）`,
        lineOf(sf, value.node),
      )
    }
    const order = [
      ns?.statement,
      key?.statement,
      typeDecl,
      ...languages.map((language) => languageDecls.get(language)?.statement),
    ].filter((item) => item !== undefined)
    for (let index = 1; index < order.length; index += 1) {
      if (order[index].getStart(sf) <= order[index - 1].getStart(sf)) {
        addViolation(RULE_NAME, file, 'NS → KEY → XxxKey → 全局语言集合中的各语言字典必须按序声明')
        break
      }
    }
    const languageStatements = languages
      .map((language) => languageDecls.get(language)?.statement)
      .filter((item) => item !== undefined)
    const lastLanguageStart = languageStatements.at(-1)?.getStart(sf)
    if (lastLanguageStart !== undefined) {
      const requiredNames = new Set(['NS', 'KEY', ...languages])
      for (const value of values) {
        if (requiredNames.has(value.name)) continue
        if (value.statement.getStart(sf) < lastLanguageStart) {
          addViolation(RULE_NAME, file, `额外导出「${value.name}」必须排在语言字典之后`, lineOf(sf, value.node))
        }
      }
    }
    if (runtimeLanguages !== null) {
      const unsupported = languages.filter((language) => !runtimeLanguages.includes(language))
      if (unsupported.length > 0) {
        addViolation(
          RULE_NAME,
          file,
          `全局语言「${unsupported.join('、')}」未被共享运行期支持（SHELL_TEXT：${runtimeLanguages.join('、')}）`,
        )
      }
    }
    const bindings = collectBindings(sf)
    const keyDecl = findConstObject(sf, 'KEY')
    const dictionaryDecls = new Map(languages.map((language) => [language, findConstObject(sf, language)]))
    const keyMap = new Map()
    if (keyDecl !== undefined) {
      for (const property of keyDecl.value.properties) {
        if (!ts.isPropertyAssignment(property)) {
          addViolation(RULE_NAME, file, 'KEY 只允许静态属性赋值', lineOf(sf, property))
          continue
        }
        const name = propertyNameText(property.name)
        if (name === undefined) {
          addViolation(RULE_NAME, file, 'KEY 的属性名必须是静态字面量', lineOf(sf, property.name))
          continue
        }
        const value = unwrap(property.initializer)
        if (!ts.isStringLiteral(value) && !ts.isNoSubstitutionTemplateLiteral(value)) {
          addViolation(RULE_NAME, file, `KEY.${name} 的值必须是字符串字面量`, lineOf(sf, property.initializer))
          continue
        }
        keyMap.set(name, value.text)
      }
    }
    const dictionaryResults = new Map()
    for (const language of languages) {
      const decl = dictionaryDecls.get(language)
      if (decl === undefined) continue
      const keys = new Set()
      const seen = new Set()
      const stack = [{ properties: decl.value.properties, index: 0, spreadName: undefined }]
      while (stack.length > 0) {
        const frame = stack[stack.length - 1]
        if (frame.index >= frame.properties.length) {
          if (frame.spreadName !== undefined) seen.delete(frame.spreadName)
          stack.pop()
          continue
        }
        const property = frame.properties[frame.index]
        frame.index += 1
        if (ts.isSpreadAssignment(property)) {
          const expression = unwrap(property.expression)
          if (!ts.isIdentifier(expression) || !bindings.has(expression.text)) {
            addViolation(RULE_NAME, file, '字典展开项必须是同文件顶层对象常量', lineOf(sf, property))
            continue
          }
          if (seen.has(expression.text)) {
            addViolation(RULE_NAME, file, `字典展开项「${expression.text}」出现循环引用`, lineOf(sf, property))
            continue
          }
          seen.add(expression.text)
          stack.push({
            properties: bindings.get(expression.text).properties,
            index: 0,
            spreadName: expression.text,
          })
          continue
        }
        if (!ts.isPropertyAssignment(property)) {
          addViolation(RULE_NAME, file, '字典只允许属性赋值与同文件对象展开', lineOf(sf, property))
          continue
        }
        let resolved
        const direct = propertyNameText(property.name)
        if (direct !== undefined) {
          resolved = direct
        } else if (!ts.isComputedPropertyName(property.name)) {
          addViolation(RULE_NAME, file, '无法识别的属性名形态', lineOf(sf, property.name))
        } else {
          const expression = unwrap(property.name.expression)
          if (
            ts.isPropertyAccessExpression(expression) &&
            ts.isIdentifier(expression.expression) &&
            expression.expression.text === 'KEY'
          ) {
            const keyName = keyMap.get(expression.name.text)
            if (keyName === undefined) {
              addViolation(RULE_NAME, file, `KEY.${expression.name.text} 未在 KEY 中声明`, lineOf(sf, property.name))
            } else {
              resolved = keyName
            }
          } else if (
            ts.isElementAccessExpression(expression) &&
            ts.isIdentifier(expression.expression) &&
            expression.expression.text === 'KEY' &&
            expression.argumentExpression !== undefined &&
            ts.isStringLiteral(unwrap(expression.argumentExpression))
          ) {
            const id = unwrap(expression.argumentExpression).text
            const keyName = keyMap.get(id)
            if (keyName === undefined) {
              addViolation(RULE_NAME, file, `KEY['${id}'] 未在 KEY 中声明`, lineOf(sf, property.name))
            } else {
              resolved = keyName
            }
          } else {
            addViolation(RULE_NAME, file, '计算属性键无法静态解析为 KEY.x', lineOf(sf, property.name))
          }
        }
        if (resolved !== undefined) keys.add(resolved)
      }
      dictionaryResults.set(language, keys)
    }
    if (keyMap.size > 0) {
      const expectedValues = new Set(keyMap.values())
      for (const language of languages) {
        const result = dictionaryResults.get(language)
        const decl = dictionaryDecls.get(language)
        if (result === undefined || decl === undefined) continue
        const missing = []
        for (const key of expectedValues) {
          if (!result.has(key)) missing.push(key)
        }
        if (missing.length > 0) {
          addViolation(RULE_NAME, file, `${language} 缺少文案键：${missing.join('、')}`, lineOf(sf, decl.statement))
        }
      }
      for (const language of languages) {
        const result = dictionaryResults.get(language)
        const decl = dictionaryDecls.get(language)
        if (result === undefined || decl === undefined) continue
        const extra = []
        for (const key of result) {
          if (!expectedValues.has(key)) extra.push(key)
        }
        if (extra.length > 0) {
          addViolation(
            RULE_NAME,
            file,
            `${language} 出现 KEY 未声明的键：${extra.join('、')}`,
            lineOf(sf, decl.statement),
          )
        }
      }
    }
  }
}

const RULE_NAME = 'R-CLIENT-I18N-INDEX-FILE'

export const name = RULE_NAME
export const check = { name, run }
