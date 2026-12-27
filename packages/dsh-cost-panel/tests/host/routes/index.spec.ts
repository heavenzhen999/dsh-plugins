/**
 * 路由面 handler 级用例（stub webServer）：三条响应序列化结果都不得含 key 明文，`/state` 只下发闭集字段。
 *
 * @module dsh-cost-panel/tests/host/routes/index
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it, vi } from 'vitest'
import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import type { ProviderCredentialState, ProviderState } from '../../../src/shared/protocol.ts'
import { PATH_INSTANCES, PATH_REFRESH, PATH_STATE, REASON_PENDING } from '../../../src/shared/protocol.ts'
import { PATH_ROUTE, PATH_ROUTE_ENTRIES, PATH_ROUTE_LIMIT_MODE } from '../../../src/host/routes/route-domain.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'
import { createWebServerStub } from '../../stubs/dsh-host-webserver.ts'

/** 在整段响应文本里搜「已配置的 key 明文」与任何明文字段名；`secret` 必须搜不到。 */
function assertNoKeyLeak(body: string, secret: string): void {
  expect(body).not.toContain(secret)
  expect(body).not.toMatch(/apiKey/i)
  expect(body).not.toMatch(/"key"/)
  expect(body).not.toMatch(/ApiKey/i)
}

function makeConfig(): ConfigValues {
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
    configProviders: [],
    route: { entries: [], limitModeByInstance: {} },
  }
}

const balance = (providerId: PanelProviderId): BalanceView => ({
  providerId,
  currency: 'CNY',
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  total: 12.34,
})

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
    localAddress?: string
    headers?: Record<string, string | undefined>
  } = {},
): IncomingMessage {
  return {
    method: over.method ?? 'GET',
    url: over.url ?? PATH_STATE,
    headers: { host: '127.0.0.1:3080', ...over.headers },
    socket: { localAddress: over.localAddress ?? '127.0.0.1', remoteAddress: '192.168.31.50' },
  } as unknown as IncomingMessage
}

function makeDeps(over: Partial<CostPanelRoutesDeps> = {}): CostPanelRoutesDeps {
  return {
    getConfig: () => makeConfig(),
    getActive: () => ({
      activeRoutes: ['deepseek-official'],
      activeChannels: [{ id: 'deepseek', baseUrl: null, account: false }],
    }),
    getBalances: () => [balance('deepseek')],
    refreshNow: async () => [balance('deepseek')],
    refreshProvider: async (providerId: ChannelId) => [balance(providerId as PanelProviderId)],
    ...over,
  }
}

const json = (captured: Captured): Record<string, unknown> => JSON.parse(captured.body) as Record<string, unknown>

describe('routes · 注册形状', () => {
  it('七条路由：state/refresh/实例两面 + 额度路由三条（会话费用面已删）', () => {
    const { routes } = makeRoutes(makeDeps())
    expect(routes.map((route) => ({ kind: route.kind, path: route.path }))).toEqual([
      { kind: 'exact', path: PATH_STATE },
      { kind: 'exact', path: PATH_REFRESH },
      { kind: 'exact', path: PATH_INSTANCES },
      { kind: 'prefix', path: PATH_INSTANCES },
      { kind: 'exact', path: PATH_ROUTE },
      { kind: 'exact', path: PATH_ROUTE_ENTRIES },
      { kind: 'exact', path: PATH_ROUTE_LIMIT_MODE },
    ])
    expect(routes.length).toBe(7)
    expect(routes.filter((route) => route.kind === 'prefix').map((route) => route.path)).toEqual([PATH_INSTANCES])
  })

  it('stub webServer 捕获注册且 dispose 可摘除', () => {
    const server = createWebServerStub()
    const disposers = makeRoutes(makeDeps()).routes.map((route) => server.register(route))
    expect(server.routes.length).toBe(7)
    for (const dispose of disposers) dispose()
    expect(server.routes.length).toBe(0)
  })
})

describe('routes · GET /state', () => {
  it('200 + StateView 字段完整，members 恒为五家', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(
      makeDeps({
        getConfig: () => makeConfig(),
        getActive: () => ({
          activeRoutes: ['deepseek-official'],
          activeChannels: [{ id: 'deepseek', baseUrl: null, account: false }],
        }),
      }),
    )
    await routes[0]?.handler(makeReq(), res)

    expect(captured.status).toBe(200)
    const payload = json(captured) as unknown as StateView
    expect(payload.members).toEqual(['deepseek', 'opencode-go', 'openrouter', 'command-code', 'open-design'])
    expect(payload.refreshMs).toBe(300_000)
    expect(payload.activeHarnessRoutes).toEqual(['deepseek-official'])
    expect(payload.dataAsOf).toBe(1_700_000_000_000)
    expect(payload.balances).toHaveLength(1)
  })

  it('序列化 JSON 不含任何 key/apiKey 字段（红线）', async () => {
    const { captured, res } = makeRes()
    const config = makeConfig()
    // 即便配置里带了 apiKey，也不得出现在响应中
    ;(config.providers.deepseek as { apiKey?: string }).apiKey = 'sk-MUST-NOT-LEAK'
    const { routes } = makeRoutes(makeDeps({ getConfig: () => config }))
    await routes[0]?.handler(makeReq(), res)

    assertNoKeyLeak(captured.body, 'sk-MUST-NOT-LEAK')
    expect(captured.body).not.toMatch(/"key"/)
    expect(captured.body).not.toContain('sk-MUST-NOT-LEAK')
  })

  it('Host 指向非本端地址 → 403 loopback-denied（默认围栏）', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[0]?.handler(makeReq({ headers: { host: 'rebind.attacker.example:3080' } }), res)
    expect(captured.status).toBe(403)
    expect(json(captured)).toEqual({ error: { code: 'loopback-denied' } })
  })

  it('Host = 本端监听地址（局域网 bind）→ 过围栏', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[0]?.handler(makeReq({ headers: { host: '192.168.31.181:3080' }, localAddress: '192.168.31.181' }), res)
    expect(captured.status).toBe(200)
  })

  it('Host 非 loopback → 403', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[0]?.handler(makeReq({ headers: { host: 'evil.example.com' } }), res)
    expect(captured.status).toBe(403)
  })

  it('cross-site / 跨源 Origin → 403', async () => {
    const { routes } = makeRoutes(makeDeps())
    const crossSite = makeRes()
    await routes[0]?.handler(
      makeReq({ headers: { host: '127.0.0.1:3080', 'sec-fetch-site': 'cross-site' } }),
      crossSite.res,
    )
    expect(crossSite.captured.status).toBe(403)

    const crossOrigin = makeRes()
    await routes[0]?.handler(
      makeReq({ headers: { host: '127.0.0.1:3080', origin: 'http://evil.example.com' } }),
      crossOrigin.res,
    )
    expect(crossOrigin.captured.status).toBe(403)
  })

  it('同源 Origin 放行', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[0]?.handler(makeReq({ headers: { host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080' } }), res)
    expect(captured.status).toBe(200)
  })

  it('方法不符 → 405 method-not-allowed', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[0]?.handler(makeReq({ method: 'POST' }), res)
    expect(captured.status).toBe(405)
    expect(json(captured)).toEqual({ error: { code: 'method-not-allowed' } })
  })

  it('内部异常 → 500 internal-error 信封', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(
      makeDeps({
        getBalances: () => {
          throw new Error('boom')
        },
      }),
    )
    await routes[0]?.handler(makeReq(), res)
    expect(captured.status).toBe(500)
    expect(json(captured)).toEqual({ error: { code: 'internal-error' } })
  })
})

describe('routes · GET /state 协议增量', () => {
  const credential = (over: Partial<ProviderCredentialState> = {}): ProviderCredentialState => ({
    // 默认 = 未配置投影（未命中凭据 / 读取面抛错的兜底形态 → ref 空串）。
    ref: '',
    configured: false,
    writable: false,
    masked: null,
    ...over,
  })

  const stateOf = (payload: Record<string, unknown>, providerId: PanelProviderId): ProviderState =>
    (payload.providers as ProviderState[]).find((entry) => entry.providerId === providerId) as ProviderState

  it('providers：五家固定顺序 + credential.ref 透传解析链命名 + usable = 有凭据（v0.7.0）', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(
      makeDeps({
        getConfig: () => makeConfig(),
        getBalances: () => [balance('deepseek')],
        getCredentialState: (providerId) =>
          providerId === 'deepseek-official'
            ? { configured: true, source: 'env', masked: 'sk-1***cdef', writable: true }
            : { configured: false, masked: null, writable: false },
      }),
    )
    await routes[0]?.handler(makeReq(), res)

    expect(captured.status).toBe(200)
    const payload = json(captured)
    expect((payload.providers as ProviderState[]).map((entry) => entry.providerId)).toEqual([
      'deepseek',
      'opencode-go',
      'openrouter',
      'command-code',
      'open-design',
    ])

    const deepseek = stateOf(payload, 'deepseek')
    expect(deepseek.usable).toBe(true)
    expect(deepseek.credential).toEqual(
      credential({ configured: true, source: 'env', masked: 'sk-1***cdef', writable: true }),
    )
    expect('idleBusy' in deepseek).toBe(false)
    expect(deepseek.tier).toBeDefined()
    expect(deepseek.balance.providerId).toBe('deepseek')
    for (const field of ['enabled', 'forceInCarousel', 'autoDisabled', 'autoDisableReason', 'autoDisablePending']) {
      expect(field in deepseek, `ProviderState.${field}`).toBe(false)
    }

    expect(stateOf(payload, 'openrouter').usable).toBe(false)
    expect(stateOf(payload, 'openrouter').credential.masked).toBeNull()
    expect(stateOf(payload, 'opencode-go').credential.ref).toBe('')
    expect(stateOf(payload, 'opencode-go').usable).toBe(false)
  })

  it('无余额快照的兜底占位 = 首轮 pending（status:error + reason:REASON_PENDING，与调度器同形）', async () => {
    const { captured, res } = makeRes()
    // getBalances 只给 deepseek → 另外四家走 buildProviderState 的兜底占位。
    const { routes } = makeRoutes(makeDeps({ getBalances: () => [balance('deepseek')] }))
    await routes[0]?.handler(makeReq(), res)
    const payload = json(captured)

    const fallback = stateOf(payload, 'openrouter').balance
    expect(fallback.status).toBe('error')
    expect(fallback.reason).toBe(REASON_PENDING)
    expect(fallback.fetchedAt).toBe(0)
    expect(fallback).not.toHaveProperty('stale')
  })

  it('credential.ref 透传解析链命名（不再回落本地候选表）', async () => {
    const { captured, res } = makeRes()
    const config = makeConfig()
    const { routes } = makeRoutes(
      makeDeps({
        getConfig: () => config,
        getCredentialState: (providerId) =>
          providerId === 'deepseek-official'
            ? { ref: 'DISCOVERED_REF', configured: true, source: 'env', masked: 'sk-1***cdef', writable: true }
            : { ref: 'ROUTE_REF', configured: true, source: 'env', masked: 'sk-2***cdef', writable: true },
      }),
    )
    await routes[0]?.handler(makeReq(), res)
    const payload = json(captured)
    expect(stateOf(payload, 'deepseek').credential.ref).toBe('DISCOVERED_REF')
    expect(stateOf(payload, 'openrouter').credential.ref).toBe('ROUTE_REF')
  })

  it('presets 下发（价表面已裁：价格覆写不再下发），且无 autoDisable 总闸字段', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps({ getConfig: () => makeConfig() }))
    await routes[0]?.handler(makeReq(), res)
    const payload = json(captured)

    expect(Array.isArray(payload.presets)).toBe(true)
    expect((payload.presets as unknown[]).length).toBeGreaterThan(0)
    expect('autoDisable' in payload).toBe(false)
    expect('priceOverrides' in payload).toBe(false)
  })

  it('凭据读取面抛错 → 该家降级为未配置（不 500）', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(
      makeDeps({
        getConfig: () => makeConfig(),
        getCredentialState: () => {
          throw new Error('boom')
        },
      }),
    )
    await routes[0]?.handler(makeReq(), res)
    expect(captured.status).toBe(200)
    const payload = json(captured)
    expect(stateOf(payload, 'deepseek').credential).toEqual(credential())
    expect(stateOf(payload, 'deepseek').usable).toBe(false)
  })

  it('掩码只出现 host 生成的 masked，且明文钥匙搜不到（红线）', async () => {
    const { captured, res } = makeRes()
    const secret = 'sk-live-abcdef123456'
    const config = makeConfig()
    ;(config.providers.deepseek as { apiKey?: string }).apiKey = secret
    const { routes } = makeRoutes(
      makeDeps({
        getConfig: () => config,
        getCredentialState: () => ({
          configured: true,
          source: 'explicit-key',
          masked: 'sk-l***3456',
          writable: false,
        }),
      }),
    )
    await routes[0]?.handler(makeReq(), res)

    assertNoKeyLeak(captured.body, secret)
    expect(captured.body).toContain('sk-l***3456')
    expect(captured.body).not.toContain('abcdef123456')
  })
})

describe('routes · POST /refresh', () => {
  it('200 + { ok:true, balances }，且触发 refreshNow', async () => {
    const refreshNow = vi.fn(async () => [balance('deepseek'), balance('openrouter')])
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps({ refreshNow }))
    await routes[1]?.handler(makeReq({ method: 'POST', url: PATH_REFRESH }), res)

    expect(refreshNow).toHaveBeenCalledTimes(1)
    expect(captured.status).toBe(200)
    const payload = json(captured)
    expect(payload.ok).toBe(true)
    expect((payload.balances as BalanceView[]).map((entry) => entry.providerId)).toEqual(['deepseek', 'openrouter'])
    // 红线：/refresh 响应同样搜不到 key 明文。
    assertNoKeyLeak(captured.body, 'sk-REFRESH-MUST-NOT-LEAK')
  })

  it('GET 到 /refresh → 405', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps())
    await routes[1]?.handler(makeReq({ method: 'GET', url: PATH_REFRESH }), res)
    expect(captured.status).toBe(405)
  })

  it('刷新抛错 → 500 信封（无 key 泄漏）', async () => {
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(
      makeDeps({
        refreshNow: async () => {
          throw new Error('sk-LEAKED-IN-ERROR')
        },
      }),
    )
    await routes[1]?.handler(makeReq({ method: 'POST', url: PATH_REFRESH }), res)
    expect(captured.status).toBe(500)
    expect(captured.body).not.toContain('sk-LEAKED-IN-ERROR')
    expect(json(captured)).toEqual({ error: { code: 'internal-error' } })
  })

  it('?provider=<id> → 只调 refreshProvider，不触发全量 refreshNow', async () => {
    const refreshNow = vi.fn(async () => [balance('deepseek')])
    const refreshProvider = vi.fn(async (providerId: PanelProviderId) => [balance(providerId)])
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps({ refreshNow, refreshProvider }))
    await routes[1]?.handler(makeReq({ method: 'POST', url: `${PATH_REFRESH}?provider=deepseek` }), res)

    expect(refreshProvider).toHaveBeenCalledWith('deepseek')
    expect(refreshNow).not.toHaveBeenCalled()
    expect(captured.status).toBe(200)
    const payload = json(captured)
    expect(payload.ok).toBe(true)
    expect((payload.balances as BalanceView[]).map((entry) => entry.providerId)).toEqual(['deepseek'])
  })

  it('?provider=<非预置通道> → 200，只调 refreshProvider（通道标识不限预置五家）', async () => {
    const refreshNow = vi.fn(async () => [balance('deepseek')])
    const refreshProvider = vi.fn(async (_providerId: ChannelId) => [balance('deepseek')])
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps({ refreshNow, refreshProvider }))
    await routes[1]?.handler(makeReq({ method: 'POST', url: `${PATH_REFRESH}?provider=opencode-go-2` }), res)

    expect(refreshProvider).toHaveBeenCalledWith('opencode-go-2')
    expect(refreshNow).not.toHaveBeenCalled()
    expect(captured.status).toBe(200)
  })

  it('?provider=<空串> → 全量刷新（空串不是通道标识，按缺省口径处理）', async () => {
    const refreshNow = vi.fn(async () => [balance('deepseek')])
    const refreshProvider = vi.fn(async (providerId: ChannelId) => [balance(providerId as PanelProviderId)])
    const { captured, res } = makeRes()
    const { routes } = makeRoutes(makeDeps({ refreshNow, refreshProvider }))
    await routes[1]?.handler(makeReq({ method: 'POST', url: `${PATH_REFRESH}?provider=` }), res)

    expect(refreshNow).toHaveBeenCalledTimes(1)
    expect(refreshProvider).not.toHaveBeenCalled()
    expect(captured.status).toBe(200)
  })
})
