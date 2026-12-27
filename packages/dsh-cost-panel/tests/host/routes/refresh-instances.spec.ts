/**
 * `POST /refresh` 的实例读数出口。
 *
 * 单独钉的理由：手动刷新是两条刷新触发之一，而 client 的 `store.refreshNow()` 只发一次请求——本文件钉「一次请求带回哪些实例读数」。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import type {
  BalanceView,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { InstanceQuotaView, RefreshResponse } from '../../../src/shared/protocol.ts'
import { PATH_REFRESH } from '../../../src/shared/protocol.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps } from '../../../src/host/routes/route-face.ts'

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '',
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

interface Captured {
  status: number
  body: string
}

async function postRefresh(
  deps: Partial<CostPanelRoutesDeps>,
  url = PATH_REFRESH,
): Promise<{ captured: Captured; body: RefreshResponse }> {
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
    method: 'POST',
    url,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as IncomingMessage
  // 路由面顺序 = `/state` → `/refresh` → 集合面 → 单项面（见 `host/routes/index.ts`）。
  const route = makeRoutes({
    getConfig: () => makeConfig([]),
    getActive: () => ({ activeRoutes: [], activeChannels: [] }),
    getBalances: () => BALANCES,
    refreshNow: async () => BALANCES,
    refreshProvider: async () => BALANCES,
    ...deps,
  }).routes[1]
  await route?.handler(req, res)
  return { captured, body: JSON.parse(captured.body) as RefreshResponse }
}

describe('routes · POST /refresh 的逐实例读数（9.1）', () => {
  it('应答带回这一轮的逐实例投影：读数按实例 id 各一条（不是按 provider 一份）', async () => {
    const slower: InstanceQuotaView = {
      status: 'ok',
      fetchedAt: 1_700_000_000_000,
      windows: [{ dimension: 'rolling', remainingPercent: 8 }],
    }
    const fresher: InstanceQuotaView = {
      status: 'ok',
      fetchedAt: 1_700_000_600_000,
      windows: [{ dimension: 'rolling', remainingPercent: 66 }],
    }
    const quotas: Record<string, InstanceQuotaView> = { 'inst-a': slower, 'inst-b': fresher }
    const { captured, body } = await postRefresh({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' }), makeInstance({ id: 'inst-b' })]),
      getInstanceQuota: (instanceId) => quotas[instanceId],
    })

    expect(captured.status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.balances).toEqual(BALANCES)
    expect(body.instances).toHaveLength(2)
    expect(body.instances?.map((entry) => entry.id)).toEqual(['inst-a', 'inst-b'])
    expect(body.instances?.[0]?.quota).toEqual(slower)
    expect(body.instances?.[1]?.quota).toEqual(fresher)
  })

  it('取不到读数（组合根未注入取值器 / 实例尚无结论）→ quota 键缺席，不伪造 0', async () => {
    const { body } = await postRefresh({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]),
    })
    expect(body.instances).toHaveLength(1)
    expect(body.instances?.[0]).not.toHaveProperty('quota')
  })

  it('有实例时仍回 balances（旧 client 兼容面不因实例形态消失）', async () => {
    const { body } = await postRefresh({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]),
      getInstanceQuota: () => ({ status: 'disabled', fetchedAt: 0 }),
    })
    expect(body.balances).toEqual(BALANCES)
    expect(body.instances?.[0]?.quota).toEqual({ status: 'disabled', fetchedAt: 0 })
  })
})
