/**
 * 端到端串联：真实 `apply()` + 真实路由 + 真实调度器 + 替身 `fetch`，从发现结果一路走到建实例、首轮取数、`/state` 投影与通道消失转损坏。
 *
 * @module dsh-cost-panel/tests/host/behaviors/channel-members-e2e
 */
import { mkdtemp, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import type { ConfigValues, PanelProviderId, StateView } from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import type { InstanceListResponse, InstanceStateView } from '../../../src/shared/protocol.ts'
import { PATH_INSTANCES, PATH_REFRESH, PATH_STATE } from '../../../src/shared/protocol.ts'
import { stripReadingOf } from '../../../src/client/behaviors/instance-quota.ts'
import { stripReadoutOf } from '../../../src/client/components/panels/instance-strip-card.tsx'
import { zh } from '../../../src/client/i18n/index.ts'
import { createWebServerStub, type WebRoute } from '../../stubs/dsh-host-webserver.ts'
import { createStorageDomainFixture } from '../../stubs/storage-domain.ts'
import { createCredentialsStub, createSettingsDescribeStub, placeholderSecret } from '../../stubs/host-services.ts'

// 夹具凭据一律是可辨识的占位值（`stub-placeholder:` 前缀），杜绝真实 / 明文密钥进测试。
const ALPHA_SECRET = placeholderSecret('ALPHA_KEY')
const BETA_SECRET = placeholderSecret('BETA_KEY')
const DELTA_SECRET = placeholderSecret('DELTA_KEY')

const CH_ALPHA = 'acme-alpha'
const CH_BETA = 'acme-beta'
const CH_NO_CREDENTIALS = 'acme-gamma'
const CH_ACCOUNT = 'deepseek-account'

const BASE_ALPHA = 'https://alpha.test'
const BASE_BETA = 'https://beta.test'
const BASE_GAMMA = 'https://gamma.test'
const BASE_ADDED = 'https://delta.test'

/** 引用名 → 凭据值（凭据缝的替身真源）。 */
const REFS: Record<string, string> = {
  ALPHA_KEY: ALPHA_SECRET,
  BETA_KEY: BETA_SECRET,
  DELTA_KEY: DELTA_SECRET,
}

interface ProviderRoute {
  baseURL: string
  apiKeyEnv?: string
}

const DICT: Record<string, string> = { ...zh }
const t = (key: string): string => DICT[key] ?? key

let dir: string
let routes: Record<string, ProviderRoute>
let requests: Array<{ url: string; authorization: string | undefined }>

function responseOf(body: unknown, status = 200): { ok: boolean; status: number; json: () => Promise<unknown> } {
  return { ok: status < 400, status, json: async () => body }
}

function usageOf(rolling: number, weekly: number, monthly: number): unknown {
  return { usage: { rolling: { percent: rolling }, weekly: { percent: weekly }, monthly: { percent: monthly } } }
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'dsh-cost-channel-e2e-'))
  vi.stubEnv('DSH_HOME', dir)
  vi.stubEnv('AMR_HOME', dir)
  routes = {
    [CH_ALPHA]: { baseURL: BASE_ALPHA, apiKeyEnv: 'ALPHA_KEY' },
    [CH_BETA]: { baseURL: BASE_BETA, apiKeyEnv: 'BETA_KEY' },
    // 端点配了、引用名解析不到 → 候选之外（`no-credentials`），且零请求。
    [CH_NO_CREDENTIALS]: { baseURL: BASE_GAMMA, apiKeyEnv: 'GAMMA_KEY' },
    [CH_ACCOUNT]: { baseURL: BASE_GAMMA },
  }
  requests = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown, init?: { headers?: Record<string, string> }) => {
      const url = String(input)
      requests.push({ url, authorization: init?.headers?.authorization })
      if (url === `${BASE_ALPHA}/usage`) return responseOf(usageOf(70, 40, 10))
      if (url === `${BASE_BETA}/usage`) return responseOf(usageOf(55, 5, 90))
      if (url === `${BASE_ADDED}/usage`) return responseOf(usageOf(10, 10, 10))
      return responseOf({ error: 'unexpected-endpoint' }, 500)
    }),
  )
})

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await rm(dir, { recursive: true, force: true })
})

interface Exchange {
  status: number
  body: string
}

function makeReq(init: { method: string; url: string; body?: unknown }): IncomingMessage {
  const payload = init.body === undefined ? '' : JSON.stringify(init.body)
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: init.method,
    url: init.url,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  }) as unknown as IncomingMessage
}

function makeRes(): { captured: Exchange; res: ServerResponse } {
  const captured: Exchange = { status: 0, body: '' }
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

/** 按 URL 选路由（exact 先命中，与宿主两张表的匹配顺序一致）。 */
function routeFor(registered: readonly WebRoute[], url: string): WebRoute {
  const exact = registered.find((route) => route.kind === 'exact' && route.path === url)
  if (exact !== undefined) return exact
  const prefix = registered.find((route) => route.kind === 'prefix' && url.startsWith(`${route.path}/`))
  if (prefix === undefined) throw new Error(`route not registered: ${url}`)
  return prefix
}

/**
 * 真实 schema 解析后的配置（`apply()` 拿到的 volatile 引用），实例数组以**已持久化的空数组**起步（迁移闸门关闭），实例一律经真实 `POST /instances` 建立。
 */
function volatileWith(): Config {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({})
  const plain: ConfigValues = {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    configProviders: [],
    refreshMs: 300_000,
    route: { entries: [], limitModeByInstance: {} },
  }
  return (ConfigSchema as unknown as (value: unknown) => Config)(plain)
}

interface Harness {
  exchange(init: { method: string; url: string; body?: unknown }): Promise<Exchange>
  state(): Promise<StateView>
  /** `POST /instances` 建一条实例并返回落盘后的投影。 */
  createInstance(body: unknown): Promise<InstanceStateView[]>
  dispose(): Promise<void>
}

async function boot(): Promise<Harness> {
  const cfg = volatileWith()
  /** 领域存储夹具：实例写端点与 `/state` 读取的唯一落点（不再经配置编辑）。 */
  const fixture = createStorageDomainFixture()
  const webServer = createWebServerStub()
  const effectDisposers: Array<() => unknown> = []
  // 通道存在性来自宿主目录；端点与引用名来自脱敏设置投影；凭据值来自宿主凭据服务。
  // 目录按 `routes` 现算：删掉一条通道 = 目录里不再列出它（损坏态判据的唯一来源）。
  const llm = {
    listProviders: (): Array<{ id: string }> => Object.keys(routes).map((id) => ({ id })),
    listConfigurableProviders: (): Array<{ provider: string; settingsNs: string; settingsPath: string[] }> =>
      Object.keys(routes).map((provider) => ({
        provider,
        settingsNs: 'llm-pi-ai',
        settingsPath: ['providers', provider],
      })),
  }
  const settings = createSettingsDescribeStub({
    namespaces: [{ ns: 'llm-pi-ai', value: { providers: routes } }],
  })
  const credentials = createCredentialsStub({
    fixtures: Object.entries(REFS).map(([ref, value]) => ({
      ref,
      value,
      description: { configured: true, source: 'credentials-file', writable: true },
    })),
  })
  const services = new Map<string, unknown>([
    ['storageDomain', fixture],
    ['llm', llm],
    ['settings', settings],
    ['credentials', credentials],
  ])
  const ctx = {
    get(name: string): unknown {
      return services.get(name)
    },
    on(): () => void {
      return () => {}
    },
    effect(callback: () => unknown): { dispose(): void } {
      const dispose = callback()
      if (typeof dispose === 'function') effectDisposers.push(dispose as () => unknown)
      return { dispose: (): void => {} }
    },
    tools: { register(): void {} },
    webServer,
    fiber: { entry: 'TEST_LOADER_ENTRY' },
  } as unknown as Context

  const { apply } = await import('../../../src/host/index.ts')
  await apply(ctx, cfg)

  const exchange = async (init: { method: string; url: string; body?: unknown }): Promise<Exchange> => {
    const route = routeFor(webServer.routes, init.url)
    const { captured, res } = makeRes()
    await route.handler(makeReq(init), res)
    return captured
  }

  return {
    exchange,
    async state() {
      const captured = await exchange({ method: 'GET', url: PATH_STATE })
      expect(captured.status, 'GET /state 未返回 200').toBe(200)
      return JSON.parse(captured.body) as StateView
    },
    async createInstance(body) {
      const captured = await exchange({ method: 'POST', url: PATH_INSTANCES, body })
      expect(captured.status, 'POST /instances 未返回 200').toBe(200)
      return (JSON.parse(captured.body) as InstanceListResponse).instances
    },
    async dispose() {
      for (const dispose of effectDisposers.splice(0)) {
        try {
          await dispose()
        } catch {
          // 卸载失败不得掩盖用例本身的结论。
        }
      }
    },
  }
}

async function bootWithTwoInstances(): Promise<{
  harness: Harness
  alpha: InstanceStateView
  beta: InstanceStateView
}> {
  const harness = await boot()
  const afterAlpha = await harness.createInstance({
    sourceProviderId: CH_ALPHA,
    kind: 'opencode-go',
    label: '通道甲',
    thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 40 },
  })
  const alpha = afterAlpha.find((instance) => instance.sourceProviderId === CH_ALPHA)
  expect(alpha, '建实例响应里没有通道甲的实例').toBeDefined()
  const afterBeta = await harness.createInstance({
    sourceProviderId: CH_BETA,
    kind: 'opencode-go',
    label: '通道乙',
    thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 10 },
  })
  const beta = afterBeta.find((instance) => instance.sourceProviderId === CH_BETA)
  expect(beta, '建实例响应里没有通道乙的实例').toBeDefined()
  return { harness, alpha: alpha as InstanceStateView, beta: beta as InstanceStateView }
}

function remainingOf(instance: InstanceStateView, dimension: 'rolling' | 'weekly' | 'monthly'): number | undefined {
  return instance.quota?.windows?.find((window) => window.dimension === dimension)?.remainingPercent
}

describe('6.1 · 发现 → 候选 → 建实例 → 首轮取数 → 卡片投影', () => {
  it('候选与不可选互斥且互补；建实例后首轮取数只打两条候选通道，读数与阈值各自落到自己的实例上', async () => {
    const harness = await boot()
    try {
      const discovered = await harness.state()
      const candidateIds = (discovered.providerCandidates ?? []).map((entry) => entry.providerId)
      const unavailable = discovered.providerUnavailable ?? []
      expect(candidateIds).toEqual([CH_ALPHA, CH_BETA, CH_ACCOUNT])
      expect(unavailable).toEqual([
        { providerId: CH_NO_CREDENTIALS, label: CH_NO_CREDENTIALS, reason: 'no-credentials' },
      ])
      const unavailableIds = unavailable.map((entry) => entry.providerId)
      expect(candidateIds.filter((id) => unavailableIds.includes(id))).toEqual([])
      expect([...candidateIds, ...unavailableIds].sort()).toEqual(
        (discovered.activeChannels ?? []).map((channel) => channel.id).sort(),
      )

      const afterAlpha = await harness.createInstance({
        sourceProviderId: CH_ALPHA,
        kind: 'opencode-go',
        label: '通道甲',
        thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 40 },
      })
      expect(afterAlpha).toHaveLength(1)
      const afterBeta = await harness.createInstance({
        sourceProviderId: CH_BETA,
        kind: 'opencode-go',
        label: '通道乙',
        thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 10 },
      })
      expect(afterBeta).toHaveLength(2)
      expect(afterBeta.map((instance) => instance.label)).toEqual(['通道甲', '通道乙'])

      requests.length = 0
      const refresh = await harness.exchange({ method: 'POST', url: PATH_REFRESH })
      expect(refresh.status).toBe(200)
      expect(requests).toEqual([
        { url: `${BASE_ALPHA}/usage`, authorization: `Bearer ${ALPHA_SECRET}` },
        { url: `${BASE_BETA}/usage`, authorization: `Bearer ${BETA_SECRET}` },
      ])

      const state = await harness.state()
      const instances = state.instances ?? []
      expect(instances.map((instance) => instance.sourceProviderId)).toEqual([CH_ALPHA, CH_BETA])
      const [alpha, beta] = instances
      expect(alpha?.quota?.status).toBe('ok')
      expect(beta?.quota?.status).toBe('ok')
      expect(remainingOf(alpha as InstanceStateView, 'rolling')).toBe(30)
      expect(remainingOf(beta as InstanceStateView, 'rolling')).toBe(45)
      expect(alpha?.thresholds.rollingMinAvailablePercent).toBe(40)
      expect(beta?.thresholds.rollingMinAvailablePercent).toBe(10)
    } finally {
      await harness.dispose()
    }
  })

  it('两条同方案通道同时存在：各自读数与阈值判定互不影响（同一读数换阈值才改变档位）', async () => {
    const { harness } = await bootWithTwoInstances()
    try {
      const refresh = await harness.exchange({ method: 'POST', url: PATH_REFRESH })
      expect(refresh.status).toBe(200)

      const state = await harness.state()
      const instances = state.instances ?? []
      const readoutOf = (instance: InstanceStateView): ReturnType<typeof stripReadoutOf> =>
        stripReadoutOf(instance, stripReadingOf(t, instance.quota), t)

      const alpha = instances.find((instance) => instance.sourceProviderId === CH_ALPHA) as InstanceStateView
      const beta = instances.find((instance) => instance.sourceProviderId === CH_BETA) as InstanceStateView

      expect(remainingOf(alpha, 'rolling')).toBe(30)
      expect(remainingOf(beta, 'rolling')).toBe(45)
      const rollingTone = (instance: InstanceStateView): string | undefined =>
        readoutOf(instance).cells.find((cell) => cell.dimension === 'rolling')?.tone
      expect(rollingTone(alpha)).toBe('hot')
      expect(rollingTone(beta)).toBe('normal')
      const crossed = stripReadoutOf(
        { ...beta, thresholds: { ...beta.thresholds, rollingMinAvailablePercent: 50 } },
        stripReadingOf(t, beta.quota),
        t,
      )
      expect(crossed.cells.find((cell) => cell.dimension === 'rolling')?.tone).toBe('hot')
    } finally {
      await harness.dispose()
    }
  })

  it('删掉其中一条通道：只有它的实例转损坏（读数位 disabled、零请求），另一条照常取数', async () => {
    const { harness } = await bootWithTwoInstances()
    try {
      expect((await harness.exchange({ method: 'POST', url: PATH_REFRESH })).status).toBe(200)
      const before = await harness.state()
      expect((before.instances ?? []).every((instance) => instance.broken === false)).toBe(true)

      delete routes[CH_BETA]

      // 下一轮刷新：通道乙不再进队列（零请求），通道甲照常打自己的端点。
      requests.length = 0
      expect((await harness.exchange({ method: 'POST', url: PATH_REFRESH })).status).toBe(200)
      expect(requests).toEqual([{ url: `${BASE_ALPHA}/usage`, authorization: `Bearer ${ALPHA_SECRET}` }])

      const after = await harness.state()
      const alpha = (after.instances ?? []).find(
        (instance) => instance.sourceProviderId === CH_ALPHA,
      ) as InstanceStateView
      const beta = (after.instances ?? []).find(
        (instance) => instance.sourceProviderId === CH_BETA,
      ) as InstanceStateView
      expect(beta.broken).toBe(true)
      expect(alpha.broken).toBe(false)
      expect(beta.quota?.status).toBe('disabled')
      expect(beta.quota?.fetchedAt).toBe(0)
      expect(beta.quota?.windows).toBeUndefined()
      expect(beta.quota?.remaining).toBeUndefined()
      expect(beta.label).toBe('通道乙')
      expect(beta.thresholds.rollingMinAvailablePercent).toBe(10)
      expect((after.providerCandidates ?? []).map((entry) => entry.providerId)).toEqual([CH_ALPHA, CH_ACCOUNT])
      expect((after.providerUnavailable ?? []).map((entry) => entry.providerId)).not.toContain(CH_BETA)
      expect(alpha.quota?.status).toBe('ok')
      expect(remainingOf(alpha, 'rolling')).toBe(30)
    } finally {
      await harness.dispose()
    }
  })
})
