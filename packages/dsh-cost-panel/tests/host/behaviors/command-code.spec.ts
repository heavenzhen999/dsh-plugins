/**
 * Command Code `/credits` 适配器：两窗取数、主维度回填与失败分档，fetch 一律 `vi.stubGlobal` 注入。
 *
 * @module dsh-cost-panel/tests/host/behaviors/command-code
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AdapterContext, AdapterScheme } from '../../../src/host/behaviors/adapter.ts'
import { fetchCommandCodeBalance } from '../../../src/host/behaviors/command-code.ts'
import type { WindowDimension } from '../../../src/shared/types/index.ts'

const TEST_KEY = 'cc-test-key-DO-NOT-LEAK'
const MOCK_BASE = 'https://mock.test'
const NOW = 1_700_000_000_000
const RESET_ISO = '2026-12-01T00:00:00.000Z'
const RESET_AT = Date.parse(RESET_ISO)

const SPEC: AdapterScheme = {
  scheme: 'command-code',
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => (body instanceof Error ? Promise.reject(body) : Promise.resolve(body)),
  } as unknown as Response
}

type FetchHandler = (url: string, init?: RequestInit) => Promise<Response> | Response

function stubFetch(handler: FetchHandler): Array<{ url: string; init?: RequestInit }> {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const mock = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(init === undefined ? { url } : { url, init })
    return Promise.resolve(handler(url, init))
  }
  vi.stubGlobal('fetch', vi.fn(mock))
  return calls
}

function makeCtx(overrides: Partial<AdapterContext> = {}): AdapterContext {
  return {
    channelId: SPEC.scheme,
    spec: SPEC,
    apiKey: TEST_KEY,
    baseUrl: MOCK_BASE,
    timeoutMs: 5_000,
    fetchImpl: fetch,
    now: () => NOW,
    ...overrides,
  }
}

/** 单窗载荷：`cap`/`used` 是上游原始值，故意允许传非法类型。 */
function windowOf(cap: unknown, used: unknown, resetAt?: unknown): Record<string, unknown> {
  const window: Record<string, unknown> = { cap, used }
  if (resetAt !== undefined) window.resetAt = resetAt
  return window
}

function windowKeys(view: { percentByWindow?: Partial<Record<WindowDimension, unknown>> }): string[] {
  return Object.keys(view.percentByWindow ?? {}).sort()
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('command-code 适配器 · 响应形状', () => {
  it('裸响应：windowLimits 两窗按「已用 ÷ 上限 × 100」自算，主维度缺省 rolling', async () => {
    const calls = stubFetch(() =>
      makeResponse({
        credits: 1234,
        windowLimits: {
          fiveHour: windowOf(200, 50, RESET_ISO),
          weekly: windowOf(400, 100, RESET_ISO),
        },
      }),
    )

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'command-code',
      currency: null,
      status: 'ok',
      fetchedAt: NOW,
      percentUsed: 25,
      resetsAt: RESET_AT,
    })
    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 25, resetsAt: RESET_AT },
      weekly: { percentUsed: 25, resetsAt: RESET_AT },
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(`${MOCK_BASE}/credits`)
  })

  it('data 信封：从内层读 windowLimits，而不是判为无数据', async () => {
    stubFetch(() =>
      makeResponse({
        data: {
          credits: 500,
          windowLimits: {
            fiveHour: windowOf(50, 10),
            weekly: windowOf(200, 20),
          },
        },
      }),
    )

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(view.percentUsed).toBe(20)
    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 20 },
      weekly: { percentUsed: 10 },
    })
  })

  it('月度 credits 档：只读剩余金额，不进百分比与阈值', async () => {
    stubFetch(() =>
      makeResponse({
        credits: { belowThreshold: false, creditThreshold: 0, monthlyCredits: 41.7510387952 },
        windowLimits: { fiveHour: windowOf(14, 1.0580319036), weekly: windowOf(35, 1.596284571) },
      }),
    )

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(view.monthlyRemaining).toBe(41.7510387952)
    expect(Object.keys(view.percentByWindow ?? {}).sort()).toEqual(['rolling', 'weekly'])
  })

  it('单次取数 + Bearer 鉴权 + Accept: application/json', async () => {
    const calls = stubFetch(() => makeResponse({ windowLimits: { fiveHour: windowOf(100, 1) } }))

    await fetchCommandCodeBalance(makeCtx())

    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(`${MOCK_BASE}/credits`)
    const headers = calls[0]?.init?.headers as Record<string, string> | undefined
    expect(headers?.authorization).toBe(`Bearer ${TEST_KEY}`)
    expect(headers?.accept).toBe('application/json')
  })
})

describe('command-code 适配器 · 逐窗解析', () => {
  it('只有 weekly：只下发 weekly；主维度 rolling 缺失时 percentUsed/resetsAt 省略但 status=ok', async () => {
    stubFetch(() => makeResponse({ windowLimits: { weekly: windowOf(100, 42.5, RESET_ISO) } }))

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(windowKeys(view)).toEqual(['weekly'])
    expect(view.percentByWindow?.weekly).toEqual({ percentUsed: 42.5, resetsAt: RESET_AT })
    expect(view.percentUsed).toBeUndefined()
    expect(view.resetsAt).toBeUndefined()
  })

  it('cap<=0 或 used 非有限 → 只省略该窗，另一窗照常下发', async () => {
    stubFetch(() => makeResponse({ windowLimits: { fiveHour: windowOf(0, 10), weekly: windowOf(80, 20) } }))
    const zeroCap = await fetchCommandCodeBalance(makeCtx())
    expect(windowKeys(zeroCap)).toEqual(['weekly'])
    expect(zeroCap.percentByWindow?.weekly?.percentUsed).toBe(25)

    stubFetch(() => makeResponse({ windowLimits: { fiveHour: windowOf(-5, 10), weekly: windowOf(80, 20) } }))
    expect(windowKeys(await fetchCommandCodeBalance(makeCtx()))).toEqual(['weekly'])

    stubFetch(() => makeResponse({ windowLimits: { fiveHour: windowOf(100, 'n/a'), weekly: windowOf(80, 20) } }))
    const badUsed = await fetchCommandCodeBalance(makeCtx())
    expect(windowKeys(badUsed)).toEqual(['weekly'])
    expect(badUsed.percentUsed).toBeUndefined()

    stubFetch(() =>
      makeResponse({ windowLimits: { fiveHour: windowOf(Number.POSITIVE_INFINITY, 1), weekly: windowOf(80, 20) } }),
    )
    expect(windowKeys(await fetchCommandCodeBalance(makeCtx()))).toEqual(['weekly'])
  })

  it('resetAt 不可解析 → 只省略 resetsAt，该窗仍有效', async () => {
    stubFetch(() =>
      makeResponse({
        windowLimits: { fiveHour: windowOf(100, 10, 'not-a-date'), weekly: windowOf(100, 10, RESET_ISO) },
      }),
    )

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(view.percentByWindow?.rolling).toEqual({ percentUsed: 10 })
    expect(view.percentByWindow?.weekly).toEqual({ percentUsed: 10, resetsAt: RESET_AT })
    expect(view.percentUsed).toBe(10)
    expect(view.resetsAt).toBeUndefined()
  })

  it('月窗恒不写；币种恒 null；不写金额字段；used>cap 截断到 100、负 used 截断到 0', async () => {
    stubFetch(() =>
      makeResponse({
        credits: 999,
        windowLimits: {
          fiveHour: windowOf(100, 250),
          weekly: windowOf(100, -30),
          monthly: windowOf(100, 12),
        },
      }),
    )

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(view.currency).toBeNull()
    expect(windowKeys(view)).toEqual(['rolling', 'weekly'])
    expect(view.percentByWindow?.rolling?.percentUsed).toBe(100)
    expect(view.percentByWindow?.weekly?.percentUsed).toBe(0)
    expect(view.percentUsed).toBe(100)
    expect(view.total).toBeUndefined()
    expect(view.used).toBeUndefined()
    expect(view.remaining).toBeUndefined()
  })

  it('主维度经 ctx.dimension 收编：weekly → percentUsed 取 weekly', async () => {
    stubFetch(() =>
      makeResponse({ windowLimits: { fiveHour: windowOf(100, 10), weekly: windowOf(100, 80, RESET_ISO) } }),
    )

    const view = await fetchCommandCodeBalance(makeCtx({ dimension: 'weekly' }))

    expect(view.percentUsed).toBe(80)
    expect(view.resetsAt).toBe(RESET_AT)
  })
})

describe('command-code 适配器 · 全窗无效降级', () => {
  it('响应无 windowLimits → error(no-usage-windows)、fetchedAt 0、无 percentByWindow', async () => {
    stubFetch(() => makeResponse({ credits: 100 }))

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'command-code',
      currency: null,
      status: 'error',
      reason: 'no-usage-windows',
      fetchedAt: 0,
    })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('两窗都不可解析 → 同上；windowLimits 非对象也同上', async () => {
    stubFetch(() => makeResponse({ windowLimits: { fiveHour: windowOf(0, 1), weekly: windowOf(100, null) } }))
    expect(await fetchCommandCodeBalance(makeCtx())).toMatchObject({
      status: 'error',
      reason: 'no-usage-windows',
      fetchedAt: 0,
    })

    stubFetch(() => makeResponse({ windowLimits: 'nope' }))
    expect((await fetchCommandCodeBalance(makeCtx())).reason).toBe('no-usage-windows')
  })
})

describe('command-code 适配器 · 失败状态', () => {
  it('401 → unauthorized（不泄漏 key）', async () => {
    stubFetch(() => makeResponse({ error: 'invalid api key' }, 401))

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'command-code',
      currency: null,
      status: 'unauthorized',
      reason: 'unauthorized',
      fetchedAt: 0,
    })
    expect(JSON.stringify(view)).not.toContain(TEST_KEY)
  })

  it('403 → unauthorized', async () => {
    stubFetch(() => makeResponse({}, 403))
    expect((await fetchCommandCodeBalance(makeCtx())).status).toBe('unauthorized')
  })

  it('500 → error(http-500)，可重试（fetchedAt 0）', async () => {
    stubFetch(() => makeResponse({}, 500))

    const view = await fetchCommandCodeBalance(makeCtx())

    expect(view).toMatchObject({ status: 'error', reason: 'http-500', fetchedAt: 0 })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('响应体非 JSON → error(invalid-json)', async () => {
    stubFetch(() => makeResponse(new Error('unexpected token < in JSON')))

    expect(await fetchCommandCodeBalance(makeCtx())).toMatchObject({
      status: 'error',
      reason: 'invalid-json',
    })
  })

  it('网络失败 → error(network-error)，且永不抛错', async () => {
    stubFetch(() => Promise.reject(new TypeError('fetch failed')))

    await expect(fetchCommandCodeBalance(makeCtx())).resolves.toMatchObject({
      status: 'error',
      reason: 'network-error',
      fetchedAt: 0,
    })
  })
})
