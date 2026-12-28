/**
 * overview.png 预览服务：扫描各插件包的 overview.png，通过 HTTP 提供左右键切换页面与图片。
 *
 * 端点：
 *   GET /                      返回预览页面
 *   GET /api/shots             返回扫描到的截图清单
 *   GET /images/<pkg>.png      返回对应包 assets/screenshots/overview.png
 *
 * @module scripts/preview/overview/server
 */

import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const PACKAGES_DIR = join(ROOT, 'packages')
const PAGE_FILE = join(dirname(fileURLToPath(import.meta.url)), 'index.html')
const DEFAULT_HOST = '127.0.0.1'
const DEFAULT_PORT = 4175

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
      console.log(`用法: node scripts/preview/overview/server.mjs [--host 127.0.0.1] [--port 4175]`)
      process.exit(0)
    } else {
      throw new Error(`未知参数：${arg}`)
    }
  }
  return { host, port }
}

/** 读取中文 locale 的 meta.title 作为展示名，缺失时退回包名。 */
function titleOf(pkg) {
  const file = join(PACKAGES_DIR, pkg, 'locale', 'zh.json')
  if (!existsSync(file)) return pkg
  try {
    const title = JSON.parse(readFileSync(file, 'utf8'))?.meta?.title
    return typeof title === 'string' && title.trim() !== '' ? title : pkg
  } catch {
    return pkg
  }
}

/** 读取 PNG IHDR 宽高；文件不是合法 PNG 时返回 null。 */
function sizeOf(file) {
  const buffer = readFileSync(file)
  const signature = '89504e470d0a1a0a'
  if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== signature) return null
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function scanShots() {
  const shots = []
  for (const pkg of readdirSync(PACKAGES_DIR).sort()) {
    const file = join(PACKAGES_DIR, pkg, 'assets', 'screenshots', 'overview.png')
    if (!existsSync(file)) continue
    const size = sizeOf(file)
    shots.push({
      pkg,
      title: titleOf(pkg),
      width: size?.width ?? null,
      height: size?.height ?? null,
    })
  }
  return shots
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

function sendFile(response, status, contentType, body) {
  response.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
    'Content-Length': body.length,
  })
  response.end(body)
}

function sendText(response, status, text) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(text)
}

function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
  const pathname = decodeURIComponent(url.pathname)
  if (pathname === '/' || pathname === '/index.html') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    if (!existsSync(PAGE_FILE)) {
      sendText(response, 500, '页面文件不存在')
      return
    }
    sendFile(response, 200, 'text/html; charset=utf-8', readFileSync(PAGE_FILE))
    return
  }
  if (pathname === '/api/shots') {
    if (request.method !== 'GET') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    sendJson(response, 200, { ok: true, shots: scanShots() })
    return
  }
  const imageMatch = /^\/images\/([a-z0-9-]+)\.png$/u.exec(pathname)
  if (imageMatch !== null) {
    const pkg = imageMatch[1]
    const file = join(PACKAGES_DIR, pkg, 'assets', 'screenshots', 'overview.png')
    if (!existsSync(file)) {
      sendText(response, 404, 'Not Found')
      return
    }
    sendFile(response, 200, 'image/png', readFileSync(file))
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
  console.log(`overview 预览服务已启动：http://${host}:${port}/`)
  console.log(`已扫描到 ${scanShots().length} 张 overview.png；方向键 ← / → 切换`)
})
