// @vitest-environment jsdom
/**
 * 浏览器侧：不可选条目的归一与状态投影——旧宿主缺席按 `[]` 归一、脏形状不崩、自建 / 账号通道不被方案域白名单过滤。
 *
 * @module dsh-cost-panel/tests/client/behaviors/provider-unavailable
 */
import { describe, expect, it, vi } from 'vitest'
import { normalizeStateView, type ApiClient } from '../../../src/client/behaviors/api.ts'
import { EMPTY_STATE, createCostPanelStore } from '../../../src/client/behaviors/store.ts'
import type { ProviderUnavailableView } from '../../../src/shared/protocol.ts'

function rawState(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    providers: [],
    presets: [],
    refreshMs: 30_000,
    balances: [],
    members: [],
    activeHarnessRoutes: [],
    dataAsOf: 0,
    ...over,
  }
}

function makeApi(getState: () => Promise<unknown>): ApiClient {
  return {
    getState: vi.fn(getState) as unknown as ApiClient['getState'],
    postRefresh: vi.fn(async () => ({ ok: true as const, balances: [] })),
    createInstance: vi.fn(async () => ({ instances: [] })),
    updateInstance: vi.fn(async () => ({ instances: [] })),
    removeInstance: vi.fn(async () => ({ instances: [] })),
  }
}

const SAMPLES: readonly ProviderUnavailableView[] = [
  { providerId: 'command-code', label: 'Command Code', reason: 'no-credentials' },
  { providerId: 'deepseek-account', label: 'deepseek-account', reason: 'account-credential' },
]

describe('client · 不可选条目：归一层把字段缺席折成空数组（14.2）', () => {
  it('N1 旧宿主不带该键 → providerUnavailable 落 []（不是 undefined），且键在', () => {
    const view = normalizeStateView(rawState())
    expect(view.providerUnavailable).toEqual([])
    expect(Array.isArray(view.providerUnavailable)).toBe(true)
    expect(Object.hasOwn(view, 'providerUnavailable')).toBe(true)
  })

  it('N2 合法两档样本逐项透传（含面板外通道名，不按候选表谓词过滤）', () => {
    const view = normalizeStateView(rawState({ providerUnavailable: SAMPLES }))
    expect(view.providerUnavailable).toEqual(SAMPLES)
  })

  it('N3 非数组 / 脏行一律降级：不抛错，坏行丢弃、好行保留', () => {
    expect(normalizeStateView(rawState({ providerUnavailable: 'nope' })).providerUnavailable).toEqual([])
    expect(normalizeStateView(rawState({ providerUnavailable: null })).providerUnavailable).toEqual([])
    const dirty = [
      { providerId: '', label: 'x', reason: 'account-credential' },
      { providerId: 'tokenrouter', label: 'tokenrouter', reason: 'made-up-reason' },
      { label: 'tokenrouter', reason: 'account-credential' },
      { providerId: 42, label: 'x', reason: 'account-credential' },
      SAMPLES[1],
    ]
    expect(normalizeStateView(rawState({ providerUnavailable: dirty })).providerUnavailable).toEqual([SAMPLES[1]])
  })
})

describe('client · 不可选条目：store 默认值与投影（14.2）', () => {
  it('S1 空快照的默认值是空数组', () => {
    expect(EMPTY_STATE.providerUnavailable).toEqual([])
    expect(Array.isArray(EMPTY_STATE.providerUnavailable)).toBe(true)
  })

  it('S2 旧宿主（响应缺该键）→ 重读后投影为空数组，不抛错、不崩', async () => {
    const store = createCostPanelStore(makeApi(async () => rawState()))
    await expect(store.reload()).resolves.toBeUndefined()
    const state = store.getState()
    expect(state.status).toBe('ready')
    expect(state.providerUnavailable).toEqual([])
    expect(state.lastError).toBeNull()
  })

  it('S3 带该键的响应 → 投影为同序的只读数组（与候选表各自独立）', async () => {
    const store = createCostPanelStore(
      makeApi(async () => rawState({ providerUnavailable: SAMPLES, providerCandidates: [] })),
    )
    await store.reload()
    const state = store.getState()
    expect([...state.providerUnavailable]).toEqual(SAMPLES)
    expect(Object.isFrozen(state.providerUnavailable)).toBe(true)
  })
})
