/**
 * 余额后端 registry / 适配器：五套方案的取数口径、失败分档与并行抓取，fetch 一律 `vi.stubGlobal` 注入。
 *
 * @module dsh-cost-panel/tests/host/behaviors/balance
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { balanceCachePath } from '../../../src/host/behaviors/balance-cache.ts'
import {
  type BalanceView,
  type PanelProviderId,
  type ReadingSchemeId,
  type WindowDimension,
} from '../../../src/shared/types/index.ts'
import { PANEL_PROVIDERS, PROVIDER_KINDS } from '../../../src/shared/constants.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { createScheduler } from '../../../src/host/behaviors/balance-scheduler.ts'
import type { CredentialResolution } from '../../../src/host/behaviors/credentials.ts'
import type { HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import {
  balance,
  createCredentialKeyResolver,
  fetchBalance,
  listChannels,
  type ChannelBinding,
  type FetchBalanceOptions,
  type ReadingScheme,
  type KeyResolver,
} from '../../../src/host/behaviors/registry.ts'

const TEST_KEY = 'sk-test-key-DO-NOT-LEAK'
const MOCK_BASE = 'https://mock.test'

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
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

function bindingFor(
  scheme: ReadingSchemeId,
  channelId: string = scheme,
  baseUrl: string | null = MOCK_BASE,
): ChannelBinding {
  return { channelId, scheme, baseUrl }
}

const withKey: KeyResolver = () => TEST_KEY
const noKey: KeyResolver = () => undefined

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('balance registry', () => {
  it('listChannels 顺序 = PANEL_PROVIDERS 成员顺序，且共五家', () => {
    const ids = listChannels().map((channel) => channel.scheme)
    expect(ids).toEqual(['deepseek', 'opencode-go', 'openrouter', 'command-code', 'open-design'])
    expect(ids).toEqual([...PANEL_PROVIDERS])
    expect(ids).toHaveLength(5)
    expect([...balance.providerIds]).toEqual(ids)
  })

  it('方案键集与共享类别常量 PROVIDER_KINDS 的键集一致', () => {
    expect(listChannels().map((scheme) => scheme.scheme)).toEqual(Object.keys(PROVIDER_KINDS))
    expect(PROVIDER_KINDS['command-code']).toBe('percent')
    expect(PROVIDER_KINDS['open-design']).toBe('percent')
  })

  it('listChannels 返回拷贝，改动返回值不污染 registry', () => {
    const first = listChannels()[0] as ReadingScheme
    first.scheme = 'openrouter'
    expect(listChannels()[0]?.scheme).toBe('deepseek')
  })
})

describe('方案表与通道绑定分离', () => {
  it('方案表只描述「打哪个相对路径、怎么解析」：每项只有 scheme，不带端点与凭据名', () => {
    const schemes = listChannels()
    expect(schemes.map((entry) => entry.scheme)).toEqual([...PANEL_PROVIDERS])
    for (const entry of schemes) expect(Object.keys(entry)).toEqual(['scheme'])
  })

  it('同一方案绑定两条通道 → 两次独立请求，端点各为各自通道', async () => {
    const calls = stubFetch(() =>
      makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '3' }] }),
    )
    const [left, right] = await Promise.all([
      fetchBalance({ channelId: 'chan-left', scheme: 'deepseek', baseUrl: 'https://left.test' }, withKey),
      fetchBalance({ channelId: 'chan-right', scheme: 'deepseek', baseUrl: 'https://right.test' }, withKey),
    ])
    expect(calls.map((call) => call.url).sort()).toEqual([
      'https://left.test/user/balance',
      'https://right.test/user/balance',
    ])
    expect([left.providerId, right.providerId]).toEqual(['chan-left', 'chan-right'])
    expect([left.status, right.status]).toEqual(['ok', 'ok'])
  })

  it('绑定缺端点（baseUrl=null）→ 不发请求，直接产出读取失败视图', async () => {
    const calls = stubFetch(() => {
      throw new Error('fetch must not be called')
    })
    const view = await fetchBalance({ channelId: 'chan-null', scheme: 'deepseek', baseUrl: null }, withKey)
    expect(view).toMatchObject({ providerId: 'chan-null', status: 'error', currency: null, fetchedAt: 0 })
    expect(view.reason).toBe('no-endpoint')
    expect(calls).toHaveLength(0)
  })

  it('凭据按绑定的 channelId 解析（同一方案两条通道各取各的 key）', async () => {
    const seen: string[] = []
    const resolver: KeyResolver = (binding) => {
      seen.push(binding.channelId)
      return TEST_KEY
    }
    stubFetch(() => makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '1' }] }))
    await Promise.all([
      fetchBalance({ channelId: 'chan-a', scheme: 'deepseek', baseUrl: MOCK_BASE }, resolver),
      fetchBalance({ channelId: 'chan-b', scheme: 'deepseek', baseUrl: MOCK_BASE }, resolver),
    ])
    expect(seen.sort()).toEqual(['chan-a', 'chan-b'])
  })
})

const SCHEME_OK_RESPONSES: Record<ReadingSchemeId, (url: string) => Response> = {
  deepseek: () => makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '7' }] }),
  'opencode-go': () =>
    makeResponse({ usage: { rolling: { percent: 5 }, weekly: { percent: 37.5 }, monthly: { percent: 12 } } }),
  openrouter: () => makeResponse({ data: { total_credits: 100, total_usage: 25 } }),
  'command-code': () =>
    makeResponse({ windowLimits: { fiveHour: { cap: 200, used: 50 }, weekly: { cap: 100, used: 20 } } }),
  'open-design': (url) =>
    url.endsWith('/workspaces/current')
      ? makeResponse({ workspaceId: 'ws-identity' })
      : makeResponse({
          workspaceId: 'ws-identity',
          codingPlan: {
            planId: 'pro',
            windows: [{ durationSeconds: 604_800, limitCredits: '1000', usedCredits: '250' }],
          },
        }),
}

describe('视图署名 = 绑定的通道（成功视图与失败视图）', () => {
  for (const { scheme } of listChannels()) {
    // 判别通道：与方案名不同，否则「取方案名」与「取通道」在断言上不可区分。
    const channelId = `${scheme}-2`

    it(`${scheme}：成功视图的标识是通道 ${channelId}，不是方案名`, async () => {
      stubFetch(SCHEME_OK_RESPONSES[scheme])
      const view = await fetchBalance({ channelId, scheme, baseUrl: MOCK_BASE }, withKey, {
        amrProfile: () => ({ apiUrl: MOCK_BASE, controlKey: TEST_KEY }),
      })
      expect(view.status).toBe('ok')
      expect(view.providerId).toBe(channelId)
      expect(view.providerId).not.toBe(scheme)
    })

    it(`${scheme}：失败视图的标识同样是通道 ${channelId}，不是方案名`, async () => {
      stubFetch(() => makeResponse({ error: 'boom' }, 500))
      const view = await fetchBalance({ channelId, scheme, baseUrl: MOCK_BASE }, withKey, {
        amrProfile: () => ({ apiUrl: MOCK_BASE, controlKey: TEST_KEY }),
      })
      expect(view.status).toBe('error')
      expect(view.providerId).toBe(channelId)
      expect(view.providerId).not.toBe(scheme)
    })
  }

  it('registry 自产的两类失败视图（无端点 / 无凭据）同样以通道署名', async () => {
    const calls = stubFetch(() => {
      throw new Error('fetch must not be called')
    })
    for (const scheme of ['deepseek', 'opencode-go'] as ReadingSchemeId[]) {
      const channelId = `${scheme}-2`
      const view = await fetchBalance({ channelId, scheme, baseUrl: null }, withKey)
      expect([view.status, view.providerId]).toEqual(['error', channelId])
    }
    const odEndpoint = await fetchBalance(
      { channelId: 'open-design-2', scheme: 'open-design', baseUrl: MOCK_BASE },
      withKey,
      { amrProfile: () => null },
    )
    expect([odEndpoint.status, odEndpoint.providerId]).toEqual(['error', 'open-design-2'])
    for (const scheme of ['openrouter', 'command-code'] as ReadingSchemeId[]) {
      const channelId = `${scheme}-2`
      const view = await fetchBalance({ channelId, scheme, baseUrl: null }, noKey)
      expect([view.status, view.providerId]).toEqual(['no-credentials', channelId])
    }
    const odCredentials = await fetchBalance(
      { channelId: 'open-design-3', scheme: 'open-design', baseUrl: null },
      noKey,
      { amrProfile: () => ({ apiUrl: MOCK_BASE, controlKey: TEST_KEY }) },
    )
    expect([odCredentials.status, odCredentials.providerId]).toEqual(['no-credentials', 'open-design-3'])
    expect(calls).toHaveLength(0)
  })
})

const AMR_BASE = 'https://amr-billing.test'
const AMR_PROFILE = { apiUrl: AMR_BASE, controlKey: 'amr-control-key-DO-NOT-LEAK' }

describe('计费端点先于凭据解析', () => {
  it('open-design：AMR 替身返回 null → 零请求、no-endpoint，且不解析凭据', async () => {
    const calls = stubFetch(() => {
      throw new Error('fetch must not be called')
    })
    let keyCalls = 0
    const view = await fetchBalance(
      bindingFor('open-design'),
      () => {
        keyCalls += 1
        return TEST_KEY
      },
      { amrProfile: () => null },
    )
    expect(view).toMatchObject({ status: 'error', fetchedAt: 0, currency: null })
    expect(view.reason).toBe('no-endpoint')
    expect(calls).toHaveLength(0)
    expect(keyCalls).toBe(0)
  })

  it('open-design：AMR 替身给 apiUrl 时请求打到该地址，不用通道地址', async () => {
    const calls = stubFetch(SCHEME_OK_RESPONSES['open-design'])
    const view = await fetchBalance(bindingFor('open-design'), withKey, { amrProfile: () => AMR_PROFILE })
    expect(view.status).toBe('ok')
    expect(calls.map((call) => call.url)).toEqual([
      `${AMR_BASE}/api/v1/workspaces/current`,
      `${AMR_BASE}/api/v1/workspaces/ws-identity/billing/funding-check`,
    ])
    expect(calls.every((call) => new URL(call.url).origin === new URL(AMR_BASE).origin)).toBe(true)
  })

  it('command-code：通道缺地址也命中固定计费根（需求 1.1）', async () => {
    const calls = stubFetch(SCHEME_OK_RESPONSES['command-code'])
    const view = await fetchBalance(bindingFor('command-code', 'cc-1', null), withKey)
    expect(calls.map((call) => call.url)).toEqual(['https://api.commandcode.ai/alpha/billing/credits'])
    expect(view.status).toBe('ok')
  })

  it('openrouter：通道缺地址 → 回落官方默认地址并发起请求', async () => {
    const calls = stubFetch(SCHEME_OK_RESPONSES.openrouter)
    const view = await fetchBalance(bindingFor('openrouter', 'or-1', null), withKey)
    expect(calls.map((call) => call.url)).toEqual(['https://openrouter.ai/api/v1/credits'])
    expect(view).toMatchObject({ status: 'ok', total: 100, used: 25 })
  })

  it('openrouter：通道配了地址 → 仍用通道地址，不回落默认', async () => {
    const calls = stubFetch(SCHEME_OK_RESPONSES.openrouter)
    await fetchBalance(bindingFor('openrouter'), withKey)
    expect(calls.map((call) => call.url)).toEqual([`${MOCK_BASE}/credits`])
  })

  it('同域方案（deepseek / opencode-go）：端点跟随通道地址（需求 3.1）', async () => {
    const calls = stubFetch((url) =>
      url.endsWith('/user/balance') ? SCHEME_OK_RESPONSES.deepseek(url) : SCHEME_OK_RESPONSES['opencode-go'](url),
    )
    await fetchBalance(bindingFor('deepseek', 'ds-1', 'https://ds.test'), withKey)
    await fetchBalance(bindingFor('opencode-go', 'og-1', 'https://og.test'), withKey)
    expect(calls.map((call) => call.url)).toEqual(['https://ds.test/user/balance', 'https://og.test/usage'])
  })

  it('同域方案的通道缺地址 → no-endpoint 且零请求（需求 4.1）', async () => {
    const calls = stubFetch(() => {
      throw new Error('fetch must not be called')
    })
    for (const scheme of ['deepseek', 'opencode-go'] as const) {
      const view = await fetchBalance(bindingFor(scheme, `${scheme}-1`, null), withKey)
      expect(view).toMatchObject({ status: 'error', reason: 'no-endpoint' })
    }
    expect(calls).toHaveLength(0)
  })

  it('非 open-design 方案零调用 AMR 读取器（注入缝只在 open-design 分支触发）', async () => {
    let reads = 0
    const readAmr = () => {
      reads += 1
      return null
    }
    stubFetch(() => makeResponse({}, 404))
    for (const scheme of ['deepseek', 'opencode-go', 'openrouter', 'command-code'] as const) {
      await fetchBalance(bindingFor(scheme), withKey, { amrProfile: readAmr })
    }
    expect(reads).toBe(0)
  })

  it('计费地址 404 → error(http-404)，401 → unauthorized（需求 2.5 / 2.6 不混淆）', async () => {
    stubFetch(() => makeResponse({}, 404))
    const notFound = await fetchBalance(bindingFor('command-code', 'cc-404', null), withKey)
    expect(notFound.status).toBe('error')
    expect(notFound.reason).toBe('http-404')

    vi.unstubAllGlobals()
    stubFetch(() => makeResponse({}, 401))
    const denied = await fetchBalance(bindingFor('open-design', 'od-401'), withKey, { amrProfile: () => AMR_PROFILE })
    expect(denied.status).toBe('unauthorized')
    expect(denied.fetchedAt).toBe(0)
  })
})

describe('no-credentials（零网络调用）', () => {
  it('keyResolver 返回 undefined → no-credentials 且 fetch 未被调用', async () => {
    const calls = stubFetch(() => {
      throw new Error('fetch must not be called')
    })
    const view = await fetchBalance(bindingFor('deepseek'), noKey)
    expect(view).toMatchObject({
      providerId: 'deepseek',
      status: 'no-credentials',
      currency: null,
      fetchedAt: 0,
    })
    expect(calls).toHaveLength(0)
  })

  it('keyResolver 返回空串/空白/抛错 → 同样 no-credentials 且零调用', async () => {
    const calls = stubFetch(() => makeResponse({}))
    for (const resolver of [
      () => '',
      () => '   ',
      () => null,
      () => {
        throw new Error('boom')
      },
    ] as KeyResolver[]) {
      const view = await fetchBalance(bindingFor('openrouter'), resolver)
      expect(view.status).toBe('no-credentials')
    }
    expect(calls).toHaveLength(0)
  })
})

describe('deepseek 适配器', () => {
  it('200：字符串金额 parseFloat + CNY', async () => {
    const calls = stubFetch((url) => {
      expect(url).toBe(`${MOCK_BASE}/user/balance`)
      return makeResponse({
        is_available: true,
        balance_infos: [
          { currency: 'CNY', total_balance: '110.50', granted_balance: '10.50', topped_up_balance: '100.00' },
        ],
      })
    })
    const view = await fetchBalance(bindingFor('deepseek'), withKey)
    expect(view).toMatchObject({ providerId: 'deepseek', currency: 'CNY', status: 'ok', total: 110.5 })
    expect(typeof view.total).toBe('number')
    expect(view.fetchedAt).toBeGreaterThan(0)
    expect(calls).toHaveLength(1)
    expect((calls[0]?.init?.headers as Record<string, string> | undefined)?.authorization).toBe(`Bearer ${TEST_KEY}`)
  })

  it('200 但 is_available=false → error', async () => {
    stubFetch(() => makeResponse({ is_available: false, balance_infos: [] }))
    const view = await fetchBalance(bindingFor('deepseek'), withKey)
    expect(view).toMatchObject({ status: 'error', fetchedAt: 0 })
    expect(view.total).toBeUndefined()
  })

  it('200 但缺 balance_infos / 金额非法 → error', async () => {
    stubFetch(() => makeResponse({ is_available: true, balance_infos: [] }))
    expect((await fetchBalance(bindingFor('deepseek'), withKey)).status).toBe('error')

    stubFetch(() => makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: 'N/A' }] }))
    expect((await fetchBalance(bindingFor('deepseek'), withKey)).status).toBe('error')
  })
})

describe('openrouter 适配器', () => {
  it('200：total/used 保留，并新增 remaining = total_credits − total_usage', async () => {
    const calls = stubFetch((url) => {
      expect(url).toBe(`${MOCK_BASE}/credits`)
      return makeResponse({ data: { total_credits: 42.5, total_usage: 12.25 } })
    })
    const view = await fetchBalance(bindingFor('openrouter'), withKey)
    expect(view).toMatchObject({
      providerId: 'openrouter',
      currency: 'USD',
      status: 'ok',
      total: 42.5,
      used: 12.25,
      remaining: 30.25,
    })
    expect(view.remaining).toBe(42.5 - 12.25)
    expect(calls).toHaveLength(1)
  })

  it('200 但缺 total_usage → 省略 remaining（不臆造剩余额），total 仍在', async () => {
    stubFetch(() => makeResponse({ data: { total_credits: 42.5 } }))
    const view = await fetchBalance(bindingFor('openrouter'), withKey)
    expect(view).toMatchObject({ status: 'ok', total: 42.5 })
    expect(view.used).toBeUndefined()
    expect('remaining' in view).toBe(false)
  })

  it('200 但 total_usage 非数 → 省略 remaining', async () => {
    stubFetch(() => makeResponse({ data: { total_credits: 42.5, total_usage: 'N/A' } }))
    const view = await fetchBalance(bindingFor('openrouter'), withKey)
    expect(view).toMatchObject({ status: 'ok', total: 42.5 })
    expect(view.used).toBeUndefined()
    expect(view.remaining).toBeUndefined()
  })

  it('200 但 data 结构缺失 → error', async () => {
    stubFetch(() => makeResponse({ data: {} }))
    expect((await fetchBalance(bindingFor('openrouter'), withKey)).status).toBe('error')
  })
})

describe('opencode-go 适配器', () => {
  it('200：percentByWindow 三维全解析（rolling 5 / weekly 37.5 / monthly 12），percentUsed = 配置维度 rolling', async () => {
    const resetIso = '2026-09-17T00:00:00.000Z'
    const calls = stubFetch((url) => {
      expect(url).toBe(`${MOCK_BASE}/usage`)
      return makeResponse({
        usage: {
          rolling: { status: 'ok', percent: 5, resetsAt: resetIso },
          weekly: { status: 'ok', percent: 37.5, resetsAt: resetIso },
          monthly: { status: 'ok', percent: 12, resetsAt: resetIso },
        },
      })
    })
    const view = await fetchBalance(bindingFor('opencode-go'), withKey)
    expect(view).toMatchObject({
      providerId: 'opencode-go',
      currency: null,
      status: 'ok',
      percentUsed: 5,
      resetsAt: Date.parse(resetIso),
    })
    // 三键齐全（键名取 shared 的 WindowDimension 真源，非手写 fake）
    const dimensions = ['rolling', 'weekly', 'monthly'] satisfies WindowDimension[]
    expect(Object.keys(view.percentByWindow ?? {}).sort()).toEqual([...dimensions].sort())
    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 5, resetsAt: Date.parse(resetIso) },
      weekly: { percentUsed: 37.5, resetsAt: Date.parse(resetIso) },
      monthly: { percentUsed: 12, resetsAt: Date.parse(resetIso) },
    })
    expect(calls).toHaveLength(1)
  })

  it('缺 rolling（配置维度）→ percentUsed 省略，其余窗仍下发', async () => {
    stubFetch(() => makeResponse({ usage: { weekly: { percent: 37.5 }, monthly: { percent: 12 } } }))
    const view = await fetchBalance(bindingFor('opencode-go'), withKey)
    expect(view.status).toBe('ok')
    expect('rolling' in (view.percentByWindow ?? {})).toBe(false)
    expect(view.percentByWindow?.weekly?.percentUsed).toBe(37.5)
    expect(view.percentByWindow?.monthly?.percentUsed).toBe(12)
    expect(view.percentUsed).toBeUndefined()
    expect(view.resetsAt).toBeUndefined()
  })

  it('主维度经第三参收编（registry → ctx.dimension）：percentUsed 填配置维度，缺省回落 rolling', async () => {
    const body = {
      usage: {
        rolling: { status: 'ok', percent: 5 },
        weekly: { status: 'ok', percent: 37.5 },
        monthly: { status: 'ok', percent: 12 },
      },
    }
    stubFetch(() => makeResponse(body))
    expect((await fetchBalance(bindingFor('opencode-go'), withKey, { dimension: 'weekly' })).percentUsed).toBe(37.5)
    stubFetch(() => makeResponse(body))
    expect((await fetchBalance(bindingFor('opencode-go'), withKey, { dimension: 'monthly' })).percentUsed).toBe(12)
    stubFetch(() => makeResponse(body))
    expect((await fetchBalance(bindingFor('opencode-go'), withKey)).percentUsed).toBe(5)
  })

  it('单窗 percent 非法 → 该窗省略；三维全非法/全缺 → error(no-usage-windows)', async () => {
    stubFetch(() =>
      makeResponse({ usage: { rolling: { percent: 5 }, weekly: { percent: 'abc' }, monthly: { percent: null } } }),
    )
    const partial = await fetchBalance(bindingFor('opencode-go'), withKey)
    expect(partial.status).toBe('ok')
    expect(Object.keys(partial.percentByWindow ?? {})).toEqual(['rolling'])

    stubFetch(() => makeResponse({ usage: { weekly: { percent: 'abc' } } }))
    const bad = await fetchBalance(bindingFor('opencode-go'), withKey)
    expect(bad).toMatchObject({ status: 'error', reason: 'no-usage-windows', fetchedAt: 0 })
    expect(bad.percentByWindow).toBeUndefined()

    stubFetch(() => makeResponse({ usage: {} }))
    expect((await fetchBalance(bindingFor('opencode-go'), withKey)).status).toBe('error')
  })

  it('resetsAt 不可解析时该窗仅省略 resetsAt 但仍是 ok', async () => {
    stubFetch(() => makeResponse({ usage: { weekly: { status: 'ok', percent: 10, resetsAt: 'not-a-date' } } }))
    const view = await fetchBalance(bindingFor('opencode-go'), withKey)
    expect(view.status).toBe('ok')
    expect(view.percentByWindow?.weekly).toEqual({ percentUsed: 10 })
    expect(view.percentUsed).toBeUndefined()
    expect(view.resetsAt).toBeUndefined()
  })
})

describe('open-design 主维度回填（registry → ctx.dimension）', () => {
  function stubOpenDesignWindows(): void {
    stubFetch((url) => {
      if (url.endsWith('/api/v1/workspaces/current')) return makeResponse({ workspaceId: 'ws-1' })
      if (url.endsWith('/api/v1/workspaces/ws-1/billing/funding-check')) {
        return makeResponse({
          workspaceId: 'ws-1',
          codingPlan: { windows: [{ durationSeconds: 18_000, limitCredits: '100', usedCredits: '40' }] },
        })
      }
      return makeResponse({}, 404)
    })
  }

  it('dimension=monthly → 不回填主维度（月窗无映射，不得误判为 rolling）', async () => {
    stubOpenDesignWindows()
    const view = await fetchBalance(bindingFor('open-design'), withKey, {
      dimension: 'monthly',
      amrProfile: () => ({ apiUrl: MOCK_BASE, controlKey: TEST_KEY }),
    })
    expect(view.status).toBe('ok')
    expect(view.percentByWindow?.rolling?.percentUsed).toBe(40)
    expect(view.percentUsed).toBeUndefined()
    expect(view.resetsAt).toBeUndefined()
  })
})

describe('失败状态机', () => {
  it('401 → unauthorized（保留失败视图语义，不泄漏 key）', async () => {
    stubFetch(() => makeResponse({ error: 'invalid api key' }, 401))
    const view = await fetchBalance(bindingFor('deepseek'), withKey)
    expect(view).toMatchObject({ status: 'unauthorized', fetchedAt: 0, currency: null })
  })

  it('403 → unauthorized', async () => {
    stubFetch(() => makeResponse({}, 403))
    expect((await fetchBalance(bindingFor('openrouter'), withKey)).status).toBe('unauthorized')
  })

  it('500 → error（reason 带状态码）', async () => {
    stubFetch(() => makeResponse({}, 500))
    const view = await fetchBalance(bindingFor('openrouter'), withKey)
    expect(view.status).toBe('error')
    expect(view.reason).toBe('http-500')
  })

  it('fetch reject（断网）→ error', async () => {
    stubFetch(() => Promise.reject(new TypeError('fetch failed')))
    const view = await fetchBalance(bindingFor('deepseek'), withKey)
    expect(view).toMatchObject({ status: 'error', fetchedAt: 0 })
  })

  it('超时（AbortController）→ error', async () => {
    stubFetch((_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })
    })
    const view = await fetchBalance(bindingFor('deepseek'), withKey, { timeoutMs: 5 })
    expect(view.status).toBe('error')
    expect(view.reason).toBe('timeout')
  })

  it('非 JSON 响应体 → error', async () => {
    stubFetch(
      () =>
        ({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError('bad json')),
        }) as unknown as Response,
    )
    const view = await fetchBalance(bindingFor('deepseek'), withKey)
    expect(view.status).toBe('error')
    expect(view.reason).toBe('invalid-json')
  })
})

describe('绑定级取数（一条失败不影响另一条）', () => {
  it('两条通道一份成功一份 401：各自独立视图，互不覆盖', async () => {
    const calls = stubFetch((url) =>
      url === 'https://ok.test/user/balance'
        ? makeResponse({ is_available: true, balance_infos: [{ currency: 'USD', total_balance: '5.00' }] })
        : makeResponse({}, 401),
    )

    const [ok, rejected] = await Promise.all([
      fetchBalance(bindingFor('deepseek', 'chan-ok', 'https://ok.test'), withKey),
      fetchBalance(bindingFor('deepseek', 'chan-401', 'https://bad.test'), withKey),
    ])
    expect(ok).toMatchObject({ providerId: 'chan-ok', status: 'ok', total: 5, currency: 'USD' })
    expect(rejected).toMatchObject({ providerId: 'chan-401', status: 'unauthorized', fetchedAt: 0 })
    expect(calls.map((call) => call.url)).toEqual(['https://ok.test/user/balance', 'https://bad.test/user/balance'])
  })

  it('绑定端点归一化（去尾斜杠），且一条失败不影响另一条', async () => {
    const calls = stubFetch((url) =>
      url === `${MOCK_BASE}-slash/user/balance`
        ? makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '1' }] })
        : makeResponse({}, 500),
    )
    const views = await Promise.all([
      fetchBalance(bindingFor('deepseek', 'chan-local', `${MOCK_BASE}-slash/`), withKey),
      fetchBalance(bindingFor('opencode-go', 'chan-remote', MOCK_BASE), withKey),
    ])
    expect(views[0]?.status).toBe('ok')
    expect(views[1]?.status).toBe('error')
    expect(calls.map((call) => call.url)).toContain(`${MOCK_BASE}-slash/user/balance`)
  })

  it('任何返回值都不包含 API Key', async () => {
    stubFetch(() => makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '1' }] }))
    const views = await Promise.all([
      fetchBalance(bindingFor('deepseek', 'chan-a'), withKey),
      fetchBalance(bindingFor('deepseek', 'chan-b'), withKey),
    ])
    expect(JSON.stringify(views)).not.toContain(TEST_KEY)
    expect(JSON.stringify(views)).not.toContain('sk-test')
  })
})

describe('balance registry · 凭据接入（v0.3.0）', () => {
  it('方案表无 refs 声明面（凭据单一来源 = credentials.ts 解析链）', () => {
    for (const spec of listChannels()) expect('refs' in spec).toBe(false)
  })

  it('createCredentialKeyResolver：异步解析链 → key；空白/未命中 → undefined', async () => {
    const resolver = (value: string | null) =>
      createCredentialKeyResolver({
        resolve: async () => ({ state: 'configured' as const, ref: null, source: 'discovered' as const }),
        withSecret: async <T>(_channelId: string, consume: (resolution: CredentialResolution) => T | Promise<T>) =>
          await consume({
            ref: null,
            value,
            source: value === null ? 'none' : 'discovered',
            configured: value !== null,
          }),
      })
    expect(await resolver('sk-resolved')(bindingFor('deepseek'))).toBe('sk-resolved')
    expect(await resolver('  sk-trimmed  ')(bindingFor('deepseek'))).toBe('sk-trimmed')
    expect(await resolver(null)(bindingFor('deepseek'))).toBeUndefined()
    expect(await resolver('   ')(bindingFor('deepseek'))).toBeUndefined()
  })

  it('createCredentialKeyResolver：解析链抛错 → undefined（不外抛）', async () => {
    const resolver = createCredentialKeyResolver({
      resolve: () => {
        throw new Error('boom')
      },
      withSecret: () => {
        throw new Error('boom')
      },
    })
    await expect(resolver(bindingFor('deepseek'))).resolves.toBeUndefined()
  })

  it('fetchBalance 接受异步 keyResolver：仍然带上 Bearer 头', async () => {
    const calls = stubFetch(() =>
      makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '7' }] }),
    )
    const asyncKey: KeyResolver = async () => TEST_KEY
    const view = await fetchBalance(bindingFor('deepseek'), asyncKey)
    expect(view).toMatchObject({ status: 'ok', total: 7 })
    const headers = (calls[0]?.init?.headers ?? {}) as Record<string, string>
    expect(headers.authorization).toBe(`Bearer ${TEST_KEY}`)
  })
})

const realAdapterFetch =
  (fetchImpl: typeof fetch, now: () => number) =>
  (binding: ChannelBinding, keyResolver: KeyResolver, options?: FetchBalanceOptions) =>
    fetchBalance(binding, keyResolver, { ...options, fetchImpl, now })

function schedulerConfig() {
  return {
    ...CONFIG_DEFAULTS,
    providers: {
      ...CONFIG_DEFAULTS.providers,
      deepseek: { ...CONFIG_DEFAULTS.providers.deepseek },
      'opencode-go': { ...CONFIG_DEFAULTS.providers['opencode-go'], apiKey: TEST_KEY, baseUrl: MOCK_BASE },
      openrouter: { ...CONFIG_DEFAULTS.providers.openrouter, apiKey: TEST_KEY, baseUrl: MOCK_BASE },
    },
  }
}

function mountedScheduler(fetchImpl: typeof fetch, now: () => number, getDataDir?: () => string) {
  const scheduler = createScheduler({
    getConfig: schedulerConfig,
    getActive: activeChannels,
    keyResolver: withKey,
    fetchBalance: realAdapterFetch(fetchImpl, now),
    now,
    ...(getDataDir === undefined ? {} : { getDataDir }),
  })
  return {
    refreshNow: () => scheduler.refreshNow(),
    /** 读取面：与 `/state` 的 `balances` 同源。 */
    state: () =>
      scheduler
        .getBalances()
        .filter((view) => view.providerId !== 'deepseek' && !view.reason?.startsWith('placeholder')),
  }
}

describe('生产链路装配：真实适配器 + 替身 transport → scheduler → /state', () => {
  it('openrouter：remaining 经调度器读取面可达且 === total_credits − total_usage', async () => {
    const calls = stubFetch((url) => {
      if (url === `${MOCK_BASE}/credits`) {
        return makeResponse({ data: { total_credits: 42.5, total_usage: 12.25 } })
      }
      return makeResponse({ usage: {} })
    })
    const now = () => 1_700_000_000_000
    const sched = mountedScheduler(fetch, now)
    await sched.refreshNow()

    const view = sched.state().find((entry) => entry.providerId === 'openrouter') as BalanceView
    expect(view).toMatchObject({
      status: 'ok',
      currency: 'USD',
      fetchedAt: now(),
      total: 42.5,
      used: 12.25,
      remaining: 30.25,
    })
    expect(view.remaining).toBe(view.total! - view.used!)
    expect(calls.map((call) => call.url)).toContain(`${MOCK_BASE}/credits`)
  })

  it('openrouter：total_usage 缺失 → 生产读取面同样无 remaining', async () => {
    stubFetch((url) =>
      url === `${MOCK_BASE}/credits` ? makeResponse({ data: { total_credits: 42.5 } }) : makeResponse({ usage: {} }),
    )
    const sched = mountedScheduler(fetch, () => 1_700_000_000_000)
    await sched.refreshNow()

    const view = sched.state().find((entry) => entry.providerId === 'openrouter') as BalanceView
    expect(view).toMatchObject({ status: 'ok', total: 42.5 })
    expect(view.remaining).toBeUndefined()
  })

  it('opencode-go：percentByWindow 三维经调度器读取面可达（5 / 37.5 / 12）', async () => {
    const calls = stubFetch((url) => {
      if (url === `${MOCK_BASE}/usage`) {
        return makeResponse({
          usage: {
            rolling: { status: 'ok', percent: 5, resetsAt: '2026-09-17T00:00:00.000Z' },
            weekly: { status: 'ok', percent: 37.5, resetsAt: '2026-09-17T00:00:00.000Z' },
            monthly: { status: 'ok', percent: 12, resetsAt: '2026-09-17T00:00:00.000Z' },
          },
        })
      }
      return makeResponse({ data: {} })
    })
    const now = () => 1_700_000_000_000
    const sched = mountedScheduler(fetch, now)
    await sched.refreshNow()

    const view = sched.state().find((entry) => entry.providerId === 'opencode-go') as BalanceView
    expect(view).toMatchObject({ status: 'ok', currency: null, fetchedAt: now() })
    expect(view.percentByWindow).toEqual({
      rolling: { percentUsed: 5, resetsAt: Date.parse('2026-09-17T00:00:00.000Z') },
      weekly: { percentUsed: 37.5, resetsAt: Date.parse('2026-09-17T00:00:00.000Z') },
      monthly: { percentUsed: 12, resetsAt: Date.parse('2026-09-17T00:00:00.000Z') },
    })
    expect(view.percentUsed).toBe(5)
    expect(calls.map((call) => call.url)).toContain(`${MOCK_BASE}/usage`)

    const whitelist = new Set([
      'providerId',
      'currency',
      'status',
      'fetchedAt',
      'total',
      'used',
      'percentUsed',
      'resetsAt',
      'reason',
      'autoDisabled',
      'remaining',
      'percentByWindow',
    ])
    for (const key of Object.keys(view)) expect(whitelist.has(key)).toBe(true)
  })
})

const CC_BASE = `${MOCK_BASE}/command-code`
const OD_BASE = `${MOCK_BASE}/open-design`
const CC_BILLING_BASE = 'https://api.commandcode.ai/alpha/billing'

const BASE_BY_PROVIDER: Record<PanelProviderId, string> = {
  deepseek: MOCK_BASE,
  'opencode-go': MOCK_BASE,
  openrouter: MOCK_BASE,
  'command-code': CC_BASE,
  'open-design': OD_BASE,
}

const activeChannels = (): HarnessActiveProviders => ({
  activeRoutes: [],
  activeChannels: PANEL_PROVIDERS.map((id) => ({ id, baseUrl: BASE_BY_PROVIDER[id], account: false })),
})

function fiveChannelConfig() {
  return {
    ...CONFIG_DEFAULTS,
    providers: {
      ...CONFIG_DEFAULTS.providers,
      deepseek: { ...CONFIG_DEFAULTS.providers.deepseek, apiKey: TEST_KEY, baseUrl: MOCK_BASE },
      'opencode-go': { ...CONFIG_DEFAULTS.providers['opencode-go'], apiKey: TEST_KEY, baseUrl: MOCK_BASE },
      openrouter: { ...CONFIG_DEFAULTS.providers.openrouter, apiKey: TEST_KEY, baseUrl: MOCK_BASE },
      'command-code': { ...CONFIG_DEFAULTS.providers['command-code'], apiKey: TEST_KEY, baseUrl: CC_BASE },
      'open-design': { ...CONFIG_DEFAULTS.providers['open-design'], apiKey: TEST_KEY, baseUrl: OD_BASE },
    },
  }
}

function stubFiveChannels(): void {
  stubFetch((url) => {
    if (url === `${MOCK_BASE}/user/balance`) {
      return makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '110.50' }] })
    }
    if (url === `${MOCK_BASE}/credits`) {
      return makeResponse({ data: { total_credits: 42.5, total_usage: 12.25 } })
    }
    if (url === `${MOCK_BASE}/usage`) {
      return makeResponse({ usage: { rolling: { status: 'ok', percent: 5 } } })
    }
    if (url === `${CC_BILLING_BASE}/credits`) {
      return makeResponse({
        data: {
          windowLimits: {
            fiveHour: { cap: 100, used: 40, resetAt: '2026-11-14T03:00:00Z' },
            weekly: { cap: 200, used: 50 },
          },
        },
      })
    }
    if (url === `${OD_BASE}/api/v1/workspaces/current`) return makeResponse({ workspaceId: 'ws-1' })
    if (url === `${OD_BASE}/api/v1/workspaces/ws-1/billing/funding-check`) {
      return makeResponse({
        workspaceId: 'ws-1',
        codingPlan: {
          windows: [
            { durationSeconds: 18_000, limitCredits: '100', usedCredits: '25' },
            { durationSeconds: 604_800, limitCredits: '400', usedCredits: '100' },
          ],
        },
      })
    }
    return makeResponse({}, 404)
  })
}

describe('生产链路装配（缓存）：五家凭据可得 → 磁盘缓存含五家', () => {
  it('writeBalanceCache 走真实 sanitizeView 链，订阅窗口条目 currency:null 且带窗口百分比', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-cost-panel-s1-'))
    try {
      vi.stubEnv('AMR_HOME', dir)
      await writeFile(
        join(dir, 'config.json'),
        JSON.stringify({ profiles: { prod: { apiUrl: OD_BASE, controlKey: TEST_KEY } } }),
        'utf8',
      )
      stubFiveChannels()
      const now = () => 1_700_000_000_000
      const scheduler = createScheduler({
        getConfig: fiveChannelConfig,
        getActive: activeChannels,
        keyResolver: withKey,
        fetchBalance: realAdapterFetch(fetch, now),
        now,
        getDataDir: () => dir,
      })
      await scheduler.refreshNow()
      scheduler.stop()

      const text = await readFile(balanceCachePath(dir), 'utf8')
      const file = JSON.parse(text) as { version: number; views: BalanceView[] }
      expect(file.views.map((view) => view.providerId).sort()).toEqual([...PANEL_PROVIDERS].sort())

      const window = file.views.find((view) => view.providerId === 'opencode-go') as BalanceView
      expect(window.currency).toBeNull()
      expect(window.percentByWindow !== undefined || window.percentUsed !== undefined).toBe(true)
      expect(text).not.toContain('apiKey')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
