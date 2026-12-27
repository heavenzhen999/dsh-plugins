/**
 * 实例单项面的**路径 id 解析**与实例面读面的**降级**：`instanceIdFromUrl` 的拒绝分支、解码边界，以及读面抛错时的错误信封。
 *
 * @module dsh-cost-panel/tests/host/routes/instance-path-degradation
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { PATH_INSTANCES, instancePath } from '../../../src/shared/protocol.ts'
import type { ConfigValues, ConfigProviderInstance } from '../../../src/shared/types/index.ts'
import { instanceIdFromUrl } from '../../../src/host/routes/instance-ops.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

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

function makeReq(over: { method?: string; url?: string; body?: unknown } = {}): IncomingMessage {
  const payload = over.body === undefined ? '' : JSON.stringify(over.body)
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: over.method ?? 'GET',
    url: over.url ?? PATH_INSTANCES,
    headers: { host: '127.0.0.1:3080' },
    socket: { localAddress: '127.0.0.1', remoteAddress: '192.168.31.50' },
  }) as unknown as IncomingMessage
}

function errorCode(captured: Captured): string {
  const envelope = JSON.parse(captured.body) as { error?: { code?: unknown } }
  expect(envelope.error, '缺错误信封').toBeDefined()
  return String(envelope.error?.code)
}

const INSTANCE: ConfigProviderInstance = {
  id: 'inst-a',
  label: '主订阅',
  sourceProviderId: 'deepseek',
  kind: 'deepseek',
  thresholds: { ...DEFAULT_QUOTA_CONFIG },
}

interface Harness {
  deps: CostPanelRoutesDeps
  /** 写缝收到的下一个数组（拒绝路径必须为空）。 */
  writes: ConfigProviderInstance[][]
}

function harness(options: { readFails?: boolean } = {}): Harness {
  const row = (): ConfigValues['providers']['deepseek'] => ({
    warnThreshold: 0,
    lowThresholdPercent: 30,
    progress: { dimension: 'rolling' },
  })
  const config: ConfigValues = {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    refreshMs: 300_000,
    configProviders: [INSTANCE],
    route: { entries: [], limitModeByInstance: {} },
  }
  const writes: ConfigProviderInstance[][] = []
  const deps: CostPanelRoutesDeps = {
    getConfig: () => {
      if (options.readFails === true) throw new Error('config read failed')
      return config
    },
    getActive: () => ({ activeRoutes: [], activeChannels: [] }),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    writeConfigProviders: async (next) => {
      writes.push(next)
    },
  }
  return { deps, writes }
}

function routeFor(routes: readonly WebRoute[], kind: 'exact' | 'prefix', path: string): WebRoute {
  const found = routes.find((route) => route.kind === kind && route.path === path)
  expect(found, `缺路由 ${kind} ${path}`).toBeDefined()
  return found as WebRoute
}

describe('instanceIdFromUrl · 拒绝分支', () => {
  it('路径多一段（a/b）→ invalid-instance-id（id 不含斜杠，不把剩余路径整个当 id）', () => {
    const parsed = instanceIdFromUrl(`${PATH_INSTANCES}/a/b`, PATH_INSTANCES)
    expect(parsed.ok).toBe(false)
    expect(parsed.ok === false ? parsed.code : '').toBe('invalid-instance-id')
    expect(parsed.ok === false ? parsed.detail : '').toBe('missing instance id')
  })

  it('前缀不匹配（/instanceX/inst-a）→ invalid-instance-id（不按固定长度硬切）', () => {
    const parsed = instanceIdFromUrl(`${PATH_INSTANCES}X/inst-a`, PATH_INSTANCES)
    expect(parsed.ok).toBe(false)
    expect(parsed.ok === false ? parsed.code : '').toBe('invalid-instance-id')
  })

  it('畸形百分号编码 → invalid-instance-id，detail 指出编码问题（decode 抛错不外漏）', () => {
    const parsed = instanceIdFromUrl(`${PATH_INSTANCES}/%E0%A4%A`, PATH_INSTANCES)
    expect(parsed.ok).toBe(false)
    expect(parsed.ok === false ? parsed.code : '').toBe('invalid-instance-id')
    expect(parsed.ok === false ? parsed.detail : '').toBe('malformed percent-encoding')
  })

  it('合法编码 + 查询串 → 先解码再去查询串（id 段才是判据）', () => {
    const parsed = instanceIdFromUrl(`${PATH_INSTANCES}/a%20b?x=1`, PATH_INSTANCES)
    expect(parsed.ok).toBe(true)
    expect(parsed.ok === true ? parsed.value : '').toBe('a b')
  })
})

describe('实例单项面 · 路径 id', () => {
  it('PATCH 畸形百分号编码 → 400 invalid-instance-id，且写缝零调用', async () => {
    const h = harness()
    const route = routeFor(makeRoutes(h.deps).routes, 'prefix', PATH_INSTANCES)
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'PATCH', url: `${PATH_INSTANCES}/%E0%A4%A`, body: { label: 'x' } }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-instance-id')
    expect(h.writes).toHaveLength(0)
  })

  it('PATCH 编码 id（inst%2Da）→ 解码后命中 inst-a：200 且落盘一次（解码确实生效）', async () => {
    const h = harness()
    const route = routeFor(makeRoutes(h.deps).routes, 'prefix', PATH_INSTANCES)
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'PATCH', url: `${PATH_INSTANCES}/inst%2Da`, body: { label: '改名' } }), res)
    expect(captured.status).toBe(200)
    expect(h.writes).toHaveLength(1)
    expect(h.writes[0]?.[0]?.label).toBe('改名')
  })

  it('删除路径恰好是集合前缀（无 id 段）→ 400 invalid-instance-id，不误删首个实例', async () => {
    const h = harness()
    const route = routeFor(makeRoutes(h.deps).routes, 'prefix', PATH_INSTANCES)
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'DELETE', url: PATH_INSTANCES }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-instance-id')
    expect(h.writes).toHaveLength(0)
  })

  it('instancePath 生成的正常路径可被解析回来（写面与读面同一份拼接口径）', () => {
    const parsed = instanceIdFromUrl(instancePath('inst-a'), PATH_INSTANCES)
    expect(parsed.ok).toBe(true)
    expect(parsed.ok === true ? parsed.value : '').toBe('inst-a')
  })
})

describe('实例面 · 读面抛错的降级', () => {
  it('GET /instances 读面抛错 → 500 internal-error（GET 分支有 catch，不把异常漏给宿主）', async () => {
    const h = harness({ readFails: true })
    const route = routeFor(makeRoutes(h.deps).routes, 'exact', PATH_INSTANCES)
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'GET', url: PATH_INSTANCES }), res)
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('internal-error')
  })
})
