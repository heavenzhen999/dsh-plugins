/**
 * 规则名称：R-HOST-ROUTES-INDEX-FILE · `host/routes/index.ts` 与路由动作目录的文件契约
 *
 * 条款：
 * `host/routes/index.ts` 与路由动作目录的文件契约：
 *
 * - 路由面清单必须恰好导出一个 makeRoutes
 * - makeRoutes 必须写成 `export function makeRoutes(deps: <依赖类型>): { routes: … }`
 * - makeRoutes 必须恰有一个带类型注解的 deps 参数
 * - makeRoutes 的返回类型必须声明 routes 属性
 * - makeRoutes 必须直接返回对象字面量 `{ routes: [...] }`
 * - 单个路由动作文件出现 … 个路由定义，一文件至多一个动作
 * - 路由动作文件未进清单 …
 * - 路由面清单指向不存在的动作文件：…
 *
 * 范围：`packages/* /src/host/routes/** /*.ts`、`!packages/dsh-plugin-shared/src/host/routes/**`
 *
 * @module scripts/check/r-host/r-host-routes-index-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join, posix } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { dirExists, fileExists, packages, readText, REPO_ROOT, listTrackableFiles, rel } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, lineOf } from '../../base/scans/module-shape.mjs'
import { actionFiles, countActionDefinitions, manifestActionFiles } from '../../base/scans/source-faces.mjs'

const FACE = 'routes'

function manifestActionPath(faceRel, specifier) {
  const local = /\.(ts|tsx)$/.test(specifier) ? specifier : `${specifier}.ts`
  const resolved = posix.normalize(posix.join(faceRel, local))
  if (!resolved.startsWith(`${faceRel}/`)) return undefined
  const segments = resolved.slice(faceRel.length + 1).split('/')
  if (segments[segments.length - 1] === 'index.ts') return undefined
  if (segments[0] === 'shared') return undefined
  return resolved
}

const RULE_NAME = 'R-HOST-ROUTES-INDEX-FILE'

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
    if (formatEnabled || contentIndexTracked) indexText = readText(indexAbs)

    if (formatEnabled) {
      const parsed = parseFile(indexRel, indexText)
      if (!parsed.ok) {
        addUnableToJudge(RULE_NAME, indexRel, `路由清单无法解析：${parsed.message}`, parsed.line)
      } else {
        const sf = parsed.sourceFile
        const makeRoutes = []
        for (const value of exportedValueDeclarations(sf)) {
          if (value.name === 'makeRoutes') makeRoutes.push(value)
        }
        if (makeRoutes.length !== 1) {
          addViolation(RULE_NAME, indexRel, '路由面清单必须恰好导出一个 makeRoutes')
        } else {
          const [decl] = makeRoutes
          if (decl.kind !== 'function') {
            addViolation(
              RULE_NAME,
              indexRel,
              'makeRoutes 必须写成 `export function makeRoutes(deps: <依赖类型>): { routes: … }`',
              lineOf(sf, decl.node),
            )
          } else {
            const fn = decl.declaration
            if (fn.parameters.length !== 1 || fn.parameters[0].type === undefined) {
              addViolation(RULE_NAME, indexRel, 'makeRoutes 必须恰有一个带类型注解的 deps 参数', lineOf(sf, fn))
            }
            if (fn.type === undefined || !fn.type.getText(sf).includes('routes')) {
              addViolation(RULE_NAME, indexRel, 'makeRoutes 的返回类型必须声明 routes 属性', lineOf(sf, fn))
            }
            const body = fn.body
            const returned =
              body !== undefined && ts.isBlock(body)
                ? body.statements
                    .map((statement) => (ts.isReturnStatement(statement) ? statement.expression : undefined))
                    .find((expression) => expression !== undefined)
                : undefined
            if (
              returned === undefined ||
              !ts.isObjectLiteralExpression(returned) ||
              !returned.properties.some(
                (property) => property.name !== undefined && property.name.getText(sf) === 'routes',
              )
            ) {
              addViolation(RULE_NAME, indexRel, 'makeRoutes 必须直接返回对象字面量 `{ routes: [...] }`', lineOf(sf, fn))
            }
          }
        }
      }
    }

    const contentManifestText = contentIndexTracked ? indexText : ''
    const actual = actionFiles(faceDirAbs, FACE)
    for (const path of actual) {
      const count = countActionDefinitions(FACE, readText(join(REPO_ROOT, path)))
      if (count > 1) addViolation(RULE_NAME, path, `单个路由动作文件出现 ${count} 个路由定义，一文件至多一个动作`)
    }
    const listed = new Set()
    for (const item of manifestActionFiles(contentManifestText)) {
      const mapped = manifestActionPath(faceRel, item)
      if (mapped !== undefined) listed.add(mapped)
    }
    for (const path of actual) {
      if (!listed.has(path)) addViolation(RULE_NAME, path, `路由动作文件未进清单 ${indexRel}`)
    }
    const absent = []
    for (const path of listed) {
      if (!trackable.has(path)) absent.push(path)
    }
    absent.sort()
    if (absent.length > 0) addViolation(RULE_NAME, indexRel, `路由面清单指向不存在的动作文件：${absent.join('、')}`)
  }
}

export const name = RULE_NAME
export const check = { name, run }
