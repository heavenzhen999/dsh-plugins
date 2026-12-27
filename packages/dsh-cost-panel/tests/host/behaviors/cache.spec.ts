/**
 * 余额缓存：`<DSH_HOME>/cost-panel/balance-cache.json` 的落盘（0o600、白名单永不含 `apiKey`）与 seed 回填，失败态不得覆盖历史成功值。
 *
 * @module dsh-cost-panel/tests/host/behaviors/cache
 */
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BalanceView, ChannelId, ConfigValues, PanelProviderId } from '../../../src/shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import {
  BALANCE_CACHE_VERSION,
  balanceCachePath,
  loadBalanceCache,
  sanitizeView,
  writeBalanceCache,
} from '../../../src/host/behaviors/balance-cache.ts'
import { REASON_PENDING } from '../../../src/shared/protocol.ts'
import { createScheduler, type FetchBalanceFn } from '../../../src/host/behaviors/balance-scheduler.ts'
import type { HarnessActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'

const CACHE_RELATIVE = join('cost-panel', 'balance-cache.json')

function makeConfig(over: Partial<ConfigValues> = {}): ConfigValues {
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
    ...over,
  }
}

const ACTIVE_CHANNELS: HarnessActiveProviders = {
  activeRoutes: [],
  activeChannels: PANEL_PROVIDERS.map((id) => ({ id, baseUrl: 'https://mock.test', account: false })),
}

/** 成功视图（缓存唯一允许入库的形态）。 */
function okView(providerId: ChannelId, over: Partial<BalanceView> = {}): BalanceView {
  return { providerId, currency: 'USD', status: 'ok', fetchedAt: 1_700_000_000_000, total: 12.5, ...over }
}

async function readCacheText(dir: string): Promise<string> {
  return readFile(join(dir, CACHE_RELATIVE), 'utf8')
}

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'dsh-cost-cache-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('balance-cache · 路径 / 原子写 / 白名单', () => {
  it('写盘落在 <DSH_HOME>/cost-panel/balance-cache.json，文件权限 0o600、目录 0o700', async () => {
    const path = balanceCachePath(dir)
    expect(path).toBe(join(dir, CACHE_RELATIVE))

    expect(writeBalanceCache(path, [okView('openrouter')], 1_700_000_000_123)).toBe(true)

    expect((await stat(join(dir, 'cost-panel'))).mode & 0o777).toBe(0o700)
    expect((await stat(path)).mode & 0o777).toBe(0o600)

    const file = JSON.parse(await readCacheText(dir)) as { version: number; savedAt: number; views: BalanceView[] }
    expect(file.version).toBe(BALANCE_CACHE_VERSION)
    expect(file.savedAt).toBe(1_700_000_000_123)
    expect(file.views).toHaveLength(1)
    expect(file.views[0]).toMatchObject({ providerId: 'openrouter', status: 'ok', total: 12.5 })
  })

  it('白名单化：任何密钥字段（apiKey）在落盘前就被剥离，文件文本不含 "apiKey"', async () => {
    const dirty = { ...okView('deepseek'), apiKey: 'sk-super-secret' } as unknown as BalanceView
    const path = balanceCachePath(dir)
    expect(writeBalanceCache(path, [dirty])).toBe(true)

    const text = await readCacheText(dir)
    expect(text).not.toContain('apiKey')
    expect(text).not.toContain('sk-super-secret')
    expect((JSON.parse(text) as { views: Array<Record<string, unknown>> }).views[0]?.apiKey).toBeUndefined()
  })

  it('白名单只收 status:"ok" 且带可用数值的已知 provider；失败/禁用/未知 provider 一律拒绝', () => {
    expect(sanitizeView(okView('deepseek'))).toMatchObject({ providerId: 'deepseek', status: 'ok', total: 12.5 })
    expect(sanitizeView(okView('deepseek'))).not.toHaveProperty('stale')
    expect(sanitizeView({ ...okView('deepseek'), status: 'error', reason: REASON_PENDING })).toBeNull()
    expect(sanitizeView({ ...okView('deepseek'), status: 'disabled' })).toBeNull()
    expect(sanitizeView({ ...okView('deepseek'), providerId: 'zai' })).toBeNull()
    expect(sanitizeView({ ...okView('deepseek'), currency: null })).toMatchObject({ currency: null, total: 12.5 })
    expect(sanitizeView({ ...okView('deepseek'), currency: undefined })).toBeNull()
    expect(sanitizeView(null)).toBeNull()
    expect(sanitizeView('nope')).toBeNull()
  })

  it('坏 JSON / 版本不符 / 非法结构 → load 返回 null（绝不抛）', async () => {
    const path = balanceCachePath(dir)
    await mkdir(join(dir, 'cost-panel'), { recursive: true })

    for (const body of ['{ not json', '[]', '{"version":99,"views":[]}', '{"version":1,"views":"x"}', 'null']) {
      await writeFile(path, body, 'utf8')
      expect(() => loadBalanceCache(path)).not.toThrow()
      expect(loadBalanceCache(path)).toBeNull()
    }
    await rm(path, { force: true })
    expect(loadBalanceCache(path)).toBeNull()
  })

  it('无成功视图 → 不写盘（失败态不得覆盖历史成功值）', async () => {
    const path = balanceCachePath(dir)
    expect(writeBalanceCache(path, [], 1)).toBe(false)
    expect(writeBalanceCache(path, [{ ...okView('deepseek'), status: 'error' }], 1)).toBe(false)
    await expect(readCacheText(dir)).rejects.toThrow()
  })
})

describe('balance-cache · 重启场景（scheduler 首帧）', () => {
  /** 预置缓存文件（直接经生产写盘函数，保证结构与读取面同源）。 */
  async function seedCacheFile(views: BalanceView[]): Promise<void> {
    await mkdir(join(dir, 'cost-panel'), { recursive: true })
    expect(writeBalanceCache(balanceCachePath(dir), views, 1_700_000_000_000)).toBe(true)
  }

  const fakeFetch = (): FetchBalanceFn => async (binding) =>
    okView(binding.channelId, { fetchedAt: 1_800_000_000_000, total: 99 })

  it('预置缓存 → 首帧返回上次值、fetchedAt 为缓存值，且不依赖任何网络', async () => {
    await seedCacheFile([okView('openrouter')])
    const scheduler = createScheduler({
      getActive: () => ACTIVE_CHANNELS,
      getConfig: () => makeConfig(),
      getDataDir: () => dir,
      fetchBalance: fakeFetch(),
      keyResolver: () => 'k',
    })

    const balances = scheduler.getBalances()
    const openrouter = balances.find((view) => view.providerId === 'openrouter') as BalanceView
    expect(openrouter.status).toBe('ok')
    expect(openrouter.total).toBe(12.5)
    expect(openrouter.fetchedAt).toBe(1_700_000_000_000)
    expect(openrouter).not.toHaveProperty('stale')
    // 未命中缓存的家保持骨架占位（不臆造）
    expect(balances.find((view) => view.providerId === 'deepseek')?.reason).toBe(REASON_PENDING)
    expect(balances.map((view) => view.providerId)).toEqual([...PANEL_PROVIDERS])
    scheduler.stop()
  })

  it('缓存损坏 → 首帧为占位骨架，不抛', async () => {
    await mkdir(join(dir, 'cost-panel'), { recursive: true })
    await writeFile(join(dir, CACHE_RELATIVE), '{ half-written', 'utf8')

    const scheduler = createScheduler({
      getActive: () => ACTIVE_CHANNELS,
      getConfig: () => makeConfig(),
      getDataDir: () => dir,
      fetchBalance: fakeFetch(),
      keyResolver: () => 'k',
    })
    expect(scheduler.getBalances().every((view) => view.status === 'error' && view.reason === REASON_PENDING)).toBe(
      true,
    )
    scheduler.stop()
  })

  it('一轮成功后缓存被覆盖；随后全失败的一轮不覆盖缓存', async () => {
    const scheduler = createScheduler({
      getActive: () => ACTIVE_CHANNELS,
      getConfig: () => makeConfig(),
      getDataDir: () => dir,
      fetchBalance: fakeFetch(),
      keyResolver: () => 'k',
    })

    await scheduler.refreshNow()
    const written = JSON.parse(await readCacheText(dir)) as { views: BalanceView[] }
    expect(written.views.map((view) => view.providerId)).toEqual([...PANEL_PROVIDERS])
    expect(written.views.every((view) => view.total === 99)).toBe(true)

    // 全失败一轮：缓存必须保持上一轮成功值（含 fetchedAt）
    const failing = createScheduler({
      getActive: () => ACTIVE_CHANNELS,
      getConfig: () => makeConfig(),
      getDataDir: () => dir,
      fetchBalance: async (binding) => ({
        providerId: binding.channelId,
        currency: null,
        status: 'error',
        fetchedAt: 0,
      }),
      keyResolver: () => 'k',
    })
    await failing.refreshNow()

    const after = JSON.parse(await readCacheText(dir)) as { views: BalanceView[] }
    expect(after.views).toHaveLength(PANEL_PROVIDERS.length)
    expect(after.views.every((view) => view.total === 99)).toBe(true)
    expect(after.views.every((view) => view.fetchedAt === 1_800_000_000_000)).toBe(true)
    scheduler.stop()
    failing.stop()
  })
})

describe('balance-cache · 允许 currency:null 且必须有可用数值（v0.5.0 放宽）', () => {
  const fetchedAt = 1_700_000_000_000
  const windowView = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    providerId: 'opencode-go',
    status: 'ok',
    currency: null,
    fetchedAt,
    ...over,
  })

  it('currency:null + percentByWindow 非空 → 入库，且只保留窗口维度（不臆造金额键）', () => {
    const view = sanitizeView(windowView({ percentByWindow: { rolling: { percentUsed: 5 } } }))

    expect(view).not.toBeNull()
    expect(view).not.toBeUndefined()
    expect(view?.providerId).toBe('opencode-go')
    expect(view?.currency).toBeNull()
    expect(view).not.toHaveProperty('stale')
    expect(view?.fetchedAt).toBe(fetchedAt)
    expect(view?.percentByWindow).toEqual({ rolling: { percentUsed: 5 } })
    for (const key of ['total', 'used', 'remaining', 'percentUsed', 'resetsAt']) {
      expect(view).not.toHaveProperty(key)
    }
  })

  it('currency:null + 单独 percentUsed → 入库（百分比独立满足判据）', () => {
    expect(sanitizeView(windowView({ percentUsed: 37.5 }))).toMatchObject({ currency: null, percentUsed: 37.5 })
  })

  it('currency:null 且无任何可用数值（含全空 / NaN 窗口）→ null（不存空壳）', () => {
    expect(sanitizeView(windowView())).toBeNull()
    expect(sanitizeView(windowView({ percentByWindow: {} }))).toBeNull()
    expect(sanitizeView(windowView({ percentByWindow: { rolling: { percentUsed: Number.NaN } } }))).toBeNull()
    expect(sanitizeView(windowView({ used: 3 }))).toBeNull()
  })

  it('白名单币种同样受数值判据约束（证明不是仅对 null 通道打的补丁）', () => {
    expect(sanitizeView({ providerId: 'openrouter', currency: 'USD', status: 'ok', fetchedAt })).toBeNull()
  })

  it('回归护栏：放宽 currency 未连带放行失败态 / 未知 provider', () => {
    const windows = { percentByWindow: { rolling: { percentUsed: 5 } } }
    expect(sanitizeView(windowView({ status: 'error', ...windows }))).toBeNull()
    expect(
      sanitizeView(windowView({ providerId: 'zai', total: 1, remaining: 1, percentUsed: 1, ...windows })),
    ).toBeNull()
    expect(sanitizeView(windowView({ currency: 'JPY', total: 1 }))).toBeNull()
  })
})

describe('balance-cache · 上次值优先于首轮失败', () => {
  async function seedCacheFile(views: BalanceView[]): Promise<void> {
    await mkdir(join(dir, 'cost-panel'), { recursive: true })
    expect(writeBalanceCache(balanceCachePath(dir), views, 1_700_000_000_000)).toBe(true)
  }

  it('预置缓存 + 首轮全失败 → 快照保留上次成功值（数值 + fetchedAt 不变），不降级为 fetchedAt:0 占位', async () => {
    await seedCacheFile([okView('openrouter')])
    const scheduler = createScheduler({
      getActive: () => ACTIVE_CHANNELS,
      getConfig: () => makeConfig(),
      getDataDir: () => dir,
      keyResolver: () => 'k',
      fetchBalance: async (binding) => ({
        providerId: binding.channelId,
        currency: null,
        status: 'error',
        fetchedAt: 0,
        reason: 'fetch-failed',
      }),
    })

    const seeded = scheduler.getBalances().find((view) => view.providerId === 'openrouter') as BalanceView
    expect(seeded.status).toBe('ok')
    expect(seeded.total).toBe(12.5)
    expect(seeded.fetchedAt).toBe(1_700_000_000_000)
    expect(seeded).not.toHaveProperty('stale')

    // 首轮全失败后：status 降为本轮失败码，数值与 fetchedAt 保留（不得回落成 fetchedAt:0 占位）。
    await scheduler.refreshNow()
    const after = scheduler.getBalances().find((view) => view.providerId === 'openrouter') as BalanceView
    expect(after.status).toBe('error')
    expect(after.fetchedAt).toBe(1_700_000_000_000)
    expect(after.total).toBe(12.5)
    expect(after).not.toHaveProperty('stale')

    const deepseek = scheduler.getBalances().find((view) => view.providerId === 'deepseek') as BalanceView
    expect(deepseek.status).toBe('error')
    expect(deepseek.fetchedAt).toBe(0)

    const file = JSON.parse(await readCacheText(dir)) as { views: BalanceView[] }
    expect(file.views).toHaveLength(1)
    expect(file.views[0]?.providerId).toBe('openrouter')
    expect(file.views[0]?.fetchedAt).toBe(1_700_000_000_000)

    scheduler.stop()
  })
})
