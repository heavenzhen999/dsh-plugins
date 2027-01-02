/**
 * 规则名称：R-TEST-ISOLATION · 测试隔离面：不实连网络、不写真实用户目录
 *
 * 条款：
 * 测试隔离遵守以下规则：
 *
 * - 不实连网络，不出现 `fetch` / `axios` / 裸 socket 直连。
 * - 不写真实用户目录，不出现 `os.homedir()` / `~` 展开。
 * - 文件系统操作只允许 `os.tmpdir()` 下的临时目录；文件系统写调用（含 `fs` 等命名空间成员调用）的路径实参不得含 `os.homedir()`、`~` 开头或明显在 `os.tmpdir()` 之外的绝对路径字面量。
 * - 自动判据只判前三条列出的直接形态：用户目录、`~`、绝对路径字面量（含 `fs` 成员调用）出现在写调用路径实参中即违规；不追踪变量赋值、函数返回值、条件推导等间接来源，该范围未被自动保证，也不把仅用于期望值比较的 `homedir()` 报为写盘。
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-test-isolation.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-TEST-ISOLATION'

const SINGLE_PATH_WRITE_CALLEES = new Set([
  'writeFile',
  'writeFileSync',
  'appendFile',
  'appendFileSync',
  'mkdir',
  'mkdirSync',
  'rm',
  'rmSync',
  'rmdir',
  'rmdirSync',
  'unlink',
  'unlinkSync',
  'createWriteStream',
  'outputFile',
  'outputFileSync',
])

const DOUBLE_PATH_WRITE_CALLEES = new Set(['cp', 'cpSync', 'copyFile', 'copyFileSync', 'rename', 'renameSync'])

const FS_WRITE_CALLEES = new Set([...SINGLE_PATH_WRITE_CALLEES, ...DOUBLE_PATH_WRITE_CALLEES])

const NET_MODULES = new Set(['net', 'tls'])
const NET_CONNECT_METHODS = new Set(['connect', 'createConnection'])

function memberName(node) {
  if (node?.type !== 'MemberExpression' || node.computed === true) return undefined
  return node.property?.type === 'Identifier' ? node.property.name : undefined
}

function isNetworkNode(node) {
  if (node.type === 'CallExpression') {
    const callee = node.callee
    if (callee?.type === 'Identifier' && callee.name === 'fetch') return true
    if (callee?.type === 'MemberExpression' && !callee.computed) {
      const method = memberName(callee)
      const owner = callee.object
      if (owner?.type === 'Identifier') {
        if (owner.name === 'axios') return true
        if (NET_MODULES.has(owner.name) && NET_CONNECT_METHODS.has(method)) return true
        if (owner.name === 'dgram' && method === 'createSocket') return true
      }
    }
    return false
  }
  if (node.type === 'NewExpression') {
    const callee = node.callee
    return callee?.type === 'Identifier' && (callee.name === 'WebSocket' || callee.name === 'EventSource')
  }
  if (node.type === 'MemberExpression' && !node.computed) {
    return node.object?.type === 'Identifier' && node.object.name === 'axios'
  }
  if (
    node.type === 'ImportDeclaration' ||
    node.type === 'ExportNamedDeclaration' ||
    node.type === 'ExportAllDeclaration'
  ) {
    return node.source?.value === 'axios'
  }
  return false
}

/** 写调用的路径实参下标；非写调用给 `undefined`。 */
function writePathIndexes(node) {
  if (node.type !== 'CallExpression') return undefined
  const callee = node.callee
  const name =
    callee?.type === 'Identifier' ? callee.name : callee?.type === 'MemberExpression' ? memberName(callee) : undefined
  if (!FS_WRITE_CALLEES.has(name)) return undefined
  return DOUBLE_PATH_WRITE_CALLEES.has(name) ? [0, 1] : [0]
}

/** 取字符串或无插值模板字面量的值；其它节点给 `undefined`。 */
function staticStringOf(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node.type === 'TemplateLiteral' && node.expressions?.length === 0) {
    return node.quasis?.[0]?.value?.cooked ?? node.quasis?.[0]?.value?.raw
  }
  return undefined
}

function isAbsolutePathText(value) {
  return value.startsWith('/') || /^[A-Za-z]:[\\/]/.test(value)
}

function isHomePathText(value) {
  return value.startsWith('~')
}

/** 是否为直接用户目录调用：零参标识符 `homedir()` 或零参成员 `*.homedir()`。 */
function isHomedirCall(node) {
  if (node.type !== 'CallExpression' || node.arguments?.length !== 0) return false
  const callee = node.callee
  if (callee?.type === 'Identifier' && callee.name === 'homedir') return true
  return callee?.type === 'MemberExpression' && memberName(callee) === 'homedir'
}

/** 扫描一个路径实参子树里的直接用户目录/绝对路径信号。 */
function collectPathSignals(node, signals) {
  walkEstree(node, (current) => {
    if (isHomedirCall(current)) signals.home = true
    const text = staticStringOf(current)
    if (text === undefined) return
    if (isHomePathText(text)) signals.home = true
    if (isAbsolutePathText(text)) signals.absolute = true
  })
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `测试不实连网络、不写真实用户目录或临时目录外的绝对路径（${RULE_NAME}）` },
    messages: {
      network: `测试实连网络（fetch / axios / 裸 socket），改用注入替身，不发起真实请求（${RULE_NAME}）`,
      homeDir: `测试写真实用户目录（homedir / ~），文件系统操作只允许 os.tmpdir() 下的临时目录（${RULE_NAME}）`,
      absolutePath: `测试写盘使用临时目录之外的绝对路径字面量，改用 os.tmpdir() 下的临时目录（${RULE_NAME}）`,
    },
  },
  create(context) {
    const networkLines = new Set()
    const homeLines = new Set()
    const absoluteLines = new Set()
    walkEstree(context.sourceCode.ast, (node) => {
      if (isNetworkNode(node)) networkLines.add(lineOf(node))
      const indexes = writePathIndexes(node)
      if (indexes === undefined) return
      const signals = { home: false, absolute: false }
      for (const index of indexes) {
        const argument = node.arguments?.[index]
        if (argument !== undefined) collectPathSignals(argument, signals)
      }
      if (signals.home) homeLines.add(lineOf(node))
      if (signals.absolute) absoluteLines.add(lineOf(node))
    })
    const lines = [...new Set([...networkLines, ...homeLines, ...absoluteLines])].sort((a, b) => a - b)
    if (lines.length === 0) return {}
    return {
      Program(node) {
        for (const line of lines) {
          if (networkLines.has(line)) {
            context.report({
              node,
              loc: { start: { line, column: 0 }, end: { line, column: 1 } },
              messageId: 'network',
            })
          }
          if (homeLines.has(line)) {
            context.report({
              node,
              loc: { start: { line, column: 0 }, end: { line, column: 1 } },
              messageId: 'homeDir',
            })
          }
          if (absoluteLines.has(line)) {
            context.report({
              node,
              loc: { start: { line, column: 0 }, end: { line, column: 1 } },
              messageId: 'absolutePath',
            })
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
