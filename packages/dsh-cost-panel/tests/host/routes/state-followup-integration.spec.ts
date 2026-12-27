/**
 * 跟随与同源的集成用例：同一实例、同一 ConfigValues 上连续多次状态组装，模拟配置 / 凭据变化。
 *
 * 场景一：DSH 模型配置新增通道后，下一轮候选表跟随；场景二：凭据失效只把该家移出候选，取数照常、实例不判损坏。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import {
  type ChannelId,
  type ConfigValues,
  type ConfigProviderInstance,
  type PanelProviderId,
  type StateView,
} from '../../../src/shared/types/index.ts'
import { CHANNEL_LABELS } from '../../../src/shared/constants.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { PATH_STATE, type InstanceQuotaView, type InstanceStateView } from '../../../src/shared/protocol.ts'
import { toActiveProviders, type HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps, CredentialStateSource } from '../../../src/host/routes/route-face.ts'

interface Round {
  active: HarnessActiveProviders
  configured: readonly ChannelId[]
}

interface Captured {
  status: number
  body: string
}

interface StateCall {
  state: StateView
  /** 本轮 `getActive` 的调用次数（同源断言：每轮恰为 1）。 */
  calls: number
}

const OK_QUOTA: InstanceQuotaView = {
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  windows: [{ dimension: 'rolling', remainingPercent: 80 }],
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

function credentialSourceFor(channelId: ChannelId, configured: boolean): CredentialStateSource {
  return configured
    ? { configured: true, ref: `env:${channelId}`, source: 'env', masked: 'sk-***0000', writable: true }
    : { configured: false, masked: null, writable: false }
}

/**
 * 「只许取一次」的发现供应器：再次取用直接抛错——同一组装内的第二次发现会被 handler 的兜底转成 500，当场翻面而不是悄悄给出漂移的结论。
 */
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
  round: Round,
  quota: InstanceQuotaView | undefined = OK_QUOTA,
): Promise<StateCall> {
  const discovery = oneShotDiscovery(round.active)
  const configured = new Set<ChannelId>(round.configured)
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
  const deps: CostPanelRoutesDeps = {
    getConfig: () => config,
    getActive: discovery.getActive,
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    getCredentialState: (channelId: ChannelId) => credentialSourceFor(channelId, configured.has(channelId)),
    getInstanceQuota: () => quota,
  }
  const route = makeRoutes(deps).routes[0]
  await route?.handler(req, res)
  if (captured.status !== 200) throw new Error(`/state 返回 ${captured.status}: ${captured.body}`)
  return { state: JSON.parse(captured.body) as StateView, calls: discovery.calls() }
}

function idsOf(rows: readonly { providerId: string }[]): string[] {
  return rows.map((row) => row.providerId)
}

function instanceById(state: StateView, id: string): InstanceStateView {
  const found = state.instances.find((entry) => entry.id === id)
  if (found === undefined) throw new Error(`instances 缺 ${id}`)
  return found
}

describe('16.2 跟随（1.6）：配置新增通道后候选表与不可选条目同步', () => {
  it('I1 同一实例两轮组装：第二轮新增的通道进候选、无凭据的新增通道进不可选，每轮发现只取一次', async () => {
    const config = makeConfig([makeInstance({ id: 'inst-a', sourceProviderId: 'deepseek-official', kind: 'deepseek' })])
    const first = await getState(config, {
      active: toActiveProviders(['deepseek-official']),
      configured: ['deepseek-official'],
    })
    expect(first.calls).toBe(1)
    expect(idsOf(first.state.providerCandidates)).toEqual(['deepseek-official'])
    expect(first.state.providerUnavailable).toEqual([])

    const second = await getState(config, {
      active: toActiveProviders(['command-code', 'deepseek-official', 'openrouter']),
      configured: ['deepseek-official', 'openrouter'],
    })
    expect(second.calls).toBe(1)
    // 候选表跟随：新增且有凭据的一家进候选，顺序沿用发现结果（通道按 id 字典序）。
    expect(idsOf(second.state.providerCandidates)).toEqual(['deepseek-official', 'openrouter'])
    expect(second.state.providerUnavailable).toEqual([
      {
        providerId: 'command-code',
        label: CHANNEL_LABELS['command-code'],
        reason: 'no-credentials',
      },
    ])
  })
})

describe('16.2 同源（4.6）：凭据失效只把该家移出候选，取数照常、实例不判损坏', () => {
  it('I2 同一实例三轮组装：凭据失效后候选移除但读数照常、broken 仍 false；provider 消失后 broken 才转 true 且两表皆空；每轮发现只取一次', async () => {
    const config = makeConfig([makeInstance({ id: 'inst-a', sourceProviderId: 'opencode-go', kind: 'opencode-go' })])
    const active: HarnessActiveProviders = toActiveProviders(['opencode-go'])

    const first = await getState(config, { active, configured: ['opencode-go'] })
    expect(first.calls).toBe(1)
    expect(idsOf(first.state.providerCandidates)).toEqual(['opencode-go'])
    expect(first.state.providerUnavailable).toEqual([])
    expect(instanceById(first.state, 'inst-a').broken).toBe(false)
    expect(instanceById(first.state, 'inst-a').quota).toEqual(OK_QUOTA)

    const second = await getState(config, { active, configured: [] })
    expect(second.calls).toBe(1)
    expect(idsOf(second.state.providerCandidates)).toEqual([])
    expect(second.state.providerUnavailable).toEqual([
      {
        providerId: 'opencode-go',
        label: CHANNEL_LABELS['opencode-go'],
        reason: 'no-credentials',
      },
    ])
    expect(instanceById(second.state, 'inst-a').broken).toBe(false)
    expect(instanceById(second.state, 'inst-a').quota).toEqual(instanceById(first.state, 'inst-a').quota)
    expect('credentialConfigured' in instanceById(second.state, 'inst-a')).toBe(false)
    expect('credentialRef' in instanceById(second.state, 'inst-a')).toBe(false)

    const third = await getState(config, { active: toActiveProviders([]), configured: [] }, undefined)
    expect(third.calls).toBe(1)
    expect(idsOf(third.state.providerCandidates)).toEqual([])
    expect(third.state.providerUnavailable).toEqual([])
    expect(instanceById(third.state, 'inst-a').broken).toBe(true)
  })
})
