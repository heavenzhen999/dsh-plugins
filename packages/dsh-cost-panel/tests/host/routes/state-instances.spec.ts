/**
 * `/state` 的实例投影形状。
 *
 * 判别力（勿削弱）：实例投影的**字段集合**是与协议同一份的闭集——多出任何凭据键都会红；且投影只读落盘值，不为派生面另取一份发现。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import type {
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { InstanceStateView } from '../../../src/shared/protocol.ts'
import { PATH_STATE } from '../../../src/shared/protocol.ts'
import { toActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '',
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

function makeConfig(instances?: ConfigProviderInstance[]): ConfigValues {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({
    warnThreshold: 0,
    lowThresholdPercent: 30,
    progress: { dimension: 'rolling' },
  })
  const base: ConfigValues = {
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
  return instances === undefined ? base : { ...base, configProviders: instances }
}

interface Captured {
  status: number
  body: string
}

async function getState(deps: Partial<CostPanelRoutesDeps>): Promise<{ captured: Captured; state: StateView }> {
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
    method: 'GET',
    url: PATH_STATE,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
  const route = makeRoutes({
    getConfig: () => makeConfig(),
    getActive: () => toActiveProviders([]),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    ...deps,
  }).routes[0]
  await route?.handler(req, res)
  return { captured, state: JSON.parse(captured.body) as StateView }
}

function instancesOf(state: StateView): InstanceStateView[] {
  return state.instances ?? []
}

/** 按 id 取一条实例投影（不存在即测试失败，不用非空断言）。 */
function instanceById(state: StateView, id: string): InstanceStateView {
  const found = instancesOf(state).find((entry) => entry.id === id)
  expect(found, `instances 缺 ${id}`).toBeDefined()
  return found as InstanceStateView
}

describe('routes · /state 实例投影（2.2）', () => {
  it('E1 无实例 → instances 为空数组（键恒在，不省略）', async () => {
    const { captured, state } = await getState({ getConfig: () => makeConfig() })
    expect(captured.status).toBe(200)
    expect(Array.isArray(state.instances)).toBe(true)
    expect(state.instances).toEqual([])
  })

  it('E2 每条实例按 configProviders 顺序投影，id/名称/provider/额度类型/阈值逐项透传', async () => {
    const instances = [
      makeInstance({ id: 'inst-a', label: '主账号' }),
      makeInstance({ id: 'inst-b', label: '', sourceProviderId: 'openrouter', kind: 'openrouter' }),
    ]
    const { state } = await getState({ getConfig: () => makeConfig(instances) })

    expect(instancesOf(state).map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
    const a = instanceById(state, 'inst-a')
    expect(a.label).toBe('主账号')
    expect(a.sourceProviderId).toBe('deepseek')
    expect(a.kind).toBe('deepseek')
    expect(a.thresholds).toEqual(DEFAULT_QUOTA_CONFIG)
    expect(instanceById(state, 'inst-b').sourceProviderId).toBe('openrouter')
  })
})

describe('routes · 实例投影的字段集合不含任何凭据键（18.4 收口）', () => {
  it('E3 单条实例的键集恒等于五字段 + 可选派生键（凭据键缺席）', async () => {
    const { state } = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a', label: '主账号' })]),
      getInstanceQuota: () => ({ status: 'ok', fetchedAt: 1, windows: [] }),
    })

    const keys = Object.keys(instanceById(state, 'inst-a')).sort()
    expect(keys).toEqual(['broken', 'id', 'kind', 'label', 'quota', 'sourceProviderId', 'thresholds'])
    expect(keys.some((key) => key.toLowerCase().includes('credential'))).toBe(false)
  })

  it('E4 两个 provider 的实例键集一致：凭据面不因 provider 不同而回潮', async () => {
    const { state } = await getState({
      getConfig: () =>
        makeConfig([
          makeInstance({ id: 'inst-deepseek', sourceProviderId: 'deepseek', kind: 'deepseek' }),
          makeInstance({ id: 'inst-openrouter', sourceProviderId: 'openrouter', kind: 'openrouter' }),
        ]),
    })

    const keysOf = (id: string): string[] => Object.keys(instanceById(state, id)).sort()
    expect(keysOf('inst-deepseek')).toEqual(keysOf('inst-openrouter'))
    expect(keysOf('inst-deepseek')).toEqual(['broken', 'id', 'kind', 'label', 'sourceProviderId', 'thresholds'])
  })

  it('E5 配置里多一条实例不改变投影键集：去凭据面与实例数量无关', async () => {
    const one = await getState({ getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]) })
    const two = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' }), makeInstance({ id: 'inst-b', label: '备用' })]),
    })

    const keysOf = (view: StateView): string[] => Object.keys(instanceById(view, 'inst-a')).sort()
    expect(keysOf(two.state)).toEqual(keysOf(one.state))
    expect(Object.keys(instanceById(two.state, 'inst-b')).sort()).toEqual(keysOf(one.state))
  })
})

describe('routes · 派生面保持（凭据面退场不影响 broken / quota）', () => {
  it('E6 读数缺席 → 键不下发；读数给出 → 原样透传（可选键口径不变）', async () => {
    const absent = await getState({ getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]) })
    expect('quota' in instanceById(absent.state, 'inst-a')).toBe(false)

    const given = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]),
      getInstanceQuota: () => ({ status: 'no-credentials', fetchedAt: 0 }),
    })
    expect(instanceById(given.state, 'inst-a').quota).toEqual({ status: 'no-credentials', fetchedAt: 0 })
  })

  it('E7 损坏态仍按关联通道是否在发现结果里派生（与凭据面无关）', async () => {
    const bound = (): ConfigValues =>
      makeConfig([makeInstance({ id: 'inst-a', sourceProviderId: 'deepseek-official', kind: 'deepseek' })])

    const live = await getState({ getConfig: bound, getActive: () => toActiveProviders(['deepseek-official']) })
    expect(instanceById(live.state, 'inst-a').broken).toBe(false)

    const noCredential = await getState({
      getConfig: bound,
      getActive: () => toActiveProviders(['deepseek-official']),
      getCredentialState: () => ({ configured: false, masked: null, writable: false }),
    })
    expect(instanceById(noCredential.state, 'inst-a').broken).toBe(false)

    const dead = await getState({ getConfig: bound, getActive: () => toActiveProviders([]) })
    expect(instanceById(dead.state, 'inst-a').broken).toBe(true)
  })
})

describe('routes · providers[] 旧行的凭据按现通道解析', () => {
  it('方案名 deepseek 的旧行读到的是通道 deepseek-official 的凭据', async () => {
    const asked: ChannelId[] = []
    const { state } = await getState({
      getActive: () => toActiveProviders(['deepseek-official']),
      getCredentialState: (channelId) => {
        asked.push(channelId)
        return channelId === 'deepseek-official'
          ? { configured: true, ref: 'DSH_DIRECT_KEY', source: 'discovered', masked: 'abcd***wxyz', writable: true }
          : { configured: false, masked: null, writable: false }
      },
    })
    const deepseek = state.providers.find((entry) => entry.providerId === 'deepseek')
    expect(deepseek?.usable).toBe(true)
    expect(deepseek?.credential).toEqual({
      ref: 'DSH_DIRECT_KEY',
      configured: true,
      source: 'discovered',
      writable: true,
      masked: 'abcd***wxyz',
    })
    expect(asked).not.toContain('deepseek')
    expect(state.providers.find((entry) => entry.providerId === 'openrouter')?.usable).toBe(false)
  })
})

describe('routes · 实例投影的安全红线（2.6 / 18.4）', () => {
  it('E8 红线：投影不含明文密钥，也不含任何凭据字样', async () => {
    const secret = 'sk-instance-a-0123456789'
    const config = makeConfig([makeInstance({ id: 'inst-a', label: '主账号' })])
    config.providers.deepseek.apiKey = secret
    const { captured, state } = await getState({ getConfig: () => config })

    // 先确认投影真的在（否则「搜不到明文」恒真）。
    expect(instanceById(state, 'inst-a').label).toBe('主账号')
    const serialized = JSON.stringify(state.instances)
    expect(serialized).not.toContain(secret)
    expect(serialized).not.toMatch(/apiKey/i)
    expect(serialized).not.toMatch(/credential/i)
    expect(captured.body).not.toContain(secret)
  })

  it('E9 旧载荷里残留的凭据键不会回显：即使客户端曾把引用名写进配置行', async () => {
    const legacy = { ...makeInstance({ id: 'inst-a' }), credentialRef: 'LEGACY_REF' } as ConfigProviderInstance
    const { captured, state } = await getState({ getConfig: () => makeConfig([legacy]) })

    expect(instanceById(state, 'inst-a').id).toBe('inst-a')
    const projected = JSON.stringify(state.instances)
    expect(captured.body).not.toContain('LEGACY_REF')
    expect(projected).not.toMatch(/credential/i)
  })

  it('E10 每请求只发现一次：候选、不可选与损坏态取自同一份发现快照', async () => {
    let calls = 0
    const discovery = toActiveProviders(['deepseek-official'])
    const { state } = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a', sourceProviderId: 'deepseek-official' })]),
      getActive: () => {
        calls += 1
        return discovery
      },
    })
    expect(calls).toBe(1)
    expect(state.activeChannels).toEqual(discovery.activeChannels)
    expect(instanceById(state, 'inst-a').broken).toBe(false)
  })
})
