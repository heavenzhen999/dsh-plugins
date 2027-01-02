/**
 * host 组合根（`apply()`）的**真实装配级**回归：stub ctx + stub webServer 走完全程，前提是无凭据 → 零网络。
 *
 * @module dsh-cost-panel/tests/host/behaviors/apply
 */
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import type { ToolDefinition } from '@deepseek-ai/dsh-tools'
import type {
  BalanceView,
  ConfigValues,
  ConfigProviderInstance,
  ModelCandidate,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { CHANNEL_LABELS, PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import {
  PATH_INSTANCES,
  PATH_REFRESH,
  PATH_STATE,
  REASON_PENDING,
  type InstanceListResponse,
} from '../../../src/shared/protocol.ts'
import { REASON_NO_CREDENTIALS, REASON_NO_ENDPOINT } from '../../../src/host/behaviors/adapter.ts'
import { PATH_ROUTE, PATH_ROUTE_ENTRIES, PATH_ROUTE_LIMIT_MODE } from '../../../src/host/routes/route-domain.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { RouteConfig, RouteVerdict } from '../../../src/shared/route.ts'
import { costPanelDomainSpec } from '../../../src/host/behaviors/storage-domain.ts'
import { createStorageDomainFixture, type StorageDomainFixture } from '../../stubs/storage-domain.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import type { SessionEventHandler, SessionEventLike, SessionLike } from '../../../src/host/behaviors/event-source.ts'
import type { RollupReading } from '../../../src/host/behaviors/rollup.ts'
import { createWebServerStub, type WebRoute } from '../../stubs/dsh-host-webserver.ts'
import {
  createCredentialsStub,
  createLlmCatalogStub,
  createSettingsDescribeStub,
  placeholderSecret,
  type CredentialDescription,
  type CredentialsStub,
  type LlmCatalogStub,
  type SettingsDescribeStub,
} from '../../stubs/host-services.ts'

/** 三家配置：行里无显式 apiKey——凭据只能来自异步挂载的 credentials 服务，故首轮必 `no-credentials`（零网络）。 */
function makeConfig(over: Partial<ConfigValues> = {}): ConfigValues {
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
    ...over,
  }
}

/** 生产 shape 的配置（普通值经真实 schema 解析成 volatile 引用）；默认灌 `configProviders: []` 关掉迁移闸门，否则旧行会迁移出实例、在无发现结果的环境里全损坏而零请求。 */
const volatileOf = (over: Partial<ConfigValues> = {}): Config =>
  (ConfigSchema as unknown as (value: unknown) => Config)({ ...makeConfig(), configProviders: [], ...over })

interface CtxStub {
  ctx: Context
  webServer: { routes: WebRoute[]; register(route: WebRoute): () => void }
  listeners: SessionEventHandler[]
  effectDisposers: Array<() => unknown>
  /** `credentials/reference-updated` 的订阅者（宿主事件面的替身）。 */
  credentialListeners: Array<(ref: unknown) => void>
  setService(name: string, value: unknown): void
  /** 以宿主身份发一次凭据引用更新事件：载荷原样交给订阅者。 */
  fireCredentialEvent(ref: unknown): void
  /** `domain/changed` 的订阅者（宿主 storage-domain 事件面的替身）。 */
  domainChangedListeners: Array<(change: unknown) => void>
  /** 诊断出口收集器（`ctx.logger.warn`）。 */
  warns: string[]
  /** 以宿主身份投递一次域变更事件。 */
  fireDomainChange(change: unknown): void
  /** 模拟 fiber 销毁：按注册顺序调用全部 effect disposer（= 卸载解绑），并等异步收尾落定。 */
  disposeAll(): Promise<void>
  /** `ctx.tools.register` 收集器（注册必须有生产调用点，不能只断言「文件存在」）。 */
  tools: { registered: unknown[] }
}

function createCtx(options: { rawConfig?: Record<string, unknown> } = {}): CtxStub {
  const webServer = createWebServerStub()
  const listeners: SessionEventHandler[] = []
  const effectDisposers: Array<() => unknown> = []
  const credentialListeners: Array<(ref: unknown) => void> = []
  const domainListeners: Array<(change: unknown) => void> = []
  const warns: string[] = []
  let inactive = false
  const services = new Map<string, unknown>()
  const toolRegistry = { registered: [] as unknown[] }
  const ctx = {
    logger: {
      warn(message: string): void {
        warns.push(message)
      },
    },
    fiber:
      options.rawConfig === undefined
        ? undefined
        : {
            entry: { options: { config: options.rawConfig } },
            // cordis fiber 的失活判据：显式检查与效果注册都按它报错。
            assertActive(): void {
              if (inactive) throw new Error('INACTIVE_EFFECT')
            },
          },
    on(event: string, listener: SessionEventHandler): () => void {
      if (event === 'session/event') listeners.push(listener)
      if (event === 'domain/changed') {
        const domainHandler = listener as unknown as (change: unknown) => void
        domainListeners.push(domainHandler)
        return (): void => {
          const index = domainListeners.indexOf(domainHandler)
          if (index >= 0) domainListeners.splice(index, 1)
        }
      }
      if (event !== 'credentials/reference-updated') return (): void => {}
      const handler = listener as unknown as (ref: unknown) => void
      credentialListeners.push(handler)
      // 与 cordis `ctx.on` 同义：返回的反订阅函数从订阅表摘掉该 handler。
      return (): void => {
        const index = credentialListeners.indexOf(handler)
        if (index >= 0) credentialListeners.splice(index, 1)
      }
    },
    effect(callback: () => unknown): { dispose(): void } {
      if (inactive) throw new Error('INACTIVE_EFFECT')
      const dispose = callback()
      if (typeof dispose === 'function') effectDisposers.push(dispose as () => unknown)
      return { dispose: (): void => {} }
    },
    get(name: string): unknown {
      return services.get(name)
    },
    webServer,
    tools: {
      register(tool: unknown): void {
        toolRegistry.registered.push(tool)
      },
    },
  } as unknown as Context
  return {
    ctx,
    webServer,
    listeners,
    effectDisposers,
    credentialListeners,
    domainChangedListeners: domainListeners,
    warns,
    tools: toolRegistry,
    fireDomainChange(change) {
      for (const handler of [...domainListeners]) handler(change)
    },
    setService(name, value) {
      services.set(name, value)
      // `sessionQuery` 是必需注入的服务（组合根直接读 `ctx.sessionQuery`），替身随 setService 同步挂到 ctx 本身。
      if (name === 'sessionQuery') (ctx as unknown as Record<string, unknown>).sessionQuery = value
    },
    fireCredentialEvent(ref) {
      for (const handler of [...credentialListeners]) handler(ref)
    },
    async disposeAll() {
      inactive = true
      for (const dispose of effectDisposers.splice(0)) await dispose()
    },
  }
}

describe('D5 · provider 行 volatile 现取', () => {
  it('提交新 warnThreshold → /state 的 cardConfig 立即变化', async () => {
    const stub = createCtx()
    const base = volatileOf()
    let warnThreshold = 7
    const config: Config = {
      ...base,
      providers: {
        ...base.providers,
        deepseek: { ...base.providers.deepseek, warnThreshold: { get: () => warnThreshold } },
      },
    }
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, config)

    const readCard = async (): Promise<number | undefined> => {
      const exchange = makeExchange()
      await handlerFor(stub, PATH_STATE)(exchange.req, exchange.res)
      const state = JSON.parse(exchange.captured.body) as StateView
      return state.providers.find((entry) => entry.providerId === 'deepseek')?.cardConfig.warnThreshold
    }

    expect(await readCard()).toBe(7)
    warnThreshold = 42
    expect(await readCard()).toBe(42)
  })
})

function assistantEvent(seq: number): SessionEventLike {
  return {
    type: 'assistant/message',
    seq,
    time: 1_700_000_000_000 + seq,
    data: {
      usage: { inputTokens: 100, outputTokens: 50, cacheReadTokens: 10 },
      message: { source: { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    },
  }
}

const SESSION: SessionLike = { id: 'sess-apply' }

interface Captured {
  status: number
  body: string
}

function makeExchange(over: { method?: string; url?: string; body?: unknown } = {}): {
  req: IncomingMessage
  res: ServerResponse
  captured: Captured
} {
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
  const stream = Readable.from(over.body === undefined ? [] : [Buffer.from(JSON.stringify(over.body), 'utf8')])
  const req = Object.assign(stream, {
    method: over.method ?? 'GET',
    url: over.url ?? PATH_STATE,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  }) as unknown as IncomingMessage
  return { req, res, captured }
}

const handlerFor = (stub: CtxStub, path: string): WebRoute['handler'] => {
  const route = stub.webServer.routes.find((candidate) => candidate.path === path)
  if (route === undefined) throw new Error(`route not registered: ${path}`)
  return route.handler
}

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'dsh-cost-apply-'))
  vi.stubEnv('DSH_HOME', dir)
  // AMR_HOME 也指到空的 tmp 目录：避免开发机真实登录态给 open-design 带来凭据，打破「无凭据 → 零网络」的前提。
  vi.stubEnv('AMR_HOME', dir)
  vi.useFakeTimers()
})

afterEach(async () => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  await rm(dir, { recursive: true, force: true })
})

describe('host 组合根 apply() · 真实装配', () => {
  it('设置区不注册 / 三路由注册 / usage tracker 接线 / disposer 清理', async () => {
    const stub = createCtx()
    const mod = await import('../../../src/host/index.ts')
    const { apply } = mod

    let refreshMs = 300_000
    const base = volatileOf()
    const config: Config = { ...base, refreshMs: { get: () => refreshMs } }

    await apply(stub.ctx, config)

    expect(typeof mod.Config).toBe('function')
    expect(typeof (mod.Config as unknown as { dict: unknown }).dict).toBe('object')

    expect(stub.webServer.routes.map((route) => ({ kind: route.kind, path: route.path }))).toEqual([
      { kind: 'exact', path: PATH_STATE },
      { kind: 'exact', path: PATH_REFRESH },
      { kind: 'exact', path: PATH_INSTANCES },
      { kind: 'prefix', path: PATH_INSTANCES },
      { kind: 'exact', path: PATH_ROUTE },
      { kind: 'exact', path: PATH_ROUTE_ENTRIES },
      { kind: 'exact', path: PATH_ROUTE_LIMIT_MODE },
    ])

    // 读数核心的订阅点存在且可被宿主驱动（用量只进内存，不落盘）。
    expect(stub.listeners).toHaveLength(1)
    expect(() => stub.listeners[0]?.(SESSION, assistantEvent(1))).not.toThrow()

    // 五家一律进面板（不按启用开关过滤）：无发现结果时端点仍按方案解析，但解析链给不出 key，故仍零网络。
    const fetchMock = vi.fn(async (): Promise<Response> => {
      throw new Error('must not fetch without credentials')
    })
    vi.stubGlobal('fetch', fetchMock)

    const stateExchange = makeExchange()
    await handlerFor(stub, PATH_STATE)(stateExchange.req, stateExchange.res)
    const state = JSON.parse(stateExchange.captured.body) as StateView
    expect(stateExchange.captured.status).toBe(200)
    expect(state.balances.map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    expect(state.providers.map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    expect(state.balances.every((entry) => entry.status === 'ok')).toBe(false)
    expect(
      state.balances.every((entry) =>
        entry.status === 'error' ? entry.reason === REASON_PENDING : entry.status === 'no-credentials',
      ),
    ).toBe(true)

    await vi.advanceTimersByTimeAsync(0)
    const settled = makeExchange()
    await handlerFor(stub, PATH_STATE)(settled.req, settled.res)
    const settledState = JSON.parse(settled.captured.body) as StateView
    expect(settledState.balances.map((entry) => [entry.providerId, entry.status, entry.reason])).toEqual([
      ['deepseek', 'error', REASON_NO_ENDPOINT],
      ['opencode-go', 'error', REASON_NO_ENDPOINT],
      ['openrouter', 'no-credentials', REASON_NO_CREDENTIALS],
      ['command-code', 'no-credentials', REASON_NO_CREDENTIALS],
      ['open-design', 'error', REASON_NO_ENDPOINT],
    ])
    // 两种早返回（无端点 / 无凭据）都在网络之前：全程零请求。
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()

    refreshMs = 900_000
    const resourced = makeExchange()
    await handlerFor(stub, PATH_STATE)(resourced.req, resourced.res)
    expect((JSON.parse(resourced.captured.body) as StateView).refreshMs).toBe(900_000)

    expect(vi.getTimerCount()).toBeGreaterThan(0)
    await stub.disposeAll()
    expect(stub.webServer.routes).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('9.1：实例形态下一轮刷新不给损坏实例发请求，读数位为 disabled（零网络）', async () => {
    const stub = createCtx()
    const fetchMock = vi.fn(async (): Promise<Response> => {
      throw new Error('损坏实例不得发请求')
    })
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf({ configProviders: [makeInstance()] }))

    const exchange = makeExchange()
    await handlerFor(stub, PATH_STATE)(exchange.req, exchange.res)
    await vi.advanceTimersByTimeAsync(0)
    const state = JSON.parse(exchange.captured.body) as StateView

    expect(state.instances.length).toBeGreaterThanOrEqual(1)
    for (const instance of state.instances) {
      expect(instance.quota?.status).toBe('disabled')
      expect(instance.quota?.fetchedAt).toBe(0)
      expect(instance.quota?.windows).toBeUndefined()
      expect(instance.quota?.remaining).toBeUndefined()
    }
    expect(fetchMock).not.toHaveBeenCalled()

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })

  it('同源：open-design 的端点与凭据都取自临时 AMR_HOME 的同一份 config.json', async () => {
    const AMR_API_URL = 'https://amr-same-origin.test'
    const CHANNEL_BASE_URL = 'https://open-design-channel.test'
    const CONTROL_KEY = 'amr-control-key-same-origin'
    await writeFile(
      join(dir, 'config.json'),
      JSON.stringify({ profiles: { prod: { apiUrl: AMR_API_URL, controlKey: CONTROL_KEY } } }),
      'utf8',
    )

    const requests: Array<{ url: string; authorization: string | undefined }> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown, init?: { headers?: Record<string, string> }) => {
        const url = String(input)
        requests.push({ url, authorization: init?.headers?.authorization })
        const body = url.endsWith('/api/v1/workspaces/current')
          ? { workspaceId: 'ws-origin' }
          : { codingPlan: { windows: [{ durationSeconds: 18_000, limitCredits: '100', usedCredits: '25' }] } }
        return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
      }),
    )

    const stub = createCtx()
    // 宿主凭据服务给了同名引用也不得被 Open Design 使用：AMR 是它唯一的凭据来源。
    const credentials = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_KEY' }] })
    stub.setService('credentials', credentials)
    stub.setService('llm', createLlmCatalogStub({ providers: ['open-design'] }))
    stub.setService(
      'settings',
      createSettingsDescribeStub({
        namespaces: [{ ns: 'llm-pi-ai', value: { providers: { 'open-design': { baseURL: CHANNEL_BASE_URL } } } }],
      }),
    )

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const refresh = makeExchange({ method: 'POST', url: PATH_REFRESH })
    await handlerFor(stub, PATH_REFRESH)(refresh.req, refresh.res)
    expect(refresh.captured.status).toBe(200)

    expect(requests.length).toBeGreaterThanOrEqual(2)
    expect(requests.every((request) => new URL(request.url).origin === new URL(AMR_API_URL).origin)).toBe(true)
    expect(requests.some((request) => request.url.includes('open-design-channel'))).toBe(false)
    expect(requests.every((request) => request.authorization === `Bearer ${CONTROL_KEY}`)).toBe(true)
    // 宿主凭据面的隔离：既没取过值、也没问过描述。
    expect(credentials.resolveCalls).toEqual([])
    expect(credentials.describeCalls).toEqual([])

    await stub.disposeAll()
  })

  it('实例级：command-code 实例注入凭据后刷新 ok，fetchedAt 前进（固定计费根）', async () => {
    const urls: string[] = []
    const authorizations: Array<string | undefined> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown, init?: { headers?: Record<string, string> }) => {
        urls.push(String(input))
        authorizations.push(init?.headers?.authorization)
        return new Response(
          JSON.stringify({
            windowLimits: { fiveHour: { cap: 200, used: 50 }, weekly: { cap: 100, used: 20 } },
            credits: { monthlyCredits: 12 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }),
    )

    const stub = createCtx()
    stub.setService('credentials', createCredentialsStub({ fixtures: [{ ref: 'CC_API_KEY' }] }))
    stub.setService(
      'llm',
      createLlmCatalogStub({ providers: ['command-code-custom'], configurable: [{ provider: 'command-code-custom' }] }),
    )
    stub.setService(
      'settings',
      createSettingsDescribeStub({
        namespaces: [
          {
            ns: 'llm-pi-ai',
            value: {
              providers: { 'command-code-custom': { baseURL: 'https://cc-channel.test', apiKeyEnv: 'CC_API_KEY' } },
            },
          },
        ],
      }),
    )

    const { apply } = await import('../../../src/host/index.ts')
    await apply(
      stub.ctx,
      volatileOf({
        configProviders: [
          {
            id: 'inst-cc',
            label: '自建 Command Code',
            sourceProviderId: 'command-code-custom',
            kind: 'command-code',
            thresholds: {
              rollingMinAvailablePercent: 20,
              weeklyMinAvailablePercent: 10,
              monthlyMinAvailablePercent: 10,
            },
          },
        ],
      }),
    )

    const quotaOf = async (): Promise<unknown> => {
      const exchange = makeExchange()
      await handlerFor(stub, PATH_STATE)(exchange.req, exchange.res)
      const state = JSON.parse(exchange.captured.body) as StateView
      return state.instances.find((instance) => instance.id === 'inst-cc')?.quota
    }
    const refreshOnce = async (): Promise<void> => {
      const exchange = makeExchange({ method: 'POST', url: PATH_REFRESH })
      await handlerFor(stub, PATH_REFRESH)(exchange.req, exchange.res)
      expect(exchange.captured.status).toBe(200)
    }

    await refreshOnce()
    const first = (await quotaOf()) as { status: string; fetchedAt: number }
    await vi.advanceTimersByTimeAsync(60_000)
    await refreshOnce()
    const second = (await quotaOf()) as { status: string; fetchedAt: number }

    expect(Object.keys(first).sort()).toEqual(['fetchedAt', 'monthlyRemaining', 'status', 'windows'])
    expect(first).toMatchObject({
      status: 'ok',
      windows: [
        { dimension: 'rolling', remainingPercent: 75 },
        { dimension: 'weekly', remainingPercent: 80 },
      ],
      monthlyRemaining: 12,
    })
    expect(second.status).toBe('ok')
    expect(second.fetchedAt).toBeGreaterThan(first.fetchedAt)

    expect(urls.length).toBeGreaterThanOrEqual(2)
    expect(new Set(urls)).toEqual(new Set(['https://api.commandcode.ai/alpha/billing/credits']))
    // 自定义引用名经宿主凭据服务取值 -> Bearer 请求头（不读任何本地明文）。
    expect(authorizations.every((value) => value === `Bearer ${placeholderSecret('CC_API_KEY')}`)).toBe(true)

    await stub.disposeAll()
  })

  it('N1+N8：服务就绪后补一次刷新（真实 fetch），成功视图落盘为余额缓存', async () => {
    const stub = createCtx()

    const fetchMock = vi.fn(async (): Promise<Response> => {
      return {
        ok: true,
        status: 200,
        json: async () => ({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '55.5' }] }),
      } as unknown as Response
    })
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    // 首轮：服务尚未挂载 → 零网络（「服务就绪」是独立触发点）。
    await vi.advanceTimersByTimeAsync(0)
    expect(fetchMock).not.toHaveBeenCalled()

    // 服务挂载（真实 host 由 cordis 异步注入，此处直接翻转惰性 getter）。
    stub.setService('credentials', createCredentialsStub({ fixtures: [{ ref: 'DEEPSEEK_API_KEY' }] }))
    stub.setService(
      'llm',
      createLlmCatalogStub({
        providers: ['deepseek'],
        configurable: [{ provider: 'deepseek', settingsNs: 'llm-deepseek', settingsPath: [] }],
      }),
    )
    stub.setService(
      'settings',
      createSettingsDescribeStub({
        namespaces: [
          { ns: 'llm-deepseek', value: { baseURL: 'https://api.deepseek.com', apiKeyEnv: 'DEEPSEEK_API_KEY' } },
        ],
      }),
    )

    // 服务就绪后的下一个定时轮次恢复取数（就绪窗口内可能再补一次刷新，故只断言确已发过请求）。
    await vi.advanceTimersByTimeAsync(300_000)
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(1)

    const stateExchange = makeExchange()
    await handlerFor(stub, PATH_STATE)(stateExchange.req, stateExchange.res)
    const state = JSON.parse(stateExchange.captured.body) as StateView
    expect(state.balances.find((entry) => entry.providerId === 'deepseek')).toMatchObject({ status: 'ok', total: 55.5 })

    const cachePath = join(dir, 'cost-panel', 'balance-cache.json')
    const cacheText = await readFile(cachePath, 'utf8')
    expect((await stat(cachePath)).mode & 0o777).toBe(0o600)
    expect(cacheText).not.toContain('apiKey')
    expect(cacheText).not.toContain(placeholderSecret('DEEPSEEK_API_KEY'))
    expect((JSON.parse(cacheText) as { views: Array<{ providerId: string; total?: number }> }).views).toEqual([
      expect.objectContaining({ providerId: 'deepseek', total: 55.5 }),
    ])

    await stub.disposeAll()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('N8：预置缓存 → 真实 apply 后 /state 首帧返回上次值', async () => {
    const fetchedAt = 1_600_000_000_000
    const seeded: BalanceView = {
      providerId: 'deepseek',
      currency: 'CNY',
      status: 'ok',
      fetchedAt,
      total: 7.25,
    }
    await mkdir(join(dir, 'cost-panel'), { recursive: true })
    await writeFile(
      join(dir, 'cost-panel', 'balance-cache.json'),
      `${JSON.stringify({ version: 1, savedAt: fetchedAt, views: [seeded] })}\n`,
      { encoding: 'utf8', mode: 0o600 },
    )

    // 有 key、请求已发出，但响应体永不落地 → 首轮不覆盖快照。
    const fetchMock = vi.fn(
      async (): Promise<Response> =>
        ({
          ok: true,
          status: 200,
          json: () => new Promise<never>(() => {}),
        }) as unknown as Response,
    )
    vi.stubGlobal('fetch', fetchMock)

    const stub = createCtx()
    stub.setService('credentials', createCredentialsStub({ fixtures: [{ ref: 'DEEPSEEK_API_KEY' }] }))
    stub.setService(
      'llm',
      createLlmCatalogStub({
        providers: ['deepseek-official'],
        configurable: [{ provider: 'deepseek-official', settingsNs: 'llm-deepseek', settingsPath: [] }],
      }),
    )
    stub.setService(
      'settings',
      createSettingsDescribeStub({ namespaces: [{ ns: 'llm-deepseek', value: { apiKeyEnv: 'DEEPSEEK_API_KEY' } }] }),
    )

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const stateExchange = makeExchange()
    await handlerFor(stub, PATH_STATE)(stateExchange.req, stateExchange.res)
    const state = JSON.parse(stateExchange.captured.body) as StateView
    const deepseekBalance = state.balances.find((entry) => entry.providerId === 'deepseek') as BalanceView
    expect(deepseekBalance).toMatchObject({
      status: 'ok',
      total: 7.25,
      fetchedAt,
    })
    expect(deepseekBalance).not.toHaveProperty('stale')
    await stub.disposeAll()
    vi.unstubAllGlobals()
  })
})

interface RegisteredUsageTool {
  name: string
  output: { schema: unknown }
  execute: (args: Record<string, unknown>, exec: unknown) => Promise<Record<string, unknown>>
}

function registeredUsageTool(stub: CtxStub): RegisteredUsageTool {
  const tool = stub.tools.registered.find((entry) => (entry as { name?: string }).name === 'session_usage')
  if (tool === undefined) throw new Error('session_usage not registered')
  return tool as RegisteredUsageTool
}

/** 真实 derive 可证明的完整单轮（turn/start + step + assistant/message + step/end + turn/end）。 */
function fullTurnEvents(): SessionEventLike[] {
  return [
    { type: 'turn/start', seq: 1, data: { turn: 1 } },
    { type: 'step/start', seq: 2, data: { turn: 1, step: 1 } },
    {
      type: 'assistant/message',
      seq: 3,
      data: {
        turn: 1,
        step: 1,
        usage: {
          inputTokens: 10,
          outputTokens: 10,
          totalTokens: 20,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          reasoningTokens: 3,
        },
        message: { source: { provider: 'deepseek-official', model: 'deepseek-chat' } },
      },
    },
    { type: 'step/end', seq: 4, data: { turn: 1, step: 1 } },
    { type: 'turn/end', seq: 5, data: { turn: 1 } },
  ]
}

describe('T06 · session_usage 装配（缝 #1 / 缝 #3）', () => {
  it('真实 apply() 后 ctx.tools.register 收到 session_usage（缝 #1）', async () => {
    const stub = createCtx()
    const { apply } = await import('../../../src/host/index.ts')

    await apply(stub.ctx, volatileOf())

    const names = stub.tools.registered.map((tool) => (tool as { name?: string }).name)
    expect(names).toContain('session_usage')
  })

  it('inject 声明保持 [webServer, tools, sessionQuery]（生产前提）', async () => {
    const mod = await import('../../../src/host/index.ts')

    expect(mod.inject).toEqual(['webServer', 'tools', 'sessionQuery'])
  })

  it('生产路径接线：组合根接入 createUsageReader / 追踪器 / sessionProjections / traceSession', async () => {
    const source = await readFile(new URL('../../../src/host/index.ts', import.meta.url), 'utf8')

    expect(source).toMatch(/registerTools\(\s*ctx/)
    expect(source).toMatch(/createUsageReader\(/)
    expect(source).toMatch(/installActiveSessionTracker\(/)
    expect(source).toMatch(/sessionProjections/)
    expect(source).toMatch(/sessionQuery/)
    expect(source).toMatch(/traceSession/)
    expect(source).toMatch(/filterSessions/)
    expect(source).toMatch(/readSession/)

    const face = await readFile(new URL('../../../src/host/tools/index.ts', import.meta.url), 'utf8')
    expect(face).toMatch(/registerUsageTool/)
    expect(face).toMatch(/from '\.\/session-usage\.ts'/)
  })

  it('装配执行：活跃会话优先于 live 列表末尾，sessionProjections 经 ctx.get 惰性现取', async () => {
    const stub = createCtx()
    const liveHeader = { id: 'sess-live' }
    const liveSession = { id: 'sess-live', header: liveHeader }
    stub.setService('sessions', {
      list: () => [liveSession, { id: 'sess-last', header: { id: 'sess-last' } }],
    })
    const readSession = vi.fn(async (id: string) => ({ session: { id }, events: [assistantEvent(1)] }))
    stub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession,
      filterSessions: async () => [],
    })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    // 服务在装配之后才挂出：projections 每次经 ctx.get 现取，不缓存失效服务。
    const getProjections = vi.fn(() => ({
      asOfSeq: 1,
      values: {
        tokenUsage: {
          uncachedInputTokens: 111,
          cacheReadTokens: 22,
          cacheWriteTokens: 3,
          outputTokens: 44,
        },
      },
    }))
    stub.setService('sessionProjections', { getProjections })

    const tool = registeredUsageTool(stub)
    const fallback = await tool.execute({}, {})
    expect(fallback.sessionId).toBe('sess-last')

    stub.listeners[0]?.({ id: 'sess-live' }, assistantEvent(1))
    const out = await tool.execute({}, {})
    expect(out.sessionId).toBe('sess-live')
    expect(out.buckets).toEqual({
      uncachedInputTokens: 111,
      cacheReadTokens: 22,
      cacheWriteTokens: 3,
      outputTokens: 44,
    })
    expect((out.coverage as { sources: string[] }).sources).toEqual(['projection'])
    expect(getProjections).toHaveBeenCalled()
    expect(readSession).toHaveBeenCalledWith('sess-live')

    await stub.disposeAll()
  })

  it('装配执行：live 无 header 时经 filterSessions 按 id 取 header 并读缓存投影', async () => {
    const stub = createCtx()
    const coldHeader = { id: 'sess-cold', cwd: '/work' }
    const filterSessions = vi.fn(async () => [{ header: coldHeader, live: false, persisted: true }])
    stub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession: async () => ({ events: [assistantEvent(1)] }),
      filterSessions,
    })
    const getProjectionsFromCache = vi.fn(() => ({
      asOfSeq: 1,
      values: {
        tokenUsage: {
          uncachedInputTokens: 7,
          cacheReadTokens: 8,
          cacheWriteTokens: 9,
          outputTokens: 10,
        },
      },
    }))
    stub.setService('sessionProjections', { getProjectionsFromCache })

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    stub.listeners[0]?.({ id: 'sess-cold' }, assistantEvent(1))

    const out = await registeredUsageTool(stub).execute({ scope: 'session' }, {})
    expect(filterSessions).toHaveBeenCalledWith([{ kind: 'id', values: ['sess-cold'] }])
    expect(getProjectionsFromCache).toHaveBeenCalledWith(coldHeader, ['tokenUsage'])
    expect(out.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 8,
      cacheWriteTokens: 9,
      outputTokens: 10,
    })
    expect((out.coverage as { sources: string[] }).sources).toEqual(['projection-cache'])

    await stub.disposeAll()
  })

  it('装配执行：readSession 事件流路径输出通过真实 dsh-tools 输出 schema 校验', async () => {
    const stub = createCtx()
    stub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession: async (id: string) => ({ session: { id }, events: fullTurnEvents() }),
      filterSessions: async () => [],
    })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    stub.listeners[0]?.({ id: 'sess-events' }, assistantEvent(1))

    const tool = registeredUsageTool(stub)
    const out = await tool.execute({ scope: 'session-with-subagents', mode: 'cumulative' }, {})
    expect(out.seqFrom).toBe(0)
    expect(out.seqTo).toBe(5)
    expect(out.sessionId).toBe('sess-events')
    expect(out.buckets).toMatchObject({
      uncachedInputTokens: 10,
      outputTokens: 10,
      reasoningTokens: 3,
    })
    expect(out.routes).toEqual([{ provider: 'deepseek-official', model: 'deepseek-chat' }])
    expect(out.coverage).toMatchObject({
      complete: true,
      sources: ['events'],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(out.subagents).toMatchObject({ count: 0, coverage: { complete: true } })

    const { validateJsonSchemaValue } = await import('@deepseek-ai/dsh-tools')
    expect(validateJsonSchemaValue(tool.output.schema as Parameters<typeof validateJsonSchemaValue>[0], out)).toEqual(
      [],
    )

    await stub.disposeAll()
  })

  it('装配执行：traceSession 抛错与畸形返回均 fail-open 为 descendants-incomplete 且不抛错', async () => {
    const cases: Array<() => Promise<unknown>> = [
      async () => {
        throw new Error('trace failed')
      },
      async () => null,
    ]
    for (const traceSession of cases) {
      const stub = createCtx()
      stub.setService('sessionQuery', {
        traceSession,
        readSession: async () => ({ session: { id: 'sess-tree' }, events: [assistantEvent(1)] }),
        filterSessions: async () => [],
      })
      const { apply } = await import('../../../src/host/index.ts')
      await apply(stub.ctx, volatileOf())
      stub.listeners[0]?.({ id: 'sess-tree' }, assistantEvent(1))

      const out = await registeredUsageTool(stub).execute({ scope: 'session-with-subagents' }, {})
      expect(out.subagents).toMatchObject({
        count: 0,
        coverage: { complete: false, gaps: ['descendants-incomplete'] },
      })
      expect((out.coverage as { complete: boolean; gaps: string[] }).complete).toBe(false)
      expect((out.coverage as { gaps: string[] }).gaps).toContain('descendants-incomplete')
      expect(stub.warns.some((line) => line.includes('traceSession'))).toBe(true)

      await stub.disposeAll()
    }
  })

  it('装配执行：traceSession complete:false 时透传 unresolvedParentId 并标 descendants-incomplete', async () => {
    const stub = createCtx()
    stub.setService('sessionQuery', {
      traceSession: async () => ({
        complete: false,
        unresolvedParentId: 'parent-missing',
        target: { header: { id: 'sess-tree' } },
        descendants: [],
      }),
      readSession: async () => ({ session: { id: 'sess-tree' }, events: [assistantEvent(1)] }),
      filterSessions: async () => [],
    })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    stub.listeners[0]?.({ id: 'sess-tree' }, assistantEvent(1))

    const out = await registeredUsageTool(stub).execute({ scope: 'session-with-subagents' }, {})
    expect(out.subagents).toMatchObject({
      count: 0,
      coverage: { complete: false, unresolvedParentId: 'parent-missing', gaps: ['descendants-incomplete'] },
    })

    await stub.disposeAll()
  })

  it('装配执行：readSession/filterSessions 缺失或抛错降级为不可读，不向调用方抛错', async () => {
    const missingStub = createCtx()
    missingStub.setService('sessionQuery', { traceSession: async () => ({ complete: true }) })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(missingStub.ctx, volatileOf())
    missingStub.listeners[0]?.({ id: 'sess-missing' }, assistantEvent(1))
    const missing = await registeredUsageTool(missingStub).execute({}, {})
    expect(missing).toMatchObject({
      sessionId: 'sess-missing',
      seqFrom: 0,
      seqTo: -1,
      coverage: { complete: false, sources: ['none'], gaps: ['unreadable-session'] },
    })

    const throwingStub = createCtx()
    throwingStub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession: async () => {
        throw new Error('read failed')
      },
      filterSessions: async () => {
        throw new Error('filter failed')
      },
    })
    await apply(throwingStub.ctx, volatileOf())
    throwingStub.listeners[0]?.({ id: 'sess-throw' }, assistantEvent(1))
    const thrown = await registeredUsageTool(throwingStub).execute({}, {})
    expect(thrown).toMatchObject({
      seqFrom: 0,
      seqTo: -1,
      coverage: { complete: false, sources: ['none'], gaps: ['unreadable-session'] },
    })

    await missingStub.disposeAll()
    await throwingStub.disposeAll()
  })
})

describe('降级 · sessions 与 sessionProjections 服务缺席', () => {
  // degrade: cost-panel-sessions
  it('sessions 服务缺席 → live 枚举为空，返回不可读读数且不抛错', async () => {
    const stub = createCtx()
    stub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession: async (id: string) => ({ session: { id }, events: [assistantEvent(1)] }),
      filterSessions: async () => [],
    })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const out = await registeredUsageTool(stub).execute({}, {})
    expect(out).toMatchObject({
      sessionId: '',
      seqFrom: 0,
      seqTo: -1,
      turns: 0,
      steps: 0,
      buckets: { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
      coverage: { complete: false, sources: ['none'], gaps: ['unreadable-session'] },
    })
    expect(out).not.toHaveProperty('routes')
    expect(out).not.toHaveProperty('reasoningRatio')

    await stub.disposeAll()
  })

  // degrade: cost-panel-session-projections
  it('sessionProjections 服务缺席 → 不抛错，回退事件折叠并标来源为 events', async () => {
    const stub = createCtx()
    const liveSession = { id: 'sess-no-projection', header: { id: 'sess-no-projection' } }
    stub.setService('sessions', { list: () => [liveSession] })
    stub.setService('sessionQuery', {
      traceSession: async () => ({ complete: true }),
      readSession: async (id: string) => ({ session: { id }, events: fullTurnEvents() }),
      filterSessions: async () => [],
    })
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    stub.listeners[0]?.({ id: 'sess-no-projection' }, assistantEvent(1))

    const out = await registeredUsageTool(stub).execute({}, {})
    expect(out.sessionId).toBe('sess-no-projection')
    expect(out.buckets).toMatchObject({ uncachedInputTokens: 10, outputTokens: 10, reasoningTokens: 3 })
    expect(out.routes).toEqual([{ provider: 'deepseek-official', model: 'deepseek-chat' }])
    expect(out.coverage).toMatchObject({ complete: true, sources: ['events'], gaps: [] })

    await stub.disposeAll()
  })
})

describe('T7 · 组合入口默认值只由 schema 承载', () => {
  it('未传 config 时：工具注册 / 读数 / 配置页默认取值与传默认值一致', async () => {
    const stub = createCtx()
    // 默认值不含任何凭据，首轮不可能发真实请求；这里的替身只用于证明「零网络」。
    const fetchMock = vi.fn(async (): Promise<Response> => {
      throw new Error('must not fetch without credentials')
    })
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx)

    const names = stub.tools.registered.map((tool) => (tool as { name?: string }).name)
    expect(names).toEqual(['session_usage', 'cost_route_pick'])

    await vi.advanceTimersByTimeAsync(0)

    const exchange = makeExchange()
    await handlerFor(stub, PATH_STATE)(exchange.req, exchange.res)
    expect(exchange.captured.status).toBe(200)
    const state = JSON.parse(exchange.captured.body) as StateView
    expect(state.refreshMs).toBe(300_000)
    expect(state.providers.map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    for (const entry of state.providers) {
      expect(entry.cardConfig.warnThreshold, entry.providerId).toBe(5)
      expect(entry.cardConfig.lowThresholdPercent, entry.providerId).toBe(5)
      expect(entry.cardConfig.progress.dimension, entry.providerId).toBe('rolling')
    }
    expect(state.instances).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })
})

vi.mock('@deepseek-ai/dsh-scope', () => ({
  AnonymousEntries: class {
    get(): undefined {
      return undefined
    }
    set(): void {}
    has(): boolean {
      return false
    }
  },
  NamedEntries: class {
    constructor(_makeError?: (name: string) => Error) {}
  },
  ScopedLayers: class {
    effect(_ctx: unknown, fn: (layer: unknown) => unknown): () => void {
      fn({ tools: { insert: () => undefined } })
      return () => undefined
    }
  },
  scopeOf: () => undefined,
  scopeTarget: () => undefined,
}))

describe('M2 · session_usage 经真实 ToolRuntime.register 校验', () => {
  it('真实 register() 不抛错，且注册定义能通过真实宿主输出校验', async () => {
    const { Context } = await import('@deepseek-ai/cordis')
    const { ToolRuntime, validateJsonSchemaValue } = await import('@deepseek-ai/dsh-tools')
    const { registerUsageTool } = await import('../../../src/host/tools/session-usage.ts')

    const ctx = new Context()
    ctx.provide('systemPrompt', { tools: () => undefined, section: () => undefined })
    const tools = new ToolRuntime(ctx)

    let captured: ToolDefinition | undefined
    const realCtx = {
      tools: {
        register(definition: ToolDefinition): unknown {
          captured = definition
          // 真实实现：output.render 必须是函数 + assertSupportedJsonSchema（此处才是真校验）。
          return tools.register(definition)
        },
      },
    } as unknown as Context

    expect(() =>
      registerUsageTool(realCtx, {
        read: async (): Promise<RollupReading> => ({
          sessionId: 'sess-1',
          asOf: 1_700_000_000_000,
          seqFrom: 0,
          seqTo: 2,
          turns: 1,
          steps: 1,
          buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
          coverage: {
            complete: true,
            sources: ['events'],
            gaps: [],
            usageReports: 1,
            reasoningReports: 0,
            completeTurns: 1,
            excludedTurns: 0,
          },
          routes: [{ provider: 'deepseek-official', model: 'deepseek-chat' }],
        }),
        currentSessionId: () => 'sess-1',
      }),
    ).not.toThrow()

    const definition = captured as NonNullable<typeof captured>
    expect(definition?.name).toBe('session_usage')
    expect(typeof definition.output?.render).toBe('function')

    // 真实宿主对工具输出做同一套校验 → 执行产物必须是 schema 合法值（违规列表为空即通过）。
    const output = await (
      captured as unknown as {
        execute: (a: Record<string, unknown>, e: unknown) => Promise<unknown>
      }
    ).execute({}, {})
    expect(validateJsonSchemaValue(definition.output.schema, output)).toEqual([])

    // 判别力自证：render 非函数的定义必须被真实 register 拒绝，否则「不抛错」是空断言；非法值不物化成合法类型。
    const badDefinition: ToolDefinition = {
      ...definition,
      name: 'bad_tool',
      output: { schema: { type: 'object' }, render: () => [] },
    }
    Object.assign(badDefinition.output, { render: undefined })
    expect(() => tools.register(badDefinition)).toThrow(TypeError)
  })
})

describe('降级 · sessionController（模型能力目录）缺席', () => {
  // degrade: cost-panel-session-controller
  it('服务缺席 → GET /route 照常 200，候选不带 efforts（不抛、不伪造）', async () => {
    // 让模型候选非空（否则「不带 efforts」会退化成空列表上的空断言）：候选来自宿主全局模型配置的脱敏投影。
    const stub = createCtx()
    stub.setService('llm', createLlmCatalogStub({ providers: ['deepseek-official'] }))
    stub.setService(
      'settings',
      createSettingsDescribeStub({
        namespaces: [{ ns: 'agent-default-model', value: { provider: 'deepseek-official', model: 'deepseek-chat' } }],
      }),
    )
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const read = async (): Promise<ModelCandidate[]> => {
      const exchange = makeExchange({ url: PATH_ROUTE })
      await handlerFor(stub, PATH_ROUTE)(exchange.req, exchange.res)
      expect(exchange.captured.status).toBe(200)
      return (JSON.parse(exchange.captured.body) as { models: ModelCandidate[] }).models
    }

    expect(await read()).toStrictEqual([{ provider: 'deepseek-official', model: 'deepseek-chat' }])

    stub.setService('sessionController', {
      modelCatalog: async () => ({
        groups: [
          {
            id: 'deepseek-official',
            models: [{ id: 'deepseek-chat', reasoning: { efforts: [{ id: 'high', name: '高' }] } }],
          },
        ],
      }),
    })
    const present = await read()
    expect(present[0]?.efforts).toStrictEqual([{ id: 'high', name: '高' }])
  })
})

/** 让已排队事件、微任务与一次余额回合同步落定。 */
async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0)
  await Promise.resolve()
  await Promise.resolve()
}

/** 200 + JSON 的宿主响应替身（余额/AMR 都用它）。 */
function okJson(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
}

const EVENT_CHANNEL = 'openrouter'
const EVENT_REF = 'OPENROUTER_KEY'
const HOST_MASKED = 'stub-mask:***9F2A'
const EVENT_BASE_URL = 'https://openrouter.ai/api/v1'

interface MountedHost {
  credentials: CredentialsStub
  llm: LlmCatalogStub
  settings: SettingsDescribeStub
}

/** 挂上「一条可发现、凭据可解析」的宿主三件套（目录 + 脱敏设置投影 + 凭据服务）。 */
function mountChannel(stub: CtxStub, options: { description?: CredentialDescription | false } = {}): MountedHost {
  const credentials = createCredentialsStub({
    fixtures: [
      {
        ref: EVENT_REF,
        description:
          options.description === undefined
            ? { configured: true, source: 'credentials-file', writable: true, masked: HOST_MASKED }
            : options.description,
      },
    ],
  })
  const llm = createLlmCatalogStub({
    providers: [EVENT_CHANNEL],
    configurable: [{ provider: EVENT_CHANNEL }],
  })
  const settings = createSettingsDescribeStub({
    namespaces: [
      {
        ns: 'llm-pi-ai',
        value: { providers: { [EVENT_CHANNEL]: { baseURL: EVENT_BASE_URL, apiKeyEnv: EVENT_REF } } },
      },
    ],
  })
  stub.setService('llm', llm)
  stub.setService('settings', settings)
  stub.setService('credentials', credentials)
  return { credentials, llm, settings }
}

interface StateCall {
  status: number
  state: StateView
  body: string
}

/** 经真实路由发一次 `GET /state`。 */
async function readState(stub: CtxStub): Promise<StateCall> {
  const exchange = makeExchange()
  await handlerFor(stub, PATH_STATE)(exchange.req, exchange.res)
  return {
    status: exchange.captured.status,
    state: JSON.parse(exchange.captured.body) as StateView,
    body: exchange.captured.body,
  }
}

describe('凭据引用更新事件 · 组合根订阅（3.1 / 3.3）', () => {
  it('相关引用同刻多次事件合并为一次刷新；无关引用与非法载荷一次都不触发', async () => {
    const stub = createCtx()
    mountChannel(stub)
    const fetchMock = vi.fn(async (): Promise<Response> => okJson({ data: { total_credits: 20, total_usage: 5 } }))
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    await settle()
    // 首轮已取过一次数：后续断言都按增量计，不依赖首轮具体次数。
    const baseline = fetchMock.mock.calls.length
    expect(baseline).toBeGreaterThanOrEqual(1)

    // 当前发现结果没有引用它 → 不产生任何余额请求。
    stub.fireCredentialEvent('UNRELATED_REF')
    await settle()
    expect(fetchMock.mock.calls.length).toBe(baseline)

    // 非法载荷（非字符串 / 空串 / 对象）：忽略，且不向宿主事件发射方抛出。
    for (const payload of [undefined, null, 42, { ref: EVENT_REF }, '', '   ']) {
      expect(() => stub.fireCredentialEvent(payload)).not.toThrow()
    }
    await settle()
    expect(fetchMock.mock.calls.length).toBe(baseline)

    // 同一微任务窗口内三次相关引用 → 合并成一次刷新（一轮只取一次）。
    stub.fireCredentialEvent(EVENT_REF)
    stub.fireCredentialEvent(EVENT_REF)
    stub.fireCredentialEvent(EVENT_REF)
    await settle()
    expect(fetchMock.mock.calls.length).toBe(baseline + 1)

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })

  it('回调异常不抛：取数失败只在刷新链内部消化，不污染宿主的事件发射方', async () => {
    const stub = createCtx()
    mountChannel(stub)
    const fetchMock = vi.fn(async (): Promise<Response> => {
      throw new Error('network failed (stub)')
    })
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    await settle()
    const baseline = fetchMock.mock.calls.length

    // 事件回调同步返回：失败（本轮全部 no-credentials/错误态）不外溢。
    expect(() => stub.fireCredentialEvent(EVENT_REF)).not.toThrow()
    await settle()
    // 刷新确实发起过（说明订阅真的被驱动了），只是失败被吞掉。
    expect(fetchMock.mock.calls.length).toBeGreaterThan(baseline)
    expect(stub.credentialListeners).toHaveLength(1)

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })

  it('卸载解绑：fiber 销毁后不再响应，已排队但未执行的合并刷新一并丢弃', async () => {
    const stub = createCtx()
    mountChannel(stub)
    const fetchMock = vi.fn(async (): Promise<Response> => okJson({ data: { total_credits: 20, total_usage: 5 } }))
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())
    await settle()
    const baseline = fetchMock.mock.calls.length

    // 先排队、后卸载：卸载必须丢弃这次已排队的刷新。
    stub.fireCredentialEvent(EVENT_REF)
    await stub.disposeAll()
    await settle()
    expect(fetchMock.mock.calls.length).toBe(baseline)
    expect(stub.credentialListeners).toHaveLength(0)

    // 卸载之后的事件：无订阅者、不再触发。
    stub.fireCredentialEvent(EVENT_REF)
    await settle()
    expect(fetchMock.mock.calls.length).toBe(baseline)

    vi.unstubAllGlobals()
  })
})

describe('服务延迟挂载与全缺席（3.3 / 3.4）', () => {
  it('全缺席：/state 照常 200、候选与说明行为空、凭据投影未配置、零网络', async () => {
    const stub = createCtx()
    const fetchMock = vi.fn(async (): Promise<Response> => {
      throw new Error('服务缺席时不得发请求')
    })
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const first = await readState(stub)
    expect(first.status).toBe(200)
    expect(first.state.activeChannels).toEqual([])
    expect(first.state.providerCandidates).toEqual([])
    expect(first.state.providerUnavailable).toEqual([])
    expect(first.state.providers.map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    for (const entry of first.state.providers) {
      expect(entry.usable).toBe(false)
      // 未配置常量：ref 空串、masked null、不可写、无 source 键。
      expect(entry.credential).toEqual({ ref: '', configured: false, writable: false, masked: null })
    }

    await settle()
    const settledState = await readState(stub)
    expect(settledState.status).toBe(200)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(first.body).not.toContain('stub-placeholder')

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })

  it('延迟挂载：服务出现后下一次读取恢复发现与凭据、下一次刷新恢复取数', async () => {
    const stub = createCtx()
    const fetchMock = vi.fn(async (_input: unknown, _init?: { headers?: Record<string, string> }): Promise<Response> =>
      okJson({ data: { total_credits: 20, total_usage: 5 } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const before = await readState(stub)
    expect(before.state.providerCandidates).toEqual([])
    expect(before.state.providers.find((entry) => entry.providerId === 'openrouter')?.credential.configured).toBe(false)

    // 宿主服务在插件启动之后才挂上（真实 host 由 cordis 异步注入，此处直接翻转惰性 getter）。
    mountChannel(stub)

    const after = await readState(stub)
    expect(after.status).toBe(200)
    expect(after.state.activeChannels.map((channel) => channel.id)).toEqual([EVENT_CHANNEL])
    expect(after.state.providerCandidates).toEqual([
      { providerId: EVENT_CHANNEL, label: CHANNEL_LABELS[EVENT_CHANNEL] ?? EVENT_CHANNEL },
    ])
    expect(after.state.providerUnavailable).toEqual([])
    // 首帧读取即带宿主描述：configured / masked / usable 三者同源。
    const provider = after.state.providers.find((entry) => entry.providerId === 'openrouter')
    expect(provider?.credential).toEqual({
      ref: EVENT_REF,
      configured: true,
      source: 'credentials-file',
      writable: true,
      masked: HOST_MASKED,
    })
    expect(provider?.usable).toBe(true)
    expect(after.body).not.toContain(placeholderSecret(EVENT_REF))

    // 下一次刷新恢复取数：Bearer 头里的值只来自宿主凭据服务。
    const refresh = makeExchange({ method: 'POST', url: PATH_REFRESH })
    await handlerFor(stub, PATH_REFRESH)(refresh.req, refresh.res)
    expect(refresh.captured.status).toBe(200)
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(1)
    for (const [url, init] of fetchMock.mock.calls) {
      expect(new URL(String(url)).origin).toBe('https://openrouter.ai')
      expect(init?.headers?.authorization).toBe(`Bearer ${placeholderSecret(EVENT_REF)}`)
    }

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })
})

describe('状态路由输出形状不变（4.1 – 4.6 / 5.2）', () => {
  it('凭据字段集不变、掩码取宿主 describe（宿主没给掩码即 null）', async () => {
    const stub = createCtx()
    mountChannel(stub)
    vi.stubGlobal(
      'fetch',
      vi.fn(async (): Promise<Response> => okJson({ data: { total_credits: 1, total_usage: 0 } })),
    )

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const configuredCall = await readState(stub)
    const configured = configuredCall.state.providers.find((entry) => entry.providerId === 'openrouter')
    expect(Object.keys(configured?.credential ?? {}).sort()).toEqual([
      'configured',
      'masked',
      'ref',
      'source',
      'writable',
    ])
    // 掩码真源 = 宿主描述，面板不本地生成。
    expect(configured?.credential.masked).toBe(HOST_MASKED)
    expect(configured?.credential.ref).toBe(EVENT_REF)
    expect(configured?.usable).toBe(true)

    // 宿主描述没有掩码（env 来源）→ null，且 source 键不出现。
    const envStub = createCtx()
    mountChannel(envStub, { description: { configured: true } })
    await apply(envStub.ctx, volatileOf())
    const envCall = await readState(envStub)
    const envCredential = envCall.state.providers.find((entry) => entry.providerId === 'openrouter')?.credential
    expect(envCredential).toEqual({ ref: EVENT_REF, configured: true, writable: false, masked: null })
    expect(Object.keys(envCredential ?? {}).sort()).toEqual(['configured', 'masked', 'ref', 'writable'])

    for (const each of [stub, envStub]) await each.disposeAll()
    vi.unstubAllGlobals()
  })

  it('账号类与 Open Design 既有语义不变；AMR 缺失即无凭据、档案出现后恢复', async () => {
    const AMR_API_URL = 'https://amr-late.test'
    const AMR_CONTROL_KEY = 'amr-control-key-late-mount'
    const requests: Array<{ url: string; authorization: string | undefined }> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown, init?: { headers?: Record<string, string> }) => {
        const url = String(input)
        requests.push({ url, authorization: init?.headers?.authorization })
        const body = url.endsWith('/api/v1/workspaces/current')
          ? { workspaceId: 'ws-late' }
          : { codingPlan: { windows: [] } }
        return okJson(body)
      }),
    )

    const stub = createCtx()
    // 目录里只有账号类通道与 Open Design：前者不吃凭据门，后者只认本地档案。
    stub.setService('llm', createLlmCatalogStub({ providers: ['deepseek-account', 'open-design'] }))
    stub.setService('settings', createSettingsDescribeStub())
    const credentials = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_KEY' }] })
    stub.setService('credentials', credentials)

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const before = await readState(stub)
    expect(before.state.providerCandidates.map((entry) => entry.providerId)).toEqual(['deepseek-account'])
    expect(before.state.providerUnavailable).toEqual([
      {
        providerId: 'open-design',
        label: CHANNEL_LABELS['open-design'] ?? 'open-design',
        reason: 'no-credentials',
      },
    ])
    expect(before.state.providers.find((entry) => entry.providerId === 'open-design')?.credential).toEqual({
      ref: '',
      configured: false,
      writable: false,
      masked: null,
    })

    // AMR 档案缺失：Open Design 无端点、无凭据 → 零请求，且不触达宿主凭据面。
    const missing = makeExchange({ method: 'POST', url: PATH_REFRESH })
    await handlerFor(stub, PATH_REFRESH)(missing.req, missing.res)
    expect(missing.captured.status).toBe(200)
    expect(requests).toEqual([])
    expect(credentials.resolveCalls).toEqual([])
    expect(credentials.describeCalls).toEqual([])

    // 档案出现：投影走 amr-profile（掩码为空、不可写），两跳都带本地控制密钥。
    await writeFile(
      join(dir, 'config.json'),
      JSON.stringify({ profiles: { prod: { apiUrl: AMR_API_URL, controlKey: AMR_CONTROL_KEY } } }),
      'utf8',
    )
    const after = await readState(stub)
    expect(after.state.providers.find((entry) => entry.providerId === 'open-design')?.credential).toEqual({
      ref: '',
      configured: true,
      source: 'amr-profile',
      masked: null,
      writable: false,
    })

    const refresh = makeExchange({ method: 'POST', url: PATH_REFRESH })
    await handlerFor(stub, PATH_REFRESH)(refresh.req, refresh.res)
    expect(requests.length).toBeGreaterThanOrEqual(2)
    expect(requests.every((request) => new URL(request.url).origin === new URL(AMR_API_URL).origin)).toBe(true)
    expect(requests.every((request) => request.authorization === `Bearer ${AMR_CONTROL_KEY}`)).toBe(true)
    // 全程不读宿主凭据面：AMR 是 Open Design 的唯一来源。
    expect(credentials.resolveCalls).toEqual([])
    expect(credentials.describeCalls).toEqual([])

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })

  it('发现只读脱敏投影：describe 恒以 redactSecrets: true 调用，显式密钥不进任何输出', async () => {
    const inlineSecret = placeholderSecret('LEGACY_INLINE_KEY')
    const stub = createCtx()
    stub.setService('credentials', createCredentialsStub({ fixtures: [{ ref: EVENT_REF }] }))
    stub.setService(
      'llm',
      createLlmCatalogStub({ providers: [EVENT_CHANNEL], configurable: [{ provider: EVENT_CHANNEL }] }),
    )
    const settings = createSettingsDescribeStub({
      namespaces: [
        {
          ns: 'llm-pi-ai',
          value: {
            providers: {
              [EVENT_CHANNEL]: { baseURL: EVENT_BASE_URL, apiKeyEnv: EVENT_REF, apiKey: inlineSecret },
            },
          },
          // 显式密钥是脱敏投影会删掉的字段：面板读的只有 `apiKeyEnv` / `baseURL`。
          secretPaths: [['providers', EVENT_CHANNEL, 'apiKey']],
        },
      ],
    })
    stub.setService('settings', settings)
    vi.stubGlobal(
      'fetch',
      vi.fn(async (): Promise<Response> => okJson({ data: { total_credits: 1, total_usage: 0 } })),
    )

    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, volatileOf())

    const call = await readState(stub)
    expect(settings.redactSecretsRequests.length).toBeGreaterThan(0)
    expect(settings.redactSecretsRequests.every((value) => value === true)).toBe(true)
    expect(call.body).not.toContain(inlineSecret)
    // 引用名仍从脱敏投影里读到：显式密钥不参与发现，也不影响凭据解析。
    expect(call.state.providers.find((entry) => entry.providerId === 'openrouter')?.credential.configured).toBe(true)

    await stub.disposeAll()
    vi.unstubAllGlobals()
  })
})

// ---------------------------------------------------------------------------
// 组合根 × 领域存储（storageDomain 夹具）：服务可用 / 升级与重启 / 空态与降级 / 事件与生命周期
// ---------------------------------------------------------------------------

const DOMAIN_NAME = 'cost_panel'

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'deepseek-official',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

const LEGACY_ROUTE: RouteConfig = {
  entries: [{ id: 'e1', instanceId: 'inst-a', model: 'deepseek-chat', window: 'both' }],
  limitModeByInstance: { 'inst-a': 'threshold' },
}

/** loader 原始配置（升级前的形态）：两个旧键都在，另有别的键要保留。 */
const legacyRawConfig = (): Record<string, unknown> => ({
  configProviders: [makeInstance()],
  route: structuredClone(LEGACY_ROUTE),
  refreshMs: 300_000,
})

/** 解析后的有效配置：旧值来源与回落投影。 */
const legacyConfig = (): Config =>
  volatileOf({ configProviders: [makeInstance()], route: structuredClone(LEGACY_ROUTE) })

/** 旧实例键缺失、只有旧 `providers` 行有值：旧行迁移规则的入口。 */
const legacyRowsConfig = (): Config =>
  volatileOf({
    configProviders: undefined,
    providers: {
      ...makeConfig().providers,
      'open-design': { ...makeConfig().providers['open-design'], baseUrl: 'https://legacy.invalid' },
    },
  })

interface DomainHarness {
  readonly stub: CtxStub
  readonly fixture: StorageDomainFixture
  /** 原始模块配置对象的当前值（清键会就地删键）。 */
  readonly raw: Record<string, unknown>
  /** `configEditor.edit` 调用计数（只应发生在清旧键）。 */
  readonly edits: { count: number; failNext: boolean }
  apply(config: Config): Promise<void>
  /** 服务延迟提供（宿主后挂 storageDomain）。 */
  provide(): void
  failNextEdit(): void
  dispose(): Promise<void>
}

function createDomainHarness(
  options: { rawConfig?: Record<string, unknown>; serve?: boolean; fixture?: StorageDomainFixture } = {},
): DomainHarness {
  const raw = options.rawConfig ?? {}
  const stub = createCtx({ rawConfig: raw })
  const fixture = options.fixture ?? createStorageDomainFixture({ emit: (change) => stub.fireDomainChange(change) })
  const edits = { count: 0, failNext: false }
  stub.setService('configEditor', {
    async edit(
      _entry: unknown,
      change: (current: Record<string, unknown>, inherited: Record<string, unknown>) => Record<string, unknown>,
    ): Promise<void> {
      edits.count += 1
      if (edits.failNext) {
        edits.failNext = false
        throw new Error('config edit rejected')
      }
      const produced = change(raw, raw)
      for (const key of Object.keys(raw)) delete raw[key]
      Object.assign(raw, produced)
    },
  })
  if (options.serve !== false) stub.setService('storageDomain', fixture)
  return {
    stub,
    fixture,
    raw,
    edits,
    async apply(config: Config): Promise<void> {
      const { apply } = await import('../../../src/host/index.ts')
      await apply(stub.ctx, config)
    },
    provide(): void {
      stub.setService('storageDomain', fixture)
    },
    failNextEdit(): void {
      edits.failNext = true
    },
    async dispose(): Promise<void> {
      await stub.disposeAll()
    },
  }
}

interface JsonCall<T> {
  status: number
  json: T
}

/** 经真实路由发一次请求并解析 JSON 信封。 */
async function callRoute<T>(
  stub: CtxStub,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<JsonCall<T>> {
  const exchange = makeExchange({ method: init.method ?? 'GET', url: path, body: init.body })
  await handlerFor(stub, path)(exchange.req, exchange.res)
  return { status: exchange.captured.status, json: JSON.parse(exchange.captured.body) as T }
}

/** 领域记录 `state/current` 的持久化值；无记录返回 undefined（= 空领域）。 */
function persistOf(fixture: StorageDomainFixture): Record<string, unknown> | undefined {
  return fixture.persisted(DOMAIN_NAME)?.tables.state?.['current'] as Record<string, unknown> | undefined
}

function persistedInstances(fixture: StorageDomainFixture): ConfigProviderInstance[] | undefined {
  return persistOf(fixture)?.configProviders as ConfigProviderInstance[] | undefined
}

/** 已成功落库的领域写操作数（失败写不计）。 */
function appliedWrites(fixture: StorageDomainFixture): number {
  return fixture
    .history()
    .filter(
      (operation) =>
        operation.result === 'applied' &&
        (operation.operation === 'put' ||
          operation.operation === 'update' ||
          operation.operation === 'delete' ||
          operation.operation === 'deleteMany'),
    ).length
}

/** 成功导入次数（单记录 `put`）。 */
function importedCount(fixture: StorageDomainFixture): number {
  return fixture.history().filter((operation) => operation.operation === 'put' && operation.result === 'applied').length
}

/** 让 `defer` 清键定时器与其后的异步 `edit` 全部落定。 */
async function flushDomain(): Promise<void> {
  for (let round = 0; round < 3; round += 1) await vi.advanceTimersByTimeAsync(0)
}

const postInstance = (
  stub: CtxStub,
  label: string,
): Promise<JsonCall<InstanceListResponse | { error: { code: string } }>> =>
  callRoute(stub, PATH_INSTANCES, {
    method: 'POST',
    body: { sourceProviderId: 'deepseek-official', kind: 'deepseek', label },
  })

describe('组合根 × 领域存储 · 服务可用', () => {
  it('装配完成后状态与写端点都读写领域存储，写成功立即可见且常规写不调用配置编辑', async () => {
    const harness = createDomainHarness({ rawConfig: legacyRawConfig() })
    await harness.apply(legacyConfig())
    await flushDomain()

    // 首次装配即完成导入与清键（升级路径的一次性动作），装配后领域已就绪。
    expect(persistedInstances(harness.fixture)).toEqual([makeInstance()])
    expect(harness.edits.count).toBe(1)

    const before = await readState(harness.stub)
    expect(before.status).toBe(200)
    expect(before.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])

    const created = await postInstance(harness.stub, '第二个')
    expect(created.status).toBe(200)
    expect((created.json as InstanceListResponse).instances).toHaveLength(2)
    // 写面落点是领域：持久化记录与新端点响应同序。
    const stored = persistedInstances(harness.fixture) ?? []
    expect(stored).toHaveLength(2)
    expect(stored[0]?.id).toBe('inst-a')
    expect(stored[1]?.label).toBe('第二个')

    // 写成功立即可见：同一 tick 的 `/state` 已读到新实例。
    const after = await readState(harness.stub)
    expect(after.state.instances).toHaveLength(2)
    // 实例常规写不调用配置编辑（只有迁移清键那一次）。
    expect(harness.edits.count).toBe(1)

    // 路由写面同样落领域，响应形状不变（config + verdict）。
    const route = await callRoute<{ config: RouteConfig; verdict: object }>(harness.stub, PATH_ROUTE_LIMIT_MODE, {
      method: 'POST',
      body: { instanceId: 'inst-a', mode: 'unavailable' },
    })
    expect(route.status).toBe(200)
    expect(route.json.config.limitModeByInstance['inst-a']).toBe('unavailable')
    expect(typeof route.json.verdict).toBe('object')
    const persistedRoute = persistOf(harness.fixture)?.route as RouteConfig | undefined
    expect(persistedRoute?.limitModeByInstance['inst-a']).toBe('unavailable')
    expect(harness.edits.count).toBe(1)

    const routeRead = await callRoute<{ config: RouteConfig }>(harness.stub, PATH_ROUTE)
    expect(routeRead.json.config.limitModeByInstance['inst-a']).toBe('unavailable')

    await harness.dispose()
  })

  it('写失败沿用 500 write-failed，领域与读面保持旧值', async () => {
    const harness = createDomainHarness({ rawConfig: legacyRawConfig() })
    await harness.apply(legacyConfig())
    await flushDomain()
    const writesBefore = appliedWrites(harness.fixture)

    harness.fixture.failWrites(1)
    const failed = await postInstance(harness.stub, '失败实例')
    expect(failed.status).toBe(500)
    expect((failed.json as { error: { code: string } }).error.code).toBe('write-failed')
    // 失败写不落库：内存与持久化都还是旧值，读面同步不变。
    expect(appliedWrites(harness.fixture)).toBe(writesBefore)
    expect(persistedInstances(harness.fixture)).toEqual([makeInstance()])
    const state = await readState(harness.stub)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])

    await harness.dispose()
  })
})

describe('组合根 × 领域存储 · 升级迁移与重启', () => {
  it('首次装配导入一次并清旧键一次；卸载后重新装配读回原数据且不再导入/清理', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw })
    await harness.apply(legacyConfig())
    await flushDomain()

    expect(importedCount(harness.fixture)).toBe(1)
    expect(harness.edits.count).toBe(1)
    // 清理只删两个旧键，其它键原样保留。
    expect('configProviders' in raw).toBe(false)
    expect('route' in raw).toBe(false)
    expect(raw['refreshMs']).toBe(300_000)
    expect(persistOf(harness.fixture)).toEqual({
      configProviders: [makeInstance()],
      route: {
        ...LEGACY_ROUTE,
        entries: LEGACY_ROUTE.entries.map((entry) => ({ ...entry, reasoningEffort: '' })),
      },
    })

    await harness.dispose()
    expect(harness.fixture.openedNames()).toEqual([])

    // 模拟重载/重启：同一内存领域重新装配（原始旧键已清）。
    const again = createDomainHarness({ rawConfig: raw, fixture: harness.fixture })
    await again.apply(legacyConfig())
    await flushDomain()
    expect(importedCount(harness.fixture)).toBe(1)
    expect(again.edits.count).toBe(0)

    const state = await readState(again.stub)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])
    const route = await callRoute<{ config: RouteConfig }>(again.stub, PATH_ROUTE)
    expect(route.json.config.limitModeByInstance).toEqual({ 'inst-a': 'threshold' })

    await again.dispose()
  })

  it('导入持久化失败：旧键保留、读回落旧配置、写失败；修复后重新装配成功', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw })
    harness.fixture.failWrites(1)
    await harness.apply(legacyConfig())

    expect(harness.stub.warns.some((message) => message.includes('领域存储'))).toBe(true)
    expect(persistOf(harness.fixture)).toBeUndefined()
    expect('configProviders' in raw).toBe(true)
    expect(harness.edits.count).toBe(0)

    const fallback = await readState(harness.stub)
    expect(fallback.status).toBe(200)
    expect(fallback.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])
    const failed = await postInstance(harness.stub, '失败实例')
    expect(failed.status).toBe(500)
    expect((failed.json as { error: { code: string } }).error.code).toBe('write-failed')

    // 修复（后端恢复）后重新装配：同一领域重试导入成功并清旧键一次。
    await harness.dispose()
    const again = createDomainHarness({ rawConfig: raw, fixture: harness.fixture })
    await again.apply(legacyConfig())
    await flushDomain()
    expect(persistedInstances(harness.fixture)).toEqual([makeInstance()])
    expect(again.edits.count).toBe(1)

    await again.dispose()
  })

  it('清理失败时领域为准（读面取领域实例），后续成功写入重试清理', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw })
    // 领域里已有与旧配置不同的实例：两者同值时「读面取谁」不可判定。
    const domainInstance = makeInstance({ id: 'inst-domain', label: '领域实例' })
    harness.fixture.seed(DOMAIN_NAME, [
      { table: 'state', key: 'current', value: { configProviders: [domainInstance] } },
    ])
    harness.failNextEdit()
    await harness.apply(legacyConfig())
    await flushDomain()

    expect(harness.edits.count).toBe(1)
    expect('configProviders' in raw).toBe(true)
    const state = await readState(harness.stub)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-domain'])

    const created = await postInstance(harness.stub, '第二个')
    expect(created.status).toBe(200)
    await flushDomain()
    // 成功写入后重试清理并成功：旧键删掉、edit 记账两次。
    expect(harness.edits.count).toBe(2)
    expect('configProviders' in raw).toBe(false)
    expect('route' in raw).toBe(false)

    await harness.dispose()
  })

  it('领域已有数据时旧键残留只清理、不覆盖领域', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw })
    const domainInstance = makeInstance({ id: 'inst-domain', label: '领域实例' })
    harness.fixture.seed(DOMAIN_NAME, [
      { table: 'state', key: 'current', value: { configProviders: [domainInstance] } },
    ])

    await harness.apply(legacyConfig())
    await flushDomain()

    expect(importedCount(harness.fixture)).toBe(0)
    expect(persistedInstances(harness.fixture)).toEqual([domainInstance])
    expect(harness.edits.count).toBe(1)
    expect('configProviders' in raw).toBe(false)
    const state = await readState(harness.stub)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-domain'])

    await harness.dispose()
  })
})

describe('组合根 × 领域存储 · 空态与降级', () => {
  it('旧实例键缺失时旧 providers 行仍迁移出实例', async () => {
    const harness = createDomainHarness({ rawConfig: { refreshMs: 300_000 } })
    await harness.apply(legacyRowsConfig())

    const state = await readState(harness.stub)
    expect(state.status).toBe(200)
    // 五行旧 `providers`（每行都有非默认值）各迁移出一个 legacy- 实例，顺序 = 面板顺序。
    expect(state.state.instances.map((entry) => entry.id)).toEqual([
      'legacy-deepseek',
      'legacy-opencode-go',
      'legacy-openrouter',
      'legacy-command-code',
      'legacy-open-design',
    ])
    // 字段缺失 = 从未持久化实例：领域保持空记录，旧行迁移规则继续生效。
    expect(persistOf(harness.fixture)).toBeUndefined()

    await harness.dispose()
  })

  it('已持久化空数组不再从旧 providers 行复活，也不被旧行覆盖', async () => {
    const harness = createDomainHarness({ rawConfig: { refreshMs: 300_000 } })
    harness.fixture.seed(DOMAIN_NAME, [{ table: 'state', key: 'current', value: { configProviders: [] } }])
    await harness.apply(legacyRowsConfig())

    const state = await readState(harness.stub)
    expect(state.state.instances).toEqual([])
    expect(persistOf(harness.fixture)?.configProviders).toEqual([])

    await harness.dispose()
  })

  it('服务缺席时状态路由仍 200、写返回 write-failed 且不覆盖数据；延迟提供后恢复读写与持久数据', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw, serve: false })
    await harness.apply(legacyConfig())

    const state = await readState(harness.stub)
    expect(state.status).toBe(200)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])

    const failed = await postInstance(harness.stub, '缺席时写入')
    expect(failed.status).toBe(500)
    expect((failed.json as { error: { code: string } }).error.code).toBe('write-failed')
    // 不双写配置、不创建领域数据。
    expect(harness.edits.count).toBe(0)
    expect(harness.fixture.persisted(DOMAIN_NAME)).toBeUndefined()

    // 服务延迟出现：下一次写触发惰性打开并完成导入，随后写入成功。
    harness.provide()
    const created = await postInstance(harness.stub, '迟到服务写入')
    expect(created.status).toBe(200)
    expect((created.json as InstanceListResponse).instances).toHaveLength(2)
    expect(persistedInstances(harness.fixture)).toHaveLength(2)
    await flushDomain()
    expect(harness.edits.count).toBe(1)
    const recovered = await readState(harness.stub)
    expect(recovered.state.instances).toHaveLength(2)

    await harness.dispose()
  })

  it('打开冲突按可观察失败处理（读回落、写 write-failed、不写领域），修复后重开成功', async () => {
    const raw = legacyRawConfig()
    const harness = createDomainHarness({ rawConfig: raw })
    // 另一个持有者已打开同一领域：本包 open 命中 already-open，按失败可观测处理。
    const holder = await harness.fixture.open(costPanelDomainSpec)
    await harness.apply(legacyConfig())

    expect(harness.stub.warns.some((message) => message.includes('领域存储'))).toBe(true)
    // 冲突不写领域：记录仍缺失（冲突持有者只是占了域名）。
    expect(persistOf(harness.fixture)).toBeUndefined()
    const state = await readState(harness.stub)
    expect(state.status).toBe(200)
    expect(state.state.instances.map((entry) => entry.id)).toEqual(['inst-a'])
    const failed = await postInstance(harness.stub, '冲突时写入')
    expect(failed.status).toBe(500)
    expect((failed.json as { error: { code: string } }).error.code).toBe('write-failed')

    await harness.dispose()
    // 冲突解除（原持有者释放域名）后重开成功，且本次才完成导入。
    await holder.close()
    const again = createDomainHarness({ rawConfig: raw, fixture: harness.fixture })
    await again.apply(legacyConfig())
    await flushDomain()
    expect(persistedInstances(harness.fixture)).toEqual([makeInstance()])
    const created = await postInstance(again.stub, '修复后写入')
    expect(created.status).toBe(200)

    await again.dispose()
  })
})

describe('组合根 × 领域存储 · 事件与生命周期', () => {
  it('域变更事件触发结论纯重算：外部写入后 verdict 跟随领域，异域事件被过滤', async () => {
    const harness = createDomainHarness({ rawConfig: legacyRawConfig() })
    await harness.apply(legacyConfig())
    await flushDomain()

    // 初始：领域路由有指向现存实例的条目 → 结论非空。
    const before = await callRoute<{ verdict: RouteVerdict }>(harness.stub, PATH_ROUTE)
    expect(before.json.verdict.entriesEmpty).toBe(false)
    expect(before.json.verdict.skipped.map((entry) => entry.entryId)).toEqual(['e1'])
    const writesBefore = appliedWrites(harness.fixture)

    // 域的其他持有者把记录改成「只有实例、没有路由」并投递本域事件；异域事件必须被过滤。
    harness.fixture.externalPut(DOMAIN_NAME, 'state', 'current', { configProviders: [makeInstance()] })
    harness.stub.fireDomainChange({ domain: 'other_domain', table: 'state', key: 'current', operation: 'put' })
    await settle()

    // 纯重算：结论按新领域记录重算（空路由 → entriesEmpty、无推荐、无逐条跳过），且没有回写领域。
    const after = await callRoute<{ verdict: RouteVerdict }>(harness.stub, PATH_ROUTE)
    expect(after.json.verdict.entriesEmpty).toBe(true)
    expect(after.json.verdict.recommended).toBeUndefined()
    expect(after.json.verdict.skipped).toEqual([])
    expect(appliedWrites(harness.fixture)).toBe(writesBefore)
    expect(persistedInstances(harness.fixture)).toEqual([makeInstance()])

    await harness.dispose()
  })

  it('卸载等待领域关闭，重新装配不命中打开冲突', async () => {
    const harness = createDomainHarness({ rawConfig: legacyRawConfig() })
    await harness.apply(legacyConfig())
    await flushDomain()
    expect(harness.fixture.openedNames()).toEqual([DOMAIN_NAME])

    await harness.dispose()
    expect(harness.fixture.openedNames()).toEqual([])
    expect(harness.fixture.history().filter((operation) => operation.operation === 'close')).toHaveLength(1)

    const again = createDomainHarness({ rawConfig: harness.raw, fixture: harness.fixture })
    await again.apply(legacyConfig())
    expect(again.fixture.openedNames()).toEqual([DOMAIN_NAME])
    const created = await postInstance(again.stub, '重开后写入')
    expect(created.status).toBe(200)
    await again.dispose()
    expect(harness.fixture.openedNames()).toEqual([])
  })
})

describe('组合根 × 领域存储 · 装配等待期卸载', () => {
  it('首次就绪等待期间 fiber 被销毁：不残留打开的域句柄，重新装配不命中打开冲突', async () => {
    const harness = createDomainHarness({ rawConfig: legacyRawConfig() })
    // 挂住导入写，让 apply 停在 `await store.ensureReady()` 的窗口里。
    const release = harness.fixture.holdWrites()
    const booting = harness.apply(legacyConfig())
    for (let hop = 0; hop < 12; hop += 1) await Promise.resolve()
    // 窗口内卸载：fiber 失活，其后的写法（effect 注册 / assertActive）在 cordis 口径下都会抛 INACTIVE_EFFECT。
    await harness.dispose()
    release()
    // 装配在等待期被卸载：正常收尾（不上抛、不半注册），且把已打开的域句柄交还。
    await booting
    expect(harness.stub.webServer.routes).toHaveLength(0)
    expect(harness.fixture.openedNames()).toEqual([])

    // 同一介质重新装配：不命中 already-open，读写恢复。
    const again = createDomainHarness({ rawConfig: harness.raw, fixture: harness.fixture })
    await again.apply(legacyConfig())
    await flushDomain()
    expect(again.stub.webServer.routes).toHaveLength(7)
    expect(again.fixture.openedNames()).toEqual([DOMAIN_NAME])
    const created = await postInstance(again.stub, '重装后写入')
    expect(created.status).toBe(200)
    await again.dispose()
    expect(harness.fixture.openedNames()).toEqual([])
  })
})
