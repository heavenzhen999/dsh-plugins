/**
 * 「损坏态自动恢复」的 host 侧验收：目录桩增删 provider 即等价于 DSH 侧增删通道，恢复只能由下一轮 tick
 * 重读发现结果触发；判据落在请求计数与逐实例读数上。
 *
 * @module dsh-cost-panel/tests/host/behaviors/scheduler-recovery
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  BalanceView,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { createScheduler, type FetchBalanceFn } from '../../../src/host/behaviors/balance-scheduler.ts'
import { createHarnessProviderProbe, type HarnessProviderProbe } from '../../../src/host/behaviors/harness-providers.ts'
import {
  createLlmCatalogStub,
  createSettingsDescribeStub,
  serviceGetter,
  type LlmCatalogSeam,
} from '../../stubs/host-services.ts'

/** 目录桩的可变外壳：模拟 DSH 侧增删 provider（每次切换换一份新目录桩）。 */
interface MutableDirectory {
  getter(): LlmCatalogSeam
  use(providers: readonly string[]): void
  reads(): number
}

function mutableDirectory(initial: readonly string[]): MutableDirectory {
  let current = createLlmCatalogStub({ providers: initial })
  let reads = 0
  return {
    getter(): LlmCatalogSeam {
      reads += 1
      return current
    },
    use(providers: readonly string[]): void {
      current = createLlmCatalogStub({ providers })
    },
    reads: () => reads,
  }
}

function makeProbe(directory: MutableDirectory): HarnessProviderProbe {
  return createHarnessProviderProbe({
    llm: () => directory.getter(),
    settings: serviceGetter(createSettingsDescribeStub()),
  })
}

function makeInstance(
  id: string,
  sourceProviderId: PanelProviderId,
  over: Partial<ConfigProviderInstance> = {},
): ConfigProviderInstance {
  return {
    id,
    label: id,
    sourceProviderId,
    kind: sourceProviderId,
    thresholds: { rollingMinAvailablePercent: 25, weeklyMinAvailablePercent: 15, monthlyMinAvailablePercent: 12 },
    ...over,
  }
}

function makeConfig(instances: ConfigProviderInstance[], refreshMs = 30_000): ConfigValues {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({})
  return {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    configProviders: instances,
    refreshMs,
    route: { entries: [], limitModeByInstance: {} },
  }
}

function okView(providerId: PanelProviderId, remainingRolling = 80): BalanceView {
  return {
    providerId,
    currency: null,
    status: 'ok',
    fetchedAt: Date.now(),
    percentByWindow: {
      rolling: { percentUsed: 100 - remainingRolling },
      weekly: { percentUsed: 43 },
      monthly: { percentUsed: 67 },
    },
  }
}

function failView(providerId: PanelProviderId): BalanceView {
  return { providerId, currency: null, status: 'unauthorized', fetchedAt: 0, reason: 'unauthorized' }
}

function makeFakeFetch(): {
  fetchBalance: FetchBalanceFn
  count(): number
  setView(fn: (channelId: PanelProviderId) => BalanceView): void
} {
  let calls = 0
  let view = (channelId: PanelProviderId): BalanceView => okView(channelId)
  return {
    fetchBalance: async (binding) => {
      calls += 1
      return view(binding.channelId as PanelProviderId)
    },
    count: () => calls,
    setView(fn) {
      view = fn
    },
  }
}

describe('损坏态自动恢复 · host 侧', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('R1 移出→放回：目录改动后下一轮 tick 自己恢复取数（不调任何手动刷新手势）', async () => {
    const directory = mutableDirectory(['opencode-go'])
    const probe = makeProbe(directory)
    const fake = makeFakeFetch()
    const config = makeConfig([makeInstance('inst-a', 'opencode-go')])
    const scheduler = createScheduler({
      getConfig: () => config,
      getActive: () => probe.refreshActive(),
      fetchBalance: fake.fetchBalance,
      keyResolver: async () => 'sk-instance',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)

    expect(fake.count()).toBe(1)
    const before = scheduler.getInstanceQuotas().get('inst-a')
    expect(before?.status).toBe('ok')
    expect(before?.windows).toHaveLength(3)

    directory.use(['deepseek'])
    await vi.advanceTimersByTimeAsync(30_000)

    // 损坏态：零请求、读数留空（`disabled` + `fetchedAt: 0`，绝不写 0）。
    expect(fake.count()).toBe(1)
    const broken = scheduler.getInstanceQuotas().get('inst-a')
    expect(broken?.status).toBe('disabled')
    expect(broken?.fetchedAt).toBe(0)
    expect(broken?.windows).toBeUndefined()
    expect(broken?.remaining).toBeUndefined()

    directory.use(['opencode-go'])
    await vi.advanceTimersByTimeAsync(30_000)

    expect(fake.count()).toBe(2)
    const after = scheduler.getInstanceQuotas().get('inst-a')
    expect(after?.status).toBe('ok')
    expect(after?.windows).toHaveLength(3)
    // 「读数真的重生」而不是复活损坏前的旧值：取数时刻必须前进。
    expect(after?.fetchedAt ?? 0).toBeGreaterThan(before?.fetchedAt ?? 0)

    // 每轮 tick 都重读一次目录，恢复不依赖任何缓存快照。
    expect(directory.reads()).toBeGreaterThanOrEqual(3)
    scheduler.stop()
  })

  it('R2 退避账：损坏前已连败到退避封顶 1 小时，放回后第一轮立即取数（不等退避）', async () => {
    const clock = { value: 1_700_000_000_000 }
    const directory = mutableDirectory(['opencode-go'])
    const probe = makeProbe(directory)
    const fake = makeFakeFetch()
    fake.setView((providerId) => failView(providerId))
    const config = makeConfig([makeInstance('inst-a', 'opencode-go')])
    const scheduler = createScheduler({
      getConfig: () => config,
      getActive: () => probe.refreshActive(),
      fetchBalance: fake.fetchBalance,
      keyResolver: async () => 'sk-instance',
      now: () => clock.value,
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    for (let round = 0; round < 8; round += 1) {
      clock.value += 3_600_000
      await vi.advanceTimersByTimeAsync(30_000)
    }
    expect(fake.count()).toBe(9)
    expect(scheduler.getInstanceFailStreak().get('inst-a')).toBe(9)
    const clockAtCap = clock.value

    clock.value += 30 * 60_000
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.count()).toBe(9)
    const capped = scheduler.getInstanceQuotas().get('inst-a')
    expect(capped?.status).toBe('error')
    expect(capped?.reason).toBe('backpressure')

    directory.use(['deepseek'])
    clock.value += 30_000
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.count()).toBe(9)
    expect(scheduler.getInstanceQuotas().get('inst-a')?.status).toBe('disabled')

    // ③ 放回 provider：下一轮 tick 必须**立即**取数——退避账在损坏期间已被清掉。
    directory.use(['opencode-go'])
    clock.value += 30_000
    await vi.advanceTimersByTimeAsync(30_000)
    expect(clock.value).toBeLessThan(clockAtCap + 3_600_000)
    expect(fake.count()).toBe(10)
    expect(scheduler.getInstanceFailStreak().get('inst-a')).toBe(1)
    expect(scheduler.getInstanceQuotas().get('inst-a')?.status).toBe('unauthorized')
    scheduler.stop()
  })

  it('R3 恢复全过程零写配置：实例快照逐字不变，实例对象引用不被替换', async () => {
    const directory = mutableDirectory(['opencode-go'])
    const probe = makeProbe(directory)
    const fake = makeFakeFetch()
    const instance = makeInstance('inst-a', 'opencode-go')
    const thresholds = { ...instance.thresholds }
    const config = makeConfig([instance])
    const snapshotBefore = JSON.stringify(config)
    const scheduler = createScheduler({
      getConfig: () => config,
      getActive: () => probe.refreshActive(),
      fetchBalance: fake.fetchBalance,
      keyResolver: async () => 'sk-instance',
    })

    scheduler.start()
    await vi.advanceTimersByTimeAsync(0)
    directory.use(['deepseek'])
    await vi.advanceTimersByTimeAsync(30_000)
    directory.use(['opencode-go'])
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fake.count()).toBe(2)

    expect(JSON.stringify(config)).toBe(snapshotBefore)
    expect(config.configProviders?.[0]?.sourceProviderId).toBe('opencode-go')
    expect(config.configProviders?.[0]?.kind).toBe('opencode-go')
    expect(config.configProviders?.[0]?.thresholds).toEqual(thresholds)
    // 实例对象引用仍是同一个：恢复路径不得以「重建一份实例」的方式改写既有实例。
    expect(config.configProviders?.[0]).toBe(instance)
    scheduler.stop()
  })
})
