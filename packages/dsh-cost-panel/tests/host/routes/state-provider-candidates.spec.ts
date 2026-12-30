/**
 * `/state` 的通道候选与快速添加建议。
 *
 * 判据（勿削弱）：候选 = 发现通道里「非账号类 ∧ 凭据可解析」的那些——两条并列门，没有第三条；候选不引入发现面之外的名字，展示名只影响显示。
 * 建议是同一份快照 / 候选 / 实例列表的派生投影，只含三键，无匹配与已占用省略；旧 host 缺键的归一归客户端（`api.spec`），本文件只管恒下发。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import type {
  BalanceView,
  ChannelId,
  ConfigProviderInstance,
  ConfigProviderKind,
  ConfigValues,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { CHANNEL_LABELS, PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { ProviderCandidate, QuickAddSuggestion } from '../../../src/shared/protocol.ts'
import { PATH_STATE } from '../../../src/shared/protocol.ts'
import type { DiscoveredChannel, HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { toActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import { buildCandidates } from '../../../src/host/routes/state.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import type { CostPanelRoutesDeps, CredentialStateSource } from '../../../src/host/routes/route-face.ts'

/**
 * 四条通道：`deepseek-official`（已登记通道，有凭据）、`opencode-go-2`（**非预置通道**，有凭据）、`deepseek-account`（账号类）等。
 * 发现结果直接由宿主目录（通道存在性）与脱敏设置（端点）构造：不再解析任何配置文件。
 */
const ACTIVE: HarnessActiveProviders = toActiveProviders(
  ['deepseek-official', 'opencode-go-2', 'deepseek-account', 'command-code'],
  [],
  new Map([
    ['opencode-go-2', 'https://opencode.example/v1'],
    ['command-code', 'https://command.example/v1'],
  ]),
)

const CONFIGURED: ReadonlySet<ChannelId> = new Set(['deepseek-official', 'opencode-go-2', 'deepseek-account'])

/** 真源口径下的候选表：发现通道中「非账号类 ∧ 凭据可解析」按发现顺序排列，展示名取 `CHANNEL_LABELS[id] ?? id`（与 `shared/types/index.ts` 的展示真源一致）。 */
function expectedCandidates(active: HarnessActiveProviders, configured: ReadonlySet<ChannelId>): ProviderCandidate[] {
  return active.activeChannels
    .filter((channel) => channel.account || configured.has(channel.id))
    .map((channel) => ({ providerId: channel.id, label: CHANNEL_LABELS[channel.id] ?? channel.id }))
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
async function getState(
  active: HarnessActiveProviders,
  configured: ReadonlySet<ChannelId>,
  instances: ConfigProviderInstance[] = [],
): Promise<StateCall> {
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
    getConfig: () => ({ ...makeConfig(), configProviders: instances }),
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

describe('routes · /state provider 候选：类型面（2.1）', () => {
  it('T1 ProviderCandidate.providerId 是 ChannelId，StateView.providerCandidates 为必填数组', () => {
    expectTypeOf<ProviderCandidate['providerId']>().toEqualTypeOf<ChannelId>()
    expectTypeOf<ProviderCandidate['label']>().toEqualTypeOf<string>()
    expectTypeOf<StateView['providerCandidates']>().toEqualTypeOf<ProviderCandidate[]>()
    const empty: StateView['providerCandidates'] = []
    expect(empty).toHaveLength(0)
  })

  it('T2 响应侧通道快照与发现面 DiscoveredChannel 结构对等', () => {
    expectTypeOf<DiscoveredChannel>().toMatchTypeOf<StateView['activeChannels'][number]>()
    expectTypeOf<StateView['activeChannels'][number]>().toMatchTypeOf<DiscoveredChannel>()
  })
})

describe('候选判据：非账号类 ∧ 凭据可解析（2.1 / 2.4）', () => {
  it('P1 非预置通道 opencode-go-2 有凭据 → 进候选（面板没有它的读数方案不是排除条件）', () => {
    const { candidates } = buildCandidates({ channels: ACTIVE.activeChannels, credentials: credentialsFor(CONFIGURED) })
    expect(idsOf(candidates)).toEqual(['deepseek-account', 'deepseek-official', 'opencode-go-2'])
    expect(PANEL_PROVIDERS).not.toContain('opencode-go-2')
    expect(candidates).toEqual(expectedCandidates(ACTIVE, CONFIGURED))
  })

  it('P2 已登记通道取 CHANNEL_LABELS，自建通道回落通道原名', () => {
    const channels: DiscoveredChannel[] = [
      { id: 'deepseek-official', baseUrl: null, account: false },
      { id: 'my-gateway', baseUrl: null, account: false },
    ]
    const credentials = credentialsFor(new Set(['deepseek-official', 'my-gateway']))
    const { candidates } = buildCandidates({ channels, credentials })
    expect(candidates).toEqual([
      { providerId: 'deepseek-official', label: CHANNEL_LABELS['deepseek-official'] },
      { providerId: 'my-gateway', label: 'my-gateway' },
    ])
    expect(candidates[1]?.providerId).toBe('my-gateway')
  })

  it('P3 凭据面缺席的通道不进候选（凭据门，不是第三条判据）', () => {
    const { candidates } = buildCandidates({
      channels: ACTIVE.activeChannels,
      credentials: credentialsFor(new Set(['deepseek-official'])),
    })
    expect(idsOf(candidates)).toEqual(['deepseek-account', 'deepseek-official'])
  })

  it('P4 空发现 → 两表都是空数组（不崩、不回填）', () => {
    const { candidates, unavailable } = buildCandidates({
      channels: toActiveProviders([]).activeChannels,
      credentials: credentialsFor(CONFIGURED),
    })
    expect(candidates).toEqual([])
    expect(unavailable).toEqual([])
  })
})

describe('routes · /state provider 候选：与发现快照同源（2.1 / 2.4）', () => {
  it('S1 200 + 候选逐项等于真源口径（含非预置通道 opencode-go-2）', async () => {
    const { captured, state } = await getState(ACTIVE, CONFIGURED)
    expect(captured.status).toBe(200)
    expect(state.providerCandidates).toEqual(expectedCandidates(ACTIVE, CONFIGURED))
    expect(idsOf(state.providerCandidates)).toContain('opencode-go-2')
    const discovered = new Set(ACTIVE.activeChannels.map((channel) => channel.id))
    for (const candidate of state.providerCandidates) expect(discovered.has(candidate.providerId)).toBe(true)
  })

  it('S2 activeChannels 原样下发（诊断与损坏态同源快照）', async () => {
    const { state } = await getState(ACTIVE, CONFIGURED)
    expect(state.activeChannels).toEqual(ACTIVE.activeChannels)
  })

  it('S3 候选为空时接口返回空列表，键恒在', async () => {
    const empty = toActiveProviders([])
    const { captured, state } = await getState(empty, new Set())
    expect(captured.status).toBe(200)
    expect(state.providerCandidates).toEqual([])
    expect(Array.isArray(state.providerCandidates)).toBe(true)
    expect(state.activeChannels).toEqual([])
  })

  it('S4 一次组装只取一次发现结果（相邻两次组装各取一次 → 无缓存）', async () => {
    const first = await getState(ACTIVE, CONFIGURED)
    expect(first.getActive).toHaveBeenCalledTimes(1)
    const second = await getState(ACTIVE, CONFIGURED)
    expect(second.getActive).toHaveBeenCalledTimes(1)
  })
})

/** 通道集合 → 凭据面（只给 `configured` 结论，与 host 侧读取面同形）。 */
function credentialsFor(configured: ReadonlySet<ChannelId>): ReadonlyMap<ChannelId, { readonly configured: boolean }> {
  return new Map([...configured].map((channelId) => [channelId, { configured: true }] as const))
}

describe('routes · /state 快速添加建议：类型面（2.1 / 2.7）', () => {
  it('Q0 建议类型面：`providerId` 是 ChannelId、`kind` 是读数方案、响应侧为可选数组', () => {
    expectTypeOf<QuickAddSuggestion['providerId']>().toEqualTypeOf<ChannelId>()
    expectTypeOf<QuickAddSuggestion['kind']>().toEqualTypeOf<ConfigProviderKind>()
    expectTypeOf<NonNullable<StateView['quickAddSuggestions']>>().toEqualTypeOf<QuickAddSuggestion[]>()
  })
})

describe('routes · /state 快速添加建议：与同一快照一致（2.1 / 2.7）', () => {
  it('Q1 官方通道按身份命中：建议 = 候选里的官方通道，顺序沿用候选表', async () => {
    const { captured, state } = await getState(ACTIVE, CONFIGURED)
    expect(captured.status).toBe(200)
    expect(state.quickAddSuggestions).toEqual([
      { providerId: 'deepseek-account', label: CHANNEL_LABELS['deepseek-account'], kind: 'deepseek' },
      { providerId: 'deepseek-official', label: CHANNEL_LABELS['deepseek-official'], kind: 'deepseek' },
    ])
    // 同一份快照：建议的通道必在候选表与发现面内，展示名取候选表那份值（不另算一遍）。
    const candidateIds = idsOf(state.providerCandidates)
    const discoveredIds = state.activeChannels.map((channel) => channel.id)
    for (const suggestion of state.quickAddSuggestions ?? []) {
      expect(candidateIds).toContain(suggestion.providerId)
      expect(discoveredIds).toContain(suggestion.providerId)
      expect(state.providerCandidates.find((row) => row.providerId === suggestion.providerId)?.label).toBe(
        suggestion.label,
      )
    }
  })

  it('Q2 建议只含三个白名单字段：不带凭据、不带地址', async () => {
    const { state } = await getState(ACTIVE, CONFIGURED)
    const suggestions = state.quickAddSuggestions
    expect(suggestions).toBeDefined()
    for (const suggestion of suggestions ?? []) {
      // 三键闭集：凭据与地址没有可承载的字段；展示名也不得是地址。
      expect(Object.keys(suggestion).sort()).toEqual(['kind', 'label', 'providerId'])
      expect(suggestion.label).not.toContain('://')
    }
  })

  it('Q3 自定义通道精确命中官方端点 → kind 取命中规则', async () => {
    const custom = toActiveProviders(['my-gateway'], [], new Map([['my-gateway', 'https://api.deepseek.com/']]))
    const { captured, state } = await getState(custom, new Set(['my-gateway']))
    expect(captured.status).toBe(200)
    expect(state.quickAddSuggestions).toEqual([{ providerId: 'my-gateway', label: 'my-gateway', kind: 'deepseek' }])
  })

  it('Q4 该通道已有实例 → 建议省略；候选表照旧（占用不是候选判据）', async () => {
    const occupied: ConfigProviderInstance = {
      id: 'inst-official',
      label: '',
      sourceProviderId: 'deepseek-official',
      kind: 'deepseek',
      thresholds: { ...DEFAULT_QUOTA_CONFIG },
    }
    const { state } = await getState(ACTIVE, CONFIGURED, [occupied])
    expect(idsOf(state.quickAddSuggestions ?? [])).toEqual(['deepseek-account'])
    expect(idsOf(state.providerCandidates)).toContain('deepseek-official')
  })
})

describe('routes · /state 快速添加建议：省略与兼容（2.1 / 2.7 / 5.1）', () => {
  it('Q5 无匹配与非法输入省略：非官方端点、不可解析地址、凭据不可用的通道都不进建议', async () => {
    const gateway = toActiveProviders(['gateway'], [], new Map([['gateway', 'https://gateway.example/v1']]))
    expect((await getState(gateway, new Set(['gateway']))).state.quickAddSuggestions).toEqual([])

    const invalid = toActiveProviders(['bad-endpoint'], [], new Map([['bad-endpoint', 'not-a-url']]))
    expect((await getState(invalid, new Set(['bad-endpoint']))).state.quickAddSuggestions).toEqual([])

    // 建议恒为候选的子集：凭据不可用 → 不进候选 → 也不进建议。
    const noCredentials = await getState(ACTIVE, new Set(['deepseek-account']))
    expect(idsOf(noCredentials.state.quickAddSuggestions ?? [])).toEqual(['deepseek-account'])
  })

  it('Q6 空发现 → 建议为 `[]` 且键恒在（旧 host 缺键的兼容由客户端归一承担）', async () => {
    const { captured, state } = await getState(toActiveProviders([]), new Set())
    expect(captured.status).toBe(200)
    expect(state.quickAddSuggestions).toEqual([])
    expect(Object.hasOwn(state, 'quickAddSuggestions')).toBe(true)
  })

  it('Q7 一次组装只取一次发现：建议与候选读同一份快照', async () => {
    const { getActive, state } = await getState(ACTIVE, CONFIGURED)
    expect(getActive).toHaveBeenCalledTimes(1)
    expect(idsOf(state.quickAddSuggestions ?? [])).toEqual(
      idsOf(state.providerCandidates).filter(
        (providerId) => providerId === 'deepseek-account' || providerId === 'deepseek-official',
      ),
    )
  })
})
