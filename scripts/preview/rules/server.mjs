/**
 * 规则清单预览服务：启动时扫描规范条款，内存缓存并通过 HTTP 提供单页清单与刷新接口。
 *
 * 端点：
 *   GET /                     返回规则清单页面
 *   GET /api/rules            返回内存缓存的数据
 *   GET /api/rules?refresh=1  重新扫描并返回最新数据
 *   POST /api/refresh         重新扫描并返回最新数据
 *   GET /api/refresh          同 POST /api/refresh，便于直接访问
 *
 * @module scripts/preview/rules/server
 */

import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
process.chdir(ROOT)
const { readStandardModel, resetStandardCaches } = await import('../../base/ast/standards.mjs')
const { resetTrackableCaches } = await import('../../base/core/repo.mjs')

const PAGE_FILE = join(dirname(fileURLToPath(import.meta.url)), 'index.html')
const DEFAULT_HOST = '127.0.0.1'
const DEFAULT_PORT = 4173

function errorDetail(error) {
  return error instanceof Error ? (error.stack ?? error.message) : String(error)
}

function parseArgs(argv) {
  let host = process.env.HOST || DEFAULT_HOST
  let port = Number(process.env.PORT || DEFAULT_PORT)
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--host') {
      host = argv[index + 1]
      index += 1
      if (host === undefined) throw new Error('--host 需要一个值')
    } else if (arg === '--port') {
      port = Number(argv[index + 1])
      index += 1
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('--port 需要一个 1-65535 的整数')
    } else if (arg === '--help' || arg === '-h') {
      console.log(`用法: node scripts/preview/rules/server.mjs [--host 127.0.0.1] [--port 4173]`)
      process.exit(0)
    } else {
      throw new Error(`未知参数：${arg}`)
    }
  }
  return { host, port }
}

/** 从条款标题行取规则标题；标题行格式由条款文件决定，解析失败时退回规则编号。 */
function ruleTitleOf(heading, id) {
  const match = /^##\s+\S+\s+·\s+(.+)$/u.exec(heading)
  return match === null ? id : match[1].trim()
}

/** 读取一份规范文件的首个一级标题与条款前缀。 */
function groupMetaOf(file, source, fallbackId) {
  const title = /^#\s+(.+)$/mu.exec(source)?.[1]?.trim() ?? file
  const rawPrefix =
    /^>\s*条款前缀[：:]\s*`?([^`\s]+)`?/mu.exec(source)?.[1]?.trim() ?? fallbackId.split('-').slice(0, 2).join('-')
  return { title, prefix: rawPrefix.replace(/-$/, '') }
}

/** 扫描当前规范文档，返回按文件分组的规则清单。 */
function scan() {
  const startedAt = Date.now()
  const entries = [...readStandardModel().values()]
  const groupsByFile = new Map()
  const allRules = []
  for (const { rule, document } of entries) {
    const source = document.source
    const lines = document.lines
    const heading = lines[rule.line - 1] ?? ''
    const section = rule.sections['条款']
    const ruleText = section === undefined ? '' : section.lines.join('\n').trim()
    const raw = lines
      .slice(rule.line - 1, rule.endLine - 1)
      .join('\n')
      .trimEnd()
      .replace(/\n---\s*$/, '')
      .trimEnd()
    const scope =
      rule.scope === null
        ? null
        : {
            raw: rule.scope.raw,
            tokens: rule.scope.tokens,
            globs: rule.scope.globs,
            domains: rule.scope.domains,
          }
    const entry = {
      id: rule.id,
      title: ruleTitleOf(heading, rule.id),
      type: rule.type ?? '未判定',
      clause: ruleText,
      raw,
      scope,
      judgement: rule.judgement?.text?.trim() ?? '',
      retired: rule.retired,
      file: rule.file,
      line: rule.line,
    }
    if (!groupsByFile.has(rule.file)) {
      const meta = groupMetaOf(rule.file, source, rule.id)
      groupsByFile.set(rule.file, {
        file: rule.file,
        title: meta.title,
        prefix: meta.prefix,
        rules: [],
      })
    }
    groupsByFile.get(rule.file).rules.push(entry)
    allRules.push(entry)
  }
  const groups = [...groupsByFile.values()]
    .sort((left, right) => left.file.localeCompare(right.file))
    .map((group) => ({ ...group, count: group.rules.length }))
  return {
    generatedAt: new Date().toISOString(),
    scanDurationMs: Date.now() - startedAt,
    totals: {
      groups: groups.length,
      rules: allRules.length,
      mechanical: allRules.filter((rule) => rule.type === '机械').length,
      manual: allRules.filter((rule) => rule.type === '人工').length,
      retired: allRules.filter((rule) => rule.retired).length,
    },
    groups,
  }
}

let cache = null
let lastError = null

function rescan() {
  try {
    resetStandardCaches()
    resetTrackableCaches()
    const data = scan()
    cache = data
    lastError = null
    return data
  } catch (error) {
    lastError = error instanceof Error ? error.message : String(error)
    throw error
  }
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload)
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  response.end(body)
}

function sendHtml(response) {
  if (!existsSync(PAGE_FILE)) {
    sendJson(response, 500, { ok: false, error: '页面文件不存在' })
    return
  }
  const body = readFileSync(PAGE_FILE)
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Content-Length': body.length,
  })
  response.end(body)
}

function sendText(response, status, text) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(text)
}

function refreshResponse(response) {
  try {
    sendJson(response, 200, { ok: true, data: rescan() })
  } catch (error) {
    console.error(`重新扫描失败：${errorDetail(error)}`)
    sendJson(response, 500, { ok: false, error: '扫描失败，请查看服务端日志' })
  }
}

function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
  const pathname = decodeURIComponent(url.pathname)
  if (pathname === '/' || pathname === '/index.html') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    sendHtml(response)
    return
  }
  if (pathname === '/api/rules') {
    if (request.method === 'GET') {
      if (url.searchParams.get('refresh') === '1') {
        refreshResponse(response)
        return
      }
      if (cache === null) {
        sendJson(response, 503, { ok: false, error: '尚未扫描规范文档' })
        return
      }
      sendJson(response, 200, { ok: true, data: cache })
      return
    }
    if (request.method === 'POST') {
      refreshResponse(response)
      return
    }
    sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
    return
  }
  if (pathname === '/api/refresh') {
    if (request.method === 'GET' || request.method === 'POST') {
      refreshResponse(response)
      return
    }
    sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
    return
  }
  if (pathname === '/favicon.ico') {
    response.writeHead(204)
    response.end()
    return
  }
  sendText(response, 404, 'Not Found')
}

const { host, port } = parseArgs(process.argv.slice(2))

try {
  const data = rescan()
  console.log(`规则清单服务已启动：http://${host}:${port}/`)
  console.log(`已扫描 ${data.totals.groups} 组 / ${data.totals.rules} 条规则（${data.scanDurationMs}ms）`)
} catch {
  console.error(`首次扫描失败：${lastError}`)
}

const server = createServer((request, response) => {
  try {
    handleRequest(request, response)
  } catch (error) {
    console.error(`请求处理失败：${errorDetail(error)}`)
    if (!response.headersSent) sendJson(response, 500, { ok: false, error: '服务器内部错误' })
    else response.end()
  }
})

server.on('error', (error) => {
  console.error(`服务启动失败：${error.message}`)
  process.exitCode = 1
})

server.listen(port, host, () => {
  console.log(`打开 http://${host}:${port}/；刷新页面或点击「重新扫描」会重新读取规范文档`)
})
