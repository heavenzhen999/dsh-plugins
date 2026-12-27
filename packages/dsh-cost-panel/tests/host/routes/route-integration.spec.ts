/**
 * 端点集成用例（`host/routes/route` 与配置面 / 结论内存态 / 调度器的接线）。
 *
 * 三条判据：写入与随后的读取同源（一次写入恰好一次判定，判定产物原样覆盖内存态）、刷新链更新结论而不靠读端点补算、设置卡与路由列表读同一份额度对象。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { InstanceQuotaView, InstanceStateView } from '../../../src/shared/protocol.ts'
import type { RouteConfig, RouteVerdict } from '../../../src/shared/route.ts'
import { createRouteConfig } from '../../../src/host/behaviors/route-config.ts'
import { createRouteStore, type RouteStore } from '../../../src/host/behaviors/route-store.ts'
import {
  createScheduler,
  type BalanceScheduler,
  type FetchBalanceFn,
} from '../../../src/host/behaviors/balance-scheduler.ts'
import type { DiscoveredChannel, HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import {
  PATH_ROUTE,
  PATH_ROUTE_ENTRIES,
  createRouteEvaluator,
  type RouteReadResponse,
  type RouteWriteResponse,
} from '../../../src/host/routes/route-domain.ts'
import { makeRouteReadRoute } from '../../../src/host/routes/route.ts'
import { makeRouteEntriesRoute } from '../../../src/host/routes/entries.ts'
import { makeRouteLimitModeRoute } from '../../../src/host/routes/limit-mode.ts'
import { makeRefreshRoute } from '../../../src/host/routes/refresh.ts'
import { buildInstanceViews } from '../../../src/host/routes/state.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

const T0 = Date.parse('2026-11-19T10:00:00+08:00')

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

function baseConfig(over: Partial<ConfigValues> = {}): ConfigValues {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({
    warnThreshold: 0,
    lowThresholdPercent: 30,
    progress: { dimension: 'rolling' },
  })
  return {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    refreshMs: 60_000,
    configProviders: [makeInstance()],
    route: { entries: [], limitModeByInstance: {} },
    ...over,
  }
}

function entry(over: Partial<RouteConfig['entries'][number]> = {}): RouteConfig['entries'][number] {
  return { id: 'route-a', instanceId: 'inst-a', model: 'deepseek-v4-pro', window: 'both', ...over }
}

function snapshot(config: RouteConfig): RouteConfig {
  return {
    entries: config.entries.map((row) => ({ ...row })),
    limitModeByInstance: { ...config.limitModeByInstance },
  }
}

interface Captured {
  status: number
  body: string
}

function makeRes(): { captured: Captured; res: ServerResponse } {
  const captured: Captured = { status: 0, body: '' }
  const res = {
    writeHead(status: number): unknown {
      captured.status = status
      return res
    },
    end(body?: unknown): void {
      captured.body = typeof body === 'string' ? body : String(body ?? '')
    },
  } as unknown as ServerResponse
  return { captured, res }
}

function makeReq(over: { method?: string; url?: string; body?: unknown; raw?: string } = {}): IncomingMessage {
  const payload = over.raw ?? (over.body === undefined ? '' : JSON.stringify(over.body))
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: over.method ?? 'GET',
    url: over.url ?? PATH_ROUTE,
    headers: { host: '127.0.0.1:3080' },
    socket: { localAddress: '127.0.0.1', remoteAddress: '192.168.31.50' },
  }) as unknown as IncomingMessage
}

/** 额度读取记录：`phase` 由用例打标，`value` 保留**对象身份**（同源判据靠它）。 */
interface QuotaRead {
  phase: string
  value: InstanceQuotaView | undefined
}

interface Harness {
  deps: CostPanelRoutesDeps
  scheduler: BalanceScheduler
  routeStore: RouteStore
  readRoute: WebRoute
  entryRoute: WebRoute
  limitModeRoute: WebRoute
  refreshRoute: WebRoute
  writes: RouteConfig[]
  persisted(): RouteConfig
  /** 判定调用次数（「不各自重算」的唯一计数口径）。 */
  computes(): number
  evaluateCalls: { config: RouteConfig; verdict: RouteVerdict }[]
  storeWrites: RouteVerdict[]
  setRemaining(providerId: PanelProviderId, percent: number): void
  fetchCount(providerId: PanelProviderId): number
  cardView(instanceId: string): Promise<InstanceStateView | undefined>
  reads(): QuotaRead[]
  setPhase(phase: string): void
  verdict(): RouteVerdict | undefined
  call<T>(
    route: WebRoute,
    over?: { method?: string; url?: string; body?: unknown },
  ): Promise<{
    status: number
    body: T
  }>
}

/**
 * 装配一份端点依赖面（生产组合根的镜像）：写入口只受理，`awaitRouteWrite` 成功才提交；额度面只有一个来源。
 */
function harness(
  options: {
    instances?: ConfigProviderInstance[]
    route?: RouteConfig
    remaining?: Iterable<[PanelProviderId, number]>
    refreshMs?: number
  } = {},
): Harness {
  const instances = options.instances ?? [makeInstance()]
  const refreshMs = options.refreshMs ?? 60_000
  const activeChannels: DiscoveredChannel[] = [...new Set(instances.map((instance) => instance.sourceProviderId))].map(
    (id) => ({ id, baseUrl: null, account: false }),
  )
  const remaining = new Map<PanelProviderId, number>(options.remaining ?? [])

  let persisted: RouteConfig = options.route ?? { entries: [], limitModeByInstance: {} }
  const writes: RouteConfig[] = []
  const pendings: RouteConfig[] = []

  const getConfig = (): ConfigValues => baseConfig({ configProviders: instances, route: persisted, refreshMs })
  const getActive = (): HarnessActiveProviders => ({ activeRoutes: [], activeChannels })

  let phase = 'other'
  const reads: QuotaRead[] = []
  let schedulerRef: Pick<BalanceScheduler, 'getInstanceQuotas'> | undefined
  const getInstanceQuota = (instanceId: string): InstanceQuotaView | undefined => {
    const value = schedulerRef?.getInstanceQuotas().get(instanceId)
    reads.push({ phase, value })
    return value
  }

  const routeConfig = createRouteConfig({
    read: () => persisted,
    write: (next) => {
      writes.push(next)
      pendings.push(next)
    },
    instances: () => instances.map((instance) => ({ id: instance.id, label: instance.label, broken: false })),
  })

  /** 判定装配（三条出口与刷新链的唯一口径）。 */
  const evaluateRoute = createRouteEvaluator({ getConfig, getActive, getInstanceQuota, now: () => T0 })

  const evaluateCalls: { config: RouteConfig; verdict: RouteVerdict }[] = []
  let computeCount = 0
  const counted = (config: RouteConfig, discovery?: HarnessActiveProviders): RouteVerdict => {
    computeCount += 1
    const verdict = evaluateRoute(config, discovery)
    evaluateCalls.push({ config, verdict })
    return verdict
  }

  const rawStore = createRouteStore({ compute: () => counted(routeConfig.readRouteConfig()) })
  const storeWrites: RouteVerdict[] = []
  const routeStore: RouteStore = {
    update: (verdict) => {
      storeWrites.push(verdict)
      return rawStore.update(verdict)
    },
    current: () => rawStore.current(),
    recompute: () => rawStore.recompute(),
  }

  const fetchCounts = new Map<ChannelId, number>()
  const fetchBalance: FetchBalanceFn = async (binding) => {
    fetchCounts.set(binding.channelId, (fetchCounts.get(binding.channelId) ?? 0) + 1)
    const percent = remaining.get(binding.channelId as PanelProviderId) ?? 80
    return {
      providerId: binding.channelId,
      currency: null,
      status: 'ok',
      fetchedAt: T0,
      percentByWindow: {
        rolling: { percentUsed: 100 - percent },
        weekly: { percentUsed: 20 },
        monthly: { percentUsed: 20 },
      },
    } satisfies BalanceView
  }

  const scheduler = createScheduler({
    getConfig,
    getActive,
    fetchBalance,
    keyResolver: async () => 'sk-instance',
    now: () => T0,
    onRound: () => {
      routeStore.recompute()
    },
  })
  schedulerRef = scheduler

  const awaitRouteWrite = async (): Promise<void> => {
    const next = pendings.shift()
    if (next !== undefined) persisted = next
  }

  const deps: CostPanelRoutesDeps = {
    getConfig,
    getActive,
    getDiscovery: () => ({ activeRoutes: [], activeChannels, models: [] }),
    getBalances: () => scheduler.getBalances(),
    refreshNow: () => scheduler.refreshNow(),
    refreshProvider: (providerId) => scheduler.refreshProvider(providerId),
    getInstanceQuota,
    routeConfig,
    routeStore,
    evaluateRoute: counted,
    awaitRouteWrite,
  }

  return {
    deps,
    scheduler,
    routeStore,
    readRoute: makeRouteReadRoute(deps),
    entryRoute: makeRouteEntriesRoute(deps),
    limitModeRoute: makeRouteLimitModeRoute(deps),
    refreshRoute: makeRefreshRoute(deps),
    writes,
    persisted: () => persisted,
    computes: () => computeCount,
    evaluateCalls,
    storeWrites,
    setRemaining: (providerId, percent) => remaining.set(providerId, percent),
    fetchCount: (providerId) => fetchCounts.get(providerId) ?? 0,
    cardView: async (instanceId) => {
      const views = await buildInstanceViews(instances, deps, getActive())
      return views.find((view) => view.id === instanceId)
    },
    reads: () => [...reads],
    setPhase: (next) => {
      phase = next
    },
    verdict: () => routeStore.current(),
    call: async <T>(route: WebRoute, over: { method?: string; url?: string; body?: unknown } = {}) => {
      const { captured, res } = makeRes()
      await route.handler(makeReq(over), res)
      return { status: captured.status, body: (captured.body === '' ? {} : JSON.parse(captured.body)) as T }
    },
  }
}

describe('routes · 4.1 集成：写入与随后的读取同源', () => {
  it('POST /entries 的 config 与 verdict 同源；GET /route 的顺序与结论与写入一致且不重算', async () => {
    const h = harness({
      instances: [
        makeInstance(),
        makeInstance({ id: 'inst-b', label: '备用', sourceProviderId: 'command-code', kind: 'command-code' }),
      ],
      route: {
        entries: [entry({ id: 'route-a' }), entry({ id: 'route-b', instanceId: 'inst-b', model: 'gpt-5-mini' })],
        limitModeByInstance: {},
      },
      remaining: [
        ['opencode-go', 80],
        ['command-code', 80],
      ],
    })
    expect(h.verdict()).toBeUndefined()
    // 先跑一轮刷新把余额视图填上（否则条目按「额度状态缺失」判定，写入面看不出顺序差异）。
    await h.scheduler.refreshNow()
    expect(h.verdict()?.recommended?.entryId).toBe('route-a')
    const beforePost = h.computes()

    const posted = await h.call<RouteWriteResponse>(h.entryRoute, {
      method: 'POST',
      url: PATH_ROUTE_ENTRIES,
      body: { op: 'move', entry: { id: 'route-b', delta: -1 } },
    })
    expect(posted.status).toBe(200)

    // 同源判据 1：一次写入**恰好一次**判定（不是「算两遍再比相等」）。
    expect(h.computes()).toBe(beforePost + 1)
    // 同源判据 2：判定吃的就是同一响应回传的那份配置（逐字段相同）。
    const writeCall = h.evaluateCalls[h.evaluateCalls.length - 1]
    expect(writeCall?.config).toEqual(posted.body.config)
    // 同源判据 3：判定的**产物**原样覆盖内存态——写入面收到的结论与判定出参是同一个对象，
    expect(h.storeWrites[h.storeWrites.length - 1]).toBe(writeCall?.verdict)
    // 同源判据 4：内存态当前值 === 响应结论（此后工具面与读端点读的就是它）。
    expect(h.verdict()).toEqual(posted.body.verdict)
    // 同响应内：顺序（`config.entries`）与结论（`recommended`）一致——新首位当选。
    expect(posted.body.config.entries.map((row) => row.id)).toEqual(['route-b', 'route-a'])
    expect(posted.body.verdict.recommended?.entryId).toBe('route-b')

    // 随后读取：顺序与结论与写入一致，且判定计数**不增**（直读内存态，不各自重算）。
    const read = await h.call<RouteReadResponse>(h.readRoute)
    expect(read.status).toBe(200)
    expect(read.body.config.entries.map((row) => row.id)).toEqual(['route-b', 'route-a'])
    expect(read.body.verdict).toEqual(posted.body.verdict)
    expect(h.computes()).toBe(beforePost + 1)
    expect(h.verdict()).toEqual(read.body.verdict)
    expect(h.persisted().entries.map((row) => row.id)).toEqual(['route-b', 'route-a'])
    expect(h.writes).toHaveLength(1)
  })
})

describe('routes · 4.1 集成：刷新不产生配置副作用', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('定时刷新只更新余额视图与结论：配置快照逐字段相同、写入缝零调用、落盘值未变', async () => {
    vi.useFakeTimers()
    const refreshMs = 60_000
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      remaining: [['opencode-go', 80]],
      refreshMs,
    })

    h.scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(h.verdict()?.recommended?.entryId).toBe('route-a')
    expect(h.computes()).toBe(1)
    expect(h.fetchCount('opencode-go')).toBe(1)

    const configBefore = snapshot(h.persisted())
    const storedBefore = h.persisted()
    const writesBefore = h.writes.length

    h.setRemaining('opencode-go', 10)
    await vi.advanceTimersByTimeAsync(refreshMs)

    expect(h.scheduler.getInstanceQuotas().get('inst-a')?.windows?.[0]).toEqual({
      dimension: 'rolling',
      remainingPercent: 10,
    })
    expect(h.verdict()?.recommended).toBeUndefined()
    expect(h.verdict()?.skipped).toEqual([{ entryId: 'route-a', skipReason: 'threshold-reached' }])
    expect(h.computes()).toBe(2)
    expect(h.fetchCount('opencode-go')).toBe(2)

    expect(snapshot(h.persisted())).toEqual(configBefore)
    expect(h.writes).toHaveLength(writesBefore)
    expect(h.writes).toHaveLength(0)
    expect(h.persisted()).toBe(storedBefore)

    // 读端点读到的是这一份内存态：结论一致且不重算，配置仍是原样。
    const read = await h.call<RouteReadResponse>(h.readRoute)
    expect(read.status).toBe(200)
    expect(read.body.verdict).toEqual(h.verdict())
    expect(read.body.config.entries.map((row) => row.id)).toEqual(['route-a'])
    expect(h.computes()).toBe(2)

    h.scheduler.stop()
  })

  it('手动刷新（POST /refresh）同样只更新余额视图与结论：配置零写入', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      remaining: [['opencode-go', 80]],
    })
    await h.scheduler.refreshNow()
    expect(h.verdict()?.recommended?.entryId).toBe('route-a')

    const configBefore = snapshot(h.persisted())
    const storedBefore = h.persisted()
    const before = { writes: h.writes.length, computes: h.computes(), fetches: h.fetchCount('opencode-go') }

    h.setRemaining('opencode-go', 10)
    const refreshed = await h.call<{ ok: boolean; instances: InstanceStateView[] }>(h.refreshRoute, {
      method: 'POST',
      url: '/api/dsh-cost-panel/refresh',
    })
    expect(refreshed.status).toBe(200)
    expect(refreshed.body.ok).toBe(true)
    expect(refreshed.body.instances[0]?.quota?.windows?.[0]).toEqual({
      dimension: 'rolling',
      remainingPercent: 10,
    })
    expect(h.verdict()?.skipped).toEqual([{ entryId: 'route-a', skipReason: 'threshold-reached' }])
    expect(h.computes()).toBe(before.computes + 1)
    expect(h.fetchCount('opencode-go')).toBe(before.fetches + 1)

    expect(snapshot(h.persisted())).toEqual(configBefore)
    expect(h.writes).toHaveLength(before.writes)
    expect(h.writes).toHaveLength(0)
    expect(h.persisted()).toBe(storedBefore)

    // 读端点与内存态一致、仍不重算。
    const read = await h.call<RouteReadResponse>(h.readRoute)
    expect(read.body.verdict).toEqual(h.verdict())
    expect(h.computes()).toBe(before.computes + 1)
  })
})

describe('routes · 4.1 集成：设置卡与路由列表同源', () => {
  it('两处读到的是同一个 InstanceQuotaView 对象；额度一翻转，两处结论同时翻转且零重算', async () => {
    const h = harness({ route: { entries: [entry()], limitModeByInstance: {} }, remaining: [['opencode-go', 80]] })

    h.setPhase('round')
    await h.scheduler.refreshNow()
    const roundRead = h.reads().find((read) => read.phase === 'round')
    expect(roundRead?.value?.status).toBe('ok')

    h.setPhase('card')
    const card = await h.cardView('inst-a')
    const cardRead = h.reads().find((read) => read.phase === 'card')
    // 同源判据：两处拿到的是**同一个对象**（不是各自算一份碰巧相等的读数）。
    expect(cardRead?.value).toBe(roundRead?.value)
    expect(card?.quota).toBe(roundRead?.value)

    expect(card?.quota?.windows?.find((row) => row.dimension === 'rolling')).toEqual({
      dimension: 'rolling',
      remainingPercent: 80,
    })
    const healthy = await h.call<RouteReadResponse>(h.readRoute)
    expect(healthy.body.verdict.recommended?.entryId).toBe('route-a')
    expect(healthy.body.verdict.skipped).toEqual([])

    // 第二轮：新余额滚动剩 10%（低于实例自身下限 20%）——两处必须同时翻转。
    h.setRemaining('opencode-go', 10)
    h.setPhase('round')
    await h.scheduler.refreshNow()
    const roundReads = h.reads().filter((read) => read.phase === 'round')
    const roundRead2 = roundReads[roundReads.length - 1]

    h.setPhase('card')
    const card2 = await h.cardView('inst-a')
    const cardReads = h.reads().filter((read) => read.phase === 'card')
    const cardRead2 = cardReads[cardReads.length - 1]
    expect(cardRead2?.value).toBe(roundRead2?.value)
    expect(card2?.quota?.windows?.find((row) => row.dimension === 'rolling')).toEqual({
      dimension: 'rolling',
      remainingPercent: 10,
    })
    const low = await h.call<RouteReadResponse>(h.readRoute)
    expect(low.body.verdict.recommended).toBeUndefined()
    expect(low.body.verdict.skipped).toEqual([{ entryId: 'route-a', skipReason: 'threshold-reached' }])

    expect(h.fetchCount('opencode-go')).toBe(2)
    expect(h.computes()).toBe(2)
  })
})
