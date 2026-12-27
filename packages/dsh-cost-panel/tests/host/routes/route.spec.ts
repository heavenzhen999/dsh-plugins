/**
 * 路由 REST 端点的契约测试：三条端点各交出一份「配置 + 同源结论」（读、判定、写）。
 *
 * 判据面是「装配关系」而不是单点输出：读端点直读不重算、一次组装只取一次发现、写入口只**发起**落盘而由 `awaitRouteWrite` 提交。
 *
 * @module dsh-cost-panel/tests/host/routes/route
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import type {
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  ModelCandidate,
  PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { InstanceQuotaView } from '../../../src/shared/protocol.ts'
import type { RouteConfig, RouteVerdict } from '../../../src/shared/route.ts'
import { createRouteConfig } from '../../../src/host/behaviors/route-config.ts'
import { createRouteStore, projectRouteVerdict, type RouteStore } from '../../../src/host/behaviors/route-store.ts'
import type {
  DiscoveredChannel,
  HarnessActiveProviders,
  HarnessDiscovery,
} from '../../../src/host/behaviors/harness-providers.ts'
import {
  PATH_ROUTE,
  PATH_ROUTE_ENTRIES,
  PATH_ROUTE_LIMIT_MODE,
  createRouteEvaluator,
  type RouteReadResponse,
  type RouteWriteResponse,
} from '../../../src/host/routes/route-domain.ts'
import { makeRouteReadRoute } from '../../../src/host/routes/route.ts'
import { makeRouteEntriesRoute } from '../../../src/host/routes/entries.ts'
import { makeRouteLimitModeRoute } from '../../../src/host/routes/limit-mode.ts'
import type { CostPanelRoutesDeps, ModelCatalogLike } from '../../../src/host/routes/route-face.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

const OFF_PEAK_MS = Date.parse('2026-11-21T12:00:00+08:00')
const PEAK_MS = Date.parse('2026-11-19T10:00:00+08:00')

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
    refreshMs: 300_000,
    configProviders: [makeInstance()],
    route: emptyRoute(),
    ...over,
  }
}

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

function emptyRoute(): RouteConfig {
  return { entries: [], limitModeByInstance: {} }
}

function entry(over: Partial<RouteConfig['entries'][number]> = {}): RouteConfig['entries'][number] {
  return { id: 'route-1', instanceId: 'inst-a', model: 'deepseek-v4-pro', window: 'both', ...over }
}

function quota(over: Partial<InstanceQuotaView> = {}): InstanceQuotaView {
  return {
    status: 'ok',
    fetchedAt: 1_700_000_000_000,
    windows: [
      { dimension: 'rolling', remainingPercent: 80 },
      { dimension: 'weekly', remainingPercent: 90 },
      { dimension: 'monthly', remainingPercent: 95 },
    ],
    ...over,
  }
}

function lowRollingQuota(): InstanceQuotaView {
  return quota({
    windows: [
      { dimension: 'rolling', remainingPercent: 10 },
      { dimension: 'weekly', remainingPercent: 50 },
      { dimension: 'monthly', remainingPercent: 50 },
    ],
  })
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

function makeReq(
  over: {
    method?: string
    url?: string
    body?: unknown
    raw?: string
    localAddress?: string
    headers?: Record<string, string | undefined>
  } = {},
): IncomingMessage {
  const payload = over.raw ?? (over.body === undefined ? '' : JSON.stringify(over.body))
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: over.method ?? 'GET',
    url: over.url ?? PATH_ROUTE,
    headers: { host: '127.0.0.1:3080', ...over.headers },
    socket: { localAddress: over.localAddress ?? '127.0.0.1', remoteAddress: '192.168.31.50' },
  }) as unknown as IncomingMessage
}

const json = (captured: Captured): Record<string, unknown> => JSON.parse(captured.body) as Record<string, unknown>

interface Harness {
  deps: CostPanelRoutesDeps
  routeConfig: ReturnType<typeof createRouteConfig>
  routeStore: RouteStore
  writes: RouteConfig[]
  stored(): unknown
  routes: WebRoute[]
  /** 判定被调用的次数（读端点「直读不重算」的判据）。 */
  computes(): number
  discoveries(): number
  activeCalls(): number
}

/**
 * 装配一份端点依赖面：落盘替身的口径与真实写缝一致——写入口只发起，`awaitRouteWrite` 成功才提交，失败时一个字节都不推进。
 */
function harness(
  options: {
    instances?: ConfigProviderInstance[]
    route?: RouteConfig
    quotaOf?: (instanceId: string) => InstanceQuotaView | undefined
    activeChannelIds?: ChannelId[]
    models?: ModelCandidate[]
    catalog?: ModelCatalogLike | 'throws'
    now?: number
    writeFails?: boolean
    evaluateThrows?: boolean
    omit?: 'routeConfig' | 'routeStore' | 'evaluateRoute' | 'awaitRouteWrite'
  } = {},
): Harness {
  const instances = options.instances ?? [makeInstance()]
  const activeChannels: DiscoveredChannel[] = (options.activeChannelIds ?? ['deepseek']).map((id) => ({
    id,
    baseUrl: null,
    account: false,
  }))
  const now = options.now ?? OFF_PEAK_MS
  const writes: RouteConfig[] = []
  /**
   * 在途落盘（与真实写缝同口径）：用 FIFO 而非单槽——单槽会让替身自己复刻「最近一次」的串号语义，端点侧的配对错误反而测不出来。
   */
  const pendings: RouteConfig[] = []
  let persisted: unknown = options.route ?? emptyRoute()

  const getConfig = (): ConfigValues => baseConfig({ configProviders: instances, route: persisted as RouteConfig })

  let activeCalls = 0
  const getActive = (): HarnessActiveProviders => {
    activeCalls += 1
    return { activeRoutes: [], activeChannels }
  }

  let discoveryCount = 0
  const models: ModelCandidate[] = [...(options.models ?? [{ provider: 'deepseek', model: 'deepseek-v4-pro' }])]
  const getDiscovery = (): HarnessDiscovery => {
    discoveryCount += 1
    return { activeRoutes: [], activeChannels, models }
  }

  const routeConfig = createRouteConfig({
    read: () => persisted,
    write: (next) => {
      writes.push(next)
      pendings.push(next)
    },
    instances: () => instances.map((instance) => ({ id: instance.id, label: instance.label, broken: false })),
  })

  const evaluate = createRouteEvaluator({
    getConfig,
    getActive,
    getInstanceQuota: options.quotaOf ?? (() => quota()),
    now: () => now,
  })

  let evaluateCount = 0
  const counted = (routeConfig: RouteConfig, discovery?: HarnessActiveProviders): RouteVerdict => {
    evaluateCount += 1
    return evaluate(routeConfig, discovery)
  }

  const routeStore = createRouteStore({ compute: () => counted(routeConfig.readRouteConfig()) })

  const awaitRouteWrite = async (): Promise<void> => {
    const next = pendings.shift()
    if (options.writeFails === true) throw new Error('persist failed')
    if (next !== undefined) persisted = next
  }

  const deps: CostPanelRoutesDeps = {
    getConfig,
    getActive,
    getDiscovery,
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    ...(options.catalog === undefined
      ? {}
      : {
          getModelCatalog: async (): Promise<ModelCatalogLike | undefined> => {
            if (options.catalog === 'throws') throw new Error('catalog failed')
            return options.catalog
          },
        }),
    ...(options.omit === 'routeConfig' ? {} : { routeConfig }),
    ...(options.omit === 'routeStore' ? {} : { routeStore }),
    ...(options.omit === 'evaluateRoute'
      ? {}
      : {
          evaluateRoute:
            options.evaluateThrows === true
              ? (): RouteVerdict => {
                  throw new Error('evaluate failed')
                }
              : counted,
        }),
    ...(options.omit === 'awaitRouteWrite' ? {} : { awaitRouteWrite }),
  }

  return {
    deps,
    routeConfig,
    routeStore,
    writes,
    stored: () => persisted,
    routes: [makeRouteReadRoute(deps), makeRouteEntriesRoute(deps), makeRouteLimitModeRoute(deps)],
    computes: () => evaluateCount,
    discoveries: () => discoveryCount,
    activeCalls: () => activeCalls,
  }
}

async function call(
  route: WebRoute | undefined,
  req: IncomingMessage,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const { captured, res } = makeRes()
  await route?.handler(req, res)
  return { status: captured.status, body: captured.body === '' ? {} : json(captured) }
}

describe('routes · 路径常量', () => {
  it('三条路径与浏览器侧封装（client/behaviors/route-api.ts）逐字一致', () => {
    // 契约常量在 host 侧自持（routes 不得反向依赖 client），故用字面值钉死两侧一致。
    expect(PATH_ROUTE).toBe('/api/dsh-cost-panel/route')
    expect(PATH_ROUTE_ENTRIES).toBe('/api/dsh-cost-panel/route/entries')
    expect(PATH_ROUTE_LIMIT_MODE).toBe('/api/dsh-cost-panel/route/limit-mode')
  })
})

describe('routes · GET /route', () => {
  it('200 + 五段：config / verdict / tier / models / instances', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      instances: [
        makeInstance(),
        makeInstance({ id: 'inst-b', label: '备', sourceProviderId: 'openrouter', kind: 'openrouter' }),
      ],
      models: [
        { provider: 'deepseek', model: 'deepseek-v4-pro' },
        { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
      ],
    })
    const { status, body } = await call(h.routes[0], makeReq())

    expect(status).toBe(200)
    const payload = body as unknown as RouteReadResponse
    expect(payload.config).toStrictEqual({ entries: [entry()], limitModeByInstance: {} })
    expect(payload.tier).toBe('offPeak')
    expect(payload.verdict.tier).toBe('offPeak')
    expect(payload.models).toStrictEqual([
      { provider: 'deepseek', model: 'deepseek-v4-pro' },
      { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
    ])
    expect(payload.instances).toStrictEqual([
      { id: 'inst-a', label: '主订阅', sourceProviderId: 'deepseek', kind: 'deepseek', broken: false },
      { id: 'inst-b', label: '备', sourceProviderId: 'openrouter', kind: 'openrouter', broken: true },
    ])
  })

  it('当前时段取自既有峰谷判定函数：周四 10:00 → peak，周六 12:00 → offPeak', async () => {
    const peak = harness({ now: PEAK_MS })
    const offPeak = harness({ now: OFF_PEAK_MS })

    expect((await call(peak.routes[0], makeReq())).body['tier']).toBe('peak')
    expect((await call(offPeak.routes[0], makeReq())).body['tier']).toBe('offPeak')
  })

  it('时段声明参与判定：仅忙时条目在闲时被判 out-of-window（需求 2.3 / 2.5）', async () => {
    const h = harness({
      route: { entries: [entry({ window: 'peak' })], limitModeByInstance: {} },
      now: OFF_PEAK_MS,
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.verdict.recommended).toBeUndefined()
    expect(payload.verdict.skipped).toStrictEqual([{ entryId: 'route-1', skipReason: 'out-of-window' }])
  })

  it('空列表：entriesEmpty=true 且 skipped 为空（与「全被跳过」区分）', async () => {
    const payload = (await call(harness().routes[0], makeReq())).body as unknown as RouteReadResponse
    expect(payload.verdict).toStrictEqual({ tier: 'offPeak', entriesEmpty: true, skipped: [] })
  })

  it('跨面同源：返回的结论 === route-store 当前值的白名单投影', async () => {
    const h = harness({ route: { entries: [entry(), entry({ id: 'route-2', model: 'x' })], limitModeByInstance: {} } })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.verdict).toStrictEqual(projectRouteVerdict(h.routeStore.current() as RouteVerdict))
    expect(payload.verdict.skipped).toStrictEqual([{ entryId: 'route-2', skipReason: 'lower-priority' }])
  })

  it('直读内存态：稳态下连续两次读取不各自重算（重算只由刷新链与写端点触发）', async () => {
    const h = harness({ route: { entries: [entry()], limitModeByInstance: {} } })
    await call(h.routes[0], makeReq())
    const afterFirst = h.computes()
    expect(afterFirst).toBe(1)

    const second = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse
    expect(h.computes()).toBe(afterFirst)
    expect(second.verdict).toStrictEqual(projectRouteVerdict(h.routeStore.current() as RouteVerdict))
  })

  it('非 GET → 405；非 loopback → 403', async () => {
    const h = harness()
    const post = await call(h.routes[0], makeReq({ method: 'POST' }))
    expect(post.status).toBe(405)
    expect(post.body).toStrictEqual({ error: { code: 'method-not-allowed' } })

    const denied = await call(h.routes[0], makeReq({ headers: { host: 'evil.example.com' } }))
    expect(denied.status).toBe(403)
    expect(denied.body).toStrictEqual({ error: { code: 'loopback-denied' } })
  })

  it('思考等级：catalog 的 efforts 按 (provider, model) 精确附到候选，不匹配者不带该字段', async () => {
    const h = harness({
      models: [
        { provider: 'deepseek-official', model: 'deepseek-v4-pro' },
        { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
        { provider: 'deepseek-official', model: 'deepseek-v4-lite' },
      ],
      catalog: {
        groups: [
          {
            id: 'deepseek-official',
            models: [
              {
                id: 'deepseek-v4-pro',
                reasoning: {
                  efforts: [
                    { id: 'low', name: '低' },
                    { id: 'high', name: '高' },
                  ],
                  defaultEffort: 'high',
                },
              },
              // 同通道下别的模型的等级不得串到别的候选上。
              { id: 'deepseek-v4-max', reasoning: { efforts: [{ id: 'max', name: '最大' }] } },
              // 有候选、但该模型没有能力声明 → 候选不带 efforts（不伪造）。
              { id: 'deepseek-v4-lite' },
            ],
          },
          // 面板成员不同（open-design）：模型名相同也不得附到 opencode-go 的候选上。
          {
            id: 'open-design',
            models: [{ id: 'deepseek-v4.1-flash', reasoning: { efforts: [{ id: 'medium', name: '中' }] } }],
          },
        ],
      },
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.models).toStrictEqual([
      {
        provider: 'deepseek-official',
        model: 'deepseek-v4-pro',
        efforts: [
          { id: 'low', name: '低' },
          { id: 'high', name: '高' },
        ],
        defaultEffort: 'high',
      },
      { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
      { provider: 'deepseek-official', model: 'deepseek-v4-lite' },
    ])
  })

  it('思考等级：能力目录读失败 → 端点照常 200，候选不带 efforts', async () => {
    const h = harness({
      models: [{ provider: 'deepseek', model: 'deepseek-v4-pro' }],
      catalog: 'throws',
    })
    const { status, body } = await call(h.routes[0], makeReq())

    expect(status).toBe(200)
    expect((body as unknown as RouteReadResponse).models).toStrictEqual([
      { provider: 'deepseek', model: 'deepseek-v4-pro' },
    ])
  })

  it('路由依赖未装配 → 500 internal-error 信封', async () => {
    const missing = await call(harness({ omit: 'routeConfig' }).routes[0], makeReq())
    expect(missing.status).toBe(500)
    expect(missing.body).toStrictEqual({ error: { code: 'internal-error' } })
  })

  it('取数面抛错 → 500 internal-error（不泄漏异常文本）', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      quotaOf: () => {
        throw new Error('sk-MUST-NOT-LEAK')
      },
    })
    const { captured, res } = makeRes()
    await h.routes[0]?.handler(makeReq(), res)

    expect(captured.status).toBe(500)
    expect(captured.body).not.toContain('sk-MUST-NOT-LEAK')
    expect(json(captured)).toStrictEqual({ error: { code: 'internal-error' } })
  })
})

describe('routes · POST /route/entries', () => {
  it('add：200 + 新配置含生成 id，结论同步反映（entriesEmpty 不再为真）', async () => {
    const h = harness()
    const { status, body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'add', entry: { instanceId: 'inst-a', model: 'deepseek-v4-pro', window: 'both' } },
      }),
    )

    expect(status).toBe(200)
    const payload = body as unknown as RouteWriteResponse
    expect(payload.config.entries).toHaveLength(1)
    expect(payload.config.entries[0]?.instanceId).toBe('inst-a')
    expect(payload.config.entries[0]?.id).toMatch(/^route-\d+$/)
    expect(payload.verdict.entriesEmpty).toBe(false)
    expect(payload.verdict.recommended?.model).toBe('deepseek-v4-pro')
    expect(h.writes).toStrictEqual([payload.config])
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(payload.config)
  })

  it('update：只改目标条目的模型，其余字段与条目保持原值', async () => {
    const h = harness({
      route: { entries: [entry({ id: 'route-1' }), entry({ id: 'route-2', model: 'm2' })], limitModeByInstance: {} },
    })
    const { status, body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'update', entry: { id: 'route-1', model: 'deepseek-chat' } },
      }),
    )

    expect(status).toBe(200)
    const payload = body as unknown as RouteWriteResponse
    expect(payload.config.entries).toStrictEqual([
      entry({ id: 'route-1', model: 'deepseek-chat' }),
      entry({ id: 'route-2', model: 'm2' }),
    ])
  })

  it('remove：只删目标条目，其余相对顺序不变（需求 4.2）', async () => {
    const h = harness({
      route: {
        entries: [entry({ id: 'route-1' }), entry({ id: 'route-2' }), entry({ id: 'route-3' })],
        limitModeByInstance: {},
      },
    })
    const { body } = await call(
      h.routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body: { op: 'remove', entry: { id: 'route-2' } } }),
    )

    expect((body as unknown as RouteWriteResponse).config.entries.map((row) => row.id)).toStrictEqual([
      'route-1',
      'route-3',
    ])
  })

  it('move：上移后位次与结论同源（响应里的推荐即新顺序的第一条）', async () => {
    const h = harness({
      route: {
        entries: [entry({ id: 'route-1', model: 'm1' }), entry({ id: 'route-2', model: 'm2' })],
        limitModeByInstance: {},
      },
    })
    const before = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse
    expect(before.verdict.recommended?.entryId).toBe('route-1')

    const { body } = await call(
      h.routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body: { op: 'move', entry: { id: 'route-2', delta: -1 } } }),
    )
    const payload = body as unknown as RouteWriteResponse

    expect(payload.config.entries.map((row) => row.id)).toStrictEqual(['route-2', 'route-1'])
    expect(payload.verdict.recommended?.entryId).toBe('route-2')
    expect(payload.verdict).toStrictEqual(projectRouteVerdict(h.routeStore.current() as RouteVerdict))
  })

  it('四类 op 的成功用例都不改其他配置段（limitModeByInstance 原样带过）', async () => {
    const h = harness({
      instances: [makeInstance(), makeInstance({ id: 'inst-b', label: '备' })],
      route: { entries: [entry()], limitModeByInstance: { 'inst-b': 'unavailable' } },
    })
    const { body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'add', entry: { instanceId: 'inst-b', model: 'm2' } },
      }),
    )
    expect((body as unknown as RouteWriteResponse).config.limitModeByInstance).toStrictEqual({
      'inst-b': 'unavailable',
    })
  })

  it('body 非 JSON 对象 → 400 bad-request，写缝零调用', async () => {
    const h = harness()
    const { status, body } = await call(
      h.routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, raw: 'not-json' }),
    )

    expect(status).toBe(400)
    expect(body).toStrictEqual({ error: { code: 'bad-request', detail: 'request body must be a JSON object' } })
    expect(h.writes).toHaveLength(0)
  })

  it('未知 op → 400 bad-request（op 闭集）', async () => {
    const h = harness()
    const { status, body } = await call(
      h.routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body: { op: 'swap', entry: { id: 'route-1' } } }),
    )

    expect(status).toBe(400)
    expect((body['error'] as Record<string, unknown>)['code']).toBe('bad-request')
    expect(h.writes).toHaveLength(0)
  })

  it('add 缺 model / move delta 非 ±1 / update 缺 id → 各 400，配置保持原值', async () => {
    const initial: RouteConfig = { entries: [entry()], limitModeByInstance: {} }
    const cases: unknown[] = [
      { op: 'add', entry: { instanceId: 'inst-a' } },
      { op: 'move', entry: { id: 'route-1', delta: 2 } },
      { op: 'update', entry: { model: 'x' } },
      { op: 'remove', entry: {} },
    ]
    for (const body of cases) {
      const h = harness({ route: initial })
      const { status } = await call(h.routes[1], makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body }))

      expect(status, JSON.stringify(body)).toBe(400)
      expect(h.writes, JSON.stringify(body)).toHaveLength(0)
      expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
    }
  })

  it('add 指向不存在的实例 → 409 instance-not-found，配置保持原值', async () => {
    const initial = emptyRoute()
    const h = harness({ route: initial })
    const { status, body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'add', entry: { instanceId: 'ghost', model: 'm1' } },
      }),
    )

    expect(status).toBe(409)
    expect(body).toStrictEqual({ error: { code: 'instance-not-found', detail: 'ghost' } })
    expect(h.writes).toHaveLength(0)
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
  })

  it('落盘失败 → 500 write-failed，读面与内存态都保持原值', async () => {
    const initial = emptyRoute()
    const h = harness({ route: initial, writeFails: true })
    const before = h.routeStore.recompute()

    const { status, body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'add', entry: { instanceId: 'inst-a', model: 'm1' } },
      }),
    )

    expect(status).toBe(500)
    expect(body).toStrictEqual({ error: { code: 'write-failed' } })
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
    expect(h.routeStore.current()).toStrictEqual(before)
  })

  it('路由依赖未装配 → 500 internal-error', async () => {
    const missing = await call(
      harness({ omit: 'routeStore' }).routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body: { op: 'remove', entry: { id: 'route-1' } } }),
    )
    expect(missing.status).toBe(500)
    expect(missing.body).toStrictEqual({ error: { code: 'internal-error' } })
  })

  it('幂等空操作不落盘：删除未知条目 id → 200 且写缝零调用', async () => {
    const initial: RouteConfig = { entries: [entry()], limitModeByInstance: {} }
    const h = harness({ route: initial })
    const { status, body } = await call(
      h.routes[1],
      makeReq({ method: 'POST', url: PATH_ROUTE_ENTRIES, body: { op: 'remove', entry: { id: 'route-999' } } }),
    )

    expect(status).toBe(200)
    expect((body as unknown as RouteWriteResponse).config).toStrictEqual(initial)
    expect(h.writes).toHaveLength(0)
  })
})

describe('routes · POST /route/limit-mode', () => {
  it('写阈值档 → 同一响应里的判定为 threshold-reached（10% < 默认下限 20%）', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      quotaOf: () => lowRollingQuota(),
    })
    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'threshold' } }),
    )

    expect(status).toBe(200)
    const payload = body as unknown as RouteWriteResponse
    expect(payload.config.limitModeByInstance).toStrictEqual({ 'inst-a': 'threshold' })
    expect(payload.verdict.recommended).toBeUndefined()
    expect(payload.verdict.skipped).toStrictEqual([{ entryId: 'route-1', skipReason: 'threshold-reached' }])
  })

  it('改不可用限制 → 同一响应里的判定已反映新口径（同一视图变为可用，需求 3.6）', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: { 'inst-a': 'threshold' } },
      quotaOf: () => lowRollingQuota(),
    })
    const { body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'unavailable' } }),
    )
    const payload = body as unknown as RouteWriteResponse

    expect(payload.config.limitModeByInstance).toStrictEqual({ 'inst-a': 'unavailable' })
    expect(payload.verdict.recommended?.entryId).toBe('route-1')
    expect(payload.verdict).toStrictEqual(projectRouteVerdict(h.routeStore.current() as RouteVerdict))
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(payload.config)
  })

  it('未知 mode → 400，配置保持原值', async () => {
    const initial: RouteConfig = { entries: [entry()], limitModeByInstance: {} }
    const h = harness({ route: initial })
    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'sometimes' } }),
    )

    expect(status).toBe(400)
    expect((body['error'] as Record<string, unknown>)['code']).toBe('bad-request')
    expect(h.writes).toHaveLength(0)
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
  })

  it('实例不存在 → 409 instance-not-found（端点自判，不信 route-config 的返回值）', async () => {
    const initial: RouteConfig = { entries: [entry()], limitModeByInstance: {} }
    const h = harness({ route: initial })
    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'ghost', mode: 'unavailable' } }),
    )

    expect(status).toBe(409)
    expect(body).toStrictEqual({ error: { code: 'instance-not-found', detail: 'ghost' } })
    expect(h.writes).toHaveLength(0)
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
  })

  it('落盘失败 → 500 write-failed，配置与内存态保持原值', async () => {
    const initial: RouteConfig = { entries: [entry()], limitModeByInstance: { 'inst-a': 'threshold' } }
    const h = harness({ route: initial, writeFails: true, quotaOf: () => lowRollingQuota() })
    const before = h.routeStore.recompute()

    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'unavailable' } }),
    )

    expect(status).toBe(500)
    expect(body).toStrictEqual({ error: { code: 'write-failed' } })
    expect(h.routeConfig.readRouteConfig()).toStrictEqual(initial)
    expect(h.routeStore.current()).toStrictEqual(before)
  })

  it('路由依赖未装配 → 500 internal-error', async () => {
    const missing = await call(
      harness({ omit: 'evaluateRoute' }).routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'threshold' } }),
    )
    expect(missing.status).toBe(500)
    expect(missing.body).toStrictEqual({ error: { code: 'internal-error' } })
  })
})

describe('routes · 一次组装一次发现', () => {
  it('GET 的 models 与 instances.broken 同源：一份发现快照，只取一次', async () => {
    const h = harness({
      route: { entries: [entry()], limitModeByInstance: {} },
      instances: [
        makeInstance(),
        makeInstance({ id: 'inst-b', label: '备', sourceProviderId: 'openrouter', kind: 'openrouter' }),
      ],
      activeChannelIds: ['deepseek'],
      models: [
        { provider: 'deepseek', model: 'deepseek-v4-pro' },
        { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
      ],
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.verdict.recommended?.entryId).toBe('route-1')
    expect(h.discoveries()).toBe(1)
    expect(h.activeCalls()).toBe(0)
    expect(payload.models).toStrictEqual([
      { provider: 'deepseek', model: 'deepseek-v4-pro' },
      { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
    ])
    expect(payload.instances.map((item) => item.broken)).toStrictEqual([false, true])
  })

  it('空列表同样只取一次发现（按需取数不等于跳过组装）', async () => {
    const h = harness()
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.verdict.entriesEmpty).toBe(true)
    expect(h.discoveries()).toBe(1)
    expect(h.activeCalls()).toBe(0)
  })

  it('内存态已在：读端点不重算，但发现快照照旧只取一次', async () => {
    const h = harness({ route: { entries: [entry()], limitModeByInstance: {} } })
    await call(h.routes[0], makeReq())
    const after = h.computes()
    await call(h.routes[0], makeReq())

    expect(h.computes()).toBe(after)
    expect(h.discoveries()).toBe(2)
  })
})

describe('routes · 写端点缺落盘等待面', () => {
  it('条目写端点缺 awaitRouteWrite → 500 internal-error，且一个字节都不落', async () => {
    const h = harness({ omit: 'awaitRouteWrite' })
    const { status, body } = await call(
      h.routes[1],
      makeReq({
        method: 'POST',
        url: PATH_ROUTE_ENTRIES,
        body: { op: 'add', entry: { instanceId: 'inst-a', model: 'deepseek-v4-pro', window: 'both' } },
      }),
    )

    expect(status).toBe(500)
    expect(body).toStrictEqual({ error: { code: 'internal-error' } })
    expect(h.writes).toHaveLength(0)
  })

  it('限制模式写端点缺 awaitRouteWrite → 500 internal-error', async () => {
    const h = harness({ omit: 'awaitRouteWrite' })
    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'threshold' } }),
    )

    expect(status).toBe(500)
    expect(body).toStrictEqual({ error: { code: 'internal-error' } })
    expect(h.writes).toHaveLength(0)
  })

  it('读端点不需要落盘等待面（缺省照旧 200，读面不因写面缺装配而失效）', async () => {
    const h = harness({ omit: 'awaitRouteWrite' })
    expect((await call(h.routes[0], makeReq())).status).toBe(200)
  })
})

describe('routes · 判定抛错时的配置口径', () => {
  it('判定抛错 → 500 internal-error；配置为已写入值、内存态不覆盖', async () => {
    const h = harness({ evaluateThrows: true })
    const before = h.routeStore.current()
    const { status, body } = await call(
      h.routes[2],
      makeReq({ method: 'POST', url: PATH_ROUTE_LIMIT_MODE, body: { instanceId: 'inst-a', mode: 'threshold' } }),
    )

    expect(status).toBe(500)
    expect(body).toStrictEqual({ error: { code: 'internal-error' } })
    expect(h.stored()).toStrictEqual({ entries: [], limitModeByInstance: { 'inst-a': 'threshold' } })
    expect(h.routeStore.current()).toStrictEqual(before)
  })
})

describe('routes · 档位来源口径', () => {
  it('无闲时窗口的家（offPeak: null）→ 档位 flat，与 /state 对齐', async () => {
    const h = harness({
      instances: [makeInstance({ sourceProviderId: 'openrouter', kind: 'openrouter' })],
      activeChannelIds: ['openrouter'],
      now: OFF_PEAK_MS,
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.tier).toBe('flat')
    expect(payload.verdict.tier).toBe('flat')
  })

  it('无对应预设的家 → 档位 flat（判定不了峰谷就不回显忙/闲）', async () => {
    const h = harness({
      instances: [makeInstance({ sourceProviderId: 'command-code', kind: 'command-code' })],
      activeChannelIds: ['command-code'],
      now: PEAK_MS,
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.tier).toBe('flat')
  })

  it('混装实例且首个为无闲时窗口家：flat 下时段受限条目仍参与路由（不判 out-of-window）', async () => {
    const h = harness({
      instances: [
        makeInstance({ id: 'inst-a', sourceProviderId: 'openrouter', kind: 'openrouter' }),
        makeInstance({ id: 'inst-b', label: '主订阅' }),
      ],
      activeChannelIds: ['openrouter', 'deepseek'],
      now: OFF_PEAK_MS,
      route: { entries: [entry({ instanceId: 'inst-b', window: 'offPeak' })], limitModeByInstance: {} },
    })
    const payload = (await call(h.routes[0], makeReq())).body as unknown as RouteReadResponse

    expect(payload.tier).toBe('flat')
    expect(payload.verdict.recommended?.entryId).toBe('route-1')
    expect(payload.verdict.skipped).toStrictEqual([])
  })
})

describe('routes · 非预置通道', () => {
  it('实例绑非预置通道：GET /route 照常 200，实例选择项原样带该通道标识', async () => {
    const h = harness({
      instances: [
        makeInstance({ id: 'inst-a', label: '自建', sourceProviderId: 'opencode-go-2', kind: 'opencode-go' }),
      ],
      activeChannelIds: ['opencode-go-2'],
      route: { entries: [entry()], limitModeByInstance: {} },
    })
    const { status, body } = await call(h.routes[0], makeReq())

    expect(status).toBe(200)
    const payload = body as unknown as RouteReadResponse
    expect(payload.instances).toStrictEqual([
      { id: 'inst-a', label: '自建', sourceProviderId: 'opencode-go-2', kind: 'opencode-go', broken: false },
    ])
    expect(payload.verdict.recommended?.entryId).toBe('route-1')
  })

  it('思考等级按通道标识精确匹配：能力目录的 group id 就是通道标识，非预置通道照常命中', async () => {
    const h = harness({
      instances: [makeInstance({ id: 'inst-a', sourceProviderId: 'opencode-go-2', kind: 'opencode-go' })],
      activeChannelIds: ['opencode-go-2'],
      models: [{ provider: 'opencode-go-2', model: 'deepseek-v4.1-flash' }],
      catalog: {
        groups: [
          {
            id: 'opencode-go-2',
            models: [{ id: 'deepseek-v4.1-flash', reasoning: { efforts: [{ id: 'high', name: '高' }] } }],
          },
        ],
      },
    })
    const { status, body } = await call(h.routes[0], makeReq())

    expect(status).toBe(200)
    expect((body as unknown as RouteReadResponse).models).toStrictEqual([
      { provider: 'opencode-go-2', model: 'deepseek-v4.1-flash', efforts: [{ id: 'high', name: '高' }] },
    ])
  })
})
