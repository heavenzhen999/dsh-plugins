/**
 * 配置 schema 的 TypeScript AST 解析与静态求值助手。
 *
 * 解析 `host/behaviors/config.ts` 的 `Config` schema 结构与
 * `shared/config.ts` 的 `CONFIG_DEFAULTS` 静态值，供 R-HOST 规则共用。
 *
 * @module scripts/base/ast/config-schema
 */
import ts from 'typescript'

/** 静态求值无法解析时的哨兵值。 */
export const UNKNOWN = Symbol('unknown')

/** 剥掉括号 / 断言 / 非空断言 / satisfies 等透明包装。 */
export function unwrap(node) {
  let current = node
  while (
    current !== undefined &&
    (ts.isParenthesizedExpression(current) ||
      ts.isAsExpression(current) ||
      ts.isTypeAssertionExpression(current) ||
      ts.isNonNullExpression(current) ||
      ts.isSatisfiesExpression(current))
  ) {
    current = current.expression
  }
  return current
}

/** 节点起始行（1 基）。 */
export function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

/** 属性名 / 键名的静态文本；算不出来给 `undefined`。 */
export function propertyKeyText(name) {
  if (name === undefined) return undefined
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text
  if (ts.isNoSubstitutionTemplateLiteral(name)) return name.text
  return undefined
}

/** 取函数体的返回表达式（首条 return / 箭头函数表达式体）。 */
function functionBodyExpression(fn) {
  if (fn.body === undefined) return undefined
  if (!ts.isBlock(fn.body)) return fn.body
  let found
  const visit = (node) => {
    if (found !== undefined) return
    if (ts.isFunctionLike(node)) return
    if (ts.isReturnStatement(node) && node.expression !== undefined) {
      found = node.expression
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(fn.body)
  return found
}

/** 收集文件内全部变量与函数绑定（schema 常量与片段工厂）。 */
function collectBindings(sourceFile) {
  const vars = new Map()
  const funs = new Map()
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer !== undefined) {
      const initializer = unwrap(node.initializer)
      if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) {
        funs.set(node.name.text, {
          params: initializer.parameters.map((parameter) =>
            ts.isIdentifier(parameter.name) ? parameter.name.text : '',
          ),
          body: functionBodyExpression(initializer),
        })
        return
      }
      vars.set(node.name.text, node.initializer)
      return
    }
    if (ts.isFunctionDeclaration(node) && node.name !== undefined) {
      funs.set(node.name.text, {
        params: node.parameters.map((parameter) => (ts.isIdentifier(parameter.name) ? parameter.name.text : '')),
        body: functionBodyExpression(node),
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return { vars, funs }
}

/** `@deepseek-ai/schemastery` 默认 / 命名空间导入的本地名。 */
function collectZNamespaces(sourceFile) {
  const names = new Set()
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
    if (statement.moduleSpecifier.text !== '@deepseek-ai/schemastery') continue
    const clause = statement.importClause
    if (clause === undefined) continue
    if (clause.name !== undefined) names.add(clause.name.text)
    if (clause.namedBindings !== undefined && ts.isNamespaceImport(clause.namedBindings)) {
      names.add(clause.namedBindings.name.text)
    }
  }
  return names
}

/** 是否普通对象字面量结果（非数组、非 null）。 */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * 静态求值：字面量、数组、对象、局部常量与函数调用、成员访问。
 *
 * @param {import('typescript').Node} expression - 待求值表达式。
 * @param {{ vars: Map<string, import('typescript').Node>, funs: Map<string, object>, params: Map<string, unknown> }} env - 求值环境。
 * @param {number} [depth] - 递归深度。
 * @returns {unknown} 求值结果；无法静态解析时给 `UNKNOWN`。
 */
export function evaluateStatic(expression, env, depth = 0) {
  if (expression === undefined || depth > 40) return UNKNOWN
  const node = unwrap(expression)
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isIdentifier(node)) {
    if (node.text === 'undefined') return undefined
    if (env.params.has(node.text)) return env.params.get(node.text)
    if (env.vars.has(node.text)) {
      if (env.resolving?.has(node.text)) return UNKNOWN
      env.resolving?.add(node.text)
      try {
        return evaluateStatic(env.vars.get(node.text), env, depth + 1)
      } finally {
        env.resolving?.delete(node.text)
      }
    }
    return UNKNOWN
  }
  if (ts.isPrefixUnaryExpression(node)) {
    const value = evaluateStatic(node.operand, env, depth + 1)
    if (value === UNKNOWN) return UNKNOWN
    if (node.operator === ts.SyntaxKind.MinusToken && typeof value === 'number') return -value
    if (node.operator === ts.SyntaxKind.PlusToken && typeof value === 'number') return value
    if (node.operator === ts.SyntaxKind.ExclamationToken) return !value
    return UNKNOWN
  }
  if (ts.isTemplateExpression(node)) {
    let text = node.head.text
    for (const span of node.templateSpans) {
      const value = evaluateStatic(span.expression, env, depth + 1)
      if (value === UNKNOWN) return UNKNOWN
      text += String(value) + span.literal.text
    }
    return text
  }
  if (ts.isArrayLiteralExpression(node)) {
    const items = []
    for (const element of node.elements) {
      if (ts.isSpreadElement(element)) {
        const value = evaluateStatic(element.expression, env, depth + 1)
        if (!Array.isArray(value)) return UNKNOWN
        items.push(...value)
      } else {
        const value = evaluateStatic(element, env, depth + 1)
        if (value === UNKNOWN) return UNKNOWN
        items.push(value)
      }
    }
    return items
  }
  if (ts.isObjectLiteralExpression(node)) {
    const result = {}
    for (const property of node.properties) {
      if (ts.isSpreadAssignment(property)) {
        const value = evaluateStatic(property.expression, env, depth + 1)
        if (!isPlainObject(value)) return UNKNOWN
        Object.assign(result, value)
        continue
      }
      if (ts.isShorthandPropertyAssignment(property)) {
        const value = evaluateStatic(property.name, env, depth + 1)
        if (value === UNKNOWN) return UNKNOWN
        result[property.name.text] = value
        continue
      }
      if (!ts.isPropertyAssignment(property)) return UNKNOWN
      const key = propertyKeyText(property.name)
      if (key === undefined) return UNKNOWN
      const value = evaluateStatic(property.initializer, env, depth + 1)
      if (value === UNKNOWN) return UNKNOWN
      result[key] = value
    }
    return result
  }
  if (ts.isPropertyAccessExpression(node)) {
    const owner = evaluateStatic(node.expression, env, depth + 1)
    if (owner === UNKNOWN || owner === null || owner === undefined) return UNKNOWN
    if (node.name.text === 'length' && (typeof owner === 'string' || Array.isArray(owner))) return owner.length
    if (typeof owner === 'object' && Object.hasOwn(owner, node.name.text)) return owner[node.name.text]
    return UNKNOWN
  }
  if (ts.isElementAccessExpression(node)) {
    const owner = evaluateStatic(node.expression, env, depth + 1)
    const key = evaluateStatic(node.argumentExpression, env, depth + 1)
    if (owner === UNKNOWN || key === UNKNOWN || owner === null || owner === undefined) return UNKNOWN
    if (typeof owner === 'object' && Object.hasOwn(owner, String(key))) return owner[String(key)]
    return UNKNOWN
  }
  if (ts.isCallExpression(node)) {
    const callee = unwrap(node.expression)
    if (!ts.isIdentifier(callee)) return UNKNOWN
    const fn = env.funs.get(callee.text)
    if (fn === undefined || fn.body === undefined) return UNKNOWN
    const params = new Map()
    for (let index = 0; index < fn.params.length; index += 1) {
      const param = fn.params[index]
      if (param === '') continue
      const arg = node.arguments[index]
      if (arg === undefined) {
        params.set(param, UNKNOWN)
        continue
      }
      params.set(param, evaluateStatic(arg, env, depth + 1))
    }
    return evaluateStatic(fn.body, { ...env, params }, depth + 1)
  }
  return UNKNOWN
}

/** 构造 schema 模型节点的公共字段。 */
function schemaModel(kind, sourceFile, node) {
  return {
    kind,
    line: lineOf(sourceFile, node),
    volatile: false,
    secret: false,
    hasDefault: false,
    defaultArg: undefined,
    defaultParams: new Map(),
    required: false,
    constraints: [],
    fields: undefined,
    element: undefined,
    members: undefined,
    constValue: undefined,
    unresolved: undefined,
  }
}

/** 无法静态解析的模型。 */
function unresolvedModel(sourceFile, node, reason) {
  const model = schemaModel('unknown', sourceFile, node)
  model.unresolved = reason
  return model
}

/** 把环境里的参数静态值复制进快照。 */
function paramsSnapshot(env) {
  return new Map(env.params)
}

/** 构造 `z` 命名空间工厂调用对应的 schema 模型。 */
function resolveFactory(method, args, sourceFile, node, env, depth) {
  if (method === 'object') {
    const argument = args[0]
    if (argument === undefined || !ts.isObjectLiteralExpression(unwrap(argument))) {
      return unresolvedModel(sourceFile, node, 'z.object(...) 的实参不是对象字面量（判定无法执行）')
    }
    return resolveObjectSchema(unwrap(argument), env, depth)
  }
  if (method === 'array' || method === 'dict') {
    const argument = args[0]
    if (argument === undefined)
      return unresolvedModel(sourceFile, node, `z.${method}(...) 缺少元素 schema（判定无法执行）`)
    const model = schemaModel(method, sourceFile, node)
    model.element = resolveSchema(argument, env, depth + 1)
    return model
  }
  if (method === 'union') {
    const argument = args[0]
    if (argument === undefined || !ts.isArrayLiteralExpression(unwrap(argument))) {
      return unresolvedModel(sourceFile, node, 'z.union(...) 的实参不是数组字面量（判定无法执行）')
    }
    const model = schemaModel('union', sourceFile, node)
    model.members = unwrap(argument).elements.map((element) => resolveSchema(element, env, depth + 1))
    return model
  }
  if (method === 'const') {
    const model = schemaModel('const', sourceFile, node)
    model.constValue = args[0]
    return model
  }
  if (['boolean', 'number', 'string', 'any', 'unknown'].includes(method)) {
    return schemaModel(method, sourceFile, node)
  }
  return unresolvedModel(sourceFile, node, `无法静态解析的 schema 工厂 z.${method}(...)（判定无法执行）`)
}

/** 在已有 schema 模型上应用链式方法。 */
function applyMethod(inner, method, args, sourceFile, node, env) {
  const model = {
    ...inner,
    constraints: [...(inner.constraints ?? [])],
    defaultParams: inner.defaultParams ?? new Map(),
    fields: inner.fields,
  }
  const line = lineOf(sourceFile, node)
  if (method === 'default') {
    model.hasDefault = true
    model.defaultArg = args[0]
    model.defaultLine = line
    model.defaultParams = paramsSnapshot(env)
    return model
  }
  if (method === 'volatile') {
    model.volatile = true
    return model
  }
  if (method === 'required') {
    model.required = true
    return model
  }
  if (method === 'role') {
    const argument = args[0]
    if (argument !== undefined && ts.isStringLiteral(argument) && argument.text === 'secret') model.secret = true
    return model
  }
  if (method === 'min' || method === 'max' || method === 'pattern' || method === 'step') {
    model.constraints = [...(model.constraints ?? []), { name: method, arg: args[0], line }]
    return model
  }
  return unresolvedModel(sourceFile, node, `无法静态解析的 schema 链方法 .${method}(...)（判定无法执行）`)
}

/** 解析表达式为 schema 模型。 */
function resolveSchema(expression, env, depth) {
  const sourceFile = env.sourceFile
  if (expression === undefined || depth > 60) {
    return unresolvedModel(sourceFile, expression ?? sourceFile, 'schema 表达式缺失或嵌套过深（判定无法执行）')
  }
  const node = unwrap(expression)
  if (ts.isIdentifier(node)) {
    const arg = env.args.get(node.text)
    if (arg !== undefined) {
      if (env.resolving.has(arg.node)) {
        return unresolvedModel(sourceFile, node, `标识符 ${node.text} 形成循环引用（判定无法执行）`)
      }
      env.resolving.add(arg.node)
      try {
        return resolveSchema(arg.node, arg.env, depth + 1)
      } finally {
        env.resolving.delete(arg.node)
      }
    }
    const initializer = env.vars.get(node.text)
    if (initializer === undefined) {
      return unresolvedModel(sourceFile, node, `标识符 ${node.text} 无法静态解析为 schema（判定无法执行）`)
    }
    if (env.resolving.has(initializer)) {
      return unresolvedModel(sourceFile, node, `标识符 ${node.text} 形成循环引用（判定无法执行）`)
    }
    env.resolving.add(initializer)
    try {
      return resolveSchema(initializer, env, depth + 1)
    } finally {
      env.resolving.delete(initializer)
    }
  }
  if (ts.isObjectLiteralExpression(node)) {
    return resolveObjectSchema(node, env, depth)
  }
  if (!ts.isCallExpression(node)) {
    return unresolvedModel(sourceFile, node, '无法静态解析的 schema 表达式（判定无法执行）')
  }
  const callee = unwrap(node.expression)
  if (ts.isIdentifier(callee)) {
    const fn = env.funs.get(callee.text)
    if (fn === undefined || fn.body === undefined) {
      return unresolvedModel(sourceFile, node, `函数 ${callee.text} 无法静态解析为 schema（判定无法执行）`)
    }
    const args = new Map()
    const params = new Map()
    for (let index = 0; index < fn.params.length; index += 1) {
      const param = fn.params[index]
      if (param === '') continue
      const argument = node.arguments[index]
      if (argument === undefined) {
        params.set(param, UNKNOWN)
        continue
      }
      args.set(param, { node: argument, env })
      params.set(param, evaluateStatic(argument, env, 0))
    }
    return resolveSchema(fn.body, { ...env, args: new Map([...env.args, ...args]), params }, depth + 1)
  }
  if (!ts.isPropertyAccessExpression(callee)) {
    return unresolvedModel(sourceFile, node, '无法静态解析的 schema 调用（判定无法执行）')
  }
  const method = callee.name.text
  const owner = unwrap(callee.expression)
  if (ts.isIdentifier(owner) && env.zNames.has(owner.text)) {
    return resolveFactory(method, node.arguments, sourceFile, node, env, depth)
  }
  const inner = resolveSchema(owner, env, depth + 1)
  return applyMethod(inner, method, node.arguments, sourceFile, node, env)
}

/** 解析对象字面量形式的 schema 字典（含摊平展开）。 */
function resolveObjectSchema(objectLiteral, env, depth) {
  const sourceFile = env.sourceFile
  const model = schemaModel('object', sourceFile, objectLiteral)
  const fields = new Map()
  const unresolvedReasons = []
  for (const property of objectLiteral.properties) {
    if (ts.isSpreadAssignment(property)) {
      const spread = resolveSchema(property.expression, env, depth + 1)
      if (spread.kind !== 'object' || spread.fields === undefined) {
        unresolvedReasons.push('展开项无法静态解析为对象 schema（判定无法执行）')
        continue
      }
      if (spread.unresolved !== undefined) unresolvedReasons.push(spread.unresolved)
      for (const [key, field] of spread.fields) fields.set(key, { ...field, fromSpread: true })
      continue
    }
    if (ts.isPropertyAssignment(property)) {
      const name = propertyKeyText(property.name)
      if (name === undefined) {
        unresolvedReasons.push('无法静态解析的字段名（判定无法执行）')
        continue
      }
      fields.set(name, {
        name,
        line: lineOf(sourceFile, property),
        schema: resolveSchema(property.initializer, env, depth + 1),
        node: property,
      })
      continue
    }
    if (ts.isShorthandPropertyAssignment(property)) {
      fields.set(property.name.text, {
        name: property.name.text,
        line: lineOf(sourceFile, property),
        schema: resolveSchema(property.name, env, depth + 1),
        node: property,
      })
      continue
    }
    unresolvedReasons.push('无法静态解析的对象成员（判定无法执行）')
  }
  model.fields = fields
  if (unresolvedReasons.length > 0) model.unresolved = unresolvedReasons.join('；')
  return model
}

/** 找导出的 `Config` 顶层变量声明。 */
function findConfigDeclaration(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    const exported = (ts.getModifiers(statement) ?? []).some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    )
    if (!exported) continue
    for (const declaration of statement.declarationList.declarations) {
      if (
        ts.isIdentifier(declaration.name) &&
        declaration.name.text === 'Config' &&
        declaration.initializer !== undefined
      ) {
        return { declaration, initializer: declaration.initializer, statement }
      }
    }
  }
  return undefined
}

/**
 * 解析一个 `config.ts`：收集绑定、求 `Config` 声明并解析其 schema 模型。
 *
 * @param {import('typescript').SourceFile} sourceFile - `config.ts` 语法树。
 * @returns {{ vars: Map<string, import('typescript').Node>, funs: Map<string, object>, zNames: Set<string>, configDecl: object | undefined, configInitializer: import('typescript').Node | undefined, model: object | undefined }} 解析结果。
 */
export function analyzeConfigSchema(sourceFile) {
  const { vars, funs } = collectBindings(sourceFile)
  const zNames = collectZNamespaces(sourceFile)
  const found = findConfigDeclaration(sourceFile)
  const env = { sourceFile, vars, funs, zNames, args: new Map(), params: new Map(), resolving: new Set() }
  let model
  if (found !== undefined) {
    const initializer = unwrap(found.initializer)
    if (ts.isCallExpression(initializer)) {
      const callee = unwrap(initializer.expression)
      if (
        ts.isPropertyAccessExpression(callee) &&
        callee.name.text === 'object' &&
        ts.isIdentifier(unwrap(callee.expression)) &&
        zNames.has(unwrap(callee.expression).text)
      ) {
        model = resolveSchema(initializer, env, 0)
      }
    }
  }
  const resolveExpr = (expression, params = new Map()) =>
    resolveSchema(expression, { sourceFile, vars, funs, zNames, args: new Map(), params, resolving: new Set() }, 0)
  const evaluateExpr = (expression, params = new Map()) =>
    evaluateStatic(expression, { sourceFile, vars, funs, params, resolving: new Set() }, 0)
  return {
    sourceFile,
    vars,
    funs,
    zNames,
    configDecl: found,
    configInitializer: found?.initializer,
    model,
    resolveExpr,
    evaluateExpr,
  }
}

/**
 * 解析 `shared/config.ts` 的 `CONFIG_DEFAULTS` 静态值。
 *
 * @param {import('typescript').SourceFile} sourceFile - `shared/config.ts` 语法树。
 * @returns {{ decl: object | undefined, value: unknown }} 声明与静态值；静态值不可解析时为 `UNKNOWN`。
 */
export function analyzeConfigDefaults(sourceFile) {
  const { vars, funs } = collectBindings(sourceFile)
  let decl
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    const exported = (ts.getModifiers(statement) ?? []).some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    )
    if (!exported) continue
    for (const declaration of statement.declarationList.declarations) {
      if (
        ts.isIdentifier(declaration.name) &&
        declaration.name.text === 'CONFIG_DEFAULTS' &&
        declaration.initializer !== undefined
      ) {
        decl = declaration
      }
    }
  }
  if (decl === undefined) return { decl: undefined, value: UNKNOWN }
  const env = { sourceFile, vars, funs, params: new Map(), resolving: new Set() }
  return { decl, value: evaluateStatic(decl.initializer, env, 0) }
}

/**
 * 取 `CONFIG_DEFAULTS.<路径>` 表达式的路径段；取值表达式或动态键无法静态解析时给 `null`。
 *
 * @param {import('typescript').Node} expression - `.default(...)` 实参。
 * @param {{ sourceFile: import('typescript').SourceFile, vars: Map<string, import('typescript').Node>, funs: Map<string, object>, params: Map<string, unknown> }} env - 求值环境。
 * @returns {string[] | null} 路径段。
 */
export function defaultsChainSegments(expression, env) {
  const node = unwrap(expression)
  const visit = (expr) => {
    const item = unwrap(expr)
    if (ts.isIdentifier(item)) {
      return item.text === 'CONFIG_DEFAULTS' ? [] : null
    }
    if (ts.isPropertyAccessExpression(item)) {
      const base = visit(item.expression)
      return base === null ? null : [...base, item.name.text]
    }
    if (ts.isElementAccessExpression(item)) {
      const base = visit(item.expression)
      if (base === null) return null
      const key = evaluateStatic(item.argumentExpression, env, 0)
      if (key === UNKNOWN || key === undefined || key === null) return null
      return [...base, String(key)]
    }
    return null
  }
  const result = visit(node)
  if (result === null || result.length === 0) return null
  return result
}

/**
 * 递归收集 schema 模型内所有对象字段名（含嵌套对象、数组元素、联合成员）。
 *
 * @param {object} model - `analyzeConfigSchema().model`。
 * @returns {Set<string>} 字段名集合。
 */
export function collectFieldNames(model) {
  const names = new Set()
  const seen = new Set()
  const visit = (node) => {
    if (node === undefined || seen.has(node)) return
    seen.add(node)
    if (node.kind === 'object' && node.fields !== undefined) {
      for (const [key, field] of node.fields) {
        names.add(key)
        visit(field.schema)
      }
    }
    if (node.element !== undefined) visit(node.element)
    if (node.members !== undefined) for (const member of node.members) visit(member)
  }
  visit(model)
  return names
}
