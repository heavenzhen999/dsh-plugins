/**
 * 损坏态判据（实例关联的通道是否仍在本次发现结果里）与候选同源。
 *
 * 判据只有一条：通道存在与否——凭据不可解析只影响可选性、不影响「通道存在」，也不参与损坏判定；且每请求只取一次发现快照，不为损坏判定再取一份。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it, vi } from 'vitest'
import {
  type ConfigValues,
  type ConfigProviderInstance,
  type PanelProviderId,
  type StateView,
} from '../../../src/shared/types/index.ts'
import { CHANNEL_LABELS } from '../../../src/shared/constants.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { PATH_STATE, type InstanceQuotaView, type InstanceStateView } from '../../../src/shared/protocol.ts'
import { toActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps, CredentialStateSource } from '../../../src/host/routes/route-face.ts'

const OK_QUOTA: InstanceQuotaView = {
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  windows: [{ dimension: 'rolling', remainingPercent: 80 }],
}

const CREDENTIAL_OK: CredentialStateSource = {
  configured: true,
  ref: 'env:OPENCODE_KEY',
  source: 'env',
  masked: 'sk-***0000',
  writable: true,
}

const CREDENTIAL_MISSING: CredentialStateSource = { configured: false, masked: null, writable: false }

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

async function getState(deps: Partial<CostPanelRoutesDeps>): Promise<StateView> {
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
  const route = makeRoutes({
    getConfig: () => makeConfig([]),
    getActive: () => toActiveProviders([]),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    ...deps,
  }).routes[0]
  await route?.handler(req, res)
  if (captured.status !== 200) throw new Error(`/state 返回 ${captured.status}`)
  return JSON.parse(captured.body) as StateView
}

function instanceById(state: StateView, id: string): InstanceStateView {
  const found = state.instances.find((entry) => entry.id === id)
  if (found === undefined) throw new Error(`instances 缺 ${id}`)
  return found
}

describe('4.2 损坏态 = 关联通道不在发现结果里（凭据不参与判定）', () => {
  it('B1 通道仍在、凭据不可解析 → 实例不损坏且读数照常下发；候选表与不可选条目同源说明它不可选', async () => {
    const getActive = vi.fn(() => toActiveProviders(['opencode-go']))
    const state = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]),
      getActive,
      getCredentialState: () => CREDENTIAL_MISSING,
      getInstanceQuota: (instanceId) => (instanceId === 'inst-a' ? OK_QUOTA : undefined),
    })

    const instance = instanceById(state, 'inst-a')
    expect(instance.broken).toBe(false)
    expect(instance.quota).toEqual(OK_QUOTA)
    expect(state.providerCandidates).toEqual([])
    expect(state.providerUnavailable).toEqual([
      { providerId: 'opencode-go', label: CHANNEL_LABELS['opencode-go'], reason: 'no-credentials' },
    ])
    expect(getActive).toHaveBeenCalledTimes(1)
  })

  it('B2 凭据从不可解析恢复 → 候选表加回该家，损坏态恒为 false（判定不跟随凭据）', async () => {
    const getConfig = () => makeConfig([makeInstance({ id: 'inst-a' })])
    const getActive = () => toActiveProviders(['opencode-go'])
    const before = await getState({
      getConfig,
      getActive,
      getCredentialState: () => CREDENTIAL_MISSING,
      getInstanceQuota: () => OK_QUOTA,
    })
    expect(instanceById(before, 'inst-a').broken).toBe(false)
    expect(before.providerCandidates).toEqual([])

    const after = await getState({
      getConfig,
      getActive,
      getCredentialState: () => CREDENTIAL_OK,
      getInstanceQuota: () => OK_QUOTA,
    })
    expect(instanceById(after, 'inst-a').broken).toBe(false)
    expect(after.providerCandidates.map((candidate) => candidate.providerId)).toEqual(['opencode-go'])
    expect(after.providerUnavailable).toEqual([])
  })

  it('B3 通道从发现结果里移除 → 实例转为损坏；它既不在候选表也不在不可选条目里（已不存在，不是不可选）', async () => {
    const getActive = vi.fn(() => toActiveProviders([]))
    const state = await getState({
      getConfig: () => makeConfig([makeInstance({ id: 'inst-a' })]),
      getActive,
      getCredentialState: () => CREDENTIAL_OK,
      getInstanceQuota: () => OK_QUOTA,
    })

    const instance = instanceById(state, 'inst-a')
    expect(instance.broken).toBe(true)
    expect(state.providerCandidates).toEqual([])
    expect(state.providerUnavailable).toEqual([])
    expect(state.activeChannels).toEqual([])
    expect(getActive).toHaveBeenCalledTimes(1)
  })

  it('B4 同一次发现快照驱动三处：存在但凭据缺失 ≠ 损坏；不存在 = 损坏；账号类进候选、面板外通道落不可选区', async () => {
    const discovery = toActiveProviders(['deepseek-account', 'opencode-go', 'tokenrouter'])
    const getActive = vi.fn(() => discovery)
    const state = await getState({
      getConfig: () =>
        makeConfig([
          makeInstance({ id: 'inst-live', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
          makeInstance({ id: 'inst-gone', sourceProviderId: 'deepseek-official', kind: 'deepseek' }),
        ]),
      getActive,
      getCredentialState: (channelId) => (channelId === 'opencode-go' ? CREDENTIAL_OK : CREDENTIAL_MISSING),
      getInstanceQuota: () => OK_QUOTA,
    })

    expect(state.providerCandidates.map((candidate) => candidate.providerId)).toEqual([
      'deepseek-account',
      'opencode-go',
    ])
    expect(state.providerUnavailable).toEqual([
      { providerId: 'tokenrouter', label: 'tokenrouter', reason: 'no-credentials' },
    ])
    expect(instanceById(state, 'inst-live').broken).toBe(false)
    expect(instanceById(state, 'inst-gone').broken).toBe(true)
    expect(state.activeChannels).toEqual(discovery.activeChannels)
    const covered = [...state.providerCandidates, ...state.providerUnavailable].map((entry) => entry.providerId)
    expect([...covered].sort()).toEqual(discovery.activeChannels.map((channel) => channel.id))
    expect(getActive).toHaveBeenCalledTimes(1)
  })

  it('B5 通道复现 → 下一份快照即解除损坏态并恢复读数（不靠任何手动手势）', async () => {
    const getConfig = () => makeConfig([makeInstance({ id: 'inst-a' })])

    const gone = await getState({ getConfig, getActive: () => toActiveProviders([]), getInstanceQuota: () => OK_QUOTA })
    expect(instanceById(gone, 'inst-a').broken).toBe(true)

    const back = await getState({
      getConfig,
      getActive: () => toActiveProviders(['opencode-go']),
      getCredentialState: () => CREDENTIAL_OK,
      getInstanceQuota: () => OK_QUOTA,
    })
    expect(instanceById(back, 'inst-a').broken).toBe(false)
    expect(instanceById(back, 'inst-a').quota).toEqual(OK_QUOTA)
    expect(back.providerCandidates.map((candidate) => candidate.providerId)).toEqual(['opencode-go'])
  })
})
