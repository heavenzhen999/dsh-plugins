/**
 * `/state` 与 `/refresh` 的逐实例投影来自同一处组装（`buildInstanceViews`），故两端口逐字段等价。
 *
 * 判别力：等价不是空集自证——样本里非空、同序，且两种 broken 方向与 quota 有无都出现；键集合另显式对齐，不靠 `toEqual` 隐式覆盖。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import type {
  BalanceView,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import {
  PATH_INSTANCES,
  PATH_REFRESH,
  PATH_STATE,
  type InstanceListResponse,
  type InstanceQuotaView,
  type InstanceStateView,
  type RefreshResponse,
} from '../../../src/shared/protocol.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主账号',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

function makeConfig(instances: ConfigProviderInstance[]): ConfigValues {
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
    configProviders: instances,
    refreshMs: 300_000,
    route: { entries: [], limitModeByInstance: {} },
  }
}

const BALANCES: BalanceView[] = [
  { providerId: 'opencode-go', currency: null, status: 'error', fetchedAt: 0, reason: 'pending-first-refresh' },
]

const OK_QUOTA: InstanceQuotaView = {
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  windows: [{ dimension: 'rolling', remainingPercent: 80 }],
}

interface Captured {
  status: number
  body: string
}

async function request<T>(
  routes: readonly { handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> }[],
  index: number,
  method: string,
  url: string,
): Promise<{ status: number; body: T }> {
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
    url,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
  await routes[index]?.handler(req, res)
  return { status: captured.status, body: (captured.body === '' ? {} : JSON.parse(captured.body)) as T }
}

function fieldKeys(view: InstanceStateView): string[] {
  return Object.keys(view).sort()
}

describe('routes · 8.x 逐实例投影单一来源：/state 与 /refresh 等价', () => {
  it('同一份实例数据经两端口组装，实例数组逐字段相等（含 broken / quota 的键存在性）', async () => {
    const instances = [
      makeInstance({ id: 'inst-a', label: '主账号', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
      makeInstance({ id: 'inst-b', label: '备用', sourceProviderId: 'ghost-channel', kind: 'openrouter' }),
    ]
    const quotas: Record<string, InstanceQuotaView | undefined> = {
      'inst-a': OK_QUOTA,
      'inst-b': undefined,
    }
    const deps: CostPanelRoutesDeps = {
      getConfig: () => makeConfig(instances),
      // 只有 opencode-go 仍在：ghost-channel 的实例应判 broken。
      getActive: () => ({
        activeRoutes: ['opencode-go'],
        activeChannels: [{ id: 'opencode-go', baseUrl: null, account: false }],
      }),
      getBalances: () => BALANCES,
      refreshNow: async () => BALANCES,
      refreshProvider: async () => BALANCES,
      getInstanceQuota: (instanceId) => quotas[instanceId],
    }
    const routes = makeRoutes(deps).routes

    const stateEnvelope = await request<StateView>(routes, 0, 'GET', PATH_STATE)
    const refreshEnvelope = await request<RefreshResponse>(routes, 1, 'POST', PATH_REFRESH)
    expect(stateEnvelope.status).toBe(200)
    expect(refreshEnvelope.status).toBe(200)

    const stateViews = stateEnvelope.body.instances ?? []
    const refreshViews = refreshEnvelope.body.instances ?? []

    expect(stateViews.map((view) => view.id)).toEqual(['inst-a', 'inst-b'])
    expect(refreshViews.map((view) => view.id)).toEqual(['inst-a', 'inst-b'])
    expect(stateViews[0]?.broken).toBe(false)
    expect(stateViews[1]?.broken).toBe(true)
    expect(stateViews[0]).toHaveProperty('quota')
    expect(stateViews[1]).not.toHaveProperty('quota')

    expect(refreshViews).toEqual(stateViews)
    expect(refreshViews.map(fieldKeys)).toEqual(stateViews.map(fieldKeys))
  })
})

describe('routes · 8.5 active 缺席时 broken 的下发条件与现状一致', () => {
  it('实例列表读端点（不触发发现）→ broken 键缺席；/state（active 在场）→ true / false 都下发', async () => {
    const instances = [
      makeInstance({ id: 'inst-a', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
      makeInstance({ id: 'inst-b', sourceProviderId: 'ghost-channel', kind: 'openrouter' }),
    ]
    const deps: CostPanelRoutesDeps = {
      getConfig: () => makeConfig(instances),
      getActive: () => ({
        activeRoutes: ['opencode-go'],
        activeChannels: [{ id: 'opencode-go', baseUrl: null, account: false }],
      }),
      getBalances: () => BALANCES,
      refreshNow: async () => BALANCES,
      refreshProvider: async () => BALANCES,
      getInstanceQuota: () => OK_QUOTA,
    }
    const routes = makeRoutes(deps).routes

    const listEnvelope = await request<InstanceListResponse>(routes, 2, 'GET', PATH_INSTANCES)
    expect(listEnvelope.status).toBe(200)
    expect(listEnvelope.body.instances).toHaveLength(2)
    for (const view of listEnvelope.body.instances) {
      expect(view).not.toHaveProperty('broken')
      expect(view).toHaveProperty('quota')
    }

    const stateEnvelope = await request<StateView>(routes, 0, 'GET', PATH_STATE)
    const stateViews = stateEnvelope.body.instances ?? []
    expect(stateViews[0]).toHaveProperty('broken', false)
    expect(stateViews[1]).toHaveProperty('broken', true)
  })
})
