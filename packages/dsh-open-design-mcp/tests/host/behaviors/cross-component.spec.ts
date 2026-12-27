/**
 * 跨组件集成测试：只咬组件之间的接缝——配置写回 → 装配体 → 注册器 → 管理器 → 状态折叠，以及「已注册连接 × 一次探测」；每个用例都从装配层起手、用 `readStatus` 观察结果，全桩不 spawn 真实进程。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/cross-component
 */
import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Context } from '@deepseek-ai/cordis'
import type { McpServerRegistration } from '@deepseek-ai/dsh-mcp-manager'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { assemblePlugin } from '../../../src/host/behaviors/assembly.ts'
import { readStatus } from '../../../src/host/behaviors/status.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../src/shared/routes.ts'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { ParsedServer, ProbeOutcome, StatusReaders } from '../../../src/shared/server.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

const CLI = '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs'

const DATA_DIR = '/Users/tester/Library/Application Support/Open Design'

const CONFLICT = `mcp-manager: server "${SERVER_NAME}" is already configured or registered`

function configText(command: string = COMMAND): string {
  return JSON.stringify({
    servers: { [SERVER_NAME]: { command, args: [CLI, 'mcp'], env: { OD_DATA_DIR: DATA_DIR } } },
  })
}

type StubStatus = { state: string; toolCount?: number; lastError?: string }

type StubEntry = { name: string; configured: boolean; status: StubStatus }

type StubManager = {
  entries: Map<string, McpServerRegistration>
  disposers: Map<string, Mock<() => void>>
  statuses: Map<string, StubStatus>
  register: Mock<(name: string, entry: McpServerRegistration) => () => void>
  list: Mock<() => StubEntry[]>
}

function makeManager(options: { rejectWith?: string } = {}): StubManager {
  const entries = new Map<string, McpServerRegistration>()
  const disposers = new Map<string, Mock<() => void>>()
  const statuses = new Map<string, StubStatus>()

  const register = vi.fn((name: string, entry: McpServerRegistration) => {
    if (options.rejectWith !== undefined) throw new Error(options.rejectWith)
    if (entries.has(name)) throw new Error(CONFLICT)
    entries.set(name, entry)
    const dispose = vi.fn<() => void>(() => {
      entries.delete(name)
      disposers.delete(name)
    })
    disposers.set(name, dispose)
    return dispose
  })

  const list = vi.fn(() =>
    [...entries.keys()].map((name) => ({
      name,
      configured: true,
      status: statuses.get(name) ?? { state: 'connecting' },
    })),
  )

  return { entries, disposers, statuses, register, list }
}

type StubConfig = { enabled: { get(): boolean }; rawConfig: { get(): string } }

function makeConfig(initial: { enabled: boolean; rawConfig: string }): {
  config: StubConfig
  write(next: Partial<{ enabled: boolean; rawConfig: string }>): void
  values: { enabled: boolean; rawConfig: string }
} {
  const values = { ...initial }
  return {
    config: {
      enabled: { get: () => values.enabled },
      rawConfig: { get: () => values.rawConfig },
    },
    write: (next) => {
      Object.assign(values, next)
    },
    values,
  }
}

type Harness = {
  ctx: Context
  emitVolatile(): void
  unmount(): void
}

function makeCtx(manager: StubManager | null = makeManager()): Harness {
  const disposers: Array<() => void> = []
  let listeners: Array<() => void> = []

  const ctx = {
    get: (name: string) => (name === 'mcpManager' ? (manager ?? undefined) : undefined),
    effect: (setup: () => (() => void) | void) => {
      const dispose = setup()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    on: (event: string, listener: () => void) => {
      if (event === 'loader/volatile-update') listeners.push(listener)
    },
    logger: { info: vi.fn(), warn: vi.fn() },
  } as unknown as Context

  return {
    ctx,
    emitVolatile: () => {
      for (const listener of listeners) listener()
    },
    unmount: () => {
      listeners = []
      for (const dispose of disposers.splice(0).reverse()) dispose()
    },
  }
}

const harnesses: Harness[] = []
const closers: Array<() => Promise<void>> = []

function assemble(
  manager: StubManager | null,
  initial: { enabled: boolean; rawConfig: string },
): {
  readers: StatusReaders
  harness: Harness
  write: ReturnType<typeof makeConfig>['write']
  values: ReturnType<typeof makeConfig>['values']
} {
  const harness = makeCtx(manager)
  harnesses.push(harness)
  const { config, write, values } = makeConfig(initial)
  return { readers: assemblePlugin(harness.ctx, config), harness, write, values }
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

function send(port: number, path: string, options: { method?: string; body?: string } = {}): Promise<Answer> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {}
  const body = options.body
  if (body !== undefined) {
    headers['content-length'] = String(Buffer.byteLength(body, 'utf8'))
    headers['content-type'] = 'application/json'
  }

  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({ status: res.statusCode ?? 0, body: text === '' ? undefined : (JSON.parse(text) as unknown) })
      })
    })
    req.on('error', reject)
    if (body !== undefined) req.write(body)
    req.end()
  })
}

afterEach(async () => {
  for (const close of closers.splice(0).reverse()) await close()
  for (const harness of harnesses.splice(0).reverse()) harness.unmount()
})

describe('① 注册失败保留配置且状态 failed（需求 3.4）', () => {
  it('写回配置后注册被拒：配置仍在且可再读，readStatus 折叠为 failed 并带原因', () => {
    const manager = makeManager({ rejectWith: CONFLICT })
    const { readers, harness, write, values } = assemble(manager, { enabled: false, rawConfig: '' })

    expect(manager.register).not.toHaveBeenCalled()
    expect(readStatus(readers)).toEqual({ enabled: false, hasConfig: false, state: { kind: 'idle' } })

    write({ enabled: true, rawConfig: configText() })
    harness.emitVolatile()

    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(manager.entries.size).toBe(0)
    expect(manager.disposers.size).toBe(0)

    expect(readStatus(readers).state).toEqual({ kind: 'failed', reason: CONFLICT })
    expect(readers.getMountError()).toBe(CONFLICT)

    expect(values.rawConfig).toBe(configText())
    expect(values.enabled).toBe(true)
    expect(readStatus(readers)).toMatchObject({ enabled: true, hasConfig: true, command: COMMAND })

    const first = readers.getResolved()
    const second = readers.getResolved()
    expect(second).toEqual(first)
    expect(second.parsed).toMatchObject({ ok: true, server: { command: COMMAND } })
  })
})

describe('② 停用后状态回 idle 并注销（需求 3.3）', () => {
  it('写 enabled=false：disposer 生效、管理器条目消失、状态回 idle 且 hasConfig=true', () => {
    const manager = makeManager()
    const { readers, harness, write, values } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.statuses.set(SERVER_NAME, { state: 'connected', toolCount: 12 })
    expect(readStatus(readers).state).toEqual({ kind: 'connected', toolCount: 12 })
    expect(manager.entries.size).toBe(1)

    write({ enabled: false })
    harness.emitVolatile()

    expect(manager.entries.size).toBe(0)
    expect(manager.disposers.get(SERVER_NAME)).toBeUndefined()
    expect(manager.register).toHaveBeenCalledTimes(1)

    expect(values.rawConfig).toBe(configText())
    expect(readStatus(readers)).toEqual({ enabled: false, hasConfig: true, state: { kind: 'idle' } })
  })

  it('清空原文：同样注销，状态回 idle 且 hasConfig=false', () => {
    const manager = makeManager()
    const { readers, harness, write, values } = assemble(manager, { enabled: true, rawConfig: configText() })
    expect(manager.entries.size).toBe(1)

    write({ rawConfig: '' })
    harness.emitVolatile()

    expect(manager.entries.size).toBe(0)
    expect(manager.disposers.get(SERVER_NAME)).toBeUndefined()

    expect(values.rawConfig).toBe('')
    expect(readStatus(readers)).toEqual({ enabled: true, hasConfig: false, state: { kind: 'idle' } })
  })
})

describe('③ 探测失败不改注册状态（需求 4.2）', () => {
  it('已连接时经 /test 触发一次失败探测：条目仍在、未重注册、状态与 toolCount 不变', async () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.statuses.set(SERVER_NAME, { state: 'connected', toolCount: 12 })
    expect(readStatus(readers).state).toEqual({ kind: 'connected', toolCount: 12 })

    const probe = vi.fn<(server: ParsedServer) => Promise<ProbeOutcome>>(async () => ({
      ok: false,
      stage: 'connect',
      timedOut: true,
      message: 'connect timed out after 15000 ms',
    }))
    const { routes } = makeRoutes({
      readers,
      probe,
      detect: async () => ({ ok: false, failure: { kind: 'no-install', detail: 'stub' } }),
    })
    const port = await listen(routes)

    const tested = await send(port, OPEN_DESIGN_MCP_ROUTES.test, { method: 'POST' })

    expect(tested.status).toBe(200)
    expect(tested.body).toEqual({
      ok: false,
      stage: 'connect',
      timedOut: true,
      message: 'connect timed out after 15000 ms',
    })
    expect(probe).toHaveBeenCalledTimes(1)
    expect(probe.mock.calls[0]?.[0]).toMatchObject({ command: COMMAND })

    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe(COMMAND)
    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(readers.getMountError()).toBeNull()

    expect(readStatus(readers).state).toEqual({ kind: 'connected', toolCount: 12 })
    const status = await send(port, OPEN_DESIGN_MCP_ROUTES.status)
    expect(status.status).toBe(200)
    expect(status.body).toMatchObject({ enabled: true, hasConfig: true, state: { kind: 'connected', toolCount: 12 } })
  })
})
