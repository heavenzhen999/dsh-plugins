/**
 * usage-projection 适配器单测：live 与缓存读取、惰性服务求值、快照只读与零日志读取，
 * 以及服务/方法/值/元数据/形状/水位的全部降级分支；纯内存。
 *
 * @module dsh-cost-panel/tests/host/behaviors/usage-projection
 */
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import {
  createProjectionReader,
  type ProjectionReading,
  type ProjectionSnapshotLike,
  type SessionProjectionsLike,
  type TokenUsageView,
} from '../../../src/host/behaviors/usage-projection.ts'

const session = { id: 'session-1' }
const header = { id: 'session-1', formatVersion: 1 }

const BUCKET_FIELDS = ['uncachedInputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'] as const

const INVALID_BUCKET_VALUES: ReadonlyArray<readonly [label: string, value: unknown]> = [
  ['字符串', '1'],
  ['null', null],
  ['undefined', undefined],
  ['布尔值', true],
  ['对象', {}],
  ['数组', []],
  ['负数', -1],
  ['NaN', Number.NaN],
  ['Infinity', Number.POSITIVE_INFINITY],
  ['-Infinity', Number.NEGATIVE_INFINITY],
]

const READING: ProjectionReading = {
  buckets: {
    uncachedInputTokens: 12,
    cacheReadTokens: 34,
    cacheWriteTokens: 56,
    outputTokens: 78,
  },
  asOfSeq: 42,
}

function tokenUsageWith(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    uncachedInputTokens: 12,
    cacheReadTokens: 34,
    cacheWriteTokens: 56,
    outputTokens: 78,
    ...overrides,
  }
}

function snapshotWithView(view: unknown): unknown {
  return {
    asOfSeq: 42,
    values: { tokenUsage: view },
    meta: { tokenUsage: { error: false } },
  }
}

function validSnapshot(): ProjectionSnapshotLike {
  return {
    asOfSeq: 42,
    values: { tokenUsage: tokenUsageWith({ totalTokens: 999, reasoningTokens: 5 }) },
    meta: { tokenUsage: { error: false } },
  }
}

function cachedSnapshot(): ProjectionSnapshotLike {
  return {
    asOfSeq: 42,
    values: { tokenUsage: tokenUsageWith() },
  }
}

function fakeService(methods: Record<string, unknown>): SessionProjectionsLike {
  return methods as unknown as SessionProjectionsLike
}

function expectUnavailable(snapshot: unknown): void {
  const getProjections = vi.fn(() => snapshot)
  const getProjectionsFromCache = vi.fn(() => snapshot)
  const reader = createProjectionReader(() => fakeService({ getProjections, getProjectionsFromCache }))

  expect(reader.live(session)).toBeUndefined()
  expect(reader.cached(header)).toBeUndefined()
  expect(getProjections).toHaveBeenCalledTimes(1)
  expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.freeze(value)
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child)
  }
  return value
}

describe('TokenUsageView：导出类型形状', () => {
  it('恰好四桶字段且不含 reasoningTokens', () => {
    expectTypeOf<TokenUsageView>().toEqualTypeOf<{
      uncachedInputTokens: number
      cacheReadTokens: number
      cacheWriteTokens: number
      outputTokens: number
    }>()
    expectTypeOf<TokenUsageView>().not.toHaveProperty('reasoningTokens')
  })
})

describe('createProjectionReader：live 读取', () => {
  it('正常返回四桶与 asOfSeq，只请求 tokenUsage key', () => {
    const snapshot = validSnapshot()
    const getProjections = vi.fn(() => snapshot)
    const reader = createProjectionReader(() => fakeService({ getProjections }))

    expect(reader.live(session)).toEqual(READING)
    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjections).toHaveBeenCalledWith(session, ['tokenUsage'])
    expect(getProjections.mock.calls[0]).toHaveLength(2)
  })

  it('四桶全为 0 且 asOfSeq 为 0 是有效读数', () => {
    const zeros = {
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
    }
    const snapshot: ProjectionSnapshotLike = {
      asOfSeq: 0,
      values: { tokenUsage: zeros },
      meta: { tokenUsage: { error: false } },
    }
    const reader = createProjectionReader(() => fakeService({ getProjections: vi.fn(() => snapshot) }))

    expect(reader.live(session)).toEqual({ buckets: zeros, asOfSeq: 0 })
  })

  it('返回的四桶均为非负有限数且带 asOfSeq', () => {
    const reader = createProjectionReader(() => fakeService({ getProjections: vi.fn(() => validSnapshot()) }))
    const result = reader.live(session)

    expect(result).toBeDefined()
    if (result === undefined) return
    expect(Number.isFinite(result.asOfSeq)).toBe(true)
    for (const field of BUCKET_FIELDS) {
      const value = result.buckets[field]
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
    }
    expect(Object.keys(result.buckets).sort()).toEqual([...BUCKET_FIELDS].sort())
  })

  it('不修改宿主快照对象，返回独立的四桶对象', () => {
    const snapshot = deepFreeze(validSnapshot())
    const original = structuredClone(snapshot)
    const reader = createProjectionReader(() => fakeService({ getProjections: vi.fn(() => snapshot) }))

    const result = reader.live(session)
    expect(result).toEqual(READING)
    expect(result).not.toBe(snapshot)
    expect(result?.buckets).not.toBe(snapshot.values.tokenUsage)
    if (result !== undefined) {
      result.buckets.uncachedInputTokens = 999
      result.buckets.cacheReadTokens = 999
      result.buckets.cacheWriteTokens = 999
      result.buckets.outputTokens = 999
    }
    expect(snapshot).toEqual(original)
  })
})

describe('createProjectionReader：缓存读取', () => {
  it('冷会话 header 命中返回四桶与 asOfSeq，不传 acceptLowerFormatVersion', () => {
    const snapshot = cachedSnapshot()
    const calls: unknown[][] = []
    const getProjectionsFromCache = vi.fn((...args: unknown[]) => {
      calls.push(args)
      return args.length === 2 ? snapshot : undefined
    })
    const reader = createProjectionReader(() => fakeService({ getProjectionsFromCache }))

    expect(reader.cached(header)).toEqual(READING)
    expect(calls).toEqual([[header, ['tokenUsage']]])
    expect(calls[0]).toHaveLength(2)
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
  })

  it('不修改宿主缓存快照对象，返回独立的四桶对象', () => {
    const snapshot = deepFreeze(cachedSnapshot())
    const original = structuredClone(snapshot)
    const reader = createProjectionReader(() =>
      fakeService({
        getProjectionsFromCache: vi.fn(() => snapshot),
      }),
    )

    const result = reader.cached(header)
    expect(result).toEqual(READING)
    expect(result).not.toBe(snapshot)
    expect(result?.buckets).not.toBe(snapshot.values.tokenUsage)
    if (result !== undefined) {
      result.buckets.uncachedInputTokens = 999
      result.buckets.cacheReadTokens = 999
      result.buckets.cacheWriteTokens = 999
      result.buckets.outputTokens = 999
    }
    expect(snapshot).toEqual(original)
  })

  it('缓存未命中或返回 undefined/null 时不可用', () => {
    for (const missing of [undefined, null]) {
      const reader = createProjectionReader(() =>
        fakeService({
          getProjectionsFromCache: vi.fn(() => missing),
        }),
      )
      expect(reader.cached(header)).toBeUndefined()
    }
  })
})

describe('createProjectionReader：惰性求值与只读约束', () => {
  it('调用 createProjectionReader 后再挂载服务也能读到', () => {
    let mounted: SessionProjectionsLike | undefined
    const service = vi.fn(() => mounted)
    const reader = createProjectionReader(service)

    expect(reader.live(session)).toBeUndefined()
    expect(reader.cached(header)).toBeUndefined()
    expect(service).toHaveBeenCalledTimes(2)

    const getProjections = vi.fn(() => validSnapshot())
    const getProjectionsFromCache = vi.fn(() => cachedSnapshot())
    mounted = fakeService({ getProjections, getProjectionsFromCache })

    expect(reader.live(session)).toEqual(READING)
    expect(reader.cached(header)).toEqual(READING)
    expect(service).toHaveBeenCalledTimes(4)
    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
  })

  it('读取不调用 readSession 或其它日志能力', () => {
    const readSession = vi.fn()
    const openLog = vi.fn()
    const getProjections = vi.fn(() => validSnapshot())
    const getProjectionsFromCache = vi.fn(() => cachedSnapshot())
    const reader = createProjectionReader(() =>
      fakeService({
        getProjections,
        getProjectionsFromCache,
        readSession,
        openLog,
        sessionQuery: { readSession },
      }),
    )

    expect(reader.live(session)).toEqual(READING)
    expect(reader.cached(header)).toEqual(READING)
    expect(readSession).not.toHaveBeenCalled()
    expect(openLog).not.toHaveBeenCalled()
  })
})

describe('createProjectionReader：降级路径返回不可用且不抛错', () => {
  it('服务访问器返回 undefined 时 live 与缓存均不可用', () => {
    const reader = createProjectionReader(() => undefined)

    expect(reader.live(session)).toBeUndefined()
    expect(reader.cached(header)).toBeUndefined()
  })

  it('服务访问器返回 null 时 live 与缓存均不可用', () => {
    const reader = createProjectionReader(() => null as unknown as SessionProjectionsLike | undefined)

    expect(reader.live(session)).toBeUndefined()
    expect(reader.cached(header)).toBeUndefined()
  })

  it('服务访问器抛错时吞掉异常并返回不可用', () => {
    const reader = createProjectionReader(() => {
      throw new Error('service unavailable')
    })

    expect(reader.live(session)).toBeUndefined()
    expect(reader.cached(header)).toBeUndefined()
  })

  it('方法缺失或非函数时不可用，且不跨来源回退', () => {
    const getProjections = vi.fn(() => validSnapshot())
    const liveOnly = createProjectionReader(() => fakeService({ getProjections }))
    expect(liveOnly.cached(header)).toBeUndefined()
    expect(getProjections).not.toHaveBeenCalled()

    const getProjectionsFromCache = vi.fn(() => cachedSnapshot())
    const cacheOnly = createProjectionReader(() => fakeService({ getProjectionsFromCache }))
    expect(cacheOnly.live(session)).toBeUndefined()
    expect(getProjectionsFromCache).not.toHaveBeenCalled()

    const malformed = createProjectionReader(() =>
      fakeService({
        getProjections: null,
        getProjectionsFromCache: 'nope',
      }),
    )
    expect(malformed.live(session)).toBeUndefined()
    expect(malformed.cached(header)).toBeUndefined()

    const empty = createProjectionReader(() => fakeService({}))
    expect(empty.live(session)).toBeUndefined()
    expect(empty.cached(header)).toBeUndefined()
  })

  it('live 方法抛错时返回不可用', () => {
    const getProjections = vi.fn(() => {
      throw new Error('live failed')
    })
    const reader = createProjectionReader(() => fakeService({ getProjections }))

    expect(reader.live(session)).toBeUndefined()
  })

  it('缓存方法抛错时返回不可用', () => {
    const getProjectionsFromCache = vi.fn(() => {
      throw new Error('cache failed')
    })
    const reader = createProjectionReader(() => fakeService({ getProjectionsFromCache }))

    expect(reader.cached(header)).toBeUndefined()
  })

  it.each<[string, unknown]>([
    ['undefined', undefined],
    ['null', null],
    ['字符串', 'snapshot'],
    ['数字', 42],
    ['数组', []],
  ])('快照为 %s 时不可用', (_label, snapshot) => {
    expectUnavailable(snapshot)
  })

  it.each<[string, unknown]>([
    ['缺少 values', { asOfSeq: 42 }],
    ['values 为 null', { asOfSeq: 42, values: null }],
    ['values 为数组', { asOfSeq: 42, values: [] }],
    ['values 为字符串', { asOfSeq: 42, values: 'x' }],
  ])('%s 时不可用', (_label, snapshot) => {
    expectUnavailable(snapshot)
  })

  it.each<[string, unknown]>([
    ['缺少 tokenUsage key', { asOfSeq: 42, values: {} }],
    ['tokenUsage 为 undefined', { asOfSeq: 42, values: { tokenUsage: undefined } }],
    ['tokenUsage 为 null', { asOfSeq: 42, values: { tokenUsage: null } }],
    ['tokenUsage 为数组', { asOfSeq: 42, values: { tokenUsage: [] } }],
    ['tokenUsage 为字符串', { asOfSeq: 42, values: { tokenUsage: 'x' } }],
    ['tokenUsage 为数字', { asOfSeq: 42, values: { tokenUsage: 42 } }],
  ])('%s 时不可用', (_label, snapshot) => {
    expectUnavailable(snapshot)
  })

  it('meta.tokenUsage.error 为 true 时不可用', () => {
    expectUnavailable({
      asOfSeq: 42,
      values: { tokenUsage: tokenUsageWith() },
      meta: { tokenUsage: { error: true } },
    })
  })

  it.each<[string, unknown]>([
    ['meta 缺省', undefined],
    ['meta 为空对象', {}],
    ['meta.tokenUsage 无 error', { tokenUsage: {} }],
    ['meta.tokenUsage.error 为 false', { tokenUsage: { error: false } }],
  ])('%s 时仍接受有效快照', (_label, meta) => {
    const snapshot = {
      asOfSeq: 42,
      values: { tokenUsage: tokenUsageWith() },
      ...(meta === undefined ? {} : { meta }),
    }
    const reader = createProjectionReader(() =>
      fakeService({
        getProjections: vi.fn(() => snapshot),
      }),
    )

    expect(reader.live(session)).toEqual(READING)
  })

  it.each<[string, unknown]>([
    ['缺少 asOfSeq', { values: { tokenUsage: tokenUsageWith() } }],
    ['asOfSeq 为 NaN', { asOfSeq: Number.NaN, values: { tokenUsage: tokenUsageWith() } }],
    ['asOfSeq 为 Infinity', { asOfSeq: Number.POSITIVE_INFINITY, values: { tokenUsage: tokenUsageWith() } }],
    ['asOfSeq 为 -Infinity', { asOfSeq: Number.NEGATIVE_INFINITY, values: { tokenUsage: tokenUsageWith() } }],
    ['asOfSeq 为字符串', { asOfSeq: '42', values: { tokenUsage: tokenUsageWith() } }],
    ['asOfSeq 为 null', { asOfSeq: null, values: { tokenUsage: tokenUsageWith() } }],
  ])('%s 时不可用', (_label, snapshot) => {
    expectUnavailable(snapshot)
  })

  it.each(BUCKET_FIELDS)('%s 缺失时不可用', (field) => {
    const view = tokenUsageWith()
    delete view[field]
    expectUnavailable(snapshotWithView(view))
  })

  for (const field of BUCKET_FIELDS) {
    it.each(INVALID_BUCKET_VALUES)(`${field} 为 %s 时不可用`, (_label, value) => {
      expectUnavailable(snapshotWithView(tokenUsageWith({ [field]: value })))
    })
  }
})
