/**
 * 规则名称：R-HOST-CONFIG-FILE · host 配置模块与共享默认值的文件契约
 *
 * 条款：
 * host 配置模块与共享默认值的文件契约：
 *
 * - 缺少 @deepseek-ai/schemastery 的 z 命名空间导入
 * - 配置模块只允许导出 Config，发现「…」
 * - 配置模块存在无法识别的变量声明
 * - … 不得导出
 * - … 必须是对象字面量
 * - 配置模块只允许导出 Config，发现「…」
 * - 配置模块不得使用 export 声明语句（只允许 export const Config）
 * - 配置模块出现未允许的顶层语句（只允许 import、非导出辅助声明、configForm、configPlain、Config）
 * - 配置模块必须恰好声明一次「…」
 * - configForm 必须声明在 configPlain 之前
 * - Config 必须导出
 * - Config 不得写类型注解（必须为 z.object 调用结果）
 * - Config 必须写成 `export const Config = z.object({ ...configForm, ...configPlain })`
 * - Config 的 z.object 只允许摊平展开 configForm 与 configPlain 两片
 * - Config 的展开顺序必须是 ...configForm → ...configPlain
 * - 声明块 … 既展开片又写内联键 …，两片的 volatile 面无法分辨
 * - Config 内联声明字段 …，必须以摊平展开 Form / Plain 片声明
 * - 声明块 … 的展开项 … 不是具名片（名字须以 … / … 结尾），片类型无从判定
 * - 声明块 … 的片 … 与 … 都声明了键 …
 * - 片块 … 内又展开了 …，片纯度无从判定
 * - 表单片 … 的字段 … 缺 `.volatile()`，宿主不把它投影进表单
 * - 配置片 … 的字段 … 标了 `.volatile()`，进程内字段会被投影进设置表单
 * - 声明块 … 内混标：… 带 `.volatile()`，… 不带，volatile 面无从判定（按表单片 / 配置片拆开命名）
 * - 凭据字段 … 标了 `.volatile()`，会被投影进设置表单
 * - 字段 … 的默认值为空，不得带 … 约束
 * - 字段 … 的默认值为 null，但 schema 类型不接受 null
 * - 字段 … 为数字且默认值非空时必须带 .min(...) 与 .max(...) 约束
 * - 字段 … 的默认值 … 不在 .…(…) 允许的区间内
 * - 字段 … 的默认值不是数字
 * - 字段 … 为字符串且默认值非空时必须带 .min(1) 与 .max(...) 约束
 * - 字段 … 的默认值不是字符串
 * - 字段 … 的默认值长度 … 小于 .min(…)
 * - 字段 … 的默认值长度 … 大于 .max(…)
 * - 字段 … 为布尔类型，不得带 … 约束
 * - 字段 … 的默认值不是布尔值
 * - 字段 … 的默认值不是数组
 * - 字段 … 为数组且默认值非空时必须带 .max(...) 约束
 * - 字段 … 的默认值长度 … 大于 .max(…)
 * - 字段 … 为枚举类型，不得带 … 约束
 * - 字段 … 的默认值不在枚举集合内
 * - CONFIG_DEFAULTS 在 … 处不是对象，无法与 schema 结构匹配
 * - CONFIG_DEFAULTS 缺少字段 …
 * - CONFIG_DEFAULTS 多出字段 …
 * - 字段 … 缺少 .default(...)
 * - 字段 … 的 .default() 缺少实参
 * - 字段 … 的 .default(...) 实参必须直接取用 CONFIG_DEFAULTS.<路径>
 * - 字段 … 的 .default(...) 引用的 CONFIG_DEFAULTS.… 不存在
 * - 缺少 export const Config = z.object(...) 声明
 * - Config 未以 z.object(...) 声明
 * - schema 内使用 .required()（应改为 .default(...)）
 * - 未从 shared/config.ts 导入 CONFIG_DEFAULTS
 * - 缺少 export const CONFIG_DEFAULTS 声明
 * - CONFIG_DEFAULTS 必须是对象
 *
 * 范围：`packages/* /src/host/behaviors/config.ts`、`packages/* /src/shared/config.ts`、`!packages/dsh-plugin-shared/**`
 *
 * 检查细则：
 * `Config` 只以 `z.object` 摊平 `configForm` / `configPlain` 两片；表单片每个叶子标 `.volatile()`，配置片与凭据字段不得标。
 * 固定结构字段的默认值直接取 `CONFIG_DEFAULTS`，schema 与 `CONFIG_DEFAULTS` 结构递归一致，禁用 `.required()`。
 * 数组与字典元素字段可写默认字面量；空默认值不带 min/max/pattern/step；非空数字带 min/max、字符串带 max、数组带 max、枚举为封闭集合。
 *
 * @module scripts/check/r-host/r-host-config-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import ts from 'typescript'
import { join } from 'node:path'
import { parseFile } from '../../base/ast/typescript.mjs'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { exportedValueDeclarations, isExported, lineOf, unwrap } from '../../base/scans/module-shape.mjs'
import {
  UNKNOWN,
  analyzeConfigDefaults,
  analyzeConfigSchema,
  defaultsChainSegments,
  lineOf as schemaLineOf,
  propertyKeyText,
  unwrap as schemaUnwrap,
} from '../../base/ast/config-schema.mjs'

function zObjectCall(node, zNames) {
  const expression = unwrap(node)
  if (!ts.isCallExpression(expression)) return undefined
  const callee = expression.expression
  if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'object') return undefined
  if (!ts.isIdentifier(callee.expression) || !zNames.has(callee.expression.text)) return undefined
  if (expression.arguments.length !== 1) return undefined
  const arg = unwrap(expression.arguments[0])
  return ts.isObjectLiteralExpression(arg) ? arg : undefined
}

const SCHEMA_TARGET = 'src/host/behaviors/config.ts'
const DEFAULTS_TARGET = 'src/shared/config.ts'
const FORM_SUFFIX = 'Form'
const PLAIN_SUFFIX = 'Plain'

/** 字段路径拼接。 */
function joinPath(base, key) {
  return base === '' ? key : `${base}.${key}`
}

/** 是否普通对象结果。 */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 找到节点被绑定到的名字（变量 / 函数 / 方法 / 属性）。 */
function blockNameOf(node) {
  let current = node.parent
  while (current !== undefined) {
    if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name)) return current.name.text
    if (ts.isFunctionDeclaration(current) && current.name !== undefined) return current.name.text
    if (ts.isMethodDeclaration(current) && current.name !== undefined) return propertyKeyText(current.name) ?? ''
    if (ts.isPropertyAssignment(current)) return propertyKeyText(current.name) ?? ''
    if (ts.isSourceFile(current)) return ''
    current = current.parent
  }
  return ''
}

/** 调用是否为 `z.object(...)`。 */
function isZObjectCall(node, zNames) {
  if (!ts.isCallExpression(node)) return false
  const callee = schemaUnwrap(node.expression)
  if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'object') return false
  const owner = schemaUnwrap(callee.expression)
  return ts.isIdentifier(owner) && zNames.has(owner.text)
}

/** 收集 schema 分块：`z.object` 调用实参与命名以 Form / Plain 结尾的对象字面量。 */
function collectBlocks(sourceFile, zNames) {
  const blocks = []
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const parent = node.parent
      if (
        parent !== undefined &&
        ts.isCallExpression(parent) &&
        isZObjectCall(parent, zNames) &&
        parent.arguments[0] === node
      ) {
        blocks.push({ name: blockNameOf(parent), literal: node, call: parent, line: schemaLineOf(sourceFile, parent) })
      } else {
        const name = blockNameOf(node)
        if (name.endsWith(FORM_SUFFIX) || name.endsWith(PLAIN_SUFFIX)) {
          blocks.push({ name, literal: node, call: node, line: schemaLineOf(sourceFile, node) })
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return blocks
}

/** 展开项对应的片名（支持 `xxx.dict` 包装）。 */
function spreadSliceName(expression) {
  const node = schemaUnwrap(expression)
  if (ts.isPropertyAccessExpression(node) && node.name.text === 'dict') return spreadSliceName(node.expression)
  if (ts.isIdentifier(node)) return node.text
  if (ts.isCallExpression(node)) {
    const callee = schemaUnwrap(node.expression)
    if (ts.isIdentifier(callee)) return callee.text
    if (ts.isPropertyAccessExpression(callee)) return `${spreadSliceName(callee.expression)}.${callee.name.text}`
  }
  if (ts.isPropertyAccessExpression(node)) return `${spreadSliceName(node.expression)}.${node.name.text}`
  return '…'
}

/** 收集 schema 模型树上的叶子（对象字段递归，其它节点按叶子计）。 */
function walkLeaves(node, path, inherited, out) {
  const covered = inherited || node.volatile === true
  if (node.fields === undefined) {
    out.push({ path, covered, unresolved: node.unresolved !== undefined })
    return
  }
  for (const [key, field] of node.fields) {
    if (field.fromSpread === true) continue
    walkLeaves(field.schema, [...path, key], covered, out)
  }
}

/** 树中第一个标了 volatile 的路径。 */
function firstVolatilePath(node, path = []) {
  if (node.volatile === true) return path
  if (node.fields === undefined) return undefined
  for (const [key, field] of node.fields) {
    if (field.fromSpread === true) continue
    const found = firstVolatilePath(field.schema, [...path, key])
    if (found !== undefined) return found
  }
  return undefined
}

/** 块内所有内联字段的 schema 模型。 */
function inlineModels(literal, resolve) {
  const out = []
  for (const property of literal.properties) {
    if (!ts.isPropertyAssignment(property)) continue
    const key = propertyKeyText(property.name)
    if (key === undefined) continue
    out.push({ key, model: resolve(property.initializer), property })
  }
  return out
}

/** 静态求值约束实参。 */
function constraintValue(constraint, analysis, params) {
  if (constraint === undefined || constraint.arg === undefined) return UNKNOWN
  return analysis.evaluateExpr(constraint.arg, params)
}

/** 取某个约束名。 */
function constraintOf(constraints, name) {
  return constraints.find((constraint) => constraint.name === name)
}

/** 约束错误文案里的类型说明。 */
function constraintMissingMessage(fieldPath, names) {
  return `字段 ${fieldPath} 为${names.type}且默认值非空，必须带 ${names.required.join(' 与 ')}`
}

/** 默认值是否为空值族。 */
function isEmptyValue(value) {
  if (value === '' || value === null || value === undefined) return true
  if (Array.isArray(value)) return value.length === 0
  if (isPlainObject(value)) return Object.keys(value).length === 0
  return false
}

/** schema 是否允许 null 默认值。 */
function allowsNull(schema, analysis, params) {
  if (schema.kind === 'any') return true
  if (schema.kind === 'const') return analysis.evaluateExpr(schema.constValue, params) === null
  if (schema.kind === 'union') {
    return (schema.members ?? []).some((member) => allowsNull(member, analysis, params))
  }
  return false
}

/** 枚举允许的静态值列表；取不齐时给 `null`。 */
function enumValues(schema, analysis, params) {
  if (schema.kind === 'const') {
    const value = analysis.evaluateExpr(schema.constValue, params)
    return value === UNKNOWN ? null : [value]
  }
  if (schema.kind === 'union') {
    const values = []
    for (const member of schema.members ?? []) {
      const value = analysis.evaluateExpr(member.constValue, params)
      if (value === UNKNOWN) return null
      values.push(value)
    }
    return values
  }
  return null
}

/** 查找 `CONFIG_DEFAULTS` 的导入声明。 */
function hasDefaultsImport(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    if (!statement.moduleSpecifier.text.endsWith('shared/config.ts')) continue
    const named = statement.importClause?.namedBindings
    if (named === undefined || !ts.isNamedImports(named)) continue
    if (named.elements.some((element) => element.name.text === 'CONFIG_DEFAULTS')) return true
  }
  return false
}

/** 路径取值；不存在或值无法解析给 `UNKNOWN`。 */
function valueAtPath(value, segments) {
  let current = value
  for (const segment of segments) {
    if (current === null || current === undefined) return UNKNOWN
    if (typeof current !== 'object') return UNKNOWN
    if (!Object.hasOwn(current, segment)) return UNKNOWN
    current = current[segment]
  }
  return current
}

const RULE_NAME = 'R-HOST-CONFIG-FILE'

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const dir = `packages/${pkg.dir}`
    const schemaPath = `${dir}/${SCHEMA_TARGET}`
    const absSchema = join(REPO_ROOT, schemaPath)
    if (!fileExists(absSchema)) {
      addUnableToJudge(RULE_NAME, schemaPath, '配置 schema 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const parsed = parseFile(schemaPath, readText(absSchema))
    if (!parsed.ok) {
      addUnableToJudge(RULE_NAME, schemaPath, `配置 schema 无法解析：${parsed.message}`, parsed.line)
      addUnableToJudge(RULE_NAME, schemaPath, `AST 解析失败，判定无法执行：${parsed.message}`, parsed.line)
      continue
    }
    const sf = parsed.sourceFile
    const zNames = new Set()
    for (const statement of sf.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
      if (statement.moduleSpecifier.text !== '@deepseek-ai/schemastery') continue
      const bindings = statement.importClause?.namedBindings
      if (bindings !== undefined && ts.isNamespaceImport(bindings)) zNames.add(bindings.name.text)
      if (statement.importClause?.name !== undefined) zNames.add(statement.importClause.name.text)
    }
    if (zNames.size === 0) addViolation(RULE_NAME, schemaPath, '缺少 @deepseek-ai/schemastery 的 z 命名空间导入')
    const valueExports = exportedValueDeclarations(sf)
    for (const value of valueExports) {
      if (value.name !== 'Config') {
        addViolation(RULE_NAME, schemaPath, `配置模块只允许导出 Config，发现「${value.name}」`, lineOf(sf, value.node))
      }
    }
    const configDecls = []
    const forms = []
    const plains = []
    for (const statement of sf.statements) {
      if (ts.isImportDeclaration(statement)) continue
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name) || declaration.initializer === undefined) {
            addViolation(RULE_NAME, schemaPath, '配置模块存在无法识别的变量声明', lineOf(sf, declaration))
            continue
          }
          const name = declaration.name.text
          if (name === 'Config') {
            configDecls.push({ statement, declaration })
            continue
          }
          if (name === 'configForm' || name === 'configPlain') {
            if (isExported(statement)) addViolation(RULE_NAME, schemaPath, `${name} 不得导出`, lineOf(sf, declaration))
            if (!ts.isObjectLiteralExpression(declaration.initializer)) {
              addViolation(RULE_NAME, schemaPath, `${name} 必须是对象字面量`, lineOf(sf, declaration))
            }
            if (name === 'configForm') forms.push(statement)
            else plains.push(statement)
            continue
          }
          if (isExported(statement)) {
            addViolation(RULE_NAME, schemaPath, `配置模块只允许导出 Config，发现「${name}」`, lineOf(sf, declaration))
          }
        }
        continue
      }
      if (
        (ts.isFunctionDeclaration(statement) ||
          ts.isTypeAliasDeclaration(statement) ||
          ts.isInterfaceDeclaration(statement)) &&
        !isExported(statement)
      ) {
        continue
      }
      if (ts.isExportDeclaration(statement)) {
        addViolation(
          RULE_NAME,
          schemaPath,
          '配置模块不得使用 export 声明语句（只允许 export const Config）',
          lineOf(sf, statement),
        )
        continue
      }
      addViolation(
        RULE_NAME,
        schemaPath,
        '配置模块出现未允许的顶层语句（只允许 import、非导出辅助声明、configForm、configPlain、Config）',
        lineOf(sf, statement),
      )
    }
    for (const required of ['Config', 'configForm', 'configPlain']) {
      const count =
        required === 'Config' ? configDecls.length : required === 'configForm' ? forms.length : plains.length
      if (count !== 1) addViolation(RULE_NAME, schemaPath, `配置模块必须恰好声明一次「${required}」`)
    }
    if (forms[0] !== undefined && plains[0] !== undefined && forms[0].getStart(sf) > plains[0].getStart(sf)) {
      addViolation(RULE_NAME, schemaPath, 'configForm 必须声明在 configPlain 之前', lineOf(sf, plains[0]))
    }
    if (configDecls.length === 1) {
      const { declaration, statement } = configDecls[0]
      if (!isExported(statement)) addViolation(RULE_NAME, schemaPath, 'Config 必须导出', lineOf(sf, statement))
      if (declaration.type !== undefined)
        addViolation(
          RULE_NAME,
          schemaPath,
          'Config 不得写类型注解（必须为 z.object 调用结果）',
          lineOf(sf, declaration),
        )
      const arg = zObjectCall(declaration.initializer, zNames)
      if (arg === undefined) {
        addViolation(
          RULE_NAME,
          schemaPath,
          'Config 必须写成 `export const Config = z.object({ ...configForm, ...configPlain })`',
          lineOf(sf, declaration),
        )
      } else {
        const spreads = arg.properties.filter((property) => ts.isSpreadAssignment(property))
        if (spreads.length !== 2 || arg.properties.length !== 2) {
          addViolation(
            RULE_NAME,
            schemaPath,
            'Config 的 z.object 只允许摊平展开 configForm 与 configPlain 两片',
            lineOf(sf, arg),
          )
        } else {
          const names = spreads.map((spread) => (ts.isIdentifier(spread.expression) ? spread.expression.text : '…'))
          if (names[0] !== 'configForm' || names[1] !== 'configPlain') {
            addViolation(
              RULE_NAME,
              schemaPath,
              'Config 的展开顺序必须是 ...configForm → ...configPlain',
              lineOf(sf, arg),
            )
          }
        }
      }
    }

    const analysis = analyzeConfigSchema(sf)
    if (analysis.configDecl === undefined) {
      addViolation(RULE_NAME, schemaPath, '缺少 export const Config = z.object(...) 声明', 1)
      continue
    }
    const initializer = schemaUnwrap(analysis.configInitializer)
    if (!isZObjectCall(initializer, analysis.zNames)) {
      addViolation(
        RULE_NAME,
        schemaPath,
        'Config 未以 z.object(...) 声明',
        schemaLineOf(sf, analysis.configDecl.declaration),
      )
      continue
    }
    if (analysis.model === undefined) {
      addUnableToJudge(
        RULE_NAME,
        schemaPath,
        'Config schema 无法静态解析（判定无法执行）',
        schemaLineOf(sf, analysis.configDecl.declaration),
      )
      continue
    }
    if (analysis.model.unresolved !== undefined) {
      addUnableToJudge(
        RULE_NAME,
        schemaPath,
        `Config schema 无法静态解析：${analysis.model.unresolved}`,
        analysis.model.line,
      )
    }

    for (const block of collectBlocks(sf, analysis.zNames)) {
      const kind = block.name.endsWith(FORM_SUFFIX) ? 'form' : block.name.endsWith(PLAIN_SUFFIX) ? 'plain' : 'neutral'
      const spreads = block.literal.properties.filter((property) => ts.isSpreadAssignment(property))
      const inlines = block.literal.properties.filter((property) => !ts.isSpreadAssignment(property))

      if (spreads.length > 0 && inlines.length > 0) {
        const keys = inlines
          .map((property) => (ts.isPropertyAssignment(property) ? propertyKeyText(property.name) : undefined))
          .filter((key) => key !== undefined)
          .join('、')
        addViolation(
          RULE_NAME,
          schemaPath,
          `声明块 ${block.name} 既展开片又写内联键 ${keys}，两片的 volatile 面无法分辨`,
          block.line,
        )
      }

      if (block.name === 'Config') {
        if (inlines.length > 0) {
          const keys = inlines
            .map((property) => (ts.isPropertyAssignment(property) ? propertyKeyText(property.name) : undefined))
            .filter((key) => key !== undefined)
            .join('、')
          addViolation(
            RULE_NAME,
            schemaPath,
            `Config 内联声明字段 ${keys}，必须以摊平展开 Form / Plain 片声明`,
            block.line,
          )
        }
        if (spreads.length === 0)
          addUnableToJudge(RULE_NAME, schemaPath, `Config 未摊平展开 Form / Plain 片（判定无法执行）`, block.line)
      }

      if (spreads.length > 0) {
        const owner = new Map()
        for (const spread of spreads) {
          const slice = spreadSliceName(spread.expression)
          if (block.name === 'Config' || spreads.length > 1) {
            if (!slice.endsWith(FORM_SUFFIX) && !slice.endsWith(PLAIN_SUFFIX)) {
              addViolation(
                RULE_NAME,
                schemaPath,
                `声明块 ${block.name} 的展开项 ${slice} 不是具名片（名字须以 ${FORM_SUFFIX} / ${PLAIN_SUFFIX} 结尾），片类型无从判定`,
                block.line,
              )
            }
          }
          const node = analysis.resolveExpr(spread.expression)
          if (node.kind !== 'object' || node.fields === undefined) {
            if (node.unresolved === undefined) {
              addUnableToJudge(
                RULE_NAME,
                schemaPath,
                `声明块 ${block.name} 的展开项 ${spreadSliceName(spread.expression)} 无法静态解析为同文件的 z.object 声明（判定无法执行，请改为本文件的 z.object 常量或返回 z.object 的函数）`,
                block.line,
              )
            }
            continue
          }
          for (const key of node.fields.keys()) {
            const previous = owner.get(key)
            if (previous !== undefined && previous !== slice) {
              addViolation(
                RULE_NAME,
                schemaPath,
                `声明块 ${block.name} 的片 ${previous} 与 ${slice} 都声明了键 ${key}`,
                block.line,
              )
            } else {
              owner.set(key, slice)
            }
          }
        }
      }

      if (kind !== 'neutral' && spreads.length > 0) {
        addViolation(
          RULE_NAME,
          schemaPath,
          `片块 ${block.name} 内又展开了 ${spreads.map((spread) => spreadSliceName(spread.expression)).join('、')}，片纯度无从判定`,
          block.line,
        )
      }

      const tree = analysis.resolveExpr(block.call)
      if (kind === 'form') {
        const leaves = []
        walkLeaves(tree, [], false, leaves)
        for (const leaf of leaves) {
          if (leaf.unresolved) {
            addUnableToJudge(
              RULE_NAME,
              schemaPath,
              `表单片 ${block.name} 的字段 ${leaf.path.join('.')} 无法静态解析（判定无法执行）`,
              block.line,
            )
            continue
          }
          if (!leaf.covered) {
            addViolation(
              RULE_NAME,
              schemaPath,
              `表单片 ${block.name} 的字段 ${leaf.path.join('.')} 缺 \`.volatile()\`，宿主不把它投影进表单`,
              block.line,
            )
          }
        }
      }
      if (kind === 'plain') {
        const found = firstVolatilePath(tree)
        if (found !== undefined) {
          addViolation(
            RULE_NAME,
            schemaPath,
            `配置片 ${block.name} 的字段 ${found.length === 0 ? block.name : found.join('.')} 标了 \`.volatile()\`，进程内字段会被投影进设置表单`,
            block.line,
          )
        }
      }

      if (kind === 'neutral' && spreads.length === 0) {
        const states = []
        for (const entry of inlineModels(block.literal, analysis.resolveExpr)) {
          if (entry.model.fields !== undefined) continue
          states.push({ key: entry.key, covered: entry.model.volatile === true })
        }
        const covered = states.filter((state) => state.covered)
        const uncovered = states.filter((state) => !state.covered)
        if (covered.length > 0 && uncovered.length > 0) {
          addViolation(
            RULE_NAME,
            schemaPath,
            `声明块 ${block.name} 内混标：${covered.map((state) => state.key).join('、')} 带 \`.volatile()\`，${uncovered.map((state) => state.key).join('、')} 不带，volatile 面无从判定（按表单片 / 配置片拆开命名）`,
            block.line,
          )
        }
      }

      for (const entry of inlineModels(block.literal, analysis.resolveExpr)) {
        if (!entry.model.secret || entry.model.volatile !== true) continue
        addViolation(
          RULE_NAME,
          schemaPath,
          `凭据字段 ${entry.key} 标了 \`.volatile()\`，会被投影进设置表单`,
          block.line,
        )
      }
    }

    const requiredStack = [sf]
    while (requiredStack.length > 0) {
      const node = requiredStack.pop()
      if (ts.isCallExpression(node)) {
        const callee = schemaUnwrap(node.expression)
        if (ts.isPropertyAccessExpression(callee) && callee.name.text === 'required') {
          addViolation(
            RULE_NAME,
            schemaPath,
            'schema 内使用 .required()（应改为 .default(...)）',
            schemaLineOf(sf, node),
          )
        }
      }
      const children = node.getChildren(sf)
      for (let index = children.length - 1; index >= 0; index -= 1) requiredStack.push(children[index])
    }

    if (!hasDefaultsImport(sf)) {
      addViolation(RULE_NAME, schemaPath, '未从 shared/config.ts 导入 CONFIG_DEFAULTS', 1)
    }

    const defaultsPath = `${dir}/${DEFAULTS_TARGET}`
    const absDefaults = join(REPO_ROOT, defaultsPath)
    let defaultsValue = UNKNOWN
    let defaultsLine = 1
    if (fileExists(absDefaults)) {
      const parsedDefaults = parseFile(defaultsPath, readText(absDefaults))
      if (!parsedDefaults.ok) {
        addUnableToJudge(
          RULE_NAME,
          defaultsPath,
          `AST 解析失败，判定无法执行：${parsedDefaults.message}`,
          parsedDefaults.line,
        )
      } else {
        const defaults = analyzeConfigDefaults(parsedDefaults.sourceFile)
        if (defaults.decl === undefined) {
          addViolation(RULE_NAME, defaultsPath, '缺少 export const CONFIG_DEFAULTS 声明', 1)
        } else {
          defaultsLine = schemaLineOf(parsedDefaults.sourceFile, defaults.decl)
          defaultsValue = defaults.value
          if (defaultsValue === UNKNOWN) {
            addUnableToJudge(RULE_NAME, defaultsPath, 'CONFIG_DEFAULTS 无法静态解析（判定无法执行）', defaultsLine)
          } else if (!isPlainObject(defaultsValue)) {
            addViolation(RULE_NAME, defaultsPath, 'CONFIG_DEFAULTS 必须是对象', defaultsLine)
            defaultsValue = UNKNOWN
          }
        }
      }
    } else {
      addUnableToJudge(RULE_NAME, defaultsPath, '缺少 src/shared/config.ts（判定无法执行）', 1)
    }

    const checkStack = [{ type: 'check', model: analysis.model, path: '', allowLiteral: false }]
    while (checkStack.length > 0) {
      const task = checkStack.pop()
      if (task.type === 'child') {
        const model = task.model
        if (model === undefined) continue
        if (model.unresolved !== undefined) {
          addUnableToJudge(RULE_NAME, schemaPath, `schema 无法静态解析：${model.unresolved}`, model.line)
          continue
        }
        checkStack.push({ type: 'check', model, path: task.path, allowLiteral: task.allowLiteral })
        continue
      }
      if (task.type === 'field') {
        const field = task.field
        const fieldPath = joinPath(task.path, task.key)
        const schema = field.schema
        let hasCheckedValue = false
        let checkedValue
        if (schema.unresolved !== undefined) {
          addUnableToJudge(
            RULE_NAME,
            schemaPath,
            `字段 ${fieldPath} 的 schema 无法静态解析：${schema.unresolved}`,
            schema.line,
          )
        } else if (!schema.hasDefault) {
          addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 缺少 .default(...)`, field.line)
        } else if (schema.defaultArg === undefined) {
          addViolation(
            RULE_NAME,
            schemaPath,
            `字段 ${fieldPath} 的 .default() 缺少实参`,
            schema.defaultLine ?? field.line,
          )
        } else {
          const segments = defaultsChainSegments(schema.defaultArg, {
            vars: analysis.vars,
            funs: analysis.funs,
            params: schema.defaultParams ?? new Map(),
          })
          if (segments === null) {
            if (!task.allowLiteral) {
              addViolation(
                RULE_NAME,
                schemaPath,
                `字段 ${fieldPath} 的 .default(...) 实参必须直接取用 CONFIG_DEFAULTS.<路径>`,
                schema.defaultLine ?? field.line,
              )
            } else {
              const literal = analysis.evaluateExpr(schema.defaultArg, schema.defaultParams ?? new Map())
              if (literal === UNKNOWN) {
                addUnableToJudge(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的 .default(...) 实参无法静态解析（判定无法执行）`,
                  schema.defaultLine ?? field.line,
                )
              } else {
                checkedValue = literal
                hasCheckedValue = true
              }
            }
          } else if (defaultsValue !== UNKNOWN && isPlainObject(defaultsValue)) {
            const value = valueAtPath(defaultsValue, segments)
            if (value === UNKNOWN) {
              addViolation(
                RULE_NAME,
                schemaPath,
                `字段 ${fieldPath} 的 .default(...) 引用的 CONFIG_DEFAULTS.${segments.join('.')} 不存在`,
                schema.defaultLine ?? field.line,
              )
            } else {
              checkedValue = value
              hasCheckedValue = true
            }
          }
        }
        if (hasCheckedValue) {
          const value = checkedValue
          const constraints = schema.constraints ?? []
          const params = schema.defaultParams ?? new Map()
          const line = schema.defaultLine ?? field.line
          if (isEmptyValue(value)) {
            if (constraints.length > 0) {
              const names = [...new Set(constraints.map((constraint) => `.${constraint.name}(...)`))].join('、')
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值为空，不得带 ${names} 约束`, line)
            }
            if (value === null && !allowsNull(schema, analysis, params)) {
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值为 null，但 schema 类型不接受 null`, line)
            }
          } else if (schema.kind === 'number') {
            const min = constraintOf(constraints, 'min')
            const max = constraintOf(constraints, 'max')
            if (min === undefined || max === undefined) {
              addViolation(
                RULE_NAME,
                schemaPath,
                constraintMissingMessage(fieldPath, {
                  type: '数字',
                  required: [min === undefined ? '.min(...)' : '', max === undefined ? '.max(...)' : ''].filter(
                    Boolean,
                  ),
                }),
                line,
              )
            }
            for (const [name, constraint] of [
              ['min', min],
              ['max', max],
            ]) {
              if (constraint === undefined) continue
              const bound = constraintValue(constraint, analysis, params)
              if (bound === UNKNOWN) {
                addUnableToJudge(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的 .${name}(...) 实参无法静态解析（判定无法执行）`,
                  constraint.line,
                )
                continue
              }
              if (typeof bound === 'number' && typeof value === 'number') {
                if ((name === 'min' && value < bound) || (name === 'max' && value > bound)) {
                  addViolation(
                    RULE_NAME,
                    schemaPath,
                    `字段 ${fieldPath} 的默认值 ${value} 不在 .${name}(${bound}) 允许的区间内`,
                    line,
                  )
                }
              }
            }
            if (typeof value !== 'number')
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值不是数字`, line)
          } else if (schema.kind === 'string') {
            const min = constraintOf(constraints, 'min')
            const max = constraintOf(constraints, 'max')
            const minValue = constraintValue(min, analysis, params)
            const maxValue = constraintValue(max, analysis, params)
            const missing = []
            if (min === undefined || minValue !== 1) missing.push('.min(1)')
            if (max === undefined) missing.push('.max(...)')
            else if (maxValue === UNKNOWN) missing.push('.max(...)')
            if (missing.length > 0) {
              addViolation(
                RULE_NAME,
                schemaPath,
                constraintMissingMessage(fieldPath, { type: '字符串', required: missing }),
                line,
              )
            }
            if (typeof value !== 'string') {
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值不是字符串`, line)
            } else {
              if (typeof minValue === 'number' && value.length < minValue) {
                addViolation(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的默认值长度 ${value.length} 小于 .min(${minValue})`,
                  line,
                )
              }
              if (typeof maxValue === 'number' && value.length > maxValue) {
                addViolation(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的默认值长度 ${value.length} 大于 .max(${maxValue})`,
                  line,
                )
              }
            }
          } else if (schema.kind === 'boolean') {
            if (constraints.length > 0) {
              const names = [...new Set(constraints.map((constraint) => `.${constraint.name}(...)`))].join('、')
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 为布尔类型，不得带 ${names} 约束`, line)
            }
            if (typeof value !== 'boolean')
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值不是布尔值`, line)
          } else if (schema.kind === 'array') {
            const max = constraintOf(constraints, 'max')
            if (!Array.isArray(value)) {
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值不是数组`, line)
            } else if (max === undefined) {
              addViolation(
                RULE_NAME,
                schemaPath,
                constraintMissingMessage(fieldPath, { type: '数组', required: ['.max(...)'] }),
                line,
              )
            } else {
              const bound = constraintValue(max, analysis, params)
              if (bound === UNKNOWN) {
                addUnableToJudge(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的 .max(...) 实参无法静态解析（判定无法执行）`,
                  max.line,
                )
              } else if (typeof bound === 'number' && value.length > bound) {
                addViolation(
                  RULE_NAME,
                  schemaPath,
                  `字段 ${fieldPath} 的默认值长度 ${value.length} 大于 .max(${bound})`,
                  line,
                )
              }
            }
          } else if (schema.kind === 'union' || schema.kind === 'const') {
            if (constraints.length > 0) {
              const names = [...new Set(constraints.map((constraint) => `.${constraint.name}(...)`))].join('、')
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 为枚举类型，不得带 ${names} 约束`, line)
            }
            const allowed = enumValues(schema, analysis, params)
            if (allowed === null) {
              addUnableToJudge(RULE_NAME, schemaPath, `字段 ${fieldPath} 的枚举取值无法静态解析（判定无法执行）`, line)
            } else if (!allowed.includes(value)) {
              addViolation(RULE_NAME, schemaPath, `字段 ${fieldPath} 的默认值不在枚举集合内`, line)
            }
          }
        }
        checkStack.push({ type: 'check', model: schema, path: fieldPath, allowLiteral: task.allowLiteral })
        continue
      }
      const model = task.model
      if (model.kind === 'object' && model.fields !== undefined) {
        const entries = [...model.fields]
        for (let index = entries.length - 1; index >= 0; index -= 1) {
          const [key, field] = entries[index]
          checkStack.push({ type: 'field', field, key, path: task.path, allowLiteral: task.allowLiteral })
        }
      } else if (model.kind === 'array' || model.kind === 'dict') {
        checkStack.push({ type: 'child', model: model.element, path: task.path, allowLiteral: true })
      } else if (model.kind === 'union') {
        const members = model.members ?? []
        for (let index = members.length - 1; index >= 0; index -= 1) {
          checkStack.push({ type: 'child', model: members[index], path: task.path, allowLiteral: task.allowLiteral })
        }
      }
    }

    if (defaultsValue !== UNKNOWN && isPlainObject(defaultsValue)) {
      const compareStack = [{ schema: analysis.model, value: defaultsValue, path: '' }]
      while (compareStack.length > 0) {
        const item = compareStack.pop()
        const schema = item.schema
        const value = item.value
        const path = item.path
        if (schema.kind !== 'object' || schema.fields === undefined) continue
        if (schema.unresolved !== undefined) continue
        if (!isPlainObject(value)) {
          addViolation(
            RULE_NAME,
            defaultsPath,
            `CONFIG_DEFAULTS 在 ${path === '' ? '根' : path} 处不是对象，无法与 schema 结构匹配`,
            defaultsLine,
          )
          continue
        }
        for (const key of schema.fields.keys()) {
          if (!Object.hasOwn(value, key)) {
            addViolation(RULE_NAME, defaultsPath, `CONFIG_DEFAULTS 缺少字段 ${joinPath(path, key)}`, defaultsLine)
          }
        }
        for (const key of Object.keys(value)) {
          if (!schema.fields.has(key)) {
            addViolation(RULE_NAME, defaultsPath, `CONFIG_DEFAULTS 多出字段 ${joinPath(path, key)}`, defaultsLine)
          }
        }
        const children = []
        for (const [key, field] of schema.fields) {
          if (!Object.hasOwn(value, key)) continue
          if (field.schema.kind === 'object') {
            children.push({ schema: field.schema, value: value[key], path: joinPath(path, key) })
          }
        }
        for (let index = children.length - 1; index >= 0; index -= 1) compareStack.push(children[index])
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
