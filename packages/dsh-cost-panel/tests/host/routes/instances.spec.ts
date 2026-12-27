/**
 * 实例增删改端点（`host/routes/instance-collection.ts` 集合面 + `host/routes/instance-item.ts` 单项面）。
 *
 * 判别力设计（勿削弱）：「其他实例原值不动」用**序列化后逐字节比对**断言，不看深相等——深相等会放过键序与缺省补齐的变化；「用户填写的名称原样保存」必须钉在 PATCH 端点，且用 `toBe` 逐字比对 + 反向自证。
 *
 * @module dsh-cost-panel/tests/host/routes/instances
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import type { ConfigValues, ConfigProviderInstance, PanelProviderId } from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { PATH_INSTANCES, PATH_STATE, instancePath } from '../../../src/shared/protocol.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'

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

function providerRows(): ConfigValues['providers'] {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({
    warnThreshold: 0,
    lowThresholdPercent: 30,
    progress: { dimension: 'rolling' },
  })
  return {
    deepseek: row(),
    'opencode-go': row(),
    openrouter: row(),
    'command-code': row(),
    'open-design': row(),
  }
}

function makeStore(initial: ConfigProviderInstance[]): {
  current(): ConfigProviderInstance[]
  write(next: ConfigProviderInstance[]): Promise<void>
  writes: ConfigProviderInstance[][]
  failOnNextWrite(reason: string): void
  clearFailure(): void
} {
  let stored = structuredClone(initial)
  const writes: ConfigProviderInstance[][] = []
  let failure: string | undefined
  return {
    current: () => structuredClone(stored),
    writes,
    failOnNextWrite(reason: string) {
      failure = reason
    },
    clearFailure() {
      failure = undefined
    },
    async write(next: ConfigProviderInstance[]) {
      const snapshot = structuredClone(next)
      writes.push(snapshot)
      if (failure !== undefined) {
        const reason = failure
        failure = undefined
        throw new Error(reason)
      }
      stored = snapshot
    },
  }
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
    method: over.method ?? 'POST',
    url: over.url ?? PATH_INSTANCES,
    headers: { host: '127.0.0.1:3080', ...over.headers },
    socket: { localAddress: over.localAddress ?? '127.0.0.1', remoteAddress: '192.168.31.50' },
  }) as unknown as IncomingMessage
}

function makeDeps(over: Partial<CostPanelRoutesDeps> = {}): CostPanelRoutesDeps {
  return {
    getConfig: () => ({
      providers: providerRows(),
      refreshMs: 300_000,
      configProviders: [],
      route: { entries: [], limitModeByInstance: {} },
    }),
    getActive: () => ({ activeRoutes: [], activeChannels: [] }),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    newInstanceId: () => 'inst-generated',
    ...over,
  }
}

const json = (captured: Captured): Record<string, unknown> => JSON.parse(captured.body) as Record<string, unknown>

function errorCode(captured: Captured): string {
  const envelope = json(captured) as { error?: { code?: unknown } }
  expect(envelope.error, '缺错误信封').toBeDefined()
  return String(envelope.error?.code)
}

function instancesOf(captured: Captured): ConfigProviderInstance[] {
  const body = json(captured) as { instances?: unknown }
  return Array.isArray(body.instances) ? (body.instances as ConfigProviderInstance[]) : []
}

/** 按 (kind, path) 取路由：注册形状断言之外的唯一取法，不依赖下标。 */
function routeFor(routes: readonly WebRoute[], kind: 'exact' | 'prefix', path: string): WebRoute {
  const found = routes.find((route) => route.kind === kind && route.path === path)
  expect(found, `缺路由 ${kind} ${path}`).toBeDefined()
  return found as WebRoute
}

function collectRoute(deps: CostPanelRoutesDeps): WebRoute {
  return routeFor(makeRoutes(deps).routes, 'exact', PATH_INSTANCES)
}

function itemRoute(deps: CostPanelRoutesDeps): WebRoute {
  return routeFor(makeRoutes(deps).routes, 'prefix', PATH_INSTANCES)
}

describe('routes · POST /instances（创建）', () => {
  it('成功：落盘新数组、返回 200 + 新状态（含新实例）', async () => {
    const store = makeStore([makeInstance()])
    const route = collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(
      makeReq({
        method: 'POST',
        body: { sourceProviderId: 'opencode-go', kind: 'opencode-go', label: '第二份订阅', credentialRef: 'OC_GO_B' },
      }),
      res,
    )

    expect(captured.status).toBe(200)
    expect(store.writes).toHaveLength(1)
    const written = store.writes[0] ?? []
    expect(written).toHaveLength(2)
    expect(JSON.stringify(written[0])).toBe(JSON.stringify(makeInstance()))
    expect(written[1]).toMatchObject({
      id: 'inst-generated',
      label: '第二份订阅',
      sourceProviderId: 'opencode-go',
      kind: 'opencode-go',
    })
    // 剥离语义的唯一可观察判据：落盘对象里**没有**该键（不是存了空串、也不是原样转存）。
    expect('credentialRef' in (written[1] as object)).toBe(false)
    expect(written[1]?.thresholds).toEqual(DEFAULT_QUOTA_CONFIG)
    expect(instancesOf(captured).map((entry) => entry.id)).toEqual(['inst-a', 'inst-generated'])
  })

  it('成功：显式阈值原样落盘', async () => {
    const store = makeStore([])
    const route = collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    const thresholds = { rollingMinAvailablePercent: 40, weeklyMinAvailablePercent: 20, monthlyMinAvailablePercent: 0 }
    const { captured, res } = makeRes()
    await route.handler(
      makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek', thresholds } }),
      res,
    )
    expect(captured.status).toBe(200)
    expect(store.writes[0]?.[0]?.thresholds).toEqual(thresholds)
  })

  it('L1 空名称连续创建两张同 provider 实例：默认名逐字差 ` 2`（真走两轮创建链路）', async () => {
    const store = makeStore([])
    const deps = (): CostPanelRoutesDeps =>
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      })

    const first = makeRes()
    await collectRoute(deps()).handler(
      makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek' } }),
      first.res,
    )
    const second = makeRes()
    await collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
        newInstanceId: () => 'inst-generated-2',
      }),
    ).handler(makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek' } }), second.res)

    expect(first.captured.status).toBe(200)
    expect(second.captured.status).toBe(200)
    const firstName = store.writes[0]?.[0]?.label ?? ''
    const secondName = store.writes[1]?.[1]?.label ?? ''

    expect(firstName).toBe('DeepSeek')
    expect(secondName).toBe(`${firstName} 2`)
    expect(secondName.slice(0, firstName.length)).toBe(firstName)
    expect(store.writes[1]?.map((entry) => entry.label)).toEqual(['DeepSeek', 'DeepSeek 2'])
  })

  it('L2 用户填写的名称原样落盘（含首尾空白 / 制表符，不 trim 不去重）', async () => {
    const store = makeStore([makeInstance({ label: 'DeepSeek' })])
    const route = collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    // 与既有的 `DeepSeek`（同 provider）**重名**且带首尾空白：两者都必须逐字保留——
    // 去重改写的实现会给它加序号或改字，`toBe` 在此转红。
    const raw = '\t  DeepSeek　（团队） '
    const { captured, res } = makeRes()
    await route.handler(
      makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek', label: raw } }),
      res,
    )

    expect(captured.status).toBe(200)
    expect(store.writes[0]?.[1]?.label).toBe(raw)
    expect(store.writes[0]?.[0]?.label).toBe('DeepSeek')
    expect(instancesOf(captured)[1]?.label).toBe(raw)
  })

  it('通道不属预置五家也允许创建：opencode-go-2 + opencode-go 落盘并可再读出', async () => {
    const store = makeStore([])
    const route = collectRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(
      makeReq({ method: 'POST', body: { sourceProviderId: 'opencode-go-2', kind: 'opencode-go', label: '第二通道' } }),
      res,
    )
    expect(captured.status).toBe(200)
    expect(store.writes).toHaveLength(1)
    expect(store.writes[0]?.[0]?.sourceProviderId).toBe('opencode-go-2')
    expect(store.writes[0]?.[0]?.kind).toBe('opencode-go')
    expect(instancesOf(captured)[0]?.sourceProviderId).toBe('opencode-go-2')
    expect(instancesOf(captured)[0]?.kind).toBe('opencode-go')
  })

  it('kind 不在登记表内 → 400 unknown-kind，且不落盘', async () => {
    const store = makeStore([])
    const route = collectRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'opencode' } }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('unknown-kind')
    expect(store.writes).toHaveLength(0)
  })

  it('通道为空串 → 400 invalid-field，且不落盘', async () => {
    const store = makeStore([])
    const route = collectRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', body: { sourceProviderId: '', kind: 'deepseek' } }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-field')
    expect(store.writes).toHaveLength(0)
  })

  it('未知额度类型 → 400 unknown-kind，且不落盘', async () => {
    const store = makeStore([])
    const route = collectRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'api-key' } }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('unknown-kind')
    expect(store.writes).toHaveLength(0)
  })

  it('非法字段（阈值越界）→ 400 invalid-field，且不落盘', async () => {
    const store = makeStore([])
    const route = collectRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(
      makeReq({
        method: 'POST',
        body: {
          sourceProviderId: 'deepseek',
          kind: 'deepseek',
          thresholds: { rollingMinAvailablePercent: 101, weeklyMinAvailablePercent: 0, monthlyMinAvailablePercent: 0 },
        },
      }),
      res,
    )
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-field')
    expect(store.writes).toHaveLength(0)
  })

  it('请求体非 JSON 对象 → 400 bad-request', async () => {
    const route = collectRoute(makeDeps({ writeConfigProviders: async () => undefined }))
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', raw: 'not-json' }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('bad-request')
  })

  it('创建端点单次写、失败即报 500，无半写', async () => {
    const store = makeStore([makeInstance()])
    store.failOnNextWrite('disk full')
    const route = collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek' } }), res)
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('write-failed')
    expect(store.writes).toHaveLength(1)
    expect(store.current()).toHaveLength(1)
    expect(JSON.stringify(store.current()[0])).toBe(JSON.stringify(makeInstance()))
  })

  it('写缝缺失（宿主未提供写面）→ 500 write-failed，不谎称成功', async () => {
    const route = collectRoute(makeDeps())
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'POST', body: { sourceProviderId: 'deepseek', kind: 'deepseek' } }), res)
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('write-failed')
  })
})

describe('routes · GET /instances（列表）', () => {
  it('200 + 实例列表（顺序 = 配置顺序）', async () => {
    const route = collectRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: [
            makeInstance(),
            makeInstance({ id: 'inst-b', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
          ],
          route: { entries: [], limitModeByInstance: {} },
        }),
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'GET' }), res)
    expect(captured.status).toBe(200)
    expect(instancesOf(captured).map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
  })

  it('无实例 → 200 + 空数组（键恒在，不省略）', async () => {
    const route = collectRoute(makeDeps())
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'GET' }), res)
    expect(captured.status).toBe(200)
    expect(json(captured)).toHaveProperty('instances')
    expect(instancesOf(captured)).toEqual([])
  })
})

describe('routes · PATCH /instances/:id（更新）', () => {
  const twoInstances = (): ConfigProviderInstance[] => [
    makeInstance(),
    makeInstance({
      id: 'inst-b',
      label: '旁观者',
      sourceProviderId: 'opencode-go',
      kind: 'opencode-go',
      thresholds: { rollingMinAvailablePercent: 11, weeklyMinAvailablePercent: 22, monthlyMinAvailablePercent: 33 },
    }),
  ]

  async function patch(over: {
    body: unknown
    id?: string
    store?: ReturnType<typeof makeStore>
  }): Promise<{ captured: Captured; store: ReturnType<typeof makeStore> }> {
    const store = over.store ?? makeStore(twoInstances())
    const route = itemRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'PATCH', url: instancePath(over.id ?? 'inst-a'), body: over.body }), res)
    return { captured, store }
  }

  it('只改目标实例的两个字段，其他实例字节级不变', async () => {
    const before = twoInstances()
    const { captured, store } = await patch({
      body: {
        label: '改名后',
        credentialRef: 'NEW_REF_NAME',
        thresholds: { rollingMinAvailablePercent: 5, weeklyMinAvailablePercent: 6, monthlyMinAvailablePercent: 7 },
      },
    })

    expect(captured.status).toBe(200)
    const written = store.writes[0] ?? []
    expect(written).toHaveLength(2)
    expect(JSON.stringify(written[0])).toBe(
      JSON.stringify({
        ...(before[0] as ConfigProviderInstance),
        label: '改名后',
        thresholds: { rollingMinAvailablePercent: 5, weeklyMinAvailablePercent: 6, monthlyMinAvailablePercent: 7 },
      }),
    )
    expect('credentialRef' in (written[0] as object)).toBe(false)
    // 旁观者：序列化后逐字节相同（键序、字段值、缺省补齐都不得变）。
    expect(JSON.stringify(written[1])).toBe(JSON.stringify(before[1]))
    expect(instancesOf(captured)[0]?.label).toBe('改名后')
  })

  it('载荷只带旧键 `credentialRef`：剥离后无可改字段 → 200 且不落一次无变化的写', async () => {
    const before = twoInstances()
    const { captured, store } = await patch({ body: { credentialRef: 'ONLY_LEGACY' } })

    expect(captured.status).toBe(200)
    expect(store.writes).toHaveLength(0)
    expect(JSON.stringify(instancesOf(captured))).toBe(
      JSON.stringify(before.map((instance) => ({ ...instance, thresholds: { ...instance.thresholds } }))),
    )
  })

  it('只给一个字段时，其余字段保持目标实例原值', async () => {
    const before = twoInstances()
    const { captured, store } = await patch({ body: { label: '仅改名' } })
    expect(captured.status).toBe(200)
    const written = store.writes[0] ?? []
    expect(JSON.stringify(written[0])).toBe(
      JSON.stringify({ ...(before[0] as ConfigProviderInstance), label: '仅改名' }),
    )
    expect(JSON.stringify(written[1])).toBe(JSON.stringify(before[1]))
  })

  it('L3 行内改名「原样保存」：含首尾空白 / 制表符 / 全角字符的名称逐字落盘并原样读回（不 trim 不改写）', async () => {
    // 判别力：`patchFromBody` 是「用户填写的名称原样保存」在本实现里的**唯一可达路径**
    // （创建弹窗不采集名称），故这条必须钉在 PATCH 端点上。`toBe` 逐字比对 + 末尾
    // `not.toBe(raw.trim())` 反向自证：任何 trim / 空白折叠 / 归一化都会红。
    const raw = '\t 改名　（旧） - 2 '
    const { captured, store } = await patch({ body: { label: raw } })

    expect(captured.status).toBe(200)
    expect(store.writes[0]?.[0]?.label).toBe(raw)
    expect(instancesOf(captured)[0]?.label).toBe(raw)
    // ③ 反向自证：上面两条对「被裁剪后的值」不成立（证明断言有判别力，不是恒真）。
    expect(raw.trim()).not.toBe(raw)
    expect(store.writes[0]?.[0]?.label).not.toBe(raw.trim())
  })

  it('L4 同 provider 下改名到已存在的名字**不**被去重改写：逐字保留，不自动加序号', async () => {
    const store = makeStore([
      makeInstance(),
      makeInstance({ id: 'inst-b', label: '备用' }),
      makeInstance({ id: 'inst-c', label: '旁观者', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
    ])
    const { captured } = await patch({ body: { label: '备用' }, id: 'inst-a', store })
    const written = store.writes[0] ?? []

    expect(captured.status).toBe(200)
    expect(written[0]?.label).toBe('备用')
    expect(written[1]?.label).toBe('备用')
    expect(written.map((entry) => entry.label)).toEqual(['备用', '备用', '旁观者'])
    // ③ 反向自证：去重改写（自动加序号）会产出下面这个值，故本断言非恒真。
    expect(written[0]?.label).not.toBe('备用 2')
    expect(instancesOf(captured)[0]?.label).toBe('备用')
  })

  it('运行期投 sourceProviderId → 400 immutable-field，且不落盘', async () => {
    const { captured, store } = await patch({ body: { sourceProviderId: 'openrouter' } })
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('immutable-field')
    expect(store.writes).toHaveLength(0)
  })

  it('运行期投 kind → 400 immutable-field，且不落盘', async () => {
    const { captured, store } = await patch({ body: { kind: 'openrouter' } })
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('immutable-field')
    expect(store.writes).toHaveLength(0)
  })

  it('越权字段与合法字段同时出现仍整单拒绝（不落半份改动）', async () => {
    const { captured, store } = await patch({ body: { label: '不该落地', kind: 'openrouter' } })
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('immutable-field')
    expect(store.writes).toHaveLength(0)
  })

  it('未知实例 id → 404 instance-not-found，且不落盘', async () => {
    const { captured, store } = await patch({ body: { label: 'x' }, id: 'inst-missing' })
    expect(captured.status).toBe(404)
    expect(errorCode(captured)).toBe('instance-not-found')
    expect(store.writes).toHaveLength(0)
  })

  it('非法字段（阈值非数字）→ 400 invalid-field，且不落盘', async () => {
    const { captured, store } = await patch({
      body: {
        thresholds: { rollingMinAvailablePercent: 'many', weeklyMinAvailablePercent: 0, monthlyMinAvailablePercent: 0 },
      },
    })
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-field')
    expect(store.writes).toHaveLength(0)
  })

  it('空 PATCH（无任何可改字段）→ 400 invalid-field（不落一次无变化的写）', async () => {
    const { captured, store } = await patch({ body: {} })
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-field')
    expect(store.writes).toHaveLength(0)
  })

  it('更新端点单次写、失败即报 500，无半写', async () => {
    const before = twoInstances()
    const store = makeStore(before)
    store.failOnNextWrite('disk full')
    const { captured } = await patch({ body: { label: '不该落地' }, store })
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('write-failed')
    expect(store.writes).toHaveLength(1)
    expect(store.current()).toHaveLength(2)
    expect(JSON.stringify(store.current())).toBe(JSON.stringify(before))
  })

  it('Host 指向非本端地址 → 403；方法不符（GET）→ 405', async () => {
    const store = makeStore(twoInstances())
    const route = itemRoute(makeDeps({ writeConfigProviders: store.write }))
    const denied = makeRes()
    await route.handler(
      makeReq({
        method: 'PATCH',
        url: instancePath('inst-a'),
        body: { label: 'x' },
        headers: { host: 'rebind.attacker.example:3080' },
      }),
      denied.res,
    )
    expect(denied.captured.status).toBe(403)

    const wrongMethod = makeRes()
    await route.handler(makeReq({ method: 'GET', url: instancePath('inst-a') }), wrongMethod.res)
    expect(wrongMethod.captured.status).toBe(405)
    expect(store.writes).toHaveLength(0)
  })
})

describe('routes · DELETE /instances/:id（删除）', () => {
  const twoInstances = (): ConfigProviderInstance[] => [
    makeInstance(),
    makeInstance({
      id: 'inst-b',
      label: '要删的',
      sourceProviderId: 'openrouter',
      kind: 'openrouter',
    }),
  ]

  async function remove(over: {
    id?: string
    store?: ReturnType<typeof makeStore>
    initial?: ConfigProviderInstance[]
  }): Promise<{ captured: Captured; store: ReturnType<typeof makeStore> }> {
    const store = over.store ?? makeStore(over.initial ?? twoInstances())
    const route = itemRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: store.current(),
          route: { entries: [], limitModeByInstance: {} },
        }),
        writeConfigProviders: store.write,
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'DELETE', url: instancePath(over.id ?? 'inst-b') }), res)
    return { captured, store }
  }

  it('只移除目标实例，剩余实例字节级不变', async () => {
    const before = twoInstances()
    const { captured, store } = await remove({})
    expect(captured.status).toBe(200)
    const written = store.writes[0] ?? []
    expect(written).toHaveLength(1)
    expect(JSON.stringify(written[0])).toBe(JSON.stringify(before[0]))
    expect(instancesOf(captured).map((entry) => entry.id)).toEqual(['inst-a'])
  })

  it('删除最后一个实例 → 写 []（不是 undefined / 整键 unset），空态可持久', async () => {
    const { captured, store } = await remove({ initial: [makeInstance()], id: 'inst-a' })
    expect(captured.status).toBe(200)
    expect(store.writes).toHaveLength(1)
    expect(store.writes[0]).toEqual([])
    expect(Array.isArray(store.writes[0])).toBe(true)
    expect(instancesOf(captured)).toEqual([])
  })

  it('未知实例 id → 404 instance-not-found，且不落盘', async () => {
    const { captured, store } = await remove({ id: 'inst-missing' })
    expect(captured.status).toBe(404)
    expect(errorCode(captured)).toBe('instance-not-found')
    expect(store.writes).toHaveLength(0)
  })

  it('空 id（路径只有集合前缀）→ 400 invalid-instance-id，且不落盘', async () => {
    const store = makeStore(twoInstances())
    const route = itemRoute(makeDeps({ writeConfigProviders: store.write }))
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'DELETE', url: PATH_INSTANCES }), res)
    expect(captured.status).toBe(400)
    expect(errorCode(captured)).toBe('invalid-instance-id')
    expect(store.writes).toHaveLength(0)
  })

  it('删除端点单次写、失败即报 500，无半写', async () => {
    const before = twoInstances()
    const store = makeStore(before)
    store.failOnNextWrite('disk full')
    const { captured } = await remove({ store })
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('write-failed')
    // 「失败后配置逐字不变」由宿主 `config-editor` 的 reconcile 失败回写保证
    expect(store.writes).toHaveLength(1)
    expect(store.current()).toHaveLength(2)
    expect(JSON.stringify(store.current())).toBe(JSON.stringify(before))
  })

  it('写缝缺失 → 500 write-failed，实例保持原样', async () => {
    const route = itemRoute(
      makeDeps({
        getConfig: () => ({
          providers: providerRows(),
          refreshMs: 300_000,
          configProviders: twoInstances(),
          route: { entries: [], limitModeByInstance: {} },
        }),
      }),
    )
    const { captured, res } = makeRes()
    await route.handler(makeReq({ method: 'DELETE', url: instancePath('inst-b') }), res)
    expect(captured.status).toBe(500)
    expect(errorCode(captured)).toBe('write-failed')
  })
})

describe('routes · 实例端点响应体红线', () => {
  it('任何实例端点响应都不含 apiKey 类字段名，也不回任何凭据键', async () => {
    const store = makeStore([makeInstance()])
    const deps = makeDeps({
      getConfig: () => ({
        providers: providerRows(),
        refreshMs: 300_000,
        configProviders: store.current(),
        route: { entries: [], limitModeByInstance: {} },
      }),
      writeConfigProviders: store.write,
    })
    const responses: string[] = []

    const list = makeRes()
    await collectRoute(deps).handler(makeReq({ method: 'GET' }), list.res)
    responses.push(list.captured.body)

    const created = makeRes()
    await collectRoute(deps).handler(
      makeReq({
        method: 'POST',
        body: { sourceProviderId: 'deepseek', kind: 'deepseek', credentialRef: 'ANOTHER_REF' },
      }),
      created.res,
    )
    responses.push(created.captured.body)

    for (const body of responses) {
      expect(body).not.toMatch(/apiKey/i)
      expect(body).not.toMatch(/"key"/)
      expect(body).not.toMatch(/credential/i)
      expect(body).not.toContain('ANOTHER_REF')
    }
  })

  it('/state 与 /instances 读同一份实例数据（不各自缓存）', async () => {
    const store = makeStore([makeInstance({ id: 'inst-shared' })])
    const deps = makeDeps({
      getConfig: () => ({
        providers: providerRows(),
        refreshMs: 300_000,
        configProviders: store.current(),
        route: { entries: [], limitModeByInstance: {} },
      }),
      writeConfigProviders: store.write,
    })
    const stateRes = makeRes()
    await routeFor(makeRoutes(deps).routes, 'exact', PATH_STATE).handler(
      makeReq({ method: 'GET', url: PATH_STATE }),
      stateRes.res,
    )
    const listRes = makeRes()
    await collectRoute(deps).handler(makeReq({ method: 'GET' }), listRes.res)
    const stateBody = json(stateRes.captured) as { instances?: Array<{ id: string }> }
    expect(stateBody.instances?.map((entry) => entry.id)).toEqual(
      instancesOf(listRes.captured).map((entry) => entry.id),
    )
  })
})
