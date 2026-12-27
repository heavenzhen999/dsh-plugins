/**
 * client 通道契约：三条既有路由的路径 / 方法 / 请求体与返回；测试路由的 `400 draft-invalid` 落成可显示错误（`CardApiError` 带字典键，不含原始 URL 与状态码），其他非 2xx 与网络失败仍是带 URL 与状态码的普通 `Error`；映射只落在测试路由。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/card-api
 */
import { describe, expect, it, vi } from 'vitest'
import { CardApiError, createCardApi } from '../../../../src/client/components/settings/card-api.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../../src/shared/routes.ts'
import type { DetectOutcome, ProbeOutcome, StatusView } from '../../../../src/shared/server.ts'

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response
}

function apiAnswering(status: number, body: unknown = { ok: false }): ReturnType<typeof createCardApi> {
  return createCardApi({ fetchImpl: vi.fn(() => Promise.resolve(makeResponse(body, status))) })
}

async function rejectionOf(pending: Promise<unknown>): Promise<unknown> {
  try {
    await pending
  } catch (error) {
    return error
  }
  throw new Error('期望这次请求被拒绝，但它成功了')
}

describe('请求契约 · status / detect / test', () => {
  it('getStatus 发 GET 到状态路由并返回读数', async () => {
    const status: StatusView = {
      enabled: true,
      hasConfig: true,
      state: { kind: 'connected', toolCount: 2 },
    }
    const fetchImpl = vi.fn(() => Promise.resolve(makeResponse(status)))
    const api = createCardApi({ fetchImpl })

    await expect(api.getStatus()).resolves.toEqual(status)
    const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(call[0]).toBe(OPEN_DESIGN_MCP_ROUTES.status)
    expect(call[1].method).toBeUndefined()
  })

  it('postDetect 发 POST 到 detect 路由，无水无体，返回 DetectOutcome', async () => {
    const outcome: DetectOutcome = {
      ok: true,
      server: { name: 'open-design', command: '/latest/Open Design', args: ['/latest/cli.mjs', 'mcp'], env: {} },
      endpoint: '/tmp/latest.sock',
      notes: [],
    }
    const fetchImpl = vi.fn(() => Promise.resolve(makeResponse(outcome)))
    const api = createCardApi({ fetchImpl })

    await expect(api.postDetect()).resolves.toEqual(outcome)
    const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(call[0]).toBe(OPEN_DESIGN_MCP_ROUTES.detect)
    expect(call[1].method).toBe('POST')
    expect(call[1].body).toBeUndefined()
  })

  it('postTest 用调用方给的最新配置格式化体作请求体，POST 到 test 路由并返回 ProbeOutcome', async () => {
    const outcome: ProbeOutcome = {
      ok: true,
      toolCount: 1,
      toolNames: ['od_read'],
      endpoint: '/tmp/od.sock',
      durationMs: 10,
    }
    const fetchImpl = vi.fn(() => Promise.resolve(makeResponse(outcome)))
    const api = createCardApi({ fetchImpl })
    const body = '{\n  "servers": { "open-design": { "command": "/latest" } }\n}'

    await expect(api.postTest(body)).resolves.toEqual(outcome)
    const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(call[0]).toBe(OPEN_DESIGN_MCP_ROUTES.test)
    expect(call[1].method).toBe('POST')
    expect(call[1].body).toBe(body)
    expect(call[1].headers).toMatchObject({ accept: 'application/json', 'content-type': 'application/json' })
  })

  it('postTest 无请求体时保持空体（既有契约）', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(makeResponse({ ok: true })))
    const api = createCardApi({ fetchImpl })

    await api.postTest()
    await api.postTest('')

    for (const call of fetchImpl.mock.calls as unknown as [string, RequestInit][]) {
      expect(call[1].body).toBeUndefined()
      expect(call[1].headers).not.toMatchObject({ 'content-type': 'application/json' })
    }
  })
})

describe('POST /test 的 400 draft-invalid', () => {
  it('400 落成 CardApiError：携带字典键，报文里没有原始 URL 与状态码', async () => {
    const error = await rejectionOf(apiAnswering(400).postTest('{"servers":'))

    expect(error).toBeInstanceOf(CardApiError)
    expect((error as CardApiError).key).toBe(KEY.testDraftInvalid)
    expect((error as Error).message).not.toContain('HTTP 400')
    expect((error as Error).message).not.toContain(OPEN_DESIGN_MCP_ROUTES.test)
  })

  it('413 仍按普通 Error 报原文（围栏口径不变：带 URL 与状态码）', async () => {
    const error = await rejectionOf(apiAnswering(413).postTest('{}'))

    expect(error).not.toBeInstanceOf(CardApiError)
    expect((error as Error).message).toContain(OPEN_DESIGN_MCP_ROUTES.test)
    expect((error as Error).message).toContain('HTTP 413')
  })

  it('500 仍按普通 Error 报原文（服务端异常口径不变）', async () => {
    const error = await rejectionOf(apiAnswering(500).postTest('{}'))

    expect(error).not.toBeInstanceOf(CardApiError)
    expect((error as Error).message).toContain('HTTP 500')
  })

  it('映射只在测试路由：读取最新安装信息路由上的 400 不取 draft-invalid 键', async () => {
    const error = await rejectionOf(apiAnswering(400).postDetect())

    expect(error).not.toBeInstanceOf(CardApiError)
    expect((error as Error).message).toContain(OPEN_DESIGN_MCP_ROUTES.detect)
    expect((error as Error).message).toContain('HTTP 400')
  })
})
