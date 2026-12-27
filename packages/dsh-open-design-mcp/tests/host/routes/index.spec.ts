/**
 * 三条路由的挂载与端面契约：`apply` 经真实 `ctx.webServer.register` 挂三条路由、卸载时摘除，端点用真实 HTTP 交换请求；探测 / 推断失败一律 `200 + ok:false`，围栏类与 `400 draft-invalid` 回 4xx，handler 抛出转 500 信封不穿出。有请求体按草稿探测、无体回退已保存配置。
 *
 * @module dsh-open-design-mcp/tests/host/routes/index
 */
import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Context } from '@deepseek-ai/cordis'
import { JSON_BODY_MAX_BYTES } from '@heavenzhen999/dsh-plugin-shared'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply } from '../../../src/host/index.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../src/shared/routes.ts'
import type { OpenDesignRouteDeps } from '../../../src/shared/routes.ts'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { DetectOutcome, ParsedServer, ProbeOutcome, StatusReaders } from '../../../src/shared/server.ts'
import { createWebServerStub } from '../../stubs/dsh-host-webserver.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

const CLI = '/Applications/Open Design.app/Contents/Resources/prebundled/daemon/daemon-cli.mjs'

const DATA_DIR = '/Users/tester/Library/Application Support/Open Design'

function configText(command: string = COMMAND): string {
  return JSON.stringify({
    servers: { [SERVER_NAME]: { command, args: [CLI, 'mcp'], env: { OD_DATA_DIR: DATA_DIR } } },
  })
}

type StubConfig = { enabled: { get(): boolean }; rawConfig: { get(): string } }

function makeConfig(initial: { enabled: boolean; rawConfig: string }): StubConfig {
  const values = { ...initial }
  return { enabled: { get: () => values.enabled }, rawConfig: { get: () => values.rawConfig } }
}

type StubStatus = { state: string; toolCount?: number }

function makeManager(status: StubStatus): {
  register(name: string, entry: unknown): () => void
  list(): { name: string; configured: boolean; status: StubStatus }[]
} {
  const entries = new Set<string>()
  return {
    register(name: string): () => void {
      if (entries.has(name)) throw new Error(`mcp-manager: server "${name}" is already configured or registered`)
      entries.add(name)
      return () => {
        entries.delete(name)
      }
    },
    list: () => [...entries].map((name) => ({ name, configured: true, status })),
  }
}

type Host = {
  ctx: Context
  webServer: ReturnType<typeof createWebServerStub>
  unmount(): void
}

function makeHost(manager: ReturnType<typeof makeManager> | null): Host {
  const webServer = createWebServerStub()
  const disposers: Array<() => void> = []

  const ctx = {
    webServer,
    get: (name: string) => (name === 'mcpManager' ? (manager ?? undefined) : undefined),
    effect: (setup: () => (() => void) | void) => {
      const dispose = setup()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    on: () => undefined,
    logger: { info: vi.fn(), warn: vi.fn() },
  } as unknown as Context

  return {
    ctx,
    webServer,
    unmount: () => {
      for (const dispose of disposers.splice(0).reverse()) dispose()
    },
  }
}

const hosts: Host[] = []
const closers: Array<() => Promise<void>> = []

function startHost(
  config: StubConfig,
  manager: ReturnType<typeof makeManager> | null = makeManager({ state: 'connected', toolCount: 12 }),
): Host {
  const host = makeHost(manager)
  hosts.push(host)
  apply(host.ctx, config)
  return host
}

async function listen(routes: readonly WebRoute[]): Promise<number> {
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    const route = routes.find((item) => item.kind === 'exact' && item.path === path)
    if (route === undefined) {
      res.writeHead(404)
      res.end()
      return
    }
    void route.handler(req, res)
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  closers.push(
    () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve()
        })
      }),
  )
  return (server.address() as AddressInfo).port
}

type Answer = { status: number; body: unknown }

function send(
  port: number,
  path: string,
  options: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<Answer> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { ...options.headers }
  const body = options.body
  if (body !== undefined) {
    headers['content-length'] = String(Buffer.byteLength(body, 'utf8'))
    headers['content-type'] = 'application/json'
  }

  return new Promise((resolve, reject) => {
    let settled = false
    const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('end', () => {
        settled = true
        resolve({ status: res.statusCode ?? 0, body: parseBody(Buffer.concat(chunks).toString('utf8')) })
      })
    })
    req.on('error', (error) => {
      if (!settled) reject(error)
    })
    if (body !== undefined) req.write(body)
    req.end()
  })
}

function parseBody(text: string): unknown {
  if (text === '') return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

afterEach(async () => {
  for (const close of closers.splice(0).reverse()) await close()
  for (const host of hosts.splice(0).reverse()) host.unmount()
})

describe('装配挂载：apply 经 ctx.webServer.register 挂上三条路由', () => {
  it('路径常量全部落在 /api/dsh-open-design-mcp/ 前缀下（防口径再漂移）', () => {
    expect(Object.values(OPEN_DESIGN_MCP_ROUTES).every((path) => path.startsWith('/api/dsh-open-design-mcp/'))).toBe(
      true,
    )
  })

  it('注册三条 exact 路由，路径取跨半区常量，顺序 status → test → detect', () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))

    expect(host.webServer.routes.map((route) => [route.kind, route.path])).toEqual([
      ['exact', OPEN_DESIGN_MCP_ROUTES.status],
      ['exact', OPEN_DESIGN_MCP_ROUTES.test],
      ['exact', OPEN_DESIGN_MCP_ROUTES.detect],
    ])
  })

  it('卸载时三条路由全部摘除（effect 的 disposer 生效）', () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    expect(host.webServer.routes).toHaveLength(3)

    host.unmount()

    expect(host.webServer.routes).toEqual([])
  })

  it('GET /status 直接请求回 200 与 StatusView', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    const port = await listen(host.webServer.routes)

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.status)

    expect(answer).toEqual({
      status: 200,
      body: {
        enabled: true,
        hasConfig: true,
        state: { kind: 'connected', toolCount: 12 },
        command: COMMAND,
      },
    })
  })

  it('未保存配置时 GET /status 回 idle 且不带 command', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: '' }))
    const port = await listen(host.webServer.routes)

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.status)

    expect(answer).toEqual({ status: 200, body: { enabled: true, hasConfig: false, state: { kind: 'idle' } } })
  })

  it('三条路由的非信任来源一律 403，且不进入 handler 主体', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    const port = await listen(host.webServer.routes)

    for (const [path, method] of [
      [OPEN_DESIGN_MCP_ROUTES.status, 'GET'],
      [OPEN_DESIGN_MCP_ROUTES.test, 'POST'],
      [OPEN_DESIGN_MCP_ROUTES.detect, 'POST'],
    ] as const) {
      const answer = await send(port, path, { method, headers: { host: 'evil.example' } })
      expect(answer.status).toBe(403)
      expect(answer.body).toMatchObject({ error: { code: 'loopback-denied' } })
    }
  })

  it('test / detect 的错方法回 405（status 按设计只有 403 围栏）', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    const port = await listen(host.webServer.routes)

    for (const path of [OPEN_DESIGN_MCP_ROUTES.test, OPEN_DESIGN_MCP_ROUTES.detect]) {
      const answer = await send(port, path, { method: 'GET' })
      expect(answer.status).toBe(405)
      expect(answer.body).toMatchObject({ error: { code: 'method-not-allowed' } })
    }
  })

  it('test / detect 的超长 body 回 413（status 是 GET 无 body，不测）', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    const port = await listen(host.webServer.routes)
    const oversized = 'x'.repeat(JSON_BODY_MAX_BYTES + 1)

    for (const path of [OPEN_DESIGN_MCP_ROUTES.test, OPEN_DESIGN_MCP_ROUTES.detect]) {
      const answer = await send(port, path, { method: 'POST', body: oversized })
      expect(answer.status).toBe(413)
      expect(answer.body).toMatchObject({ error: { code: 'body-too-large' } })
    }
  })

  it('未保存配置且无请求体时 POST /test 仍回 200 且 ok:false（不起子进程）', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: '' }))
    const port = await listen(host.webServer.routes)

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(answer.status).toBe(200)
    expect(answer.body).toMatchObject({ ok: false, stage: 'connect', timedOut: false })
  })

  it('草稿不可解析时回 400，且已保存配置逐字段不变（9.4）', async () => {
    const config = makeConfig({ enabled: true, rawConfig: configText() })
    const host = startHost(config)
    const port = await listen(host.webServer.routes)
    const before = { enabled: config.enabled.get(), rawConfig: config.rawConfig.get() }

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: '{"servers": ' })

    expect(answer.status).toBe(400)
    expect(answer.body).toMatchObject({ error: { code: 'draft-invalid' } })
    expect({ enabled: config.enabled.get(), rawConfig: config.rawConfig.get() }).toEqual(before)
  })

  it('POST /detect 走装配点构造的真实实现：200 且带布尔 ok', async () => {
    const host = startHost(makeConfig({ enabled: true, rawConfig: configText() }))
    const port = await listen(host.webServer.routes)

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.detect, { method: 'POST', body: '{}' })

    expect(answer.status).toBe(200)
    expect(answer.body).toHaveProperty('ok')
    expect(typeof (answer.body as { ok: unknown }).ok).toBe('boolean')
  })
})

describe('handler 语义：失败一律 200 + ok:false，只有围栏类与不可解析的请求体回 4xx', () => {
  const SERVER: ParsedServer = {
    name: SERVER_NAME,
    command: COMMAND,
    args: [CLI, 'mcp'],
    env: { OD_DATA_DIR: DATA_DIR },
  }

  const DRAFT_SERVER: ParsedServer = {
    name: SERVER_NAME,
    command: '/tmp/draft-open-design/bin/open-design',
    args: ['/tmp/draft-open-design/daemon.mjs', 'serve'],
    env: { OD_DATA_DIR: '/tmp/draft-data' },
  }

  function draftText(): string {
    return JSON.stringify({ servers: { [SERVER_NAME]: DRAFT_SERVER } })
  }

  function makeReaders(
    options: { parsed?: { ok: true; server: ParsedServer; ignored: string[] } | null } = {},
  ): StatusReaders {
    return {
      getResolved: () => ({
        enabled: true,
        parsed: options.parsed === undefined ? { ok: true, server: SERVER, ignored: [] } : options.parsed,
      }),
      getViews: () => [],
      getMountError: () => null,
    }
  }

  function recordingProbe(): { probe: (server: ParsedServer) => Promise<ProbeOutcome>; seen: ParsedServer[] } {
    const seen: ParsedServer[] = []
    return {
      probe: (server) => {
        seen.push(server)
        return Promise.resolve({
          ok: true,
          toolCount: 1,
          toolNames: ['od_read'],
          endpoint: '/tmp/od.sock',
          durationMs: 1,
        })
      },
      seen,
    }
  }

  function makeDeps(overrides: Partial<OpenDesignRouteDeps> = {}): OpenDesignRouteDeps {
    return {
      readers: makeReaders(),
      probe: async () => ({
        ok: true,
        toolCount: 2,
        toolNames: ['figma_status', 'figma_draw'],
        endpoint: '/tmp/od-sidecar-501/abc.sock',
        durationMs: 3,
      }),
      detect: async () => ({ ok: false, failure: { kind: 'no-install', detail: '未找到安装信息' } }),
      ...overrides,
    }
  }

  async function mountRoutes(deps: OpenDesignRouteDeps): Promise<number> {
    return listen(makeRoutes(deps).routes)
  }

  it('探测成功回 200 与完整 ProbeOutcome', async () => {
    const port = await mountRoutes(makeDeps())
    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(answer).toEqual({
      status: 200,
      body: {
        ok: true,
        toolCount: 2,
        toolNames: ['figma_status', 'figma_draw'],
        endpoint: '/tmp/od-sidecar-501/abc.sock',
        durationMs: 3,
      },
    })
  })

  it('探测失败仍回 200，body 里 ok:false 带阶段与超时标记（4.2）', async () => {
    const failure: ProbeOutcome = { ok: false, stage: 'connect', timedOut: true, message: 'probe did not settle' }
    const port = await mountRoutes(makeDeps({ probe: async () => failure }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(answer).toEqual({ status: 200, body: failure })
  })

  it('有请求体时按草稿值探测：探测桩读到的条目来自请求体，不是已保存配置（9.3）', async () => {
    const records = recordingProbe()
    const port = await mountRoutes(makeDeps({ probe: records.probe }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: draftText() })

    expect(answer.status).toBe(200)
    expect(records.seen).toHaveLength(1)
    expect(records.seen[0]).toMatchObject({
      command: DRAFT_SERVER.command,
      args: DRAFT_SERVER.args,
      env: DRAFT_SERVER.env,
    })
    expect(records.seen[0]?.command).not.toBe(SERVER.command)
  })

  it('配置尚未保存（无可探测的已保存配置）时仍按草稿值探测（9.3）', async () => {
    const records = recordingProbe()
    const port = await mountRoutes(makeDeps({ readers: makeReaders({ parsed: null }), probe: records.probe }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: draftText() })

    expect(answer.status).toBe(200)
    expect(records.seen[0]).toMatchObject({ command: DRAFT_SERVER.command, env: DRAFT_SERVER.env })
  })

  it('无请求体时回退已保存配置（旧行为保留）', async () => {
    const records = recordingProbe()
    const port = await mountRoutes(makeDeps({ probe: records.probe }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(answer.status).toBe(200)
    expect(records.seen[0]).toEqual(SERVER)
  })

  it('草稿探测连不上仍回 200 + ok:false：请求体侧才回 4xx，探测结论不是请求错误', async () => {
    const failure: ProbeOutcome = { ok: false, stage: 'connect', timedOut: false, message: 'connect ECONNREFUSED' }
    const port = await mountRoutes(makeDeps({ probe: async () => failure }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: draftText() })

    expect(answer).toEqual({ status: 200, body: failure })
  })

  it('草稿不是合法 JSON：回 400 draft-invalid，探测零调用', async () => {
    let probeCalls = 0
    const port = await mountRoutes(
      makeDeps({
        probe: async () => {
          probeCalls += 1
          return { ok: true, toolCount: 0, toolNames: [], endpoint: '/tmp/od.sock', durationMs: 1 }
        },
      }),
    )

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: '{"servers": ' })

    expect(answer.status).toBe(400)
    expect(answer.body).toMatchObject({ error: { code: 'draft-invalid' } })
    expect(probeCalls).toBe(0)
  })

  it('草稿是合法 JSON 但不是可解析的配置：三支都回 400 draft-invalid，探测零调用', async () => {
    let probeCalls = 0
    const port = await mountRoutes(
      makeDeps({
        probe: async () => {
          probeCalls += 1
          return { ok: true, toolCount: 0, toolNames: [], endpoint: '/tmp/od.sock', durationMs: 1 }
        },
      }),
    )

    for (const body of ['{}', '{"servers":{}}', '{"servers":{"open-design":{"command":""}}}']) {
      const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body })
      expect(answer.status, body).toBe(400)
      expect(answer.body, body).toMatchObject({ error: { code: 'draft-invalid' } })
    }
    expect(probeCalls).toBe(0)
  })

  it('草稿不可解析时已保存配置逐字段未被改写（9.4）', async () => {
    const readers = makeReaders()
    const snapshot = readers.getResolved()
    const port = await mountRoutes(makeDeps({ readers }))

    await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST', body: '{"servers": ' })

    expect(readers.getResolved()).toEqual(snapshot)
  })

  it('推断失败仍回 200，body 里 ok:false 带失败分类（2.4）', async () => {
    const failure: DetectOutcome = { ok: false, failure: { kind: 'endpoint-missing', candidates: ['/tmp/x.sock'] } }
    const port = await mountRoutes(makeDeps({ detect: async () => failure }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.detect, { method: 'POST' })

    expect(answer).toEqual({ status: 200, body: failure })
  })

  it('推断成功回 200 与 DetectOutcome（结果只进草稿，不自动提交）', async () => {
    const success: DetectOutcome = {
      ok: true,
      server: SERVER,
      endpoint: '/tmp/od.sock',
      notes: ['adopted: /tmp/od.sock'],
    }
    const port = await mountRoutes(makeDeps({ detect: async () => success }))

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.detect, { method: 'POST' })

    expect(answer).toEqual({ status: 200, body: success })
  })

  it('handler 内抛出转 500 信封，不穿出到宿主（ROUTE-7）', async () => {
    const port = await mountRoutes(
      makeDeps({
        probe: async () => {
          throw new Error('boom')
        },
      }),
    )

    const answer = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(answer).toEqual({ status: 500, body: { error: { code: 'internal', detail: 'boom' } } })
  })
})
