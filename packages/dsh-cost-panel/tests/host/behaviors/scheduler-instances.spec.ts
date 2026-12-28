/**
 * 「调度按实例取数并归一失败」的验收面：按实例绑定取数、缓存键含端点分量、四态失败互不合并、损坏实例不进队列；判据一律是请求计数与逐实例读数。
 *
 * @module dsh-cost-panel/tests/host/behaviors/scheduler-instances
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  ReadingSchemeId,
} from '../../../src/shared/types/index.ts'
import {
  createScheduler,
  instanceQuotaOf,
  readCacheKeyOf,
  type FetchBalanceFn,
} from '../../../src/host/behaviors/balance-scheduler.ts'
import { fetchBalance, type ChannelBinding, type KeyResolver } from '../../../src/host/behaviors/registry.ts'
import type { HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'

const NOW = 1_700_000_000_000

function makeInstance(
  id: string,
  sourceProviderId: ChannelId,
  kind: ReadingSchemeId = 'opencode-go',
  over: Partial<ConfigProviderInstance> = {},
): ConfigProviderInstance {
  return {
    id,
    label: id,
    sourceProviderId,
    kind,
    thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    ...over,
  }
}

function makeConfig(instances: ConfigProviderInstance[], refreshMs = 30_000): ConfigValues {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({})
  return {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    configProviders: instances,
    refreshMs,
    route: { entries: [], limitModeByInstance: {} },
  }
}

function discoveryOf(...channels: Array<{ id: ChannelId; baseUrl: string | null }>): HarnessActiveProviders {
  return { activeRoutes: [], activeChannels: channels.map((channel) => ({ ...channel, account: false })) }
}

function okWindowView(channelId: ChannelId, remainingRolling = 80): BalanceView {
  return {
    providerId: channelId,
    currency: null,
    status: 'ok',
    fetchedAt: NOW,
    percentByWindow: {
      rolling: { percentUsed: 100 - remainingRolling },
      weekly: { percentUsed: 43 },
      monthly: { percentUsed: 67 },
    },
  }
}

function makeFakeFetch(): {
  fetchBalance: FetchBalanceFn
  bindings: ChannelBinding[]
  countOf(channelId: ChannelId): number
  setBehaviour(channelId: ChannelId, fn: () => Promise<BalanceView>): void
} {
  const bindings: ChannelBinding[] = []
  const behaviour = new Map<ChannelId, () => Promise<BalanceView>>()
  const fetchBalanceFn: FetchBalanceFn = async (binding) => {
    bindings.push(binding)
    const custom = behaviour.get(binding.channelId)
    return custom === undefined ? okWindowView(binding.channelId) : custom()
  }
  return {
    fetchBalance: fetchBalanceFn,
    bindings,
    countOf: (channelId) => bindings.filter((binding) => binding.channelId === channelId).length,
    setBehaviour(channelId, fn) {
      behaviour.set(channelId, fn)
    },
  }
}

const makeResponse = (body: unknown, status = 200): Response =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response

function stubTransport(handler: (url: string) => Response): { fetchImpl: typeof fetch; urls: string[] } {
  const urls: string[] = []
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input)
    urls.push(url)
    return handler(url)
  }) as typeof fetch
  return { fetchImpl, urls }
}

function realFetch(transport: typeof fetch, now: number = NOW): FetchBalanceFn {
  return (binding, keyResolver, options) =>
    fetchBalance(binding, keyResolver, { ...options, fetchImpl: transport, now: () => now })
}

describe('balance-scheduler · 按实例取数（3.3）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('两条同方案、不同通道的实例：端点各为自身通道，读数互不覆盖（需求 3.1 / 3.2）', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('chan-left', async () => okWindowView('chan-left', 80))
    fake.setBehaviour('chan-right', async () => okWindowView('chan-right', 30))
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig([
          makeInstance('inst-left', 'chan-left', 'opencode-go'),
          makeInstance('inst-right', 'chan-right', 'opencode-go'),
        ]),
      getActive: () =>
        discoveryOf(
          { id: 'chan-left', baseUrl: 'https://left.test' },
          { id: 'chan-right', baseUrl: 'https://right.test' },
        ),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'sk-instance',
    })

    await scheduler.refreshNow()

    expect(fake.bindings).toEqual([
      { channelId: 'chan-left', scheme: 'opencode-go', baseUrl: 'https://left.test' },
      { channelId: 'chan-right', scheme: 'opencode-go', baseUrl: 'https://right.test' },
    ])
    const quotas = scheduler.getInstanceQuotas()
    expect(quotas.get('inst-left')?.windows).toEqual([
      { dimension: 'rolling', remainingPercent: 80 },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ])
    expect(quotas.get('inst-right')?.windows?.[0]).toEqual({ dimension: 'rolling', remainingPercent: 30 })
    scheduler.stop()
  })

  it('进度维度按实例选定的方案取：同方案两通道同维度，不同方案各随自身方案', async () => {
    const seen: Array<{ channelId: ChannelId; dimension: string | undefined }> = []
    const fetchBalanceFn: FetchBalanceFn = async (binding, _keyResolver, options) => {
      seen.push({ channelId: binding.channelId, dimension: options?.dimension })
      return okWindowView(binding.channelId)
    }
    const base = makeConfig([
      makeInstance('inst-go', 'opencode-go', 'opencode-go'),
      makeInstance('inst-go2', 'opencode-go-2', 'opencode-go'),
      makeInstance('inst-cmd', 'command-code-2', 'command-code'),
    ])
    const scheduler = createScheduler({
      getConfig: () => ({
        ...base,
        providers: {
          ...base.providers,
          'opencode-go': { progress: { dimension: 'monthly' } },
          'command-code': { progress: { dimension: 'weekly' } },
        },
      }),
      getActive: () =>
        discoveryOf(
          { id: 'opencode-go', baseUrl: 'https://go.test' },
          { id: 'opencode-go-2', baseUrl: 'https://go2.test' },
          { id: 'command-code-2', baseUrl: 'https://cmd.test' },
        ),
      fetchBalance: fetchBalanceFn,
      keyResolver: () => 'sk-instance',
    })

    await scheduler.refreshNow()

    // 通道名与方案名不同的自建通道（`opencode-go-2`）必须跟随方案 `opencode-go` 的
    // `monthly`；按通道名查旧行表时它无行、恒回落 `rolling`，第二条在此转红。
    expect(seen).toEqual([
      { channelId: 'opencode-go', dimension: 'monthly' },
      { channelId: 'opencode-go-2', dimension: 'monthly' },
      { channelId: 'command-code-2', dimension: 'weekly' },
    ])
    scheduler.stop()
  })

  it('同通道同方案的两条实例：各发一次请求、各得一份读数对象', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig([makeInstance('inst-a', 'chan-one'), makeInstance('inst-b', 'chan-one', 'opencode-go')]),
      getActive: () => discoveryOf({ id: 'chan-one', baseUrl: 'https://one.test' }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'sk-instance',
    })

    await scheduler.refreshNow()

    expect(fake.countOf('chan-one')).toBe(2)
    const quotas = scheduler.getInstanceQuotas()
    expect([...quotas.keys()]).toEqual(['inst-a', 'inst-b'])
    expect(quotas.get('inst-a')).not.toBe(quotas.get('inst-b'))
    expect(quotas.get('inst-a')?.status).toBe('ok')
    expect(quotas.get('inst-b')?.status).toBe('ok')
    scheduler.stop()
  })

  it('缓存键含端点：改一条通道的端点后只有它换源，旧端点的成功值不回填（需求 3.2）', async () => {
    const fake = makeFakeFetch()
    let rightBaseUrl = 'https://right.test'
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig([
          makeInstance('inst-left', 'chan-left', 'opencode-go'),
          makeInstance('inst-right', 'chan-right', 'opencode-go'),
        ]),
      getActive: () =>
        discoveryOf({ id: 'chan-left', baseUrl: 'https://left.test' }, { id: 'chan-right', baseUrl: rightBaseUrl }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'sk-instance',
    })

    await scheduler.refreshNow()
    expect(scheduler.getInstanceQuotas().get('inst-right')?.windows?.[0]?.remainingPercent).toBe(80)

    rightBaseUrl = 'https://right-2.test'
    fake.setBehaviour('chan-right', async () => ({
      providerId: 'chan-right',
      currency: null,
      status: 'error',
      fetchedAt: 0,
      reason: 'network-error',
    }))
    await scheduler.refreshNow()

    const right = scheduler.getInstanceQuotas().get('inst-right')
    expect(right?.status).toBe('error')
    expect(right?.reason).toBe('network-error')
    expect(right?.fetchedAt).toBe(0)
    expect(right?.windows).toBeUndefined()
    expect(scheduler.getInstanceQuotas().get('inst-left')?.status).toBe('ok')
    expect(fake.bindings.at(-2)).toEqual({
      channelId: 'chan-left',
      scheme: 'opencode-go',
      baseUrl: 'https://left.test',
    })
    expect(fake.bindings.at(-1)).toEqual({
      channelId: 'chan-right',
      scheme: 'opencode-go',
      baseUrl: 'https://right-2.test',
    })
    scheduler.stop()
  })

  it('失败归一：四态互不合并，实例其余信息保持（需求 3.3 / 3.4）', async () => {
    const transport = stubTransport((url) => {
      const origin = new URL(url).origin
      if (origin === 'https://unauth.test') return makeResponse({}, 401)
      if (origin === 'https://fail.test') return makeResponse({}, 500)
      return makeResponse({ data: { total_credits: 10, total_usage: 1 } })
    })
    const keys = new Map<ChannelId, string>([
      ['chan-unauth', 'sk-unauth'],
      ['chan-fail', 'sk-fail'],
      // openrouter 缺端点的实例也要有 key：证明它「端点已解析」而不是被凭据挡在零请求。
      ['chan-or-none', 'sk-or-default'],
    ])
    const keyResolver: KeyResolver = (binding) => keys.get(binding.channelId)
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig([
          makeInstance('inst-no-cred', 'chan-nokey', 'openrouter'),
          makeInstance('inst-unauth', 'chan-unauth', 'openrouter'),
          makeInstance('inst-fail', 'chan-fail', 'openrouter'),
          // 通道在、但没配端点：同域方案（deepseek）仍判绑定失败、零请求。
          makeInstance('inst-no-endpoint', 'chan-noendpoint', 'deepseek'),
          // 迁移（Overrides）：openrouter 缺通道地址不再绑定失败 → 回落官方默认并真发一次请求。
          makeInstance('inst-or-default', 'chan-or-none', 'openrouter'),
          makeInstance('inst-broken', 'chan-gone', 'openrouter'),
        ]),
      getActive: () =>
        discoveryOf(
          { id: 'chan-nokey', baseUrl: 'https://nokey.test' },
          { id: 'chan-unauth', baseUrl: 'https://unauth.test' },
          { id: 'chan-fail', baseUrl: 'https://fail.test' },
          { id: 'chan-noendpoint', baseUrl: null },
          { id: 'chan-or-none', baseUrl: null },
        ),
      fetchBalance: realFetch(transport.fetchImpl),
      keyResolver,
    })

    await scheduler.refreshNow()
    const quotas = scheduler.getInstanceQuotas()

    expect(quotas.get('inst-no-cred')?.status).toBe('no-credentials')
    expect(quotas.get('inst-no-cred')?.reason).toBe('no-credentials')
    expect(quotas.get('inst-unauth')?.status).toBe('unauthorized')
    expect(quotas.get('inst-unauth')?.reason).toBe('unauthorized')
    expect(quotas.get('inst-fail')?.status).toBe('error')
    expect(quotas.get('inst-fail')?.reason).toBe('http-500')
    expect(quotas.get('inst-no-endpoint')?.status).toBe('error')
    expect(quotas.get('inst-no-endpoint')?.reason).toBe('no-endpoint')
    expect(quotas.get('inst-broken')?.status).toBe('disabled')
    expect(quotas.get('inst-broken')?.fetchedAt).toBe(0)
    const statuses = ['inst-no-cred', 'inst-unauth', 'inst-fail', 'inst-broken'].map((id) => quotas.get(id)?.status)
    expect(new Set(statuses).size).toBe(4)
    expect(transport.urls.filter((url) => url.includes('nokey'))).toHaveLength(0)
    expect(transport.urls.filter((url) => url.includes('unauth'))).toHaveLength(1)
    expect(transport.urls.filter((url) => url.includes('fail'))).toHaveLength(1)
    expect(transport.urls.filter((url) => url.includes('noendpoint'))).toHaveLength(0)
    // 迁移（Overrides）：openrouter 缺通道地址时回落官方默认——端点已解析、凭据可得，
    // 故真发起一次请求并落成功态（旧口径「绑定失败、零请求」不再适用）。
    expect(quotas.get('inst-or-default')?.status).toBe('ok')
    expect(transport.urls.filter((url) => url === 'https://openrouter.ai/api/v1/credits')).toHaveLength(1)
  })

  it('撤掉通道 key → 该实例 no-credentials，且数值与 fetchedAt 保留（不空白、不丢卡片）', async () => {
    const keys = new Map<ChannelId, string>([['chan-ds', 'sk-ds']])
    const transport = stubTransport(() =>
      makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '42.5' }] }),
    )
    const scheduler = createScheduler({
      getConfig: () => makeConfig([makeInstance('inst-ds', 'chan-ds', 'deepseek')]),
      getActive: () => discoveryOf({ id: 'chan-ds', baseUrl: 'https://ds.test' }),
      fetchBalance: realFetch(transport.fetchImpl),
      keyResolver: (binding) => keys.get(binding.channelId),
    })

    await scheduler.refreshNow()
    const before = scheduler.getInstanceQuotas().get('inst-ds')
    expect(before).toMatchObject({ status: 'ok', remaining: 42.5, currency: 'CNY', fetchedAt: NOW })

    keys.delete('chan-ds')
    await scheduler.refreshNow()
    const after = scheduler.getInstanceQuotas().get('inst-ds')
    expect(after?.status).toBe('no-credentials')
    expect(after?.reason).toBe('no-credentials')
    expect(after?.remaining).toBe(42.5)
    expect(after?.currency).toBe('CNY')
    expect(after?.fetchedAt).toBe(NOW)
    // 撤 key 后零请求（不是打了请求才失败）。
    expect(transport.urls).toHaveLength(1)
  })

  it('超时 → error（reason timeout），其余实例照常', async () => {
    const hangUntilAbort = (async (_input: string | URL | Request, init?: RequestInit) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
      })
      throw new Error('unreachable')
    }) as typeof fetch
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig([
          makeInstance('inst-slow', 'chan-slow', 'openrouter'),
          makeInstance('inst-ok', 'chan-ok', 'deepseek'),
        ]),
      getActive: () =>
        discoveryOf({ id: 'chan-slow', baseUrl: 'https://slow.test' }, { id: 'chan-ok', baseUrl: 'https://ok.test' }),
      fetchBalance: (binding, keyResolver, options) =>
        binding.channelId === 'chan-slow'
          ? realFetch(hangUntilAbort)(binding, keyResolver, options)
          : realFetch(
              stubTransport(() =>
                makeResponse({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '7' }] }),
              ).fetchImpl,
            )(binding, keyResolver, options),
      keyResolver: () => 'sk-instance',
    })

    const pending = scheduler.refreshNow()
    await vi.advanceTimersByTimeAsync(10_000)
    await pending

    const quotas = scheduler.getInstanceQuotas()
    expect(quotas.get('inst-slow')?.status).toBe('error')
    expect(quotas.get('inst-slow')?.reason).toBe('timeout')
    expect(quotas.get('inst-ok')?.status).toBe('ok')
  })

  it('失败隔离与退避按实例：A 连败三次进入退避，B 每轮照常，退避窗口内只跳过 A', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('chan-a', async () => ({
      providerId: 'chan-a',
      currency: null,
      status: 'unauthorized',
      fetchedAt: 0,
      reason: 'unauthorized',
    }))
    const scheduler = createScheduler({
      getConfig: () =>
        makeConfig(
          [makeInstance('inst-a', 'chan-a', 'command-code'), makeInstance('inst-b', 'chan-b', 'deepseek')],
          30_000,
        ),
      getActive: () =>
        discoveryOf({ id: 'chan-a', baseUrl: 'https://a.test' }, { id: 'chan-b', baseUrl: 'https://b.test' }),
      fetchBalance: fake.fetchBalance,
      keyResolver: async () => 'sk-instance',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(30_000)
    await vi.advanceTimersByTimeAsync(30_000)

    expect(fake.countOf('chan-a')).toBe(3)
    expect(fake.countOf('chan-b')).toBe(3)
    const streaks = scheduler.getInstanceFailStreak()
    expect(streaks.get('inst-a')).toBe(3)
    expect(streaks.get('inst-b')).toBe(0)
    expect(scheduler.getInstanceQuotas().get('inst-a')?.status).toBe('unauthorized')
    expect(scheduler.getInstanceQuotas().get('inst-b')?.status).toBe('ok')

    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.countOf('chan-a')).toBe(3)
    expect(fake.countOf('chan-b')).toBe(4)
    scheduler.stop()
  })

  it('手动刷新同样按实例展开：refreshNow 对两张实例各发一次请求（不 start）', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getConfig: () => makeConfig([makeInstance('inst-a', 'chan-one'), makeInstance('inst-b', 'chan-one')]),
      getActive: () => discoveryOf({ id: 'chan-one', baseUrl: 'https://one.test' }),
      fetchBalance: fake.fetchBalance,
      keyResolver: async () => 'sk-instance',
    })

    await scheduler.refreshNow()
    expect(fake.countOf('chan-one')).toBe(2)
    const quotas = scheduler.getInstanceQuotas()
    expect(quotas.get('inst-a')?.status).toBe('ok')
    expect(quotas.get('inst-b')?.status).toBe('ok')
    expect(quotas.get('inst-a')).not.toBe(quotas.get('inst-b'))
  })

  it('实例读数投影：已用→剩余换算、金额口径、失败态字段（纯函数口径）', () => {
    const percent = instanceQuotaOf(
      {
        providerId: 'opencode-go',
        currency: null,
        status: 'ok',
        fetchedAt: 123,
        percentByWindow: { rolling: { percentUsed: 92 }, weekly: { percentUsed: 0 } },
      },
      'rolling',
    )
    expect(percent).toEqual({
      status: 'ok',
      fetchedAt: 123,
      windows: [
        { dimension: 'rolling', remainingPercent: 8 },
        { dimension: 'weekly', remainingPercent: 100 },
      ],
    })

    // 金额口径：`remaining` 优先，缺失时回落 `total`（DeepSeek 只有可用余额）；币种随行。
    expect(
      instanceQuotaOf({ providerId: 'deepseek', currency: 'CNY', status: 'ok', fetchedAt: 5, total: 7.25 }, 'rolling'),
    ).toEqual({ status: 'ok', fetchedAt: 5, remaining: 7.25, currency: 'CNY' })

    expect(
      instanceQuotaOf(
        { providerId: 'openrouter', currency: null, status: 'no-credentials', fetchedAt: 0, reason: 'no-credentials' },
        'rolling',
      ),
    ).toEqual({ status: 'no-credentials', fetchedAt: 0, reason: 'no-credentials' })
  })

  it('缓存键四分量：通道 / 方案 / 端点 / 维度，缺一都会撞键（需求 3.2 的键口径）', () => {
    const base: ChannelBinding = { channelId: 'chan-a', scheme: 'deepseek', baseUrl: 'https://a.test' }
    const key = readCacheKeyOf(base, 'rolling')
    expect(readCacheKeyOf({ ...base }, 'rolling')).toBe(key)
    const variants: ChannelBinding[] = [
      { ...base, channelId: 'chan-b' },
      { ...base, scheme: 'openrouter' },
      { ...base, baseUrl: 'https://b.test' },
      { ...base, baseUrl: null },
    ]
    for (const variant of variants) expect(readCacheKeyOf(variant, 'rolling')).not.toBe(key)
    expect(readCacheKeyOf(base, 'weekly')).not.toBe(key)
    expect(readCacheKeyOf(base, 'monthly')).not.toBe(key)
  })

  it('无实例形态：五家一律抓取，端点取各自通道的发现结果（面板配置行 baseUrl 不参与）', async () => {
    const fake = makeFakeFetch()
    const base = makeConfig([])
    const scheduler = createScheduler({
      // 面板旧行的 baseUrl 仍在配置里：新契约下它**不**是端点来源。
      getConfig: () => ({
        ...base,
        providers: { ...base.providers, deepseek: { baseUrl: 'https://legacy-row.test' } },
      }),
      getActive: () => discoveryOf({ id: 'deepseek', baseUrl: 'https://ds.test' }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()

    expect(fake.bindings.map((binding) => binding.channelId)).toEqual([
      'deepseek',
      'opencode-go',
      'openrouter',
      'command-code',
      'open-design',
    ])
    expect(fake.bindings[0]).toEqual({ channelId: 'deepseek', scheme: 'deepseek', baseUrl: 'https://ds.test' })
    // 未在发现结果里 → 绑定端点为 `null`（不回落到面板配置行）；是否再按方案回落由
    // registry 的 `billingBaseOf` 决定（OpenRouter 回落官方默认、Command Code 取固定根）。
    expect(fake.bindings.slice(1).every((binding) => binding.baseUrl === null)).toBe(true)
    expect(scheduler.getInstanceQuotas().size).toBe(0)
    scheduler.stop()
  })
})
