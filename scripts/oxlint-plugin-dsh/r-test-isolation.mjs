/**
 * 规则名称：R-TEST-ISOLATION · 测试隔离面：不实连网络、不写真实用户目录
 *
 * 条款：
 * 测试隔离遵守以下规则：
 *
 * - 不实连网络，不出现 `fetch` / `axios` / 裸 socket 直连。
 * - 不写真实用户目录，不出现 `os.homedir()` / `~` 展开。
 * - 文件系统操作只允许 `os.tmpdir()` 下的临时目录。
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-test-isolation.mjs
 */

import { lineOf, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-TEST-ISOLATION'

const FS_WRITE_CALLEES = new Set([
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
  'cp',
  'cpSync',
  'copyFile',
  'copyFileSync',
  'rename',
  'renameSync',
  'createWriteStream',
  'outputFile',
  'outputFileSync',
])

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

function isFsWriteCall(node) {
  return node.type === 'CallExpression' && node.callee?.type === 'Identifier' && FS_WRITE_CALLEES.has(node.callee.name)
}

function isHomeArgNode(node) {
  if (node.type === 'CallExpression') {
    return node.callee?.type === 'Identifier' && node.callee.name === 'homedir' && node.arguments.length === 0
  }
  return (
    node.type === 'Literal' && typeof node.value === 'string' && node.value.startsWith('~') && node.value.length > 1
  )
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `测试不实连网络、不写真实用户目录（${RULE_NAME}）` },
    messages: {
      network: `测试实连网络（fetch / axios / 裸 socket），改用注入替身，不发起真实请求（${RULE_NAME}）`,
      homeDir: `测试写真实用户目录（homedir / ~），文件系统操作只允许 os.tmpdir() 下的临时目录（${RULE_NAME}）`,
    },
  },
  create(context) {
    const networkLines = new Set()
    const fsLines = new Set()
    const homeLines = new Set()
    walkEstree(context.sourceCode.ast, (node) => {
      if (isNetworkNode(node)) networkLines.add(lineOf(node))
      if (isFsWriteCall(node)) fsLines.add(lineOf(node))
      if (isHomeArgNode(node)) homeLines.add(lineOf(node))
    })
    const homeWrites = [...fsLines].filter((line) => homeLines.has(line))
    const lines = [...new Set([...networkLines, ...homeWrites])].sort((a, b) => a - b)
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
          if (homeWrites.includes(line)) {
            context.report({
              node,
              loc: { start: { line, column: 0 }, end: { line, column: 1 } },
              messageId: 'homeDir',
            })
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
