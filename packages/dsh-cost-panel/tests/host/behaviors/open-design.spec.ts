/**
 * Open Design 两跳适配器：`workspaces/current` → `funding-check`、按 `durationSeconds` 认窗、失败分档，fetch 一律 `vi.stubGlobal` 注入。
 *
 * @module dsh-cost-panel/tests/host/behaviors/open-design
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AdapterContext, AdapterScheme } from '../../../src/host/behaviors/adapter.ts'
import { fetchOpenDesignBalance } from '../../../src/host/behaviors/open-design.ts'
import type { WindowDimension } from '../../../src/shared/types/index.ts'

const TEST_KEY = 'od-test-key-DO-NOT-LEAK'
const MOCK_BASE = 'https://mock.test'
const NOW = 1_700_000_000_000
const WS_ID = 'ws_current_001'
const RESET_ISO = '2026-12-01T00:00:00.000Z'
const RESET_AT = Date.parse(RESET_ISO)

/** 5 小时窗与周窗的上游时长（秒）——窗口身份的唯二真源。 */
const FIVE_HOUR_SECONDS = 18_000
const WEEKLY_SECONDS = 604_800

const SPEC: AdapterScheme = {
  scheme: 'open-design',
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => (body instanceof Error ? Promise.reject(body) : Promise.resolve(body)),
  } as unknown as Response
}

interface Call {
  url: string
  init?: RequestInit
}

type FetchHandler = (url: string, init?: RequestInit) => Promise<Response> | Response

function stubFetch(handler: FetchHandler): Call[] {
  const calls: Call[] = []
  const mock = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(init === undefined ? { url } : { url, init })
    return Promise.resolve(handler(url, init))
  }
  vi.stubGlobal('fetch', vi.fn(mock))
  return calls
}

function stubApi(current: unknown, funding: unknown = current): Call[] {
  return stubFetch((url) => (url.endsWith('/workspaces/current') ? makeResponse(current) : makeResponse(funding)))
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

/** 上游窗口对象；额度故意允许传任意类型（上游是十进制字符串）。 */
function windowOf(
  durationSeconds: unknown,
  limitCredits: unknown,
  usedCredits: unknown,
  resetsAt?: unknown,
): Record<string, unknown> {
  const window: Record<string, unknown> = { durationSeconds, limitCredits, usedCredits }
  if (resetsAt !== undefined) window.resetsAt = resetsAt
  return window
}

function fundingOf(windows: unknown, workspaceId: unknown = WS_ID): Record<string, unknown> {
  return {
    workspaceId,
    balanceUsd: 99.99,
    currency: 'USD',
    codingPlan: { planId: 'pro', windows },
  }
}

function windowKeys(view: { percentByWindow?: Partial<Record<WindowDimension, unknown>> }): string[] {
  return Object.keys(view.percentByWindow ?? {}).sort()
}

function expectPercentOnly(view: Record<string, unknown>): void {
  expect(view.currency).toBeNull()
  expect(view.percentByWindow).not.toHaveProperty('monthly')
  for (const field of ['total', 'used', 'remaining', 'totalAmount', 'usedAmount']) {
    expect(view).not.toHaveProperty(field)
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('open-design 适配器 · 两跳取数', () => {
  it('先识别工作区再取窗口，两跳同一把控制密钥', async () => {
    const calls = stubApi(
      { workspaceId: WS_ID, planId: 'pro' },
      fundingOf([windowOf(WEEKLY_SECONDS, '1000', '250', RESET_ISO)]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(calls.map((call) => call.url)).toEqual([
      `${MOCK_BASE}/api/v1/workspaces/current`,
      `${MOCK_BASE}/api/v1/workspaces/${WS_ID}/billing/funding-check`,
    ])
    for (const call of calls) {
      const headers = (call.init?.headers ?? {}) as Record<string, string>
      expect(headers.authorization).toBe(`Bearer ${TEST_KEY}`)
      expect(headers.accept).toBe('application/json')
    }
  })

  it('第二跳失败时整家降级，不保留第一跳的部分结果', async () => {
    const calls = stubFetch((url) =>
      url.endsWith('/workspaces/current') ? makeResponse({ workspaceId: WS_ID }) : makeResponse({ error: 'boom' }, 500),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(calls).toHaveLength(2)
    expect(view).toMatchObject({ providerId: 'open-design', status: 'error', reason: 'http-500', fetchedAt: 0 })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('第一跳 401 → unauthorized（不发起第二跳）', async () => {
    const calls = stubFetch(() => makeResponse({ error: 'nope' }, 401))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(calls).toHaveLength(1)
    expect(view).toMatchObject({ status: 'unauthorized', reason: 'unauthorized', fetchedAt: 0 })
  })
})

describe('open-design 适配器 · 窗口识别', () => {
  it('倒序数组仍按时长映射出 rolling 与 weekly 两窗', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([
        windowOf(WEEKLY_SECONDS, '2000', '500', RESET_ISO),
        windowOf(FIVE_HOUR_SECONDS, '100', '25', RESET_ISO),
      ]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'open-design',
      status: 'ok',
      fetchedAt: NOW,
      percentUsed: 25,
      resetsAt: RESET_AT,
    })
    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 25, resetsAt: RESET_AT },
      weekly: { percentUsed: 25, resetsAt: RESET_AT },
    })
    expectPercentOnly(view as unknown as Record<string, unknown>)
  })

  it('只有周窗时只出 weekly 键，不伪造 5 小时窗', async () => {
    stubApi({ workspaceId: WS_ID }, fundingOf([windowOf(WEEKLY_SECONDS, '1000', '400', RESET_ISO)]))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(windowKeys(view)).toEqual(['weekly'])
    expect(view.percentByWindow).toEqual({ weekly: { percentUsed: 40, resetsAt: RESET_AT } })
    expect(view.percentUsed).toBeUndefined()
    expect(view.resetsAt).toBeUndefined()
    expectPercentOnly(view as unknown as Record<string, unknown>)
  })

  it('主维度取 ctx.dimension：weekly 时回填周窗数值', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '100', '10'), windowOf(WEEKLY_SECONDS, '1000', '900', RESET_ISO)]),
    )

    const view = await fetchOpenDesignBalance(makeCtx({ dimension: 'weekly' }))

    expect(view.percentUsed).toBe(90)
    expect(view.resetsAt).toBe(RESET_AT)
  })

  it('未知时长忽略，不影响已知窗口', async () => {
    stubApi({ workspaceId: WS_ID }, fundingOf([windowOf(3600, '100', '50'), windowOf(WEEKLY_SECONDS, '1000', '100')]))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(windowKeys(view)).toEqual(['weekly'])
    expect(view.percentByWindow).toEqual({ weekly: { percentUsed: 10 } })
  })

  it('同一时长重复出现 → duplicate-window-duration，而不是任取其一', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([
        windowOf(FIVE_HOUR_SECONDS, '100', '10'),
        windowOf(FIVE_HOUR_SECONDS, '100', '20'),
        windowOf(WEEKLY_SECONDS, '1000', '300'),
      ]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'open-design',
      status: 'error',
      reason: 'duplicate-window-duration',
      fetchedAt: 0,
    })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('重复的未知时长不算重复（未知一律忽略）', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(3600, '100', '10'), windowOf(3600, '100', '20'), windowOf(WEEKLY_SECONDS, '1000', '100')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(windowKeys(view)).toEqual(['weekly'])
  })
})

describe('open-design 适配器 · 额度解析', () => {
  it('上限为 0 → 省略该窗，另一窗仍在', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '0', '10'), windowOf(WEEKLY_SECONDS, '1000', '250')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(windowKeys(view)).toEqual(['weekly'])
    expect(view.percentByWindow).toEqual({ weekly: { percentUsed: 25 } })
  })

  it('上限为负 → 同样省略该窗', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '-100', '10'), windowOf(WEEKLY_SECONDS, '1000', '250')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(windowKeys(view)).toEqual(['weekly'])
  })

  it('已用额度不可按十进制整数解析 → 该窗省略', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '100', 'abc'), windowOf(WEEKLY_SECONDS, '1000', '250')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.status).toBe('ok')
    expect(windowKeys(view)).toEqual(['weekly'])
  })

  it.each([
    ['小数', '1.5'],
    ['科学计数', '1e3'],
    ['前后空格', ' 10'],
    ['空串', ''],
    ['基数前缀', '0x10'],
    ['超安全整数', '9007199254740993'],
    ['非字符串', null],
  ])('已用额度为%s → 该窗省略', async (_label, used) => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '100', used), windowOf(WEEKLY_SECONDS, '1000', '250')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(windowKeys(view)).toEqual(['weekly'])
  })

  it('百分比钳到 [0,100]：used>limit 取 100、used=0 取 0', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '100', '300'), windowOf(WEEKLY_SECONDS, '1000', '0')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 100 },
      weekly: { percentUsed: 0 },
    })
    expect(view.percentUsed).toBe(100)
  })

  it('resetsAt 不可解析只省略该字段，不影响该窗', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([
        windowOf(FIVE_HOUR_SECONDS, '100', '25', 'not-a-date'),
        windowOf(WEEKLY_SECONDS, '1000', '250', RESET_ISO),
      ]),
    )

    const view = await fetchOpenDesignBalance(makeCtx({ dimension: 'weekly' }))

    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 25 },
      weekly: { percentUsed: 25, resetsAt: RESET_AT },
    })
    expect(view.resetsAt).toBe(RESET_AT)
  })
})

describe('open-design 适配器 · 工作区校验', () => {
  it('两跳 workspaceId 不等 → workspace-mismatch 且不展示任何窗口', async () => {
    stubApi({ workspaceId: WS_ID }, fundingOf([windowOf(WEEKLY_SECONDS, '1000', '250')], 'ws_other_999'))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({
      providerId: 'open-design',
      status: 'error',
      reason: 'workspace-mismatch',
      fetchedAt: 0,
    })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('第二跳缺 workspaceId → 同样判失败且不展示窗口', async () => {
    stubApi({ workspaceId: WS_ID }, fundingOf([windowOf(WEEKLY_SECONDS, '1000', '250')], null))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({ status: 'error', reason: 'workspace-mismatch' })
    expect(view.percentByWindow).toBeUndefined()
  })

  it.each([
    ['缺键', {}],
    ['空串', { workspaceId: '' }],
    ['纯空白', { workspaceId: '   ' }],
    ['非字符串', { workspaceId: 42 }],
    ['null', { workspaceId: null }],
  ])('第一跳 %s → workspace-id-missing，且不发起第二跳', async (_label, current) => {
    const calls = stubApi(current, fundingOf([windowOf(WEEKLY_SECONDS, '1000', '250')]))

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(calls).toHaveLength(1)
    expect(view).toMatchObject({
      providerId: 'open-design',
      status: 'error',
      reason: 'workspace-id-missing',
      fetchedAt: 0,
    })
  })
})

describe('open-design 适配器 · 降级', () => {
  it.each([
    ['codingPlan 缺失', { workspaceId: WS_ID }],
    ['windows 非数组', { workspaceId: WS_ID, codingPlan: { windows: {} } }],
    ['windows 空数组', { workspaceId: WS_ID, codingPlan: { windows: [] } }],
    ['codingPlan 非对象', { workspaceId: WS_ID, codingPlan: 'nope' }],
  ])('%s → error(no-usage-windows)', async (_label, funding) => {
    stubApi({ workspaceId: WS_ID }, funding)

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({ status: 'error', reason: 'no-usage-windows', fetchedAt: 0 })
    expect(view.percentByWindow).toBeUndefined()
  })

  it('两窗都无效 → no-usage-windows，而不是补 0%', async () => {
    stubApi(
      { workspaceId: WS_ID },
      fundingOf([windowOf(FIVE_HOUR_SECONDS, '0', '10'), windowOf(WEEKLY_SECONDS, '1000', 'abc')]),
    )

    const view = await fetchOpenDesignBalance(makeCtx())

    expect(view).toMatchObject({ status: 'error', reason: 'no-usage-windows', fetchedAt: 0 })
    expect(view.percentByWindow).toBeUndefined()
  })
})

describe('open-design 适配器 · 端点来源', () => {
  it('两跳都只用绑定端点（不读档案、不回落内建地址）', async () => {
    const calls = stubFetch(() => makeResponse({ workspaceId: WS_ID }))

    await fetchOpenDesignBalance(makeCtx())

    expect(calls[0]?.url).toBe(`${MOCK_BASE}/api/v1/workspaces/current`)
    expect(calls[1]?.url).toBe(`${MOCK_BASE}/api/v1/workspaces/${WS_ID}/billing/funding-check`)
  })
})
