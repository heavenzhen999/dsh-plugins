/**
 * 贴身 JSON 工具：有界 body 读取 + JSON 信封写回；host 半区专用（browser 不得 import 本文件）。
 *
 * @module dsh-plugin-shared/host/routes/http
 */
import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'

// body 读取与信封写回 adapt 自 dsh-web（Apache-2.0），按需裁剪。
/** 默认 body 上限 64 KiB（会话 id + 目录路径绰绰有余）。 */
export const JSON_BODY_MAX_BYTES = 64 * 1024

/** JSON 响应默认头。 */
export const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'referrer-policy': 'no-referrer',
} as const

/** 宽松有界 JSON body 读取：空 body / 非法 JSON / 超限 → null；objectOnly 时非 JSON 对象也 → null；超限会 destroy 请求（调用方读完后不得再读该请求）。 */
export async function readJsonBody(
  req: IncomingMessage,
  opts: { maxBytes?: number; objectOnly?: boolean } = {},
): Promise<unknown | null> {
  const maxBytes = opts.maxBytes ?? JSON_BODY_MAX_BYTES
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    const buffer = chunk as Buffer
    if (buffer.length + chunks.reduce((n, c) => n + c.length, 0) > maxBytes) {
      req.destroy()
      return null
    }
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text === '') return null
  try {
    const parsed: unknown = JSON.parse(text)
    if (opts.objectOnly && (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))) return null
    return parsed
  } catch {
    return null
  }
}

/** 写出一个 JSON 响应（默认头 + 调用方可覆盖）。 */
export function writeJson(res: ServerResponse, status: number, body: unknown, headers: OutgoingHttpHeaders = {}): void {
  res.writeHead(status, { ...JSON_HEADERS, ...headers })
  res.end(JSON.stringify(body))
}

/** 非 JSON 响应的最小写入面：`writeEmpty` / `writeBytes` 只用 `writeHead` 与 `end` 两个方法。 */
export interface ResponseSink {
  writeHead(status: number, headers?: OutgoingHttpHeaders): unknown
  end(chunk?: Buffer): unknown
}

/** 写出一个空体响应：状态码 + 调用方给的头，**不注入** {@link JSON_HEADERS}。 */
export function writeEmpty(res: ResponseSink, status: number, headers: OutgoingHttpHeaders = {}): void {
  res.writeHead(status, headers)
  res.end()
}

/** 写出一个字节体响应：头由调用方给全，体为原始字节（音频 / 图像等非 JSON 载荷）。 */
export function writeBytes(res: ResponseSink, status: number, body: Buffer, headers: OutgoingHttpHeaders = {}): void {
  res.writeHead(status, headers)
  res.end(body)
}
