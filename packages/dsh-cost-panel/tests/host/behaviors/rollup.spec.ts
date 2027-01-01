/**
 * `packages/dsh-cost-panel/src/host/behaviors/rollup.ts` 的归集契约：scope 直通、后代异步读取与去重、
 * 可读性判据、桶/reasoning 合并三态、覆盖度计数/sources/gaps/complete 合并、枚举 fail-open 与
 * `unresolvedParentId`、delta 只作用目标、顶层字段只来自目标、空后代与省略语义。替身一律本地。
 *
 * @module dsh-cost-panel/tests/host/behaviors/rollup
 */
import { describe, expect, it, vi } from 'vitest'
import type { BucketTotals } from '../../../src/host/behaviors/event-source.ts'
import type { SessionReading, UsageCoverage, UsageReader } from '../../../src/host/behaviors/usage-reader.ts'
import { createRollup, type DescendantEnumerator } from '../../../src/host/behaviors/rollup.ts'

const T0 = 1_700_000_000_000

const ZERO_BUCKETS: BucketTotals = {
  uncachedInputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
}

function buckets(over: Partial<BucketTotals> = {}): BucketTotals {
  return {
    uncachedInputTokens: 100,
    cacheReadTokens: 10,
    cacheWriteTokens: 5,
    outputTokens: 50,
    ...over,
  }
}

function coverage(over: Partial<UsageCoverage> = {}): UsageCoverage {
  return {
    complete: true,
    sources: ['events'],
    gaps: [],
    usageReports: 1,
    reasoningReports: 0,
    completeTurns: 1,
    excludedTurns: 0,
    ...over,
  }
}

function reading(id: string, over: Partial<SessionReading> = {}): SessionReading {
  return {
    sessionId: id,
    asOf: T0,
    seqFrom: 1,
    seqTo: 5,
    turns: 1,
    steps: 2,
    buckets: buckets(),
    coverage: coverage(),
    reasoningState: 'none',
    ...over,
  }
}

function unreadable(id: string): SessionReading {
  return reading(id, {
    seqFrom: 0,
    seqTo: -1,
    turns: 0,
    steps: 0,
    buckets: { ...ZERO_BUCKETS },
    coverage: coverage({
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    }),
    reasoningState: 'unreported',
  })
}

function withoutInternal(readingValue: SessionReading): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...readingValue }
  delete copy.reasoningState
  return copy
}

interface ReaderCall {
  sessionId: string
  delta: boolean
}

interface ReaderStub extends UsageReader {
  calls: ReaderCall[]
}

function readerStub(readings: Record<string, SessionReading>): ReaderStub {
  const calls: ReaderCall[] = []
  return {
    calls,
    async read(sessionId, opts) {
      calls.push({ sessionId, delta: opts?.delta === true })
      const found = readings[sessionId]
      if (found === undefined) throw new Error(`unexpected read for ${sessionId}`)
      return found
    },
  }
}

interface EnumerationResult {
  ids: string[]
  complete: boolean
  unresolvedParentId?: string
}

function recordingEnumerator(result: EnumerationResult): {
  enumerator: DescendantEnumerator
  calls: string[]
} {
  const calls: string[] = []
  return {
    calls,
    enumerator: {
      async list(sessionId) {
        calls.push(sessionId)
        return result
      },
    },
  }
}

function throwingEnumerator(message = 'traceSession unavailable'): DescendantEnumerator {
  return {
    async list() {
      throw new Error(message)
    },
  }
}

function loggerSpy() {
  const warn = vi.fn((_message: string, ..._rest: unknown[]) => undefined)
  return { logger: { warn }, warn }
}

describe('createRollup · scope=session 直通', () => {
  it('scope=session 直通 base：剥离内部 reasoningState、不带 subagents、不触发枚举', async () => {
    const base = reading('root', {
      seqFrom: 3,
      seqTo: 9,
      turns: 2,
      steps: 4,
      buckets: buckets({ reasoningTokens: 7 }),
      reasoningRatio: 0.14,
      routes: [{ provider: 'deepseek', model: 'v4' }],
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { enumerator, calls: enumCalls } = recordingEnumerator({ ids: ['root'], complete: true })
    const { logger, warn } = loggerSpy()
    const index = readerStub({ root: base })
    const rollup = createRollup({ index, enumerator, logger })

    const out = await rollup.read('root', { scope: 'session', delta: false })

    expect(out).toEqual(withoutInternal(base))
    expect('reasoningState' in out).toBe(false)
    expect('subagents' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningState')
    expect(index.calls).toEqual([{ sessionId: 'root', delta: false }])
    expect(enumCalls).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })

  it('scope=session 把 delta 透传给目标 reader 且仍直通 base', async () => {
    const base = reading('root', {
      seqFrom: 6,
      seqTo: 9,
      turns: 1,
      steps: 1,
      reasoningState: 'none',
    })
    const { enumerator, calls: enumCalls } = recordingEnumerator({ ids: ['root'], complete: true })
    const index = readerStub({ root: base })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session', delta: true })

    expect(index.calls).toEqual([{ sessionId: 'root', delta: true }])
    expect(enumCalls).toEqual([])
    expect(out).toEqual(withoutInternal(base))
    expect('subagents' in out).toBe(false)
  })

  it('目标不可读时 scope=session 仍 resolve 并返回不可读 base（无 subagents）', async () => {
    const base = unreadable('missing')
    const { enumerator, calls: enumCalls } = recordingEnumerator({ ids: [], complete: true })
    const index = readerStub({ missing: base })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('missing', { scope: 'session', delta: false })

    expect(out).toEqual(withoutInternal(base))
    expect(out.coverage).toMatchObject({
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
    })
    expect(out.seqFrom).toBe(0)
    expect(out.seqTo).toBe(-1)
    expect('subagents' in out).toBe(false)
    expect(enumCalls).toEqual([])
  })
})

describe('createRollup · 可读后代合并', () => {
  it('合并可读后代（冷会话 projection-cache + projection + events 混合来源）：桶/计数求和、sources 固定顺序去重', async () => {
    const baseRoute = { provider: 'deepseek', model: 'v4' }
    const root = reading('root', {
      seqFrom: 3,
      seqTo: 9,
      turns: 2,
      steps: 4,
      coverage: coverage({
        sources: ['events'],
        usageReports: 2,
        reasoningReports: 1,
        completeTurns: 1,
      }),
      routes: [baseRoute],
    })
    const child = reading('child', {
      seqFrom: 100,
      seqTo: 999,
      turns: 9,
      steps: 8,
      buckets: buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 7,
        outputTokens: 60,
      }),
      coverage: coverage({
        sources: ['projection-cache'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
      }),
      routes: [{ provider: 'other', model: 'x' }],
    })
    const grand = reading('grand', {
      seqFrom: 200,
      seqTo: 1500,
      turns: 12,
      steps: 10,
      buckets: buckets({
        uncachedInputTokens: 300,
        cacheReadTokens: 30,
        cacheWriteTokens: 8,
        outputTokens: 70,
      }),
      coverage: coverage({
        sources: ['projection'],
        usageReports: 4,
        reasoningReports: 3,
        completeTurns: 3,
      }),
    })
    const { enumerator, calls: enumCalls } = recordingEnumerator({
      ids: ['root', 'child', 'grand'],
      complete: true,
    })
    const index = readerStub({ root, child, grand })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.sessionId).toBe('root')
    expect(out.asOf).toBe(T0)
    // 顶层 seq/turns/steps/routes 只来自目标。
    expect(out).toMatchObject({ seqFrom: 3, seqTo: 9, turns: 2, steps: 4 })
    expect(out.routes).toEqual([baseRoute])
    expect(out.buckets).toEqual(
      buckets({
        uncachedInputTokens: 600,
        cacheReadTokens: 60,
        cacheWriteTokens: 20,
        outputTokens: 180,
      }),
    )
    expect(out.subagents).toEqual({
      count: 2,
      buckets: buckets({
        uncachedInputTokens: 500,
        cacheReadTokens: 50,
        cacheWriteTokens: 15,
        outputTokens: 130,
      }),
      coverage: {
        complete: true,
        sources: ['projection', 'projection-cache'],
        gaps: [],
        usageReports: 7,
        reasoningReports: 5,
        completeTurns: 5,
        excludedTurns: 0,
      },
    })
    expect(out.coverage).toEqual({
      complete: true,
      sources: ['projection', 'projection-cache', 'events'],
      gaps: [],
      usageReports: 9,
      reasoningReports: 6,
      completeTurns: 6,
      excludedTurns: 0,
    })
    expect('reasoningState' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningState')
    expect(Object.keys(out.subagents ?? {}).sort()).toEqual(['buckets', 'count', 'coverage'])
    expect(index.calls).toEqual([
      { sessionId: 'root', delta: false },
      { sessionId: 'child', delta: false },
      { sessionId: 'grand', delta: false },
    ])
    expect(enumCalls).toEqual(['root'])
  })

  it('顶层 seqFrom/seqTo/turns/steps/routes 只来自目标，不聚合后代', async () => {
    const rootRoute = { provider: 'root-provider', model: 'root-model' }
    const root = reading('root', {
      seqFrom: 11,
      seqTo: 22,
      turns: 3,
      steps: 6,
      routes: [rootRoute],
    })
    const child = reading('child', {
      seqFrom: 900,
      seqTo: 999,
      turns: 40,
      steps: 80,
      routes: [{ provider: 'child-provider', model: 'child-model' }],
    })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out).toMatchObject({ seqFrom: 11, seqTo: 22, turns: 3, steps: 6 })
    expect(out.routes).toEqual([rootRoute])
  })

  it('后代 id 按去重跳过目标自身与重复项，每个后代只读一次', async () => {
    const root = reading('root')
    const child = reading('child', {
      buckets: buckets({ uncachedInputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 }),
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'root', 'child', 'child', ''],
      complete: true,
    })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(index.calls).toEqual([
      { sessionId: 'root', delta: false },
      { sessionId: 'child', delta: false },
    ])
    expect(out.subagents?.count).toBe(1)
    expect(out.buckets.uncachedInputTokens).toBe(300)
    expect(out.subagents?.buckets.uncachedInputTokens).toBe(200)
  })

  it('delta=true 时 routes/reasoningRatio 省略；delta 只作用目标，后代读 {delta:false} 且不吃游标', async () => {
    const root = reading('root', {
      seqFrom: 6,
      seqTo: 9,
      buckets: buckets({ outputTokens: 100, reasoningTokens: 10 }),
      reasoningRatio: 0.1,
      routes: [{ provider: 'deepseek', model: 'v4' }],
      coverage: coverage({ usageReports: 2, reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 50, reasoningTokens: 5 }),
      coverage: coverage({ usageReports: 1, reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const cursors: Record<string, number> = { root: 0, child: 0 }
    const calls: ReaderCall[] = []
    const index: UsageReader = {
      async read(sessionId, opts) {
        const delta = opts?.delta === true
        calls.push({ sessionId, delta })
        if (delta) cursors[sessionId] = (cursors[sessionId] ?? 0) + 1
        return sessionId === 'root' ? root : child
      },
    }
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: true })

    expect(calls).toEqual([
      { sessionId: 'root', delta: true },
      { sessionId: 'child', delta: false },
    ])
    expect(cursors).toEqual({ root: 1, child: 0 })
    expect(out).toMatchObject({ seqFrom: 6, seqTo: 9, turns: 1, steps: 2 })
    expect(out.buckets).toEqual(
      buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 10,
        outputTokens: 150,
        reasoningTokens: 15,
      }),
    )
    expect(out.subagents?.buckets).toEqual(buckets({ outputTokens: 50, reasoningTokens: 5 }))
    expect('routes' in out).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
  })
})

describe('createRollup · 不可读后代', () => {
  it('不可读后代不计 count/桶/计数，向顶层与 subagents 加 unreadable-descendant 且 complete=false', async () => {
    const root = reading('root', {
      coverage: coverage({ sources: ['events'], usageReports: 2, reasoningReports: 1, completeTurns: 1 }),
    })
    const child = reading('child', {
      buckets: buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 7,
        outputTokens: 60,
      }),
      coverage: coverage({
        sources: ['projection'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
      }),
    })
    const ghost = unreadable('ghost')
    const emptySources = reading('empty', {
      buckets: buckets({ uncachedInputTokens: 999, outputTokens: 999 }),
      coverage: coverage({
        complete: false,
        sources: [],
        gaps: [],
        usageReports: 9,
        reasoningReports: 9,
        completeTurns: 9,
        excludedTurns: 9,
      }),
      reasoningState: 'unreported',
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'child', 'ghost', 'empty'],
      complete: true,
    })
    const index = readerStub({ root, child, ghost, empty: emptySources })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(index.calls).toEqual([
      { sessionId: 'root', delta: false },
      { sessionId: 'child', delta: false },
      { sessionId: 'ghost', delta: false },
      { sessionId: 'empty', delta: false },
    ])
    expect(out.subagents).toEqual({
      count: 1,
      buckets: child.buckets,
      coverage: {
        complete: false,
        sources: ['projection'],
        gaps: ['unreadable-descendant'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
        excludedTurns: 0,
      },
    })
    expect(out.buckets).toEqual(
      buckets({
        uncachedInputTokens: 300,
        cacheReadTokens: 30,
        cacheWriteTokens: 12,
        outputTokens: 110,
      }),
    )
    expect(out.coverage).toEqual({
      complete: false,
      sources: ['projection', 'events'],
      gaps: ['unreadable-descendant'],
      usageReports: 5,
      reasoningReports: 3,
      completeTurns: 3,
      excludedTurns: 0,
    })
    expect('reasoningTokens' in out.buckets).toBe(false)
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(false)
  })

  it('目标不可读 + 可读后代：顶层 complete=false 且保留目标缺口，后代仍并入数值与计数', async () => {
    const root = unreadable('root')
    const child = reading('child', {
      buckets: buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 7,
        outputTokens: 60,
      }),
      coverage: coverage({
        sources: ['projection'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
      }),
    })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out).toMatchObject({ seqFrom: 0, seqTo: -1, turns: 0, steps: 0 })
    expect(out.buckets).toEqual(child.buckets)
    expect(out.coverage).toEqual({
      complete: false,
      sources: ['projection', 'none'],
      gaps: ['unreadable-session'],
      usageReports: 3,
      reasoningReports: 2,
      completeTurns: 2,
      excludedTurns: 0,
    })
    expect(out.subagents?.count).toBe(1)
    expect(out.subagents?.coverage).toEqual({
      complete: true,
      sources: ['projection'],
      gaps: [],
      usageReports: 3,
      reasoningReports: 2,
      completeTurns: 2,
      excludedTurns: 0,
    })
    expect('unresolvedParentId' in out.coverage).toBe(false)
  })

  it('后代 reader 抛错按不可读后代处理：不计入 count/桶/计数，加 unreadable-descendant 且 complete=false', async () => {
    const root = reading('root', {
      coverage: coverage({ sources: ['events'], usageReports: 2, reasoningReports: 1, completeTurns: 1 }),
    })
    const child = reading('child', {
      buckets: buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 7,
        outputTokens: 60,
      }),
      coverage: coverage({
        sources: ['projection'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
      }),
    })
    const calls: ReaderCall[] = []
    const index: UsageReader = {
      async read(sessionId, opts) {
        calls.push({ sessionId, delta: opts?.delta === true })
        if (sessionId === 'boom') throw new Error('read failed')
        if (sessionId === 'root') return root
        if (sessionId === 'child') return child
        throw new Error(`unexpected read for ${sessionId}`)
      },
    }
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child', 'boom'], complete: true })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(calls).toEqual([
      { sessionId: 'root', delta: false },
      { sessionId: 'child', delta: false },
      { sessionId: 'boom', delta: false },
    ])
    expect(out.subagents).toEqual({
      count: 1,
      buckets: child.buckets,
      coverage: {
        complete: false,
        sources: ['projection'],
        gaps: ['unreadable-descendant'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
        excludedTurns: 0,
      },
    })
    expect(out.buckets).toEqual(
      buckets({
        uncachedInputTokens: 300,
        cacheReadTokens: 30,
        cacheWriteTokens: 12,
        outputTokens: 110,
      }),
    )
    expect(out.coverage).toEqual({
      complete: false,
      sources: ['projection', 'events'],
      gaps: ['unreadable-descendant'],
      usageReports: 5,
      reasoningReports: 3,
      completeTurns: 3,
      excludedTurns: 0,
    })
    expect('reasoningTokens' in out.buckets).toBe(false)
  })
})

describe('createRollup · reasoning 合并三态', () => {
  it('none 不阻塞且不计数：none + reported 只对 reported 求和，顶层按合并后 output 重算 ratio', async () => {
    const root = reading('root', { buckets: buckets({ outputTokens: 50 }), reasoningState: 'none' })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 30, reasoningTokens: 6 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const grand = reading('grand', {
      buckets: buckets({ outputTokens: 20 }),
      reasoningState: 'none',
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'child', 'grand'],
      complete: true,
    })
    const index = readerStub({ root, child, grand })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.buckets).toEqual(
      buckets({
        uncachedInputTokens: 300,
        cacheReadTokens: 30,
        cacheWriteTokens: 15,
        outputTokens: 100,
        reasoningTokens: 6,
      }),
    )
    expect(out.subagents?.buckets).toEqual(
      buckets({
        uncachedInputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 10,
        outputTokens: 50,
        reasoningTokens: 6,
      }),
    )
    expect(out.reasoningRatio).toBeCloseTo(0.06)
    expect(out.coverage.reasoningReports).toBe(1)
    expect(out.subagents?.coverage.reasoningReports).toBe(1)
  })

  it('unreported 阻塞：任一参与者 unreported 时顶层与相应 subagents 省略 reasoningTokens 与 ratio', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 50, reasoningTokens: 7 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 30 }),
      reasoningState: 'unreported',
    })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect('reasoningTokens' in out.buckets).toBe(false)
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningTokens')
    expect(out.buckets.outputTokens).toBe(80)
    expect(out.subagents?.buckets.outputTokens).toBe(30)
  })

  it('reported 求和并按合并后 output 重算顶层 reasoningRatio（不沿用目标旧 ratio）', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 10, reasoningTokens: 4 }),
      reasoningRatio: 0.4,
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 30, reasoningTokens: 6 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const grand = reading('grand', {
      buckets: buckets({ outputTokens: 20, reasoningTokens: 5 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'child', 'grand'],
      complete: true,
    })
    const index = readerStub({ root, child, grand })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.buckets.outputTokens).toBe(60)
    expect(out.buckets.reasoningTokens).toBe(15)
    expect(out.reasoningRatio).toBeCloseTo(0.25)
    expect(out.subagents?.buckets.outputTokens).toBe(50)
    expect(out.subagents?.buckets.reasoningTokens).toBe(11)
  })

  it('reported 0 仍输出 reasoningTokens: 0 与 ratio 0', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 30 }),
      reasoningState: 'none',
    })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 20, reasoningTokens: 0 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect('reasoningTokens' in out.buckets).toBe(true)
    expect(out.buckets.reasoningTokens).toBe(0)
    expect(out.buckets.outputTokens).toBe(50)
    expect(out.reasoningRatio).toBe(0)
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(true)
    expect(out.subagents?.buckets.reasoningTokens).toBe(0)
  })

  it('全体 none 且无 reported：顶层与 subagents 均无 reasoningTokens 与 ratio', async () => {
    const root = reading('root', { reasoningState: 'none' })
    const child = reading('child', { reasoningState: 'none' })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect('reasoningTokens' in out.buckets).toBe(false)
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
  })

  it('subagents 无参与者：四桶为 0 且无 reasoning（目标自身 reported 只影响顶层）', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 10, reasoningTokens: 4 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { enumerator } = recordingEnumerator({ ids: ['root'], complete: true })
    const index = readerStub({ root })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.subagents).toEqual({
      count: 0,
      buckets: { ...ZERO_BUCKETS },
      coverage: {
        complete: true,
        sources: [],
        gaps: [],
        usageReports: 0,
        reasoningReports: 0,
        completeTurns: 0,
        excludedTurns: 0,
      },
    })
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(false)
    expect('unresolvedParentId' in (out.subagents?.coverage ?? {})).toBe(false)
    expect(out.buckets).toEqual(root.buckets)
    expect(out.reasoningRatio).toBeCloseTo(0.4)
  })

  it('顶层不完整时即使 reasoningTokens 存在也省略 reasoningRatio', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 10, reasoningTokens: 4 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const ghost = unreadable('ghost')
    const { enumerator } = recordingEnumerator({ ids: ['root', 'ghost'], complete: true })
    const index = readerStub({ root, ghost })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.buckets.reasoningTokens).toBe(4)
    expect(out.coverage.complete).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
  })

  it('合并后 outputTokens 为 0 时省略 reasoningRatio', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 0, reasoningTokens: 0 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const child = reading('child', {
      buckets: buckets({ outputTokens: 0, reasoningTokens: 0 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { enumerator } = recordingEnumerator({ ids: ['root', 'child'], complete: true })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.buckets.outputTokens).toBe(0)
    expect(out.buckets.reasoningTokens).toBe(0)
    expect(out.coverage.complete).toBe(true)
    expect('reasoningRatio' in out).toBe(false)
  })
})

describe('createRollup · coverage 合并', () => {
  it('计数求和、gaps 去重并集、sources 固定枚举顺序去重、complete 取与', async () => {
    const root = reading('root', {
      coverage: coverage({
        complete: true,
        sources: ['events'],
        gaps: [],
        usageReports: 2,
        reasoningReports: 1,
        completeTurns: 1,
        excludedTurns: 0,
      }),
    })
    const child = reading('child', {
      coverage: coverage({
        complete: false,
        sources: ['projection-cache'],
        gaps: ['incomplete-turns'],
        usageReports: 3,
        reasoningReports: 2,
        completeTurns: 2,
        excludedTurns: 1,
      }),
    })
    const grand = reading('grand', {
      coverage: coverage({
        complete: true,
        sources: ['projection', 'events'],
        gaps: ['incomplete-turns', 'unproven-turns'],
        usageReports: 4,
        reasoningReports: 1,
        completeTurns: 3,
        excludedTurns: 0,
      }),
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'child', 'grand'],
      complete: true,
    })
    const index = readerStub({ root, child, grand })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.subagents?.coverage).toEqual({
      complete: false,
      sources: ['projection', 'projection-cache', 'events'],
      gaps: ['incomplete-turns', 'unproven-turns'],
      usageReports: 7,
      reasoningReports: 3,
      completeTurns: 5,
      excludedTurns: 1,
    })
    expect('unresolvedParentId' in (out.subagents?.coverage ?? {})).toBe(false)
    expect(out.coverage).toEqual({
      complete: false,
      sources: ['projection', 'projection-cache', 'events'],
      gaps: ['incomplete-turns', 'unproven-turns'],
      usageReports: 9,
      reasoningReports: 4,
      completeTurns: 6,
      excludedTurns: 1,
    })
    expect('unresolvedParentId' in out.coverage).toBe(false)
  })
})

describe('createRollup · 枚举 fail-open 与完整性', () => {
  it('枚举 complete=false：部分 ids 仍读取，subagents/顶层加 descendants-incomplete 且 complete=false，unresolvedParentId 仅进 subagents.coverage', async () => {
    const root = reading('root')
    const child = reading('child', {
      buckets: buckets({ uncachedInputTokens: 200, cacheReadTokens: 20, cacheWriteTokens: 7, outputTokens: 60 }),
    })
    const { enumerator } = recordingEnumerator({
      ids: ['root', 'child'],
      complete: false,
      unresolvedParentId: 'p-gone',
    })
    const index = readerStub({ root, child })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(index.calls).toEqual([
      { sessionId: 'root', delta: false },
      { sessionId: 'child', delta: false },
    ])
    expect(out.subagents?.count).toBe(1)
    expect(out.subagents?.coverage).toMatchObject({
      complete: false,
      gaps: ['descendants-incomplete'],
      unresolvedParentId: 'p-gone',
    })
    expect(out.coverage.complete).toBe(false)
    expect(out.coverage.gaps).toEqual(['descendants-incomplete'])
    expect('unresolvedParentId' in out.coverage).toBe(false)
    // 部分 ids 仍被并入顶层数值。
    expect(out.buckets.uncachedInputTokens).toBe(300)
  })

  it('枚举器抛错：fail-open 为空 ids/complete=false，resolve 且不读后代、warn 一次，顶层退化为目标但 complete=false', async () => {
    const root = reading('root', {
      buckets: buckets({ outputTokens: 10, reasoningTokens: 4 }),
      coverage: coverage({ reasoningReports: 1 }),
      reasoningState: 'reported',
    })
    const { logger, warn } = loggerSpy()
    const index = readerStub({ root })
    const rollup = createRollup({ index, enumerator: throwingEnumerator(), logger })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(index.calls).toEqual([{ sessionId: 'root', delta: false }])
    expect(out.subagents).toEqual({
      count: 0,
      buckets: { ...ZERO_BUCKETS },
      coverage: {
        complete: false,
        sources: [],
        gaps: ['descendants-incomplete'],
        usageReports: 0,
        reasoningReports: 0,
        completeTurns: 0,
        excludedTurns: 0,
      },
    })
    expect('reasoningTokens' in (out.subagents?.buckets ?? {})).toBe(false)
    expect(out.buckets).toEqual(root.buckets)
    expect(out.coverage).toEqual({
      complete: false,
      sources: ['events'],
      gaps: ['descendants-incomplete'],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect('reasoningRatio' in out).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('枚举器返回畸形结果（null）按 fail-open：空 ids、complete=false、warn 一次', async () => {
    const root = reading('root')
    const { logger, warn } = loggerSpy()
    const enumerator: DescendantEnumerator = {
      async list() {
        return null as unknown as EnumerationResult
      },
    }
    const index = readerStub({ root })
    const rollup = createRollup({ index, enumerator, logger })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(index.calls).toEqual([{ sessionId: 'root', delta: false }])
    expect(out.subagents?.count).toBe(0)
    expect(out.subagents?.coverage).toMatchObject({
      complete: false,
      sources: [],
      gaps: ['descendants-incomplete'],
    })
    expect(out.subagents?.coverage.unresolvedParentId).toBeUndefined()
    expect(out.coverage.complete).toBe(false)
    expect(out.coverage.gaps).toEqual(['descendants-incomplete'])
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('空后代且枚举完整：subagents 计数/桶/sources/gaps 为零或空，complete=true，顶层 complete 沿用目标', async () => {
    const root = reading('root', { coverage: coverage({ complete: true }) })
    const { enumerator } = recordingEnumerator({ ids: ['root'], complete: true })
    const index = readerStub({ root })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.subagents).toEqual({
      count: 0,
      buckets: { ...ZERO_BUCKETS },
      coverage: {
        complete: true,
        sources: [],
        gaps: [],
        usageReports: 0,
        reasoningReports: 0,
        completeTurns: 0,
        excludedTurns: 0,
      },
    })
    expect(out.coverage).toEqual(root.coverage)
    expect(out.buckets).toEqual(root.buckets)
    expect(out.coverage.complete).toBe(true)
  })

  it('空后代但枚举 complete=false：subagents 与顶层 complete=false、descendants-incomplete，透传 unresolvedParentId', async () => {
    const root = reading('root', { coverage: coverage({ complete: true }) })
    const { enumerator } = recordingEnumerator({
      ids: ['root'],
      complete: false,
      unresolvedParentId: 'p1',
    })
    const index = readerStub({ root })
    const rollup = createRollup({ index, enumerator })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out.subagents?.count).toBe(0)
    expect(out.subagents?.buckets).toEqual({ ...ZERO_BUCKETS })
    expect(out.subagents?.coverage).toEqual({
      complete: false,
      sources: [],
      gaps: ['descendants-incomplete'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
      unresolvedParentId: 'p1',
    })
    expect(out.coverage.complete).toBe(false)
    expect(out.coverage.gaps).toEqual(['descendants-incomplete'])
    expect(out.coverage.sources).toEqual(['events'])
    expect('unresolvedParentId' in out.coverage).toBe(false)
  })
})
