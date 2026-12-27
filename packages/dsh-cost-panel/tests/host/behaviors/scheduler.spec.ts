/**
 * 余额轮询调度的验收面：interval 生效、五家一律抓取、失败保留上次成功值、连续失败背压、tick 串行化与 key 回退链。
 *
 * @module dsh-cost-panel/tests/host/behaviors/scheduler
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BalanceView, ChannelId, ConfigValues, PanelProviderId } from '../../../src/shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import {
  createKeyResolver,
  createScheduler,
  type FetchBalanceFn,
} from '../../../src/host/behaviors/balance-scheduler.ts'
import { fetchBalance as fetchBalanceFromRegistry, type ChannelBinding } from '../../../src/host/behaviors/registry.ts'
import type { HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'
import type { CredentialResolution } from '../../../src/host/behaviors/credentials.ts'

function makeConfig(
  over: {
    refreshMs?: number
    apiKey?: Partial<Record<PanelProviderId, string>>
    baseUrl?: Partial<Record<PanelProviderId, string>>
    dimension?: ConfigValues['providers'][PanelProviderId]['progress']
  } = {},
): ConfigValues {
  const row = (provider: PanelProviderId): ConfigValues['providers'][PanelProviderId] => ({
    ...(over.apiKey?.[provider] !== undefined ? { apiKey: over.apiKey[provider] as string } : {}),
    ...(over.baseUrl?.[provider] !== undefined ? { baseUrl: over.baseUrl[provider] as string } : {}),
    ...(provider === 'opencode-go' && over.dimension !== undefined ? { progress: over.dimension } : {}),
  })
  return {
    providers: {
      deepseek: row('deepseek'),
      'opencode-go': row('opencode-go'),
      openrouter: row('openrouter'),
      'command-code': row('command-code'),
      'open-design': row('open-design'),
    },
    refreshMs: over.refreshMs ?? 30_000,
    configProviders: [],
    route: { entries: [], limitModeByInstance: {} },
  }
}

const MOCK_BASE = 'https://mock.test'

const ACTIVE: HarnessActiveProviders = {
  activeRoutes: [],
  activeChannels: PANEL_PROVIDERS.map((id) => ({ id, baseUrl: MOCK_BASE, account: false })),
}

const okView = (providerId: ChannelId, total = 1): BalanceView => ({
  providerId,
  currency: 'USD',
  status: 'ok',
  fetchedAt: Date.now(),
  total,
})

const failView = (providerId: ChannelId): BalanceView => ({
  providerId,
  currency: null,
  status: 'error',
  fetchedAt: 0,
})

function makeFakeFetch(): {
  fetchBalance: FetchBalanceFn
  calls: ChannelId[]
  bindings: ChannelBinding[]
  setBehaviour(provider: ChannelId, fn: () => Promise<BalanceView>): void
} {
  const calls: ChannelId[] = []
  const bindings: ChannelBinding[] = []
  const behaviour = new Map<ChannelId, () => Promise<BalanceView>>()
  const fetchBalance: FetchBalanceFn = async (binding) => {
    calls.push(binding.channelId)
    bindings.push(binding)
    const custom = behaviour.get(binding.channelId)
    return custom ? custom() : okView(binding.channelId)
  }
  return {
    fetchBalance,
    calls,
    bindings,
    setBehaviour(provider, fn) {
      behaviour.set(provider, fn)
    },
  }
}

const view = (balances: readonly BalanceView[], provider: ChannelId): BalanceView =>
  balances.find((entry) => entry.providerId === provider) as BalanceView

describe('balance-scheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('start：立即跑一轮，五家一律发请求，出口恒为五家固定顺序', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)

    expect(fake.calls).toEqual([...PANEL_PROVIDERS])
    expect(scheduler.getBalances().map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    scheduler.stop()
  })

  it('interval 按 config.refreshMs 触发', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000 }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(fake.calls.length).toBe(PANEL_PROVIDERS.length)

    await vi.advanceTimersByTimeAsync(29_999)
    expect(fake.calls.length).toBe(PANEL_PROVIDERS.length)
    await vi.advanceTimersByTimeAsync(1)
    expect(fake.calls.length).toBe(2 * PANEL_PROVIDERS.length)
    scheduler.stop()
  })

  it('单家失败：其余家照常 ok，该家保留上次值并换成本轮失败状态', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const balances = await scheduler.refreshNow()

    const deepseek = view(balances, 'deepseek')
    expect(deepseek.status).toBe('error')
    expect(deepseek.total).toBe(1) // 上次成功值回填
    expect(deepseek.fetchedAt).toBeGreaterThan(0)
    expect(view(balances, 'openrouter').status).toBe('ok')
    scheduler.stop()
  })

  it('从未成功过的家失败 → 失败占位（fetchedAt 0）', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    const balances = await scheduler.refreshNow()
    const deepseek = view(balances, 'deepseek')
    expect(deepseek.status).toBe('error')
    expect(deepseek.fetchedAt).toBe(0)
    expect(deepseek.total).toBeUndefined()
    scheduler.stop()
  })

  it('连续失败 ≥3 → 退避窗口内跳过该家（背压；不是永久跳过）', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000 }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0) // tick 1 → 失败 1
    await vi.advanceTimersByTimeAsync(30_000) // tick 2 → 失败 2
    await vi.advanceTimersByTimeAsync(30_000) // tick 3 → 失败 3
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(3)

    await vi.advanceTimersByTimeAsync(30_000) // tick 4 → 退避窗口内跳过
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(3)
    expect(scheduler.getFailStreak().get('deepseek')).toBe(3)

    const balances = scheduler.getBalances()
    expect(view(balances, 'deepseek').status).toBe('error')
    expect(view(balances, 'deepseek').fetchedAt).toBe(0)
    expect(view(balances, 'openrouter').status).toBe('ok')

    await vi.advanceTimersByTimeAsync(30_000) // tick 5 → 到期重试 → 失败 4
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(4)
    expect(scheduler.getFailStreak().get('deepseek')).toBe(4)
    scheduler.stop()
  })

  it('背压可恢复：贴上新 key（配置行变化）后下一 tick 立即重试', async () => {
    let apiKey = 'old-key'
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => (apiKey === 'old-key' ? failView('deepseek') : okView('deepseek', 9)))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000, apiKey: { deepseek: apiKey } }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(30_000)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(scheduler.getFailStreak().get('deepseek')).toBe(3)
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(3)

    apiKey = 'new-key' // 用户贴上新 key → 配置签名变化
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(4)
    expect(view(scheduler.getBalances(), 'deepseek').status).toBe('ok')
    expect(view(scheduler.getBalances(), 'deepseek').total).toBe(9)
    scheduler.stop()
  })

  it('背压可恢复：refreshNow（用户显式动作）清零背压并立即重试', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000 }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0) // tick 1
    await vi.advanceTimersByTimeAsync(30_000) // tick 2
    await vi.advanceTimersByTimeAsync(30_000) // tick 3 → streak 3，退避到点 = 120s
    expect(scheduler.getFailStreak().get('deepseek')).toBe(3)
    const before = fake.calls.filter((id) => id === 'deepseek').length

    await vi.advanceTimersByTimeAsync(30_000) // 退避窗口内 → 普通 tick 会跳过
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(before)

    // 用户显式动作：必须清零背压并立即重试（时钟仍在退避窗口内）
    fake.setBehaviour('deepseek', async () => okView('deepseek', 5))
    const balances = await scheduler.refreshNow()
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(before + 1)
    expect(scheduler.getFailStreak().get('deepseek')).toBe(0)
    expect(view(balances, 'deepseek').total).toBe(5)
    scheduler.stop()
  })

  it('v0.7.0：getBalances 不再按 refreshMs 重算「已过期」——新鲜度只由 fetchedAt 自证', async () => {
    let clock = 1_000_000
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000 }),
      fetchBalance: async (binding) => ({ ...okView(binding.channelId, 7), fetchedAt: clock }),
      now: () => clock,
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    const first = view(scheduler.getBalances(), 'deepseek')
    expect(first.fetchedAt).toBe(clock)

    clock += 30_001
    const later = view(scheduler.getBalances(), 'deepseek')
    expect(later).toEqual(first)
    expect(later.fetchedAt).toBe(1_000_000)
    scheduler.stop()
  })

  it('运行期改 refreshMs：下一 tick 重排 interval', async () => {
    let refreshMs = 30_000
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(fake.calls.length).toBe(PANEL_PROVIDERS.length)

    refreshMs = 60_000
    await vi.advanceTimersByTimeAsync(30_000) // tick2（旧节奏）+ 检测到变更 → 重排为 60s
    expect(fake.calls.length).toBe(2 * PANEL_PROVIDERS.length)
    await vi.advanceTimersByTimeAsync(30_000) // 新节奏未到 → 不 tick
    expect(fake.calls.length).toBe(2 * PANEL_PROVIDERS.length)
    await vi.advanceTimersByTimeAsync(30_000) // 距重排 60s → tick3
    expect(fake.calls.length).toBe(3 * PANEL_PROVIDERS.length)
    scheduler.stop()
  })

  it('成功一轮后 failStreak 清零', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    expect(scheduler.getFailStreak().get('deepseek')).toBe(1)
    fake.setBehaviour('deepseek', async () => okView('deepseek', 42))
    const balances = await scheduler.refreshNow()
    expect(scheduler.getFailStreak().get('deepseek')).toBe(0)
    expect(view(balances, 'deepseek').total).toBe(42)
    scheduler.stop()
  })

  it('stop 清理 interval：时间推进不再发请求', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    const before = fake.calls.length

    scheduler.stop()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(fake.calls.length).toBe(before)
  })

  it('stop 幂等 / 未 start 时 stop 安全', () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    expect(() => {
      scheduler.stop()
      scheduler.stop()
    }).not.toThrow()
  })

  it('refreshNow 立即执行且 tick 串行化（并发调用只拉一轮）', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    const [first, second] = await Promise.all([scheduler.refreshNow(), scheduler.refreshNow()])
    expect(fake.calls.length).toBe(PANEL_PROVIDERS.length)
    expect(first.map((entry) => entry.providerId)).toEqual(second.map((entry) => entry.providerId))
    scheduler.stop()
  })

  it('端点取通道的发现结果：面板配置行的 baseUrl 不参与（需求 1.4）', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ baseUrl: { deepseek: 'https://legacy-row.test' } }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    await scheduler.refreshNow()
    const deepseek = fake.bindings.find((binding) => binding.channelId === 'deepseek') as ChannelBinding
    // 端点 = 通道（发现结果）；面板旧行里的 baseUrl 既不覆盖也不回落。
    expect(deepseek.baseUrl).toBe(MOCK_BASE)
    expect(deepseek.scheme).toBe('deepseek')
    scheduler.stop()
  })

  it('进度维度透传：第三参携带 providers["opencode-go"].progress.dimension（缺省 rolling）', async () => {
    const seen: Array<{ providerId: ChannelId; dimension: string | undefined }> = []
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ dimension: { dimension: 'monthly' } }),
      fetchBalance: async (binding, _keyResolver, options) => {
        seen.push({ providerId: binding.channelId, dimension: options?.dimension })
        return okView(binding.channelId)
      },
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    expect(seen.find((entry) => entry.providerId === 'opencode-go')?.dimension).toBe('monthly')
    expect(seen.find((entry) => entry.providerId === 'deepseek')?.dimension).toBe('rolling')
    scheduler.stop()
  })

  it('进度维度变化（config 行签名变化）→ 清零背压并立即重取', async () => {
    let dimension: ConfigValues['providers'][PanelProviderId]['progress'] = { dimension: 'rolling' }
    const fake = makeFakeFetch()
    fake.setBehaviour('opencode-go', async () => failView('opencode-go'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000, dimension }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0) // tick 1 → 失败 1
    await vi.advanceTimersByTimeAsync(30_000) // tick 2 → 失败 2
    await vi.advanceTimersByTimeAsync(30_000) // tick 3 → 失败 3（进入退避）
    const before = fake.calls.filter((id) => id === 'opencode-go').length
    expect(scheduler.getFailStreak().get('opencode-go')).toBe(3)

    await vi.advanceTimersByTimeAsync(30_000) // 退避窗口内 → 跳过
    expect(fake.calls.filter((id) => id === 'opencode-go').length).toBe(before)

    dimension = { dimension: 'weekly' } // 用户改主进度维度 → 签名变化
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.calls.filter((id) => id === 'opencode-go').length).toBe(before + 1)
    expect(scheduler.getFailStreak().get('opencode-go')).toBe(1) // 清零后本次失败
    scheduler.stop()
  })

  it('v0.7.0：无凭据（keyResolver 返回空）→ 五家零网络请求，占位恒为 no-credentials', async () => {
    // 「全部 disabled → 零请求」用例随通道开关删除；此处保留其**仍成立**的那部分
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      keyResolver: () => undefined,
      // 固定 AMR 档案：无档案时 open-design 会先判「无端点」，不进入无凭据分支。
      fetchBalance: (binding, keyResolver, options) =>
        fetchBalanceFromRegistry(binding, keyResolver, {
          ...options,
          amrProfile: () => ({ apiUrl: 'https://amr.test', controlKey: 'test' }),
        }),
    })
    const balances = await scheduler.refreshNow()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(balances.map((entry) => entry.status)).toEqual(PANEL_PROVIDERS.map(() => 'no-credentials'))
    scheduler.stop()
    vi.unstubAllGlobals()
  })

  it('getBalances 未跑过时返回占位骨架（不发请求）', () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    const balances = scheduler.getBalances()
    expect(fake.calls).toEqual([])
    expect(view(balances, 'deepseek').status).toBe('error')
    expect(view(balances, 'deepseek').reason).toBe('pending-first-refresh')
    expect(view(balances, 'openrouter').reason).toBe('pending-first-refresh')
  })
})

describe('balance-scheduler · 服务就绪一次性回调', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  function makeResolver(readyRef: { now: boolean }) {
    return {
      async resolve() {
        return { state: 'configured' as const, ref: null, source: 'explicit-key' as const }
      },
      async withSecret<T>(
        _providerId: PanelProviderId,
        consume: (resolution: CredentialResolution) => T | Promise<T>,
      ): Promise<T> {
        return await consume({ ref: null, value: 'k', source: 'explicit-key', configured: true })
      },
      probeReadiness: (): boolean => readyRef.now,
    }
  }

  it('服务未就绪 → 不触发；首次就绪后恰好触发一次（幂等）', async () => {
    const readyRef = { now: false }
    const fired: number[] = []
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
      credentialResolver: makeResolver(readyRef),
      onCredentialsReady: () => {
        fired.push(1)
      },
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(fired).toHaveLength(0) // 首轮：服务未就绪

    readyRef.now = true
    await scheduler.refreshNow()
    expect(fired).toHaveLength(1)

    await scheduler.refreshNow()
    await scheduler.refreshNow()
    expect(fired).toHaveLength(1) // 只在首次触发
    scheduler.stop()
  })

  it('start 前不触发（未 start 的 refreshNow 不属于启动刷新窗口）', async () => {
    const fired: number[] = []
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
      credentialResolver: makeResolver({ now: true }),
      onCredentialsReady: () => {
        fired.push(1)
      },
    })

    scheduler.getBalances()
    await scheduler.refreshNow() // 未 start：不属于启动刷新窗口
    expect(fired).toHaveLength(0)
    scheduler.stop()
  })

  it('无 credentialResolver / 未注入回调 → 零副作用（老装配不回归）', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })
    await expect(scheduler.refreshNow()).resolves.toHaveLength(PANEL_PROVIDERS.length)
    scheduler.stop()
  })

  it('stop（dispose）后不再触发就绪回调', async () => {
    const readyRef = { now: true }
    const fired: number[] = []
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
      credentialResolver: makeResolver(readyRef),
      onCredentialsReady: () => {
        fired.push(1)
      },
    })

    scheduler.stop()
    await scheduler.refreshNow()
    expect(fired).toHaveLength(0)
  })
})

describe('balance-scheduler · createKeyResolver（面板旧行回落）', () => {
  const binding = (channelId: string): ChannelBinding => ({ channelId, scheme: 'deepseek', baseUrl: MOCK_BASE })

  it('按通道 id 读面板旧行的 apiKey', () => {
    const resolver = createKeyResolver(() => makeConfig({ apiKey: { deepseek: 'from-config' } }))
    expect(resolver(binding('deepseek'))).toBe('from-config')
  })

  it('行缺省 / apiKey 空白 / 通道没有面板行 → undefined', () => {
    expect(createKeyResolver(() => makeConfig())(binding('deepseek'))).toBeUndefined()
    expect(createKeyResolver(() => makeConfig({ apiKey: { deepseek: '   ' } }))(binding('deepseek'))).toBeUndefined()
    expect(createKeyResolver(() => makeConfig())(binding('zai'))).toBeUndefined()
  })

  it('getConfig 抛错 → 不外抛，视为无凭据', () => {
    const resolver = createKeyResolver(() => {
      throw new Error('boom')
    })
    expect(() => resolver(binding('deepseek'))).not.toThrow()
    expect(resolver(binding('deepseek'))).toBeUndefined()
  })

  it('方案不参与解析：同一通道换方案读出同一把 key（凭据只认通道）', () => {
    const resolver = createKeyResolver(() => makeConfig({ apiKey: { deepseek: 'from-config' } }))
    expect(resolver({ channelId: 'deepseek', scheme: 'openrouter', baseUrl: MOCK_BASE })).toBe('from-config')
  })
})

describe('balance-scheduler · refreshProvider（卡片刷新按钮的单家刷新）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('只拉该家、其余家快照保持在场（顺序仍为 PANEL_PROVIDERS）', async () => {
    const fake = makeFakeFetch()
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig(),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    expect(fake.calls).toEqual([...PANEL_PROVIDERS])
    fake.calls.length = 0
    fake.setBehaviour('deepseek', async () => okView('deepseek', 99))

    const balances = await scheduler.refreshProvider('deepseek')

    expect(fake.calls).toEqual(['deepseek'])
    expect(view(balances, 'deepseek').total).toBe(99)
    expect(view(balances, 'opencode-go').status).toBe('ok')
    expect(balances.map((entry) => entry.providerId)).toEqual([...PANEL_PROVIDERS])
    scheduler.stop()
  })

  it('清该家退避：背压窗口内用户手动刷新仍发请求', async () => {
    const fake = makeFakeFetch()
    fake.setBehaviour('deepseek', async () => failView('deepseek'))
    const scheduler = createScheduler({
      getActive: () => ACTIVE,
      getConfig: () => makeConfig({ refreshMs: 30_000 }),
      fetchBalance: fake.fetchBalance,
      keyResolver: () => 'k',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(30_000)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(3)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(3)

    fake.calls.length = 0
    fake.setBehaviour('deepseek', async () => okView('deepseek', 7))
    await scheduler.refreshProvider('deepseek')

    expect(fake.calls.filter((id) => id === 'deepseek').length).toBe(1)
    expect(view(scheduler.getBalances(), 'deepseek').total).toBe(7)
    scheduler.stop()
  })
})
