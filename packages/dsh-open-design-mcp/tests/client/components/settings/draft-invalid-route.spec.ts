/**
 * 客户端容器与真实路由的端到端读数：测试先走 `/detect` 取最新安装信息，成功再把格式化体交给 `/test`（探测参数为最新配置、已保存配置不变）；读取失败不发测试；只有读取结果异常到不可解析时 `/test` 才回 400 draft-invalid 并由客户端落成字典键。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/draft-invalid-route
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createCardApi } from '../../../../src/client/components/settings/card-api.ts'
import { createCardStore, type CardStore } from '../../../../src/client/components/settings/card-model.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { makeRoutes } from '../../../../src/host/routes/index.ts'
import { parsePastedConfig } from '../../../../src/shared/paste.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../../src/shared/routes.ts'
import { SERVER_NAME } from '../../../../src/shared/server.ts'
import type {
  DetectFailure,
  DetectOutcome,
  ParsedServer,
  ProbeOutcome,
  StatusReaders,
} from '../../../../src/shared/server.ts'
import type { WebRoute } from '../../../stubs/dsh-host-webserver.ts'

const SAVED = {
  enabled: true,
  rawConfig: JSON.stringify({
    servers: {
      [SERVER_NAME]: {
        command: '/saved/bin/open-design',
        args: ['/saved/daemon.mjs', 'serve'],
        env: { OD_DATA_DIR: '/saved/data' },
      },
    },
  }),
}

const OK_PROBE: ProbeOutcome = {
  ok: true,
  toolCount: 2,
  toolNames: ['od_read'],
  endpoint: '/tmp/od-sidecar.sock',
  durationMs: 5,
}

function latestDetect(overrides: Partial<ParsedServer> = {}): DetectOutcome {
  return {
    ok: true,
    server: {
      name: SERVER_NAME,
      command: '/latest/bin/open-design',
      args: ['/latest/daemon.mjs', 'serve'],
      env: { OD_DATA_DIR: '/latest/data' },
      ...overrides,
    },
    endpoint: '/tmp/latest.sock',
    notes: [],
  }
}

interface Reply {
  status: number
  body: string
}

async function dispatch(
  routes: readonly WebRoute[],
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<Reply> {
  const route = routes.find((item) => item.kind === 'exact' && item.path === path)
  if (route === undefined) throw new Error(`路由表里没有 ${path}`)
  const body = init.body
  const headers: Record<string, string> = { host: '127.0.0.1:41000', ...init.headers }
  if (body !== undefined) {
    headers['content-length'] = String(Buffer.byteLength(body, 'utf8'))
    headers['content-type'] = 'application/json'
  }
  const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(body, 'utf8')]), {
    method: init.method ?? 'POST',
    url: path,
    headers,
    socket: { localAddress: '127.0.0.1' },
  })
  let status = 0
  const chunks: string[] = []
  const res = {
    writeHead(code: number): unknown {
      status = code
      return res
    },
    end(chunk?: string): unknown {
      if (chunk !== undefined) chunks.push(chunk)
      return res
    },
  }
  await route.handler(req as unknown as IncomingMessage, res as unknown as ServerResponse)
  return { status, body: chunks.join('') }
}

function makeReaders(config: { enabled: boolean; rawConfig: string }): StatusReaders {
  return {
    getResolved: () => ({ enabled: config.enabled, parsed: parsePastedConfig(config.rawConfig) }),
    getViews: () => [],
    getMountError: () => null,
  }
}

async function harness(initialDetect: DetectOutcome = latestDetect()): Promise<{
  store: CardStore
  routes: readonly WebRoute[]
  probe: Mock<(server: ParsedServer) => Promise<ProbeOutcome>>
  detect: Mock<() => Promise<DetectOutcome>>
  setDetect: (outcome: DetectOutcome) => void
  config: { enabled: boolean; rawConfig: string }
  readers: StatusReaders
  testRequests: string[]
}> {
  const config = { enabled: SAVED.enabled, rawConfig: SAVED.rawConfig }
  const readers = makeReaders(config)
  const probe = vi.fn<(server: ParsedServer) => Promise<ProbeOutcome>>(async () => OK_PROBE)
  let outcome: DetectOutcome = initialDetect
  const detect = vi.fn<() => Promise<DetectOutcome>>(async () => outcome)
  const testRequests: string[] = []
  const routes = makeRoutes({ readers, probe, detect }).routes
  const api = createCardApi({
    fetchImpl: async (input, init) => {
      const path = new URL(String(input), 'http://127.0.0.1:41000').pathname
      if (path === OPEN_DESIGN_MCP_ROUTES.test && typeof init?.body === 'string') testRequests.push(init.body)
      const reply = await dispatch(routes, path, {
        method: init?.method,
        headers: init?.headers as Record<string, string> | undefined,
        body: typeof init?.body === 'string' ? init.body : undefined,
      })
      return new Response(reply.body, {
        status: reply.status,
        headers: { 'content-type': 'application/json' },
      })
    },
  })
  return {
    store: createCardStore(api),
    routes,
    probe,
    detect,
    setDetect: (next) => {
      outcome = next
    },
    config,
    readers,
    testRequests,
  }
}

describe('3.3 / 3.5 · 真实路由 · 测试先读最新配置再探测，不写已保存配置', () => {
  it('读取成功：探测参数取最新配置，不是已保存配置；已保存配置逐字段不变', async () => {
    const { store, probe, detect, config } = await harness()
    const configBefore = { ...config }
    const resolvedBefore = makeReaders(config).getResolved()

    await store.runTest()

    expect(detect).toHaveBeenCalledTimes(1)
    expect(probe).toHaveBeenCalledTimes(1)
    expect(probe.mock.calls[0]?.[0]).toMatchObject({ command: '/latest/bin/open-design' })
    expect(probe.mock.calls[0]?.[0].command).not.toBe('/saved/bin/open-design')
    expect(store.getSnapshot().probe).toEqual(OK_PROBE)
    expect(store.getSnapshot().probeError).toBeNull()
    expect(store.getSnapshot().readFailure).toBeNull()
    expect({ ...config }).toEqual(configBefore)
    expect(makeReaders(config).getResolved()).toEqual(resolvedBefore)
  })

  it('读取失败：不发测试请求、不调探测，读取失败落 readFailure，已保存配置不变', async () => {
    const failure: DetectFailure = { kind: 'no-install', detail: '未找到安装信息' }
    const { store, probe, detect, config, testRequests } = await harness({ ok: false, failure })
    const configBefore = { ...config }

    await store.runTest()

    expect(detect).toHaveBeenCalledTimes(1)
    expect(probe).not.toHaveBeenCalled()
    expect(testRequests).toEqual([])
    expect(store.getSnapshot().probe).toBeNull()
    expect(store.getSnapshot().probeError).toBeNull()
    expect(store.getSnapshot().readFailure).toEqual({ kind: 'detect', failure })
    expect({ ...config }).toEqual(configBefore)
  })

  it('测试请求体来自读取结果：为最新配置格式化体（与读取结果的 server 对应）', async () => {
    const { store, testRequests } = await harness()

    await store.runTest()

    expect(testRequests).toHaveLength(1)
    expect(testRequests[0]).toContain('/latest/bin/open-design')
    expect(testRequests[0]).not.toContain('/saved/bin/open-design')
  })

  it('读取结果异常到不可解析时：真实路由回 400 draft-invalid，客户端落成字典键且探测零调用', async () => {
    const { store, probe, config } = await harness(latestDetect({ command: '' }))
    const configBefore = { ...config }
    const resolvedBefore = makeReaders(config).getResolved()

    await store.runTest()

    const snapshot = store.getSnapshot()
    expect(snapshot.probeError).toBe(KEY.testDraftInvalid)
    expect(snapshot.probe).toBeNull()
    expect(snapshot.busy).toBe('idle')
    expect(probe).not.toHaveBeenCalled()
    expect({ ...config }).toEqual(configBefore)
    expect(makeReaders(config).getResolved()).toEqual(resolvedBefore)
  })

  it('旧草稿拒绝路径仍由路由判定：直接发非法请求体回 400 且不改配置', async () => {
    const { routes, probe, config } = await harness()
    const configBefore = { ...config }

    const raw = await dispatch(routes, OPEN_DESIGN_MCP_ROUTES.test, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"servers":',
    })

    expect(raw.status).toBe(400)
    expect(probe).not.toHaveBeenCalled()
    expect({ ...config }).toEqual(configBefore)
  })
})
