/**
 * 发现调用点的收敛与钉值：全包只构造一个探针、一次组装只发现一次、取用即刷新（无跨请求缓存）；用计数替身而非源码正则来钉住。
 *
 * @module dsh-cost-panel/tests/host/behaviors/discovery-convergence
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import { PATH_REFRESH, PATH_STATE } from '../../../src/shared/protocol.ts'
import { createWebServerStub, type WebRoute } from '../../stubs/dsh-host-webserver.ts'
import { createStorageDomainFixture } from '../../stubs/storage-domain.ts'

/**
 * 探针计数面（`vi.hoisted`：mock 工厂被提升，不能读普通模块作用域变量）：`built` = 构造次数，`refreshed` = 增量调用次数。
 */
const counter = vi.hoisted(() => ({ built: 0, refreshed: 0 }))

vi.mock('../../../src/host/behaviors/harness-providers.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/host/behaviors/harness-providers.ts')>()
  return {
    ...actual,
    createHarnessProviderProbe: (
      deps: Parameters<typeof actual.createHarnessProviderProbe>[0] = {},
    ): ReturnType<typeof actual.createHarnessProviderProbe> => {
      counter.built += 1
      const probe = actual.createHarnessProviderProbe(deps)
      return {
        refreshActive: () => {
          counter.refreshed += 1
          return probe.refreshActive()
        },
        getActive: () => probe.getActive(),
        credentialRefOf: (channelId) => probe.credentialRefOf(channelId),
        credentialRefs: () => probe.credentialRefs(),
      }
    },
  }
})

interface CtxStub {
  ctx: Context
  webServer: { routes: WebRoute[]; register(route: WebRoute): () => void }
  dispose(): Promise<void>
}

function createCtx(): CtxStub {
  const webServer = createWebServerStub()
  const disposers: Array<() => unknown> = []
  /** 领域存储夹具：实例与路由的读写落点（装配期由旧配置导入，之后读取走领域投影）。 */
  const services = new Map<string, unknown>([['storageDomain', createStorageDomainFixture()]])
  const ctx = {
    on(): () => void {
      return (): void => {}
    },
    effect(callback: () => unknown): { dispose(): void } {
      const cleanup = callback()
      if (typeof cleanup === 'function') disposers.push(cleanup as () => void)
      return { dispose: (): void => {} }
    },
    get(name: string): unknown {
      return services.get(name)
    },
    webServer,
    tools: { register: (): void => {} },
  } as unknown as Context
  return {
    ctx,
    webServer,
    async dispose(): Promise<void> {
      for (const dispose of disposers.splice(0)) await dispose()
    },
  }
}

/**
 * 权威配置（loader 形状：schema 解析出的 volatile 引用）；灌一张实例卡 → 调度器走**实例形态**：空发现下该实例判损坏、零网络请求，但每轮仍取一次发现。
 */
function hostConfig(): Config {
  return (ConfigSchema as unknown as (value: unknown) => Config)({
    refreshMs: 60_000,
    configProviders: [
      {
        id: 'inst-discovery',
        sourceProviderId: 'deepseek',
        kind: 'deepseek',
      },
    ],
  })
}

interface Captured {
  status: number
  body: string
}

async function exchange(stub: CtxStub, path: string, method: 'GET' | 'POST'): Promise<Captured> {
  const route = stub.webServer.routes.find((candidate) => candidate.path === path)
  if (route === undefined) throw new Error(`route not registered: ${path}`)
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
  const req = {
    method,
    url: path,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
  await route.handler(req, res)
  return captured
}

let dir: string

beforeEach(async () => {
  counter.built = 0
  counter.refreshed = 0
  dir = await mkdtemp(join(tmpdir(), 'dsh-cost-discovery-'))
  vi.stubEnv('DSH_HOME', dir)
  vi.stubEnv('AMR_HOME', dir)
})

afterEach(async () => {
  vi.unstubAllEnvs()
  await rm(dir, { recursive: true, force: true })
})

describe('16.1 发现调用点的收敛：一个探针实例', () => {
  it('R1 装配面只构造一个探针实例，调度器取数不另建第二个来源', async () => {
    const stub = createCtx()
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, hostConfig())
    try {
      // 装配完成即止：全包唯一的一次构造。
      expect(counter.built).toBe(1)

      const beforeRefresh = counter.refreshed
      const refreshed = await exchange(stub, PATH_REFRESH, 'POST')
      expect(refreshed.status).toBe(200)
      // 手动刷新 = 调度器取一轮 + 组装回包；两次发现都必须落在**那一个**探针上。
      expect(counter.refreshed).toBeGreaterThan(beforeRefresh)
      expect(counter.built).toBe(1)
    } finally {
      await stub.dispose()
    }
  })
})

describe('16.1 发现调用点的收敛：一次组装一次发现', () => {
  it('R2 一次状态组装只取一次发现结果（相邻两次组装各取一次 → 无缓存）', async () => {
    const stub = createCtx()
    const { apply } = await import('../../../src/host/index.ts')
    await apply(stub.ctx, hostConfig())
    try {
      counter.refreshed = 0

      const first = await exchange(stub, PATH_STATE, 'GET')
      expect(first.status).toBe(200)
      expect(counter.refreshed).toBe(1)

      const second = await exchange(stub, PATH_STATE, 'GET')
      expect(second.status).toBe(200)
      expect(counter.refreshed).toBe(2)
      expect(counter.built).toBe(1)
    } finally {
      await stub.dispose()
    }
  })
})
