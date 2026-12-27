/**
 * 规则名称：R-HOST-TOOLS-INDEX-FILE · `host/tools/index.ts` 与动作目录的文件契约
 *
 * 条款：
 * `host/tools/index.ts` 与动作目录的文件契约：
 *
 * - 工具面清单必须恰好导出 TOOL_UNITS
 * - … 必须写成纯数组字面量
 * - … 的元素必须是对象字面量
 * - … 元素缺少字符串字面量「…」
 * - … 中「…」重复
 * - … 元素缺少 register / build 成员
 * - 工具面清单必须导出 register…Tools 注册函数
 * - 单个工具动作文件出现 … 个工具定义，一文件至多一个动作
 * - TOOL_UNITS 有 … 条，动作文件有 … 个
 * - 工具动作文件未进清单 …
 * - 工具面清单指向不存在的动作文件：…
 *
 * 范围：`packages/* /src/host/tools/** /*.ts`、`!packages/dsh-plugin-shared/src/host/tools/**`
 *
 * @module scripts/check/r-host/r-host-tools-index-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join, posix } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { dirExists, fileExists, packages, readText, REPO_ROOT, listTrackableFiles, rel } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, lineOf, stringLiteralValue } from '../../base/scans/module-shape.mjs'
import { actionFiles, countActionDefinitions, manifestActionFiles } from '../../base/scans/source-faces.mjs'

const FACE = 'tools'

function manifestActionPath(faceRel, specifier) {
  const local = /\.(ts|tsx)$/.test(specifier) ? specifier : `${specifier}.ts`
  const resolved = posix.normalize(posix.join(faceRel, local))
  if (!resolved.startsWith(`${faceRel}/`)) return undefined
  const segments = resolved.slice(faceRel.length + 1).split('/')
  if (segments[segments.length - 1] === 'index.ts') return undefined
  if (segments[0] === 'shared') return undefined
  return resolved
}

const RULE_NAME = 'R-HOST-TOOLS-INDEX-FILE'

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const faceDirAbs = join(REPO_ROOT, 'packages', pkg.dir, 'src', 'host', FACE)
    if (!dirExists(faceDirAbs)) continue
    const faceRel = rel(faceDirAbs)
    const trackable = new Set(listTrackableFiles(faceDirAbs))
    const indexRel = `${faceRel}/index.ts`
    const indexAbs = join(REPO_ROOT, indexRel)
    const formatEnabled = fileExists(indexAbs)
    if (!formatEnabled) {
      addUnableToJudge(RULE_NAME, indexRel, `${FACE} 面缺少 index.ts，无法判定文件契约（判定无法执行）`)
      continue
    }
    const contentIndexTracked = trackable.has(indexRel)
    let indexText = ''
    let indexParsed
    if (formatEnabled || contentIndexTracked) {
      indexText = readText(indexAbs)
      indexParsed = parseFile(indexRel, indexText)
    }

    if (formatEnabled) {
      if (!indexParsed.ok) {
        addUnableToJudge(RULE_NAME, indexRel, `工具清单无法解析：${indexParsed.message}`, indexParsed.line)
      } else {
        const sf = indexParsed.sourceFile
        const values = exportedValueDeclarations(sf)
        const units = []
        for (const value of values) {
          if (value.name === 'TOOL_UNITS') units.push(value)
        }
        if (units.length !== 1) addViolation(RULE_NAME, indexRel, '工具面清单必须恰好导出 TOOL_UNITS')
        else {
          const decl = units[0]
          const label = 'TOOL_UNITS'
          const nameKey = 'tool'
          if (decl.kind !== 'const' || !ts.isArrayLiteralExpression(decl.initializer)) {
            addViolation(RULE_NAME, indexRel, `${label} 必须写成纯数组字面量`, lineOf(sf, decl.node))
          } else {
            const seen = new Set()
            for (const element of decl.initializer.elements) {
              if (!ts.isObjectLiteralExpression(element)) {
                addViolation(RULE_NAME, indexRel, `${label} 的元素必须是对象字面量`, lineOf(sf, element))
                continue
              }
              let name
              let hasAction = false
              for (const property of element.properties) {
                if (!ts.isPropertyAssignment(property) || property.name === undefined) continue
                const key =
                  ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : undefined
                if (key === nameKey) name = stringLiteralValue(property.initializer)
                if (key === 'register' || key === 'build') hasAction = true
              }
              if (name === undefined)
                addViolation(RULE_NAME, indexRel, `${label} 元素缺少字符串字面量「${nameKey}」`, lineOf(sf, element))
              else if (seen.has(name))
                addViolation(RULE_NAME, indexRel, `${label} 中「${name}」重复`, lineOf(sf, element))
              else seen.add(name)
              if (!hasAction)
                addViolation(RULE_NAME, indexRel, `${label} 元素缺少 register / build 成员`, lineOf(sf, element))
            }
          }
        }
        let registerCount = 0
        for (const value of values) {
          if (value.kind === 'function' && /^register[A-Za-z0-9]*Tools$/.test(value.name)) registerCount += 1
        }
        if (registerCount === 0) addViolation(RULE_NAME, indexRel, '工具面清单必须导出 register…Tools 注册函数')
      }
    }

    const contentManifestText = contentIndexTracked ? indexText : ''
    const contentParsed = contentIndexTracked ? indexParsed : undefined
    const actual = actionFiles(faceDirAbs, FACE)
    for (const path of actual) {
      const count = countActionDefinitions(FACE, readText(join(REPO_ROOT, path)))
      if (count > 1) addViolation(RULE_NAME, path, `单个工具动作文件出现 ${count} 个工具定义，一文件至多一个动作`)
    }
    if (contentParsed?.ok === true) {
      const units = []
      for (const value of exportedValueDeclarations(contentParsed.sourceFile)) {
        if (value.name === 'TOOL_UNITS') units.push(value)
      }
      if (
        units.length === 1 &&
        ts.isArrayLiteralExpression(units[0].initializer) &&
        units[0].initializer.elements.length !== actual.length
      ) {
        addViolation(
          RULE_NAME,
          indexRel,
          `TOOL_UNITS 有 ${units[0].initializer.elements.length} 条，动作文件有 ${actual.length} 个`,
        )
      }
    }
    const listed = new Set()
    for (const item of manifestActionFiles(contentManifestText)) {
      const mapped = manifestActionPath(faceRel, item)
      if (mapped !== undefined) listed.add(mapped)
    }
    for (const path of actual) {
      if (!listed.has(path)) addViolation(RULE_NAME, path, `工具动作文件未进清单 ${indexRel}`)
    }
    const absent = []
    for (const path of listed) {
      if (!trackable.has(path)) absent.push(path)
    }
    absent.sort()
    if (absent.length > 0) addViolation(RULE_NAME, indexRel, `工具面清单指向不存在的动作文件：${absent.join('、')}`)
  }
}

export const name = RULE_NAME
export const check = { name, run }
