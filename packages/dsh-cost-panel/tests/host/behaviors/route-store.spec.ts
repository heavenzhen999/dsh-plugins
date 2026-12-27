/**
 * 结论内存态（`host/behaviors/route-store.ts`）的契约：单例覆盖写不落盘、对外投影的字段集合恰等于 `RouteVerdict` 四字段、既有定时与手动刷新各触发一次重算。
 *
 * @module dsh-cost-panel/tests/host/behaviors/route-store
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  type BalanceView,
  type ChannelId,
  type ConfigValues,
  type PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { MIN_REFRESH_MS } from '../../../src/shared/constants.ts'
import type { RouteEntryVerdict, RouteVerdict } from '../../../src/shared/route.ts'
import { createScheduler, type FetchBalanceFn } from '../../../src/host/behaviors/balance-scheduler.ts'
import {
  ROUTE_VERDICT_FIELDS,
  createRouteStore,
  projectRouteVerdict,
  type RouteStore,
} from '../../../src/host/behaviors/route-store.ts'

const T0 = 1_700_000_000_000

function verdict(over: Partial<RouteVerdict> = {}): RouteVerdict {
  return {
    tier: 'offPeak',
    entriesEmpty: false,
    recommended: {
      entryId: 'e1',
      instanceLabel: 'OpenCode Go · 个人',
      model: 'gpt-5',
      reasoningEffort: 'high',
    },
    skipped: [{ entryId: 'e2', skipReason: 'threshold-reached' }],
    ...over,
  }
}

/** 现算一份结论的替身：调用次数即「重算发生几次」的唯一判据。 */
function countingCompute(over: Partial<RouteVerdict> = {}) {
  const compute = vi.fn(() => verdict(over))
  return compute
}

function readCurrent(store: RouteStore): RouteVerdict {
  const current = store.current()
  if (current === undefined) throw new Error('route-store 无结论：应先 recompute()/update()')
  return current
}

function storeWith(over: Partial<RouteVerdict> = {}) {
  const compute = countingCompute(over)
  const store = createRouteStore({ compute })
  return { compute, store }
}

describe('route-store：内存态读写', () => {
  it('首次重算之前「没有结论」——重启后由 recompute 补齐，不读任何盘上残留', () => {
    const { compute, store } = storeWith()
    expect(store.current()).toBeUndefined()
    expect(compute).not.toHaveBeenCalled()
  })

  it('update 是覆盖写不是合并：第二次写入整体替换（旧的 recommended 不残留）', () => {
    const { store } = storeWith()
    store.update(verdict())
    store.update({ tier: 'peak', entriesEmpty: false, skipped: [{ entryId: 'e2', skipReason: 'out-of-window' }] })
    expect(store.current()).toEqual({
      tier: 'peak',
      entriesEmpty: false,
      skipped: [{ entryId: 'e2', skipReason: 'out-of-window' }],
    })
    expect(store.current()?.recommended).toBeUndefined()
  })

  it('recompute 现算一次即覆盖写，返回值与随后直读的是同一份结论', () => {
    const { compute, store } = storeWith()
    const written = store.recompute()
    expect(compute).toHaveBeenCalledTimes(1)
    expect(written).toEqual(store.current())
    store.recompute()
    expect(compute).toHaveBeenCalledTimes(2)
  })

  it('同一实例被两个消费方读到时是同一份结论（工具面与端点面口径一致）', () => {
    const { store } = storeWith()
    store.recompute()
    const toolFace = () => readCurrent(store)
    const endpointFace = () => readCurrent(store)
    expect(toolFace()).toEqual(endpointFace())
  })

  it('直读返回的是副本：消费方改动不会写坏单例里的结论', () => {
    const { store } = storeWith()
    store.recompute()
    const read = readCurrent(store)
    read.tier = 'peak'
    read.skipped.push({ entryId: 'e9', skipReason: 'unavailable' })
    expect(store.current()).toEqual(verdict())
  })
})

describe('route-store：投影白名单', () => {
  it('白名单常量就是结论四字段（tier / entriesEmpty / recommended / skipped）', () => {
    expect([...ROUTE_VERDICT_FIELDS].sort()).toEqual(['entriesEmpty', 'recommended', 'skipped', 'tier'])
  })

  it('有推荐时投影的字段集合恰等于四字段——多一个即失败', () => {
    const projected = projectRouteVerdict(verdict())
    expect(Object.keys(projected).sort()).toEqual([...ROUTE_VERDICT_FIELDS].sort())
  })

  it('无推荐时 recommended 整个键缺席（不是一个值为 undefined 的键）', () => {
    const projected = projectRouteVerdict({ tier: 'peak', entriesEmpty: true, skipped: [] })
    expect(Object.keys(projected).sort()).toEqual(['entriesEmpty', 'skipped', 'tier'])
    expect('recommended' in projected).toBe(false)
  })

  it('余额视图、凭据、请求头、完整响应体一概不出门（含序列化后的文本）', () => {
    const polluted = {
      ...verdict(),
      balanceView: { providerId: 'opencode-go', apiKey: 'sk-live-006', fetchedAt: T0 },
      authorization: 'Bearer sk-live-006',
      headers: { cookie: 'session=abc' },
      raw: { body: '{"percentUsed":12}' },
      evaluatedAt: T0,
    } as unknown as RouteVerdict

    const projected = projectRouteVerdict(polluted)
    expect(Object.keys(projected).sort()).toEqual([...ROUTE_VERDICT_FIELDS].sort())
    const serialized = JSON.stringify(projected)
    for (const leak of [
      'sk-live-006',
      'Bearer',
      'cookie',
      'session=abc',
      'balanceView',
      'percentUsed',
      'evaluatedAt',
    ]) {
      expect(serialized).not.toContain(leak)
    }
  })

  it('嵌套同样受白名单约束：跳过行恰含 entryId/skipReason，推荐恰含四个展示字段', () => {
    const row = { entryId: 'e2', skipReason: 'unavailable', view: { apiKey: 'sk-x' } } as unknown as RouteEntryVerdict
    const projected = projectRouteVerdict(
      verdict({
        skipped: [row],
        recommended: {
          entryId: 'e1',
          instanceLabel: 'OpenCode Go · 个人',
          model: 'gpt-5',
          reasoningEffort: 'high',
          baseUrl: 'https://secret.example',
        } as unknown as RouteVerdict['recommended'],
      }),
    )
    expect(Object.keys(projected.skipped[0] ?? {}).sort()).toEqual(['entryId', 'skipReason'])
    expect(Object.keys(projected.recommended ?? {}).sort()).toEqual([
      'entryId',
      'instanceLabel',
      'model',
      'reasoningEffort',
    ])
    expect(JSON.stringify(projected)).not.toContain('sk-x')
    expect(JSON.stringify(projected)).not.toContain('secret.example')
  })

  it('store 的直读走的也是白名单（污染结论写进来、干净四字段读出去）', () => {
    const { store } = storeWith()
    const polluted = { ...verdict(), balanceView: { apiKey: 'sk-live-006' } } as unknown as RouteVerdict
    store.update(polluted)
    const current = readCurrent(store)
    expect(Object.keys(current).sort()).toEqual([...ROUTE_VERDICT_FIELDS].sort())
    expect(JSON.stringify(current)).not.toContain('sk-live-006')
  })
})

function makeConfig(refreshMs: number): ConfigValues {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({})
  return {
    providers: {
      deepseek: row(),
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    refreshMs,
    configProviders: [],
    route: { entries: [], limitModeByInstance: {} },
  }
}

const okView = (providerId: ChannelId): BalanceView => ({
  providerId,
  currency: 'USD',
  status: 'ok',
  fetchedAt: T0,
  total: 1,
})

describe('route-store：刷新绑定', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('既有定时刷新与手动刷新各触发一次重算，stop 后不再触发（沿用原 interval）', async () => {
    vi.useFakeTimers()
    const compute = countingCompute()
    const store = createRouteStore({ compute })
    const fetchBalance: FetchBalanceFn = async (binding) => okView(binding.channelId)
    const scheduler = createScheduler({
      getConfig: () => makeConfig(MIN_REFRESH_MS),
      fetchBalance,
      onRound: () => store.recompute(),
    })

    scheduler.start() // 首轮立即跑，随后按 interval 定时
    await vi.advanceTimersByTimeAsync(0)
    const afterStart = compute.mock.calls.length
    expect(afterStart).toBe(1)

    await scheduler.refreshNow()
    expect(compute.mock.calls.length).toBe(afterStart + 1)

    await vi.advanceTimersByTimeAsync(MIN_REFRESH_MS)
    expect(compute.mock.calls.length).toBe(afterStart + 2)

    scheduler.stop()
    await vi.advanceTimersByTimeAsync(5000)
    expect(compute.mock.calls.length).toBe(afterStart + 2)
    expect(store.current()).toEqual(verdict())
  })

  it('重算与覆盖写都不新增定时器（本模块不持任何计时器）', () => {
    vi.useFakeTimers()
    const { store } = storeWith()
    store.update(verdict())
    store.recompute()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('route-store：不落盘', () => {
  it('实现文件不读盘、不写盘、不碰浏览器存储', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../../../src/host/behaviors/route-store.ts', import.meta.url)),
      'utf8',
    )
    for (const forbidden of ['node:fs', 'writeFile', 'readFile', 'localStorage', 'sessionStorage']) {
      expect(source).not.toContain(forbidden)
    }
  })
})
