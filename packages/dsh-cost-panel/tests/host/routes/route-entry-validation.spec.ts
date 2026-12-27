/**
 * 条目 / 限制模式两条写面的**请求体校验分支**（400 面）：错误信封的 code、写缝零调用、判定面不被触发。
 *
 * @module dsh-cost-panel/tests/host/routes/route-entry-validation
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { createRouteConfig } from '../../../src/host/behaviors/route-config.ts'
import type { RouteStore } from '../../../src/host/behaviors/route-store.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { RouteConfig } from '../../../src/shared/route.ts'
import type { ConfigValues, ConfigProviderInstance } from '../../../src/shared/types/index.ts'
import { PATH_ROUTE_ENTRIES, PATH_ROUTE_LIMIT_MODE } from '../../../src/host/routes/route-domain.ts'
import { makeRouteEntriesRoute } from '../../../src/host/routes/entries.ts'
import { makeRouteLimitModeRoute } from '../../../src/host/routes/limit-mode.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'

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

function makeReq(body: unknown, url: string): IncomingMessage {
  const payload = body === undefined ? '' : JSON.stringify(body)
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: 'POST',
    url,
    headers: { host: '127.0.0.1:3080' },
    socket: { localAddress: '127.0.0.1', remoteAddress: '192.168.31.50' },
  }) as unknown as IncomingMessage
}

function errorCode(captured: Captured): string {
  const envelope = JSON.parse(captured.body) as { error?: { code?: unknown } }
  expect(envelope.error, '缺错误信封').toBeDefined()
  return String(envelope.error?.code)
}

// 依赖面：真实 route-config + 内存落盘替身；判定面一调即炸（400 路径不得触发它）

interface Harness {
  deps: CostPanelRoutesDeps
  /** 写入口发起的持久化请求（400 路径必须为空）。 */
  writes: RouteConfig[]
}

const INSTANCE: ConfigProviderInstance = {
  id: 'inst-a',
  label: '主订阅',
  sourceProviderId: 'deepseek',
  kind: 'deepseek',
  thresholds: { ...DEFAULT_QUOTA_CONFIG },
}

function harness(): Harness {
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
  const writes: RouteConfig[] = []
  const routeConfig = createRouteConfig({
    read: () => config.route,
    write: (next) => {
      writes.push(next)
    },
    instances: () => [{ id: INSTANCE.id, label: INSTANCE.label, broken: false }],
  })
  const deps: CostPanelRoutesDeps = {
    getConfig: () => config,
    getActive: () => ({ activeRoutes: [], activeChannels: [] }),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    routeConfig,
    routeStore: { current: () => undefined } as unknown as RouteStore,
    evaluateRoute: () => {
      throw new Error('400 路径不得触发判定')
    },
    awaitRouteWrite: async () => {},
  }
  return { deps, writes }
}

async function expectEntriesRejected(body: unknown, code = 'bad-request'): Promise<void> {
  const h = harness()
  const { captured, res } = makeRes()
  await makeRouteEntriesRoute(h.deps).handler(makeReq(body, PATH_ROUTE_ENTRIES), res)
  expect(captured.status).toBe(400)
  expect(errorCode(captured)).toBe(code)
  expect(h.writes).toHaveLength(0)
}

async function expectLimitModeRejected(body: unknown, code = 'bad-request'): Promise<void> {
  const h = harness()
  const { captured, res } = makeRes()
  await makeRouteLimitModeRoute(h.deps).handler(makeReq(body, PATH_ROUTE_LIMIT_MODE), res)
  expect(captured.status).toBe(400)
  expect(errorCode(captured)).toBe(code)
  expect(h.writes).toHaveLength(0)
}

describe('route/entries · entry 结构非法', () => {
  it('缺 entry → 400 bad-request（先判 entry 是不是对象，再判各 op 的必填）', async () => {
    await expectEntriesRejected({ op: 'add' })
  })

  it('entry 是数组 → 400 bad-request（asObject 只收普通对象）', async () => {
    await expectEntriesRejected({ op: 'add', entry: [{ instanceId: 'inst-a', model: 'deepseek-v4-pro' }] })
  })
})

describe('route/entries · 字段级校验（trim / 枚举 / 类型）', () => {
  it('add：model 全空白 → 400（非空串判定带 trim，空白不算给了值）', async () => {
    await expectEntriesRejected({ op: 'add', entry: { instanceId: 'inst-a', model: '   ' } })
  })

  it('add：window 不在枚举内（day）→ 400（不许把未知时段当成「不限时段」落盘）', async () => {
    await expectEntriesRejected({ op: 'add', entry: { instanceId: 'inst-a', model: 'deepseek-v4-pro', window: 'day' } })
  })

  it('add：reasoningEffort 给非字符串（数字）→ 400（不静默丢档也不转字符串）', async () => {
    await expectEntriesRejected({
      op: 'add',
      entry: { instanceId: 'inst-a', model: 'deepseek-v4-pro', reasoningEffort: 5 },
    })
  })

  it('remove：entry.id 全空白 → 400（空白 id 不当成「删未知条目」的 200 空操作）', async () => {
    await expectEntriesRejected({ op: 'remove', entry: { id: '   ' } })
  })

  it('update：window 不在枚举内 → 400（update 分支与 add 分支各判一次，不复用漏判）', async () => {
    await expectEntriesRejected({ op: 'update', entry: { id: 'route-1', window: 'day' } })
  })

  it('update：reasoningEffort 给非字符串 → 400（空串才是「清除该档」，非字符串不是）', async () => {
    await expectEntriesRejected({ op: 'update', entry: { id: 'route-1', reasoningEffort: false } })
  })
})

describe('route/limit-mode · 字段级校验', () => {
  it('instanceId 全空白 → 400，不是 409（先判「给了 id」，再判「实例存在」）', async () => {
    await expectLimitModeRejected({ instanceId: '   ', mode: 'threshold' })
  })

  it('mode = both（条目面的合法窗口值）→ 400（两个面的枚举不互通）', async () => {
    await expectLimitModeRejected({ instanceId: 'inst-a', mode: 'both' })
  })
})
