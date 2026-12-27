/**
 * `/state` 的不可选条目与不可选原因。
 *
 * 判据（勿削弱）：原因收窄为一档 `no-credentials`（账号门独立于凭据门）；两张表由同一次遍历产出，互斥且互补，并集恰为发现快照的全部通道。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { CHANNEL_LABELS } from '../../../src/shared/constants.ts'
import type { ProviderUnavailableView } from '../../../src/shared/protocol.ts'
import { PATH_STATE } from '../../../src/shared/protocol.ts'
import type { HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { toActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { buildCandidates } from '../../../src/host/routes/state.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps, CredentialStateSource } from '../../../src/host/routes/route-face.ts'

/**
 * 四条通道覆盖两档原因与两条放行门：`deepseek-account`（账号类但凭据可解析，证明账号门独立于凭据门）、`command-code`（普通通道但凭据不可解析）、`opencode-go-2`（非预置通道但凭据可解析，进候选）。
 * 发现结果直接由宿主目录（通道存在性）与脱敏设置（端点）构造：不再解析任何配置文件。
 */
const ACTIVE: HarnessActiveProviders = toActiveProviders(
  ['deepseek-account', 'command-code', 'opencode-go-2', 'tokenrouter'],
  [],
  new Map([['command-code', 'https://command.example/v1']]),
)

const CONFIGURED: ReadonlySet<ChannelId> = new Set(['deepseek-account', 'opencode-go-2', 'tokenrouter'])

/** 真源口径的不可选表：账号类一档，其余凭据不可解析一档（顺序 = 发现顺序）。 */
function expectedUnavailable(
  active: HarnessActiveProviders,
  configured: ReadonlySet<ChannelId>,
): ProviderUnavailableView[] {
  const rows: ProviderUnavailableView[] = []
  for (const channel of active.activeChannels) {
    const label = CHANNEL_LABELS[channel.id] ?? channel.id
    if (!configured.has(channel.id)) rows.push({ providerId: channel.id, label, reason: 'no-credentials' })
  }
  return rows
}

function makeConfig(): ConfigValues {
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
    configProviders: [],
    route: { entries: [], limitModeByInstance: {} },
  }
}

const balance = (providerId: PanelProviderId): BalanceView => ({
  providerId,
  currency: 'CNY',
  status: 'ok',
  fetchedAt: 1_700_000_000_000,
  total: 12.34,
})

function credentialSourceFor(channelId: ChannelId, configured: ReadonlySet<ChannelId>): CredentialStateSource {
  return configured.has(channelId)
    ? { configured: true, ref: `env:${channelId}`, source: 'env', masked: 'sk-***0000', writable: true }
    : { configured: false, masked: null, writable: false }
}

/** 通道集合 → 凭据面（只给 `configured` 结论，与 host 侧读取面同形）。 */
function credentialsFor(configured: ReadonlySet<ChannelId>): ReadonlyMap<ChannelId, { readonly configured: boolean }> {
  return new Map([...configured].map((channelId) => [channelId, { configured: true }] as const))
}

interface ChannelRow {
  providerId: string
}

interface Captured {
  status: number
  body: string
}

interface StateCall {
  captured: Captured
  state: StateView
  getActive: ReturnType<typeof vi.fn<() => HarnessActiveProviders>>
}

/** 发一次 `GET /state`，返回解析后的载荷与发现调用计数；`active` 是**唯一**发现来源。 */
async function getState(active: HarnessActiveProviders, configured: ReadonlySet<ChannelId>): Promise<StateCall> {
  const balances = [balance('deepseek')]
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
  const getActive = vi.fn(() => active)
  const deps: CostPanelRoutesDeps = {
    getConfig: () => makeConfig(),
    getActive,
    getBalances: () => balances,
    refreshNow: async () => balances,
    refreshProvider: async () => balances,
    getCredentialState: (channelId: ChannelId) => credentialSourceFor(channelId, configured),
  }
  const route = makeRoutes(deps).routes[0]
  await route?.handler(req, res)
  return { captured, state: JSON.parse(captured.body) as StateView, getActive }
}

function idsOf(rows: readonly ChannelRow[]): string[] {
  return rows.map((row) => row.providerId)
}

function byReason(
  rows: readonly ProviderUnavailableView[],
  reason: ProviderUnavailableView['reason'],
): ProviderUnavailableView[] {
  return rows.filter((row) => row.reason === reason)
}

describe('routes · /state 不可选条目：类型面（2.2 / 2.3）', () => {
  it('不可选原因恰为两档，providerId 是通道标识，StateView.providerUnavailable 为必填数组', () => {
    expectTypeOf<ProviderUnavailableView['reason']>().toEqualTypeOf<'account-credential' | 'no-credentials'>()
    expectTypeOf<ProviderUnavailableView['providerId']>().toEqualTypeOf<ChannelId>()
    expectTypeOf<ProviderUnavailableView['label']>().toEqualTypeOf<string>()
    expectTypeOf<StateView['providerUnavailable']>().toEqualTypeOf<ProviderUnavailableView[]>()
    const empty: StateView['providerUnavailable'] = []
    expect(empty).toHaveLength(0)
  })
})

describe('不可选原因：两档各一条（2.2 / 2.3）', () => {
  it('U1 账号登录通道 → 直接进候选（读数走账号服务，不再落不可选区）', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    expect(idsOf(candidates)).toContain('deepseek-account')
    expect(byReason(unavailable, 'account-credential')).toEqual([])
  })

  it('U2 凭据不可解析的普通通道 → no-credentials（已登记通道取展示名真源）', () => {
    const { unavailable } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    expect(byReason(unavailable, 'no-credentials')).toEqual([
      { providerId: 'command-code', label: CHANNEL_LABELS['command-code'], reason: 'no-credentials' },
    ])
  })

  it('U3 两表逐项等于真源口径（候选两条、不可选两条）', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    expect(idsOf(candidates)).toEqual(['deepseek-account', 'opencode-go-2', 'tokenrouter'])
    expect(unavailable).toEqual(expectedUnavailable(ACTIVE, CONFIGURED))
  })
})

describe('两张表由同一次遍历产出：互斥且互补', () => {
  it('U4 每个发现通道恰好在其中一张表出现一次（并集 = 通道全集）', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    const candidateIds = idsOf(candidates)
    const unavailableIds = idsOf(unavailable)
    expect([...candidateIds, ...unavailableIds].sort()).toEqual(
      ACTIVE.activeChannels.map((channel) => channel.id).sort(),
    )
    expect(new Set([...candidateIds, ...unavailableIds]).size).toBe(ACTIVE.activeChannels.length)
  })

  it('U5 同一通道不会两张表都在', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    const candidateIds = new Set(idsOf(candidates))
    for (const row of unavailable) expect(candidateIds.has(row.providerId)).toBe(false)
  })

  it('U6 空发现 → 两张表都是空数组（不崩、不回填）', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: toActiveProviders([]).activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    expect(candidates).toEqual([])
    expect(unavailable).toEqual([])
  })
})

describe('routes · /state 不可选条目：与发现快照同源（2.2 / 2.3）', () => {
  it('U7 200 + 两表逐项等于真源口径，activeChannels 原样下发', async () => {
    const { captured, state } = await getState(ACTIVE, CONFIGURED)
    expect(captured.status).toBe(200)
    expect(state.providerUnavailable).toEqual(expectedUnavailable(ACTIVE, CONFIGURED))
    expect(idsOf(state.providerCandidates)).toEqual(['deepseek-account', 'opencode-go-2', 'tokenrouter'])
    expect(state.activeChannels).toEqual(ACTIVE.activeChannels)
  })

  it('U8 空发现 → 两表都是空列表、键恒在；每请求发现只取一次', async () => {
    const { captured, state, getActive } = await getState(toActiveProviders([]), new Set())
    expect(captured.status).toBe(200)
    expect(state.providerCandidates).toEqual([])
    expect(state.providerUnavailable).toEqual([])
    expect(getActive).toHaveBeenCalledTimes(1)
  })
})
