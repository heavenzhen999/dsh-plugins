/**
 * 多条 oxlint 规则共用的 ESTree 节点形态与 JSDoc 助手。
 *
 * 只保留跨规则复用的通用形态；单条规则专用判定留在各自规则文件内。
 *
 * @module scripts/base/ast/node-shape
 */

/** JSDoc 注释正文：去掉每行行首 `*` 装饰与空行。 */
export function jsdocBody(comment) {
  return comment.value
    .split('\n')
    .map((line) => line.replace(/^\s*\*?/, '').trim())
    .filter((line) => line !== '')
}

/**
 * 取文件首部 JSDoc：文件顶部、任何代码之前的首个注释须为块状 `*` 注释。
 *
 * @param {import('eslint').SourceCode} sourceCode - oxlint/ESLint 源文本对象。
 * @returns {import('estree').Comment | undefined} 首部 JSDoc 注释；缺失或首块不是注释时为 undefined。
 */
export function headerJsdoc(sourceCode) {
  const comments = sourceCode.getAllComments().filter((comment) => comment.type !== 'Shebang')
  const first = comments[0]
  if (first === undefined || first.type !== 'Block' || !first.value.startsWith('*')) return undefined
  const firstCode = sourceCode.tokensAndComments.find(
    (item) => item.type !== 'Line' && item.type !== 'Block' && item.type !== 'Shebang',
  )
  if (firstCode !== undefined && firstCode.start < first.start) return undefined
  return first
}

/** 剥掉 `as` / `satisfies` / 括号等透明包装。 */
export function unwrapExpression(node) {
  let current = node
  while (
    current !== null &&
    current !== undefined &&
    (current.type === 'TSAsExpression' ||
      current.type === 'TSSatisfiesExpression' ||
      current.type === 'ParenthesizedExpression')
  ) {
    current = current.expression
  }
  return current
}

/** 原始字面量：字符串 / 数字 / 布尔 / 无插值模板（剥掉透明包装）。 */
export function isPrimitiveLiteral(node) {
  const inner = unwrapExpression(node)
  if (inner === null || inner === undefined) return false
  if (inner.type === 'TemplateLiteral') return inner.expressions.length === 0
  if (inner.type !== 'Literal') return false
  return typeof inner.value === 'string' || typeof inner.value === 'number' || typeof inner.value === 'boolean'
}

/** 是否为函数节点（函数声明 / 函数表达式 / 箭头）。 */
function isFunctionNode(node) {
  return (
    node?.type === 'ArrowFunctionExpression' ||
    node?.type === 'FunctionExpression' ||
    node?.type === 'FunctionDeclaration'
  )
}

/** 由近及远的最近一层函数节点；模块顶层语句返回 `null`。 */
export function nearestFunction(node) {
  let current = node?.parent
  while (current !== null && current !== undefined) {
    if (isFunctionNode(current)) return current
    current = current.parent
  }
  return null
}

/** 是否为 `ctx.<method>(…)` 形态的调用（`ctx` 是裸标识符，静态超集不改变形态）。 */
export function isCtxMethodCall(node, method) {
  const callee = node?.callee
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return false
  if (callee.object?.type !== 'Identifier' || callee.object.name !== 'ctx') return false
  return callee.property?.type === 'Identifier' && callee.property.name === method
}

function ancestorFunctions(node) {
  const found = []
  let current = node?.parent
  while (current !== null && current !== undefined) {
    if (isFunctionNode(current)) found.push(current)
    current = current.parent
  }
  return found
}

function isEffectCallback(node) {
  const parent = node?.parent
  if (parent?.type !== 'CallExpression' || !isCtxMethodCall(parent, 'effect')) return false
  return parent.arguments?.[0] === node
}

/** 节点是否写在某个 `ctx.effect(…)` 回调的词法体内。 */
export function insideEffectCallback(node) {
  return ancestorFunctions(node).some((fn) => isEffectCallback(fn))
}

/** 函数节点是否为 `apply`（声明式 `function apply` 或 `const apply = (…) => …`）。 */
export function isApplyFunction(node) {
  if (node?.id?.name === 'apply') return true
  const parent = node?.parent
  if (parent?.type !== 'VariableDeclarator') return false
  return parent.id?.type === 'Identifier' && parent.id.name === 'apply'
}
