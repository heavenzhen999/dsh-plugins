/**
 * `packages/dsh-cost-panel/src/host/behaviors/rollup.ts` 的契约：顶层计数只反映本会话、后代一律读累计；替身一律本地（`tests/stubs/` 只放跨包替身）。
 *
 * @module dsh-cost-panel/tests/host/behaviors/rollup
 */
import { describe, expect, it } from 'vitest'
import type { SessionEventLike, SessionReading, UsageIndex } from '../../../src/host/behaviors/usage-index.ts'
import { createUsageIndex } from '../../../src/host/behaviors/usage-index.ts'
import { createRollup, type DescendantEnumerator } from '../../../src/host/behaviors/rollup.ts'

const T0 = 1_700_000_000_000

function reading(id: string, over: Partial<SessionReading> = {}): SessionReading {
  return {
    sessionId: id,
    asOf: T0,
    seqFrom: 1,
    seqTo: 5,
    turns: 1,
    steps: 2,
    buckets: { uncachedInputTokens: 100, cacheReadTokens: 10, cacheWriteTokens: 5, outputTokens: 50 },
    coverage: { usageReports: 1, reasoningReports: 0 },
    ...over,
  }
}

interface IndexStub extends UsageIndex {
  calls: Array<{ sessionId: string; delta: boolean }>
}

function indexStub(readings: Record<string, SessionReading | undefined>): IndexStub {
  const calls: Array<{ sessionId: string; delta: boolean }> = []
  return {
    calls,
    read(sessionId: string, opts?: { delta?: boolean }): SessionReading | undefined {
      calls.push({ sessionId, delta: opts?.delta === true })
      return readings[sessionId]
    },
  }
}

function fixedEnumerator(result: {
  ids: string[]
  complete: boolean
  unresolvedParentId?: string
}): DescendantEnumerator {
  return { list: async () => result }
}

function throwingEnumerator(): DescendantEnumerator {
  return {
    list: async () => {
      throw new Error('sessionQuery.traceSession unavailable')
    },
  }
}

function event(seq: number): SessionEventLike {
  return {
    type: 'assistant/message',
    seq,
    time: T0 + seq,
    data: {
      turn: 0,
      step: seq,
      usage: { inputTokens: 100, outputTokens: 50, cacheReadTokens: 10 },
      message: { source: { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    },
  }
}

describe('createRollup · scope=session', () => {
  it('scope=session 时返回对象无 subagents 键，且读数与 index.read 一致', async () => {
    const index = indexStub({ root: reading('root', { seqFrom: 3, seqTo: 9, turns: 2, steps: 4 }) })
    const rollup = createRollup({ index, enumerator: fixedEnumerator({ ids: ['root'], complete: true }) })

    const out = await rollup.read('root', { scope: 'session', delta: false })

    expect(out).toBeDefined()
    expect('subagents' in (out as object)).toBe(false)
    expect(out).toMatchObject({ sessionId: 'root', seqFrom: 3, seqTo: 9, turns: 2, steps: 4 })
    expect(index.calls).toEqual([{ sessionId: 'root', delta: false }])
  })

  it('index.read 返回 undefined（未知/冷会话）时整体返回 undefined', async () => {
    const index = indexStub({})
    const rollup = createRollup({ index, enumerator: fixedEnumerator({ ids: [], complete: true }) })

    await expect(rollup.read('missing', { scope: 'session', delta: false })).resolves.toBeUndefined()
  })
})

describe('createRollup · scope=session-with-subagents', () => {
  it('单层子会话：顶层 = 本会话 + 子；count=1；seq/turns/steps 仍只反映本会话', async () => {
    const index = indexStub({
      root: reading('root', { seqFrom: 1, seqTo: 5, turns: 1, steps: 2 }),
      child: reading('child', {
        seqFrom: 100,
        seqTo: 999,
        turns: 9,
        steps: 8,
        buckets: { uncachedInputTokens: 200, cacheReadTokens: 20, cacheWriteTokens: 7, outputTokens: 60 },
        coverage: { usageReports: 3, reasoningReports: 1, reasoningFromSeq: 40 },
      }),
    })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'child'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: true })

    expect(out?.buckets).toEqual({
      uncachedInputTokens: 300,
      cacheReadTokens: 30,
      cacheWriteTokens: 12,
      outputTokens: 110,
    })
    expect(out).toMatchObject({ seqFrom: 1, seqTo: 5, turns: 1, steps: 2 })
    expect(out?.subagents?.count).toBe(1)
    expect(out?.subagents?.buckets).toEqual({
      uncachedInputTokens: 200,
      cacheReadTokens: 20,
      cacheWriteTokens: 7,
      outputTokens: 60,
    })
    expect(out?.subagents?.coverage).toMatchObject({
      usageReports: 3,
      reasoningReports: 1,
      reasoningFromSeq: 40,
      complete: true,
    })
    expect(out?.coverage).toMatchObject({ usageReports: 4, reasoningReports: 1 })
    expect(index.calls).toEqual([
      { sessionId: 'root', delta: true },
      { sessionId: 'child', delta: false },
    ])
  })

  it('孙代（两层）：递归到位，顶层含孙代，count=2', async () => {
    const index = indexStub({
      root: reading('root'),
      child: reading('child', {
        buckets: { uncachedInputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
      }),
      grand: reading('grand', {
        buckets: { uncachedInputTokens: 300, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
      }),
    })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'child', 'grand'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.subagents?.count).toBe(2)
    expect(out?.buckets.uncachedInputTokens).toBe(600)
    expect(new Set(index.calls.map((call) => call.sessionId))).toEqual(new Set(['root', 'child', 'grand']))
  })

  it('complete=false：subagents.complete 为 false 且透传 unresolvedParentId', async () => {
    const index = indexStub({ root: reading('root'), child: reading('child') })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'child'], complete: false, unresolvedParentId: 'p-gone' }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.subagents?.coverage.complete).toBe(false)
    expect(out?.subagents?.coverage.unresolvedParentId).toBe('p-gone')
    expect(out?.subagents?.count).toBe(1)
  })
})

describe('createRollup · 省略语义与缺口暴露', () => {
  it('#5 任一方未上报 reasoning：顶层省略 reasoningTokens 与 reasoningRatio（绝不填 0）', async () => {
    const index = indexStub({
      root: reading('root', {
        buckets: {
          uncachedInputTokens: 1,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 10,
          reasoningTokens: 7,
        },
        reasoningRatio: 0.7,
        coverage: { usageReports: 1, reasoningReports: 1, reasoningFromSeq: 1 },
      }),
      child: reading('child', {
        buckets: { uncachedInputTokens: 2, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 20 },
      }),
    })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'child'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect('reasoningTokens' in (out?.buckets ?? {})).toBe(false)
    expect('reasoningRatio' in (out as object)).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningTokens')
    expect(out?.coverage).toMatchObject({ usageReports: 2, reasoningReports: 1, reasoningFromSeq: 1 })
  })

  it('#5b 全体都上报 reasoning：顶层出现该键且 ratio 按顶层重算', async () => {
    const bucketsWith = (output: number, reasoning: number): SessionReading['buckets'] => ({
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: output,
      reasoningTokens: reasoning,
    })
    const index = indexStub({
      root: reading('root', { buckets: bucketsWith(10, 4) }),
      child: reading('child', { buckets: bucketsWith(30, 6) }),
    })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'child'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.buckets).toMatchObject({ outputTokens: 40, reasoningTokens: 10 })
    expect(out?.reasoningRatio).toBeCloseTo(0.25)
    expect(out?.subagents?.buckets).toMatchObject({ outputTokens: 30, reasoningTokens: 6 })
  })

  it('#6 枚举器抛错：被吞掉，subagents.complete=false / count=0，顶层退化为只有本会话', async () => {
    const index = indexStub({ root: reading('root') })
    const rollup = createRollup({ index, enumerator: throwingEnumerator() })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.subagents?.coverage.complete).toBe(false)
    expect(out?.subagents?.count).toBe(0)
    expect(out?.buckets).toEqual(reading('root').buckets)
    expect(out?.subagents?.buckets).toEqual({
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
    })
    expect(out?.coverage).toEqual({ usageReports: 1, reasoningReports: 0 })
  })

  it('#7 后代无读数（冷会话 / 从未订阅）：不计入 count', async () => {
    const index = indexStub({ root: reading('root'), ghost: undefined })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'ghost'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.subagents?.count).toBe(0)
    expect(out?.subagents?.coverage).toMatchObject({ usageReports: 0, reasoningReports: 0, complete: true })
    expect('reasoningTokens' in (out?.subagents?.buckets ?? {})).toBe(false)
  })

  it('#8 枚举结果含本会话自身时不做二次计数（ids 去重）', async () => {
    const index = indexStub({ root: reading('root'), child: reading('child') })
    const rollup = createRollup({
      index,
      enumerator: fixedEnumerator({ ids: ['root', 'root', 'child'], complete: true }),
    })

    const out = await rollup.read('root', { scope: 'session-with-subagents', delta: false })

    expect(out?.subagents?.count).toBe(1)
    expect(out?.buckets.uncachedInputTokens).toBe(200)
  })
})

describe('createRollup · delta 不重叠', () => {
  it('连续两次 delta 调用：seqFrom(n+1) = seqTo(n) + 1（真实 createUsageIndex 驱动）', async () => {
    const handlers: Array<(session: unknown, event: unknown) => void> = []
    const index = createUsageIndex({
      on(_event, handler) {
        handlers.push(handler as unknown as (session: unknown, event: unknown) => void)
        return undefined
      },
      liveSessions: () => [],
    })
    const rollup = createRollup({ index, enumerator: fixedEnumerator({ ids: ['s'], complete: true }) })

    handlers[0]?.({ id: 's' }, event(1))
    const first = await rollup.read('s', { scope: 'session-with-subagents', delta: true })
    handlers[0]?.({ id: 's' }, event(2))
    const second = await rollup.read('s', { scope: 'session-with-subagents', delta: true })

    expect(first?.seqTo).toBe(1)
    expect(second?.seqFrom).toBe((first?.seqTo ?? 0) + 1)
    expect('subagents' in (second as object)).toBe(true)
    expect(second?.coverage.usageReports).toBe(2)
    expect(second?.buckets.outputTokens).toBe(50)
  })
})
