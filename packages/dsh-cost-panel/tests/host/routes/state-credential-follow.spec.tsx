/**
 * 凭据失效与候选跟随的集成用例。
 *
 * 与只校验 `/state` 组装口径的用例分工：本文件跨轮复用同一份 config / 同一台调度器，钉「凭据失效只改可选性、不判损坏、取数照常」以及额度条与详情两面的「旧值不落地」。
 */
// @vitest-environment jsdom
import type { IncomingMessage, ServerResponse } from 'node:http'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  type ConfigValues,
  type ConfigProviderInstance,
  type ChannelId,
  type PanelProviderId,
  type StateView,
} from '../../../src/shared/types/index.ts'
import { PROVIDER_LABELS } from '../../../src/shared/constants.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { PATH_STATE, type InstanceStateView } from '../../../src/shared/protocol.ts'
import {
  createScheduler,
  type BalanceScheduler,
  type FetchBalanceFn,
} from '../../../src/host/behaviors/balance-scheduler.ts'
import { fetchBalance as registryFetchBalance } from '../../../src/host/behaviors/registry.ts'
import type { DiscoveredChannel, HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps, CredentialStateSource } from '../../../src/host/routes/route-face.ts'
import { KEY, zh } from '../../../src/client/i18n/index.ts'
import { instanceReadingOf } from '../../../src/client/behaviors/instance-quota.ts'
import { InstanceStripCard } from '../../../src/client/components/panels/instance-strip-card.tsx'
import { InstanceDialog } from '../../../src/client/components/panels/instance-dialog.tsx'

const DICT: Record<string, string> = { ...zh }
const t = (key: string): string => DICT[key] ?? key

const T0 = 1_700_000_000_000

const ACTIVE_CHANNELS: DiscoveredChannel[] = ['opencode-go', 'openrouter'].map((id) => ({
  id,
  baseUrl: 'https://example.test/v1',
  account: false,
}))
const ACTIVE: HarnessActiveProviders = {
  activeRoutes: ['opencode-go', 'openrouter'],
  activeChannels: ACTIVE_CHANNELS,
}

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '个人',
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
    refreshMs: 300_000,
    configProviders: instances,
    route: { entries: [], limitModeByInstance: {} },
  }
}

function credentialSourceOf(configured: boolean): CredentialStateSource {
  return configured
    ? { configured: true, ref: 'env:opencode-go', source: 'env', masked: 'sk-***0000', writable: true }
    : { configured: false, masked: null, writable: false }
}

/** 取数替身：**真链路**在 key 为空时交回 registry（`no-credentials`、零网络），key 可用时给一条窗口类成功读数；每次调用都计数。 */
function makeFetchSpy(credentials: ReadonlySet<PanelProviderId>): {
  fetchBalance: FetchBalanceFn
  countOf(providerId: PanelProviderId): number
} {
  const counts = new Map<ChannelId, number>()
  const fetchBalance: FetchBalanceFn = async (binding, keyResolver, options) => {
    counts.set(binding.channelId, (counts.get(binding.channelId) ?? 0) + 1)
    if (credentials.has(binding.channelId as PanelProviderId)) {
      return {
        providerId: binding.channelId,
        currency: null,
        status: 'ok',
        fetchedAt: T0,
        percentByWindow: {
          rolling: { percentUsed: 20 },
          weekly: { percentUsed: 43 },
          monthly: { percentUsed: 67 },
        },
      }
    }
    return registryFetchBalance(binding, keyResolver, options)
  }
  return { fetchBalance, countOf: (providerId) => counts.get(providerId) ?? 0 }
}

/** 「只许取一次」的发现供应器：同一次 `/state` 组装里的第二次取用直接抛错，被 handler 兜底成 500，于是「三处各发现一次」的漂移当场翻面。 */
function oneShotDiscovery(active: HarnessActiveProviders): {
  getActive: () => HarnessActiveProviders
  calls: () => number
} {
  let calls = 0
  return {
    getActive: (): HarnessActiveProviders => {
      calls += 1
      if (calls > 1) throw new Error('同一次 /state 组装内发生了第二次发现')
      return active
    },
    calls: () => calls,
  }
}

async function getState(
  config: ConfigValues,
  active: HarnessActiveProviders,
  credentials: ReadonlySet<PanelProviderId>,
  quotOf: (instanceId: string) => InstanceStateView['quota'],
): Promise<{ state: StateView; calls: number }> {
  const discovery = oneShotDiscovery(active)
  const captured = { status: 0, body: '' }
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
  const deps: CostPanelRoutesDeps = {
    getConfig: () => config,
    getActive: discovery.getActive,
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    getCredentialState: (providerId: PanelProviderId) => credentialSourceOf(credentials.has(providerId)),
    getInstanceQuota: (instanceId: string) => quotOf(instanceId),
  }
  const route = makeRoutes(deps).routes[0]
  await route?.handler(req, res)
  if (captured.status !== 200) throw new Error(`/state 返回 ${captured.status}: ${captured.body}`)
  return { state: JSON.parse(captured.body) as StateView, calls: discovery.calls() }
}

interface Harness {
  config: ConfigValues
  credentials: Set<PanelProviderId>
  scheduler: BalanceScheduler
  countOf(providerId: PanelProviderId): number
}

function makeHarness(): Harness {
  const config = makeConfig([
    makeInstance({ id: 'inst-a', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
    makeInstance({ id: 'inst-b', label: 'OpenRouter', sourceProviderId: 'openrouter', kind: 'openrouter' }),
  ])
  const credentials = new Set<PanelProviderId>()
  const spy = makeFetchSpy(credentials)
  const scheduler = createScheduler({
    getConfig: () => config,
    getActive: () => ACTIVE,
    fetchBalance: spy.fetchBalance,
    keyResolver: async (binding) => (credentials.has(binding.channelId as PanelProviderId) ? 'sk-test' : undefined),
    now: () => T0,
  })
  return { config, credentials, scheduler, countOf: spy.countOf }
}

async function round(
  harness: Harness,
  configured: readonly PanelProviderId[],
): Promise<{ state: StateView; calls: number }> {
  harness.credentials.clear()
  for (const providerId of configured) harness.credentials.add(providerId)
  await harness.scheduler.refreshNow()
  return getState(harness.config, ACTIVE, harness.credentials, (id) => harness.scheduler.getInstanceQuotas().get(id))
}

function instanceOf(state: StateView, id: string): InstanceStateView {
  const found = state.instances.find((entry) => entry.id === id)
  if (found === undefined) throw new Error(`instances 缺 ${id}`)
  return found
}

afterEach(() => {
  cleanup()
})

describe('20.2 凭据失效与候选跟随（真取数链路）', () => {
  it('E1 失效→离开候选并进说明行、实例不判损坏且取数照发转无数据态；恢复→回候选且读数恢复；每轮发现只取一次', async () => {
    const harness = makeHarness()

    const first = await round(harness, ['opencode-go'])
    expect(harness.countOf('opencode-go')).toBe(1)
    // 无凭据的家同样进了取数队列（计数 +1），只是 registry 短路成 no-credentials、零网络。
    expect(harness.countOf('openrouter')).toBe(1)
    expect(first.calls).toBe(1)
    expect(first.state.providerCandidates.map((row) => row.providerId)).toEqual(['opencode-go'])
    expect(first.state.providerUnavailable).toEqual([
      { providerId: 'openrouter', label: PROVIDER_LABELS.openrouter, reason: 'no-credentials' },
    ])
    expect(instanceOf(first.state, 'inst-a').broken).toBe(false)
    expect(instanceOf(first.state, 'inst-a').quota?.status).toBe('ok')
    expect(instanceOf(first.state, 'inst-a').quota?.windows?.[0]).toEqual({
      dimension: 'rolling',
      remainingPercent: 80,
    })
    expect(instanceOf(first.state, 'inst-b').quota).toEqual({
      status: 'no-credentials',
      reason: 'no-credentials',
      fetchedAt: 0,
    })

    const second = await round(harness, [])
    expect(harness.countOf('opencode-go')).toBe(2)
    expect(second.calls).toBe(1)
    expect(second.state.providerCandidates).toEqual([])
    expect(second.state.providerUnavailable).toEqual([
      { providerId: 'opencode-go', label: PROVIDER_LABELS['opencode-go'], reason: 'no-credentials' },
      { providerId: 'openrouter', label: PROVIDER_LABELS.openrouter, reason: 'no-credentials' },
    ])
    expect(instanceOf(second.state, 'inst-a').broken).toBe(false)
    expect(instanceOf(second.state, 'inst-b').broken).toBe(false)
    // ④ 转无数据态：状态是 no-credentials，不是 ok、也不是 0；上次成功的窗口仍在（供 E2 钉「旧值不落地」）。
    expect(instanceOf(second.state, 'inst-a').quota?.status).toBe('no-credentials')
    expect(instanceOf(second.state, 'inst-a').quota?.reason).toBe('no-credentials')
    expect(instanceOf(second.state, 'inst-a').quota?.windows?.[0]).toEqual({
      dimension: 'rolling',
      remainingPercent: 80,
    })
    // 三处结论与响应里的发现快照同源（同一份 active）。
    expect(second.state.activeHarnessRoutes).toEqual(ACTIVE.activeRoutes)

    const third = await round(harness, ['opencode-go'])
    expect(harness.countOf('opencode-go')).toBe(3)
    expect(third.calls).toBe(1)
    expect(third.state.providerCandidates.map((row) => row.providerId)).toEqual(['opencode-go'])
    expect(third.state.providerUnavailable.map((row) => row.providerId)).toEqual(['openrouter'])
    expect(instanceOf(third.state, 'inst-a').broken).toBe(false)
    expect(instanceOf(third.state, 'inst-a').quota?.status).toBe('ok')
    expect(instanceOf(third.state, 'inst-a').quota?.windows?.[0]).toEqual({
      dimension: 'rolling',
      remainingPercent: 80,
    })
    expect(instanceOf(third.state, 'inst-a').quota?.fetchedAt).toBe(T0)
  })
})

describe('20.2 失效轮的无数据态在额度条与详情上写原因（同一份 /state 回包）', () => {
  it('E2 no-credentials 档：两处都写「凭据不可解析」；保留的上次成功窗口一律落破折号，不写 0 也不写旧值', async () => {
    const harness = makeHarness()
    await round(harness, ['opencode-go'])
    const failed = await round(harness, [])
    expect(failed.calls).toBe(1)

    const quotaOf = (instanceId: string) => instanceReadingOf(t, failed.state.instances, instanceId)
    const instA = instanceOf(failed.state, 'inst-a')
    const instB = instanceOf(failed.state, 'inst-b')
    const reason = DICT[KEY.panelNoCredentials]
    expect(reason).toBe('凭据不可解析')

    render(<InstanceStripCard instances={[instB]} quotaOf={quotaOf} t={t} />)
    const reasonRow = document.querySelector('[data-strip-read="reason"]')
    expect(reasonRow?.textContent).toBe(reason)
    expect(reasonRow?.textContent).not.toBe('0')
    expect(document.querySelector('[data-strip-read="windows"]')).toBeNull()
    cleanup()

    // 旧数值不得在无数据态下冒充可用读数。
    render(<InstanceStripCard instances={[instA]} quotaOf={quotaOf} t={t} />)
    const cells = [...document.querySelectorAll<HTMLElement>('[data-window] b')]
    expect(cells).toHaveLength(3)
    expect(cells.map((node) => node.textContent)).toEqual([
      t(KEY.panelUnavailable),
      t(KEY.panelUnavailable),
      t(KEY.panelUnavailable),
    ])
    expect(cells.some((node) => node.textContent === '80%')).toBe(false)
    cleanup()

    // 详情（同一份回包）：inst-b 段写原因；inst-a 段同样不落地旧数值。
    render(<InstanceDialog instances={failed.state.instances} quotaOf={quotaOf} t={t} />)
    const segB = document.querySelector('[data-dialog-item="inst-b"]')
    if (segB === null) throw new Error('详情缺 inst-b 段')
    expect(segB.querySelector('[data-dialog-note]')?.textContent).toBe(reason)
    expect(segB.querySelector('[data-dialog-read]')).toBeNull()
    expect([...segB.querySelectorAll('*')].map((node) => node.textContent)).not.toContain('0%')
    const segA = document.querySelector('[data-dialog-item="inst-a"]')
    if (segA === null) throw new Error('详情缺 inst-a 段')
    expect(segA.getAttribute('data-dialog-broken')).toBe('false')
    expect(segA.querySelector('[data-dialog-dot]')?.getAttribute('data-dialog-dot')).toBe('idle')
    expect([...segA.querySelectorAll<HTMLElement>('[data-window] b')].map((node) => node.textContent)).not.toContain(
      '80%',
    )
  })
})
