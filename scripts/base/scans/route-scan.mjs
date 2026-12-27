/**
 * `routes` 面源码形态扫描（ESTree）：路径字面量、状态码兜底、错误信封、流读取、手写响应与未包络抛出。
 *
 * 只消费 oxlint 提供的 ESTree Program，产出结构化命中 `{ kind, line }`；条款与消息由规则层拼装。
 *
 * @module scripts/base/scans/route-scan
 */

import { lineOf, walkEstree } from '../ast/estree.mjs'

function memberName(node) {
  if (node?.type !== 'MemberExpression' || node.computed === true) return undefined
  return node.property?.type === 'Identifier' ? node.property.name : undefined
}

function memberObject(node) {
  if (node?.type !== 'MemberExpression' || node.computed === true) return undefined
  return node.object?.type === 'Identifier' ? node.object.name : undefined
}

/** 字符串 / 无插值模板字面量的文本；不是路径字面量时返回 undefined。 */
export function routePathLiteralValue(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? node.quasis[0]?.value.raw
  }
  return undefined
}

export function isRoutePathLiteral(node) {
  const value = routePathLiteralValue(node)
  if (value === undefined) return false
  return /^\/[A-Za-z0-9][^'"`\n]*$/.test(value) && !/\s|\$\{/.test(value)
}

function leftHasStatusCode(node) {
  let found = false
  walkEstree(node, (child) => {
    if (!found && child.type === 'Identifier' && /(?:STATUS|CODE)/i.test(child.name)) found = true
  })
  return found
}

function writeJsonCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type === 'Identifier') return callee.name === 'writeJson'
  if (callee?.type !== 'MemberExpression' || callee.computed === true) return false
  return callee.property?.type === 'Identifier' && callee.property.name === 'writeJson'
}

function isErrorEnvelopeShaped(node) {
  if (!writeJsonCall(node)) return false
  const status = node.arguments[1]
  const body = node.arguments[2]
  if (status?.type !== 'Literal' || typeof status.value !== 'number') return false
  if (!Number.isInteger(status.value) || status.value < 400 || status.value > 599) return false
  if (body?.type !== 'ObjectExpression') return false
  const first = body.properties[0]
  if (first === undefined || first.type !== 'Property' || first.computed === true) return true
  const key = first.key
  const name =
    key?.type === 'Identifier'
      ? key.name
      : key?.type === 'Literal' && typeof key.value === 'string'
        ? key.value
        : undefined
  return name !== 'error'
}

function isStreamReadCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type !== 'MemberExpression' || callee.computed === true || callee.optional === true) return false
  return memberName(callee) === 'on' && ['req', 'request'].includes(memberObject(callee))
}

function isHandwrittenResponseCall(node) {
  if (node.type !== 'CallExpression') return false
  const callee = node.callee
  if (callee?.type !== 'MemberExpression' || callee.computed === true || callee.optional === true) return false
  const owner = memberObject(callee)
  if (owner !== 'res' && owner !== 'response') return false
  const method = memberName(callee)
  if (method === 'writeHead') return true
  return method === 'end' && node.arguments.length > 0
}

function insideCatchableTry(node) {
  let current = node.parent
  while (current !== null && current !== undefined) {
    if (
      current.type === 'BlockStatement' &&
      current.parent?.type === 'TryStatement' &&
      current.parent.block === current &&
      current.parent.handler !== null
    ) {
      return true
    }
    current = current.parent
  }
  return false
}

/**
 * `routes` 段（`R-HOST-PATH-SHARED` / `-4` / `-5` / `-7`）的 ESTree 形态判定。
 *
 * 六类命中形态只回答「这里是什么形态」，条款与消息由段层给：
 * - `path-literal`：`routes/**` 代码里出现绝对路径形态的字符串字面量；
 * - `status-fallback`：`?? <数字>` 的兜底取值，左侧表达式含 `STATUS` / `CODE`；
 * - `envelope-shape`：`writeJson(res, 4xx/5xx, { … })` 的响应体首键不是 `error`；
 * - `stream-read`：`for await (… of req)` 或 `req.on(` 形态；
 * - `handwritten-response`：`res.writeHead(` 或带负载的 `res.end(…)`；
 * - `unwrapped-throw`：`throw` 不在就地 `try { … } catch` 的词法包络内。
 *
 * @param {object} program - `context.sourceCode.ast`。
 * @returns {{ readonly reliable: boolean, readonly hits: ReadonlyArray<{ kind: string, line: number }> }}
 *   `hits` 按行号升序，同形态同位置不重复。
 */
export function routeShapeHits(program) {
  /** @type {Array<{ kind: string, line: number }>} */
  const hits = []
  const push = (kind, node) => {
    const line = lineOf(node)
    if (hits.some((hit) => hit.kind === kind && hit.line === line)) return
    hits.push({ kind, line })
  }

  walkEstree(program, (node) => {
    if (node.type === 'Literal' || node.type === 'TemplateLiteral') {
      if (isRoutePathLiteral(node)) push('path-literal', node)
      return
    }
    if (node.type === 'LogicalExpression' && node.operator === '??') {
      const right = node.right
      const numeric = right?.type === 'Literal' && typeof right.value === 'number'
      if (numeric && leftHasStatusCode(node.left)) push('status-fallback', right)
      return
    }
    if (node.type === 'CallExpression') {
      if (isErrorEnvelopeShaped(node)) push('envelope-shape', node.arguments[2])
      if (isStreamReadCall(node)) push('stream-read', node)
      if (isHandwrittenResponseCall(node)) push('handwritten-response', node)
      return
    }
    if (
      node.type === 'ForOfStatement' &&
      node.await === true &&
      node.right?.type === 'Identifier' &&
      ['req', 'request'].includes(node.right.name)
    ) {
      push('stream-read', node)
      return
    }
    if (node.type === 'ThrowStatement' && !insideCatchableTry(node)) {
      push('unwrapped-throw', node)
    }
  })

  return { reliable: true, hits: [...hits].sort((a, b) => a.line - b.line) }
}
