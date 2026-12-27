import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it, vi } from 'vitest'
import {
  JSON_BODY_MAX_BYTES,
  JSON_HEADERS,
  readJsonBody,
  writeBytes,
  writeEmpty,
  writeJson,
} from '../../../src/index.ts'

/** 请求结构替身：async-iterable body + destroy 记录。 */
function makeRequest(body: string | readonly string[], destroy = vi.fn()): IncomingMessage {
  const parts = typeof body === 'string' ? [body] : body
  return {
    destroy,
    async *[Symbol.asyncIterator]() {
      for (const part of parts) {
        if (part !== '') yield Buffer.from(part)
      }
    },
  } as unknown as IncomingMessage
}

describe('readJsonBody', () => {
  it('空 body → null', async () => {
    await expect(readJsonBody(makeRequest(''))).resolves.toBeNull()
  })

  it('非法 JSON → null', async () => {
    await expect(readJsonBody(makeRequest('{oops'))).resolves.toBeNull()
  })

  it('合法 JSON → 解析值', async () => {
    await expect(readJsonBody(makeRequest('{"a":1}'))).resolves.toEqual({ a: 1 })
    await expect(readJsonBody(makeRequest(['{"a"', ':1}']))).resolves.toEqual({ a: 1 })
  })

  it('objectOnly：非对象 → null，对象 → 通过', async () => {
    await expect(readJsonBody(makeRequest('[1,2]'), { objectOnly: true })).resolves.toBeNull()
    await expect(readJsonBody(makeRequest('1'), { objectOnly: true })).resolves.toBeNull()
    await expect(readJsonBody(makeRequest('{"a":1}'), { objectOnly: true })).resolves.toEqual({ a: 1 })
  })

  it('超限 → destroy 请求并返回 null', async () => {
    const destroy = vi.fn()
    await expect(readJsonBody(makeRequest('aaaaaaaaaa', destroy), { maxBytes: 4 })).resolves.toBeNull()
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('多块累计超限同样 destroy；恰好不超限的多块照常解析', async () => {
    const destroy = vi.fn()
    await expect(readJsonBody(makeRequest(['aaa', 'bbb'], destroy), { maxBytes: 4 })).resolves.toBeNull()
    expect(destroy).toHaveBeenCalledTimes(1)
    await expect(readJsonBody(makeRequest(['{"a"', ':1}'], destroy), { maxBytes: 8 })).resolves.toEqual({ a: 1 })
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('常量：默认上限 64 KiB + 默认头', () => {
    expect(JSON_BODY_MAX_BYTES).toBe(64 * 1024)
    expect(JSON_HEADERS).toEqual({
      'content-type': 'application/json; charset=utf-8',
      'referrer-policy': 'no-referrer',
    })
  })
})

describe('writeJson', () => {
  it('状态码 + 默认头 + body', () => {
    const writeHead = vi.fn()
    const end = vi.fn()
    writeJson({ writeHead, end } as unknown as ServerResponse, 201, { ok: true })
    expect(writeHead).toHaveBeenCalledWith(201, { ...JSON_HEADERS })
    expect(end).toHaveBeenCalledWith('{"ok":true}')
  })

  it('调用方头覆盖/追加', () => {
    const writeHead = vi.fn()
    const end = vi.fn()
    writeJson({ writeHead, end } as unknown as ServerResponse, 500, null, {
      'content-type': 'text/plain',
      'x-extra': '1',
    })
    expect(writeHead).toHaveBeenCalledWith(500, {
      'content-type': 'text/plain',
      'referrer-policy': 'no-referrer',
      'x-extra': '1',
    })
    expect(end).toHaveBeenCalledWith('null')
  })
})

describe('writeEmpty', () => {
  it('状态码 + 调用方头原样落地，不注入 JSON 默认头', () => {
    const writeHead = vi.fn()
    const end = vi.fn()
    writeEmpty({ writeHead, end }, 405, { allow: 'GET' })
    expect(writeHead).toHaveBeenCalledWith(405, { allow: 'GET' })
    expect(end).toHaveBeenCalledWith()
  })
})

describe('writeBytes', () => {
  it('状态码 + 原始字节 + 调用方头（content-type / content-length 原样）', () => {
    const writeHead = vi.fn()
    const end = vi.fn()
    const body = Buffer.from([1, 2, 3])
    writeBytes({ writeHead, end }, 200, body, { 'content-type': 'image/png', 'content-length': 3 })
    expect(writeHead).toHaveBeenCalledWith(200, { 'content-type': 'image/png', 'content-length': 3 })
    expect(end).toHaveBeenCalledWith(body)
  })
})
