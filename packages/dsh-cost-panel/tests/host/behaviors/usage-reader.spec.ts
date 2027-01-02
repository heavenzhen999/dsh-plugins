/**
 * usage-reader 的单会话来源编排与覆盖度组装单测：投影/缓存/事件选源与水位、header 优先级、
 * 事件不可读与全部不可读降级、空日志与空会话 id、meta.error、reasoning/routes/ratio 条件、
 * 有界 delta 窗口差分与 256 项 LRU 淘汰及无常驻副本。
 *
 * @module dsh-cost-panel/tests/host/behaviors/usage-reader
 */
import { describe, expect, it, vi } from 'vitest'
import type { SessionEventLike, UsageSampleLike } from '../../../src/host/behaviors/event-source.ts'
import type { FourBucketTotals } from '../../../src/host/behaviors/usage-fold.ts'
import type { ProjectionSnapshotLike, SessionProjectionsLike } from '../../../src/host/behaviors/usage-projection.ts'
import {
  createUsageReader,
  type SessionHandle,
  type UsageReaderSeams,
} from '../../../src/host/behaviors/usage-reader.ts'

const NOW = 1_700_000_000_000

const LIVE_VIEW: FourBucketTotals = {
  uncachedInputTokens: 100,
  cacheReadTokens: 20,
  cacheWriteTokens: 5,
  outputTokens: 40,
}

const CACHE_VIEW: FourBucketTotals = {
  uncachedInputTokens: 200,
  cacheReadTokens: 30,
  cacheWriteTokens: 6,
  outputTokens: 50,
}

const ZERO_BUCKETS: FourBucketTotals = {
  uncachedInputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
}

const LIVE_HEADER = { id: 's1', origin: 'live' }
const LOG_HEADER = { id: 's1', origin: 'log' }
const RESOLVED_HEADER = { id: 's1', origin: 'resolve' }

function snapshot(asOfSeq: number, view: FourBucketTotals = LIVE_VIEW, error = false): ProjectionSnapshotLike {
  return {
    asOfSeq,
    values: { tokenUsage: { ...view } },
    ...(error ? { meta: { tokenUsage: { error: true } } } : {}),
  }
}

function projectionStubs(live: ProjectionSnapshotLike | undefined, cached: ProjectionSnapshotLike | undefined) {
  const getProjections = vi.fn(
    (_subject: unknown, _keys?: readonly string[]): ProjectionSnapshotLike | undefined => live,
  )
  const getProjectionsFromCache = vi.fn(
    (
      _header: unknown,
      _keys?: readonly string[],
      _options?: { acceptLowerFormatVersion?: boolean },
    ): ProjectionSnapshotLike | undefined => cached,
  )
  const service: SessionProjectionsLike = { getProjections, getProjectionsFromCache }
  return { service, getProjections, getProjectionsFromCache }
}

function makeSeams(over: Partial<UsageReaderSeams> = {}): UsageReaderSeams {
  return {
    now: over.now ?? (() => NOW),
    liveSession: over.liveSession ?? (() => undefined),
    resolveHeader: over.resolveHeader ?? (async () => undefined),
    readLog: over.readLog ?? (async () => undefined),
    projections: over.projections ?? (() => undefined),
  }
}

const usage = (inputTokens: number, outputTokens: number, extra: UsageSampleLike = {}): UsageSampleLike => ({
  inputTokens,
  outputTokens,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  ...extra,
})

function withSeq(events: SessionEventLike[], start = 0): SessionEventLike[] {
  return events.map((event, index) => ({ ...event, seq: start + index }))
}

/** 构造真实 derive 能证明的完整轮次事件序列（不含 seq）。 */
function realTurn(turn: number, steps: ReadonlyArray<readonly [string, string, UsageSampleLike]>): SessionEventLike[] {
  const events: SessionEventLike[] = [{ type: 'turn/start', data: { turn } }]
  steps.forEach(([provider, model, sample], index) => {
    const step = index + 1
    events.push(
      { type: 'step/start', data: { turn, step } },
      {
        type: 'assistant/message',
        data: { turn, step, usage: sample, message: { source: { provider, model } } },
      },
      { type: 'step/end', data: { turn, step } },
    )
  })
  events.push({ type: 'turn/end', data: { turn } })
  return events
}

/** 单个完整轮：seq 0..4，尾部 seq 为 4，含 1 次 usage 与 reasoning 2。 */
const completeEvents = withSeq(realTurn(1, [['openai', 'gpt-4', usage(7, 3, { reasoningTokens: 2 })]]))

describe('createUsageReader 来源编排', () => {
  it('live 投影主路径：水位达到事件尾部时采用 live 四桶并标记 projection 来源', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(
      snapshot(4, LIVE_VIEW),
      snapshot(4, CACHE_VIEW),
    )
    const live: SessionHandle = { id: 's1', header: LIVE_HEADER }
    const resolveHeader = vi.fn(async () => RESOLVED_HEADER)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => live,
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        resolveHeader,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading).toMatchObject({
      sessionId: 's1',
      asOf: NOW,
      seqFrom: 0,
      seqTo: 4,
      turns: 1,
      steps: 1,
      reasoningState: 'reported',
    })
    expect(reading.buckets).toEqual({ ...LIVE_VIEW, reasoningTokens: 2 })
    expect(reading.reasoningRatio).toBeCloseTo(2 / LIVE_VIEW.outputTokens)
    expect(reading.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])
    expect(reading.coverage).toEqual({
      complete: true,
      sources: ['projection'],
      gaps: [],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjections).toHaveBeenCalledWith(live, ['tokenUsage'])
    expect(getProjectionsFromCache).not.toHaveBeenCalled()
    expect(resolveHeader).not.toHaveBeenCalled()
  })

  it('冷会话缓存命中：live 无会话时用日志 header 读取缓存并采用缓存四桶', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(
      snapshot(10, LIVE_VIEW),
      snapshot(4, CACHE_VIEW),
    )
    const resolveHeader = vi.fn(async () => RESOLVED_HEADER)
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        resolveHeader,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(4)
    expect(reading.buckets).toEqual({ ...CACHE_VIEW, reasoningTokens: 2 })
    expect(reading.reasoningRatio).toBeCloseTo(2 / CACHE_VIEW.outputTokens)
    expect(reading.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])
    expect(reading.coverage).toEqual({
      complete: true,
      sources: ['projection-cache'],
      gaps: [],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(getProjections).not.toHaveBeenCalled()
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).toHaveBeenCalledWith(LOG_HEADER, ['tokenUsage'])
    expect(resolveHeader).not.toHaveBeenCalled()
  })

  it('冷会话缓存命中：live 与日志都无 header 时回退 resolveHeader', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(undefined, snapshot(5, CACHE_VIEW))
    const resolveHeader = vi.fn(async () => RESOLVED_HEADER)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ events: completeEvents }),
        resolveHeader,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.seqTo).toBe(4)
    expect(reading.coverage.sources).toEqual(['projection-cache'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({ ...CACHE_VIEW, reasoningTokens: 2 })
    expect(resolveHeader).toHaveBeenCalledWith('s1')
    expect(getProjectionsFromCache).toHaveBeenCalledWith(RESOLVED_HEADER, ['tokenUsage'])
  })

  it('header 解析优先采用 live session.header', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(undefined, snapshot(4, CACHE_VIEW))
    const resolveHeader = vi.fn(async () => RESOLVED_HEADER)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        resolveHeader,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['projection-cache'])
    expect(getProjectionsFromCache).toHaveBeenCalledWith(LIVE_HEADER, ['tokenUsage'])
    expect(resolveHeader).not.toHaveBeenCalled()
  })

  it('header 解析在无 live header 时采用日志 header 而非 resolveHeader', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(undefined, snapshot(4, CACHE_VIEW))
    const resolveHeader = vi.fn(async () => RESOLVED_HEADER)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        resolveHeader,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['projection-cache'])
    expect(getProjectionsFromCache).toHaveBeenCalledWith(LOG_HEADER, ['tokenUsage'])
    expect(resolveHeader).not.toHaveBeenCalled()
  })

  it('缓存水位滞后于事件尾部时回退事件折叠', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(undefined, snapshot(3, CACHE_VIEW))
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(4)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
    expect(reading.reasoningRatio).toBeCloseTo(2 / 3)
  })

  it('live 投影水位滞后时回退到水位达标的缓存投影', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(
      snapshot(3, LIVE_VIEW),
      snapshot(4, CACHE_VIEW),
    )
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(reading.coverage.sources).toEqual(['projection-cache'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.seqTo).toBe(4)
    expect(reading.buckets).toEqual({ ...CACHE_VIEW, reasoningTokens: 2 })
  })

  it('live 与缓存水位均滞后时回退事件折叠', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(
      snapshot(2, LIVE_VIEW),
      snapshot(3, CACHE_VIEW),
    )
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.seqTo).toBe(4)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })

  it('无投影服务时走事件折叠', async () => {
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => undefined,
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })

  it('投影服务无可用快照与缓存时走事件折叠', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(undefined, undefined)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.seqTo).toBe(4)
  })

  it('每次读取重新求值投影服务，不缓存先前的缺失状态', async () => {
    let service: SessionProjectionsLike | undefined
    const reader = createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => ({ events: completeEvents }),
        projections: () => service,
      }),
    )

    const before = await reader.read('s1')
    expect(before.coverage.sources).toEqual(['events'])

    service = { getProjections: () => snapshot(4, LIVE_VIEW) }
    const after = await reader.read('s1')
    expect(after.coverage.sources).toEqual(['projection'])
    expect(after.buckets).toEqual({ ...LIVE_VIEW, reasoningTokens: 2 })
  })

  it('事件不可读但 live 投影可用时仍返回四桶并标记 events-unavailable', async () => {
    const { service, getProjections, getProjectionsFromCache } = projectionStubs(
      snapshot(9, LIVE_VIEW),
      snapshot(9, CACHE_VIEW),
    )
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => undefined,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading).toMatchObject({
      sessionId: 's1',
      asOf: NOW,
      seqFrom: 0,
      seqTo: 9,
      turns: 0,
      steps: 0,
      reasoningState: 'unreported',
    })
    expect(reading.buckets).toEqual(LIVE_VIEW)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['projection'],
      gaps: ['events-unavailable'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(getProjectionsFromCache).not.toHaveBeenCalled()
  })

  it('事件不可读但缓存投影可用时仍返回缓存四桶并标记 events-unavailable', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(undefined, snapshot(7, CACHE_VIEW))
    const reading = await createUsageReader(
      makeSeams({
        resolveHeader: async () => RESOLVED_HEADER,
        readLog: async () => undefined,
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(7)
    expect(reading.turns).toBe(0)
    expect(reading.steps).toBe(0)
    expect(reading.buckets).toEqual(CACHE_VIEW)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['projection-cache'],
      gaps: ['events-unavailable'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(getProjectionsFromCache).toHaveBeenCalledWith(RESOLVED_HEADER, ['tokenUsage'])
  })

  it('全部不可读时返回固定的 unreadable-session 形状', async () => {
    const reading = await createUsageReader(makeSeams()).read('s1')

    expect(reading).toMatchObject({
      sessionId: 's1',
      asOf: NOW,
      seqFrom: 0,
      seqTo: -1,
      turns: 0,
      steps: 0,
      reasoningState: 'unreported',
    })
    expect(reading.buckets).toEqual(ZERO_BUCKETS)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
  })

  it('空日志可读时返回 complete 的空会话读数并与不可读区分', async () => {
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events: [] }),
      }),
    ).read('s1')

    expect(reading).toMatchObject({
      sessionId: 's1',
      seqFrom: 0,
      seqTo: -1,
      turns: 0,
      steps: 0,
      reasoningState: 'none',
    })
    expect(reading.buckets).toEqual(ZERO_BUCKETS)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
    expect(reading.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
  })

  it('live 投影 meta.error 时降级到缓存投影', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(snapshot(4, LIVE_VIEW, true), snapshot(4, CACHE_VIEW))
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['projection-cache'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({ ...CACHE_VIEW, reasoningTokens: 2 })
    expect(getProjectionsFromCache).toHaveBeenCalledWith(LIVE_HEADER, ['tokenUsage'])
  })

  it('live 与缓存投影均 meta.error 时回退事件折叠', async () => {
    const { service, getProjectionsFromCache } = projectionStubs(
      snapshot(4, LIVE_VIEW, true),
      snapshot(4, CACHE_VIEW, true),
    )
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1', header: LIVE_HEADER }),
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })
})

describe('createUsageReader 降级与边界', () => {
  it('空会话 id 返回不可读读数并跳过 seams', async () => {
    const liveSession = vi.fn(() => undefined)
    const readLog = vi.fn(async () => undefined)
    const resolveHeader = vi.fn(async () => undefined)
    const projections = vi.fn(() => undefined)
    const reading = await createUsageReader(
      makeSeams({
        liveSession,
        readLog,
        resolveHeader,
        projections,
      }),
    ).read('')

    expect(reading).toMatchObject({
      sessionId: '',
      asOf: NOW,
      seqFrom: 0,
      seqTo: -1,
      turns: 0,
      steps: 0,
      reasoningState: 'unreported',
    })
    expect(reading.buckets).toEqual(ZERO_BUCKETS)
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
    expect(liveSession).not.toHaveBeenCalled()
    expect(readLog).not.toHaveBeenCalled()
    expect(resolveHeader).not.toHaveBeenCalled()
    expect(projections).not.toHaveBeenCalled()
  })

  it('所有 seam 抛错时返回不可读读数且不向调用方抛错', async () => {
    const reading = await createUsageReader(
      makeSeams({
        now: () => {
          throw new Error('now failed')
        },
        liveSession: () => {
          throw new Error('live failed')
        },
        resolveHeader: async () => {
          throw new Error('header failed')
        },
        readLog: async () => {
          throw new Error('log failed')
        },
        projections: () => {
          throw new Error('projections failed')
        },
      }),
    ).read('s1')

    expect(reading.sessionId).toBe('s1')
    expect(Number.isFinite(reading.asOf)).toBe(true)
    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(-1)
    expect(reading.buckets).toEqual(ZERO_BUCKETS)
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['none'],
      gaps: ['unreadable-session'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
  })

  it('readLog 抛错但 live 投影可用时降级为 events-unavailable 读数', async () => {
    const { service } = projectionStubs(snapshot(6, LIVE_VIEW), undefined)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => {
          throw new Error('corrupt session')
        },
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.seqTo).toBe(6)
    expect(reading.turns).toBe(0)
    expect(reading.steps).toBe(0)
    expect(reading.buckets).toEqual(LIVE_VIEW)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['projection'],
      gaps: ['events-unavailable'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading).not.toHaveProperty('routes')
  })

  it('projection 服务方法抛错且 liveSession 抛错时仍由事件折叠给出读数', async () => {
    const service: SessionProjectionsLike = {
      getProjections: () => {
        throw new Error('live projection failed')
      },
      getProjectionsFromCache: () => {
        throw new Error('cache projection failed')
      },
    }
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => {
          throw new Error('live session failed')
        },
        readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
        projections: () => service,
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })

  it('resolveHeader 抛错时仍由事件折叠给出读数', async () => {
    const reading = await createUsageReader(
      makeSeams({
        resolveHeader: async () => {
          throw new Error('header failed')
        },
        readLog: async () => ({ events: completeEvents }),
      }),
    ).read('s1')

    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.seqTo).toBe(4)
  })
  it('readLog 缺失或返回畸形形状时按事件不可读处理并由可用投影兜底', async () => {
    const cases: Array<{ label: string; readLog?: () => Promise<unknown> }> = [
      { label: '方法缺失' },
      { label: '返回 undefined', readLog: async () => undefined },
      { label: '返回 null', readLog: async () => null },
      { label: '返回非对象', readLog: async () => 'not-a-log' },
      { label: '缺少 events', readLog: async () => ({ header: LOG_HEADER }) },
      { label: 'events 非数组', readLog: async () => ({ header: LOG_HEADER, events: 'not-an-array' }) },
      { label: 'events 为 null', readLog: async () => ({ header: LOG_HEADER, events: null }) },
    ]
    for (const testCase of cases) {
      const { service, getProjections } = projectionStubs(snapshot(9, LIVE_VIEW), undefined)
      const seams = makeSeams({
        liveSession: () => ({ id: 's1' }),
        projections: () => service,
      })
      if (testCase.readLog === undefined) delete (seams as Partial<UsageReaderSeams>).readLog
      else seams.readLog = testCase.readLog as unknown as UsageReaderSeams['readLog']
      const reading = await createUsageReader(seams).read('s1')

      expect(getProjections, testCase.label).toHaveBeenCalledTimes(1)
      expect(reading, testCase.label).toMatchObject({
        sessionId: 's1',
        asOf: NOW,
        seqFrom: 0,
        seqTo: 9,
        turns: 0,
        steps: 0,
        reasoningState: 'unreported',
      })
      expect(reading.buckets, testCase.label).toEqual(LIVE_VIEW)
      expect('reasoningTokens' in reading.buckets, testCase.label).toBe(false)
      expect(reading, testCase.label).not.toHaveProperty('reasoningRatio')
      expect(reading, testCase.label).not.toHaveProperty('routes')
      expect(reading.coverage, testCase.label).toEqual({
        complete: false,
        sources: ['projection'],
        gaps: ['events-unavailable'],
        usageReports: 0,
        reasoningReports: 0,
        completeTurns: 0,
        excludedTurns: 0,
      })
    }
  })

  it('liveSession 返回非对象句柄时忽略该句柄并回退缓存投影', async () => {
    for (const live of ['not-a-session', 42, true]) {
      const { service, getProjections, getProjectionsFromCache } = projectionStubs(
        snapshot(4, LIVE_VIEW),
        snapshot(4, CACHE_VIEW),
      )
      const reading = await createUsageReader(
        makeSeams({
          liveSession: () => live as unknown as SessionHandle,
          readLog: async () => ({ header: LOG_HEADER, events: completeEvents }),
          projections: () => service,
        }),
      ).read('s1')

      expect(getProjections).not.toHaveBeenCalled()
      expect(getProjectionsFromCache).toHaveBeenCalledTimes(1)
      expect(reading.coverage.sources).toEqual(['projection-cache'])
      expect(reading.seqFrom).toBe(0)
      expect(reading.seqTo).toBe(4)
      expect(reading.buckets).toEqual({ ...CACHE_VIEW, reasoningTokens: 2 })
    }
  })
})

describe('createUsageReader reasoning 与 routes 归集', () => {
  it('部分完整轮缺 reasoning 时整体省略 reasoningTokens 与 reasoningRatio', async () => {
    const events = withSeq([
      ...realTurn(1, [['openai', 'gpt-4', usage(10, 5, { reasoningTokens: 3 })]]),
      ...realTurn(2, [['anthropic', 'claude', usage(20, 8)]]),
    ])
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events }),
      }),
    ).read('s1')

    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(9)
    expect(reading.turns).toBe(2)
    expect(reading.steps).toBe(2)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 30,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 13,
    })
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading.routes).toEqual([
      { provider: 'openai', model: 'gpt-4' },
      { provider: 'anthropic', model: 'claude' },
    ])
    expect(reading.reasoningState).toBe('unreported')
    expect(reading.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 2,
      reasoningReports: 1,
      completeTurns: 2,
      excludedTurns: 0,
    })
  })

  it('未闭合轮次的 reasoning 与 routes 不计入，complete 为 false 且省略 reasoningRatio', async () => {
    const events = withSeq([
      ...realTurn(1, [['openai', 'gpt-4', usage(10, 5, { reasoningTokens: 3 })]]),
      { type: 'turn/start', data: { turn: 2 } },
      {
        type: 'assistant/message',
        data: {
          turn: 2,
          step: 1,
          usage: usage(20, 8, { reasoningTokens: 4 }),
          message: { source: { provider: 'anthropic', model: 'claude' } },
        },
      },
    ])
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events }),
      }),
    ).read('s1')

    expect(reading.seqTo).toBe(6)
    expect(reading.turns).toBe(2)
    expect(reading.steps).toBe(2)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 30,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 13,
      reasoningTokens: 3,
    })
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])
    expect(reading.reasoningState).toBe('reported')
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['events'],
      gaps: ['incomplete-turns'],
      usageReports: 2,
      reasoningReports: 2,
      completeTurns: 1,
      excludedTurns: 1,
    })
  })

  it('reasoning 已上报但 outputTokens 为 0 时省略 reasoningRatio', async () => {
    const events = withSeq(realTurn(1, [['openai', 'gpt-4', usage(5, 0, { reasoningTokens: 0 })]]))
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events }),
      }),
    ).read('s1')

    expect(reading.buckets).toEqual({
      uncachedInputTokens: 5,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
    })
    expect(reading.coverage.complete).toBe(true)
    expect(reading.reasoningState).toBe('reported')
    expect(reading).not.toHaveProperty('reasoningRatio')
    expect(reading.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])
  })

  it('完整轮缺路由归因时聚合不给出 routes，已证明的 reasoning 与 ratio 保留', async () => {
    const events = withSeq([
      { type: 'turn/start', data: { turn: 1 } },
      { type: 'step/start', data: { turn: 1, step: 1 } },
      {
        type: 'assistant/message',
        data: {
          turn: 1,
          step: 1,
          usage: usage(10, 5, { reasoningTokens: 3 }),
          message: { source: { provider: '', model: '' } },
        },
      },
      { type: 'step/end', data: { turn: 1, step: 1 } },
      { type: 'turn/end', data: { turn: 1 } },
    ])
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events }),
      }),
    ).read('s1')

    expect(reading.coverage.complete).toBe(true)
    expect(reading.reasoningState).toBe('reported')
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 10,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 5,
      reasoningTokens: 3,
    })
    expect(reading.reasoningRatio).toBeCloseTo(3 / 5)
    expect(reading).not.toHaveProperty('routes')
  })

  it('事件按 seq 排序后再折叠且不修改入参数组', async () => {
    const events: SessionEventLike[] = [
      {
        type: 'assistant/message',
        seq: 6,
        data: { turn: 1, step: 1, usage: usage(30, 15) },
      },
      {
        type: 'assistant/message',
        seq: 5,
        data: { turn: 1, step: 1, usage: usage(10, 5) },
      },
    ]
    const reading = await createUsageReader(
      makeSeams({
        readLog: async () => ({ events }),
      }),
    ).read('s1')

    expect(events.map((event) => event.seq)).toEqual([6, 5])
    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(6)
    expect(reading.turns).toBe(1)
    expect(reading.steps).toBe(1)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 30,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 15,
    })
    expect(reading.coverage).toEqual({
      complete: false,
      sources: ['events'],
      gaps: ['unproven-turns'],
      usageReports: 2,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 1,
    })
  })

  it('缺 seq 的事件以数组下标作为尾部水位兜底', async () => {
    const events = realTurn(1, [['openai', 'gpt-4', usage(7, 3, { reasoningTokens: 2 })]])
    const { service, getProjections } = projectionStubs(snapshot(3, LIVE_VIEW), undefined)
    const reading = await createUsageReader(
      makeSeams({
        liveSession: () => ({ id: 's1' }),
        readLog: async () => ({ events }),
        projections: () => service,
      }),
    ).read('s1')

    expect(getProjections).toHaveBeenCalledTimes(1)
    expect(reading.seqFrom).toBe(0)
    expect(reading.seqTo).toBe(4)
    expect(reading.coverage.sources).toEqual(['events'])
    expect(reading.coverage.complete).toBe(true)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })

  it('重复查询幂等且每次读取重新取事件，不保留常驻事件副本', async () => {
    const firstEvents = withSeq(realTurn(1, [['openai', 'gpt-4', usage(10, 5, { reasoningTokens: 2 })]]))
    const secondEvents = withSeq(realTurn(1, [['openai', 'gpt-4', usage(10, 8, { reasoningTokens: 2 })]]))
    const readLog = vi.fn(async () => ({
      events: readLog.mock.calls.length === 1 ? firstEvents : secondEvents,
    }))
    const reader = createUsageReader(makeSeams({ readLog }))

    const first = await reader.read('s1')
    const second = await reader.read('s1')
    const third = await reader.read('s1')

    expect(readLog).toHaveBeenCalledTimes(3)
    expect(readLog).toHaveBeenNthCalledWith(1, 's1')
    expect(readLog).toHaveBeenNthCalledWith(2, 's1')
    expect(readLog).toHaveBeenNthCalledWith(3, 's1')
    expect(first.buckets.outputTokens).toBe(5)
    expect(second.buckets.outputTokens).toBe(8)
    expect(third).toEqual(second)
  })
})

describe('createUsageReader 有界 delta 与窗口差分', () => {
  const turn1 = (): SessionEventLike[] => realTurn(1, [['openai', 'gpt-4', usage(7, 3, { reasoningTokens: 2 })]])

  it('首次 delta 以 0 为基线返回全日志窗口并省略 routes 与 reasoningRatio', async () => {
    const events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const reading = await reader.read('s1', { delta: true })

    expect(reading).toMatchObject({ seqFrom: 0, seqTo: 4, turns: 1, steps: 1, reasoningState: 'reported' })
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
    expect(reading.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(reading).not.toHaveProperty('routes')
    expect(reading).not.toHaveProperty('reasoningRatio')
  })

  it('后续 delta 以 prev.seqTo+1 为窗口起点差分四桶并仅统计新事件样本', async () => {
    let events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first.seqTo).toBe(4)

    events = withSeq([
      ...turn1(),
      ...realTurn(2, [
        ['anthropic', 'claude', usage(10, 4, { cacheReadTokens: 2, cacheWriteTokens: 1, reasoningTokens: 1 })],
        ['openai', 'gpt-4', usage(5, 2, { cacheReadTokens: 3, cacheWriteTokens: 4, reasoningTokens: 1 })],
      ]),
    ])
    const second = await reader.read('s1', { delta: true })

    expect(second).toMatchObject({ seqFrom: 5, seqTo: 12, turns: 1, steps: 2, reasoningState: 'reported' })
    expect(second.buckets).toEqual({
      uncachedInputTokens: 15,
      cacheReadTokens: 5,
      cacheWriteTokens: 5,
      outputTokens: 6,
      reasoningTokens: 2,
    })
    expect(second.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 2,
      reasoningReports: 2,
      completeTurns: 2,
      excludedTurns: 0,
    })
    expect(second).not.toHaveProperty('routes')
    expect(second).not.toHaveProperty('reasoningRatio')
  })

  it('空窗口返回四桶 0、计数 0 且 seqFrom 大于 seqTo', async () => {
    const events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    await reader.read('s1', { delta: true })
    const empty = await reader.read('s1', { delta: true })

    expect(empty.seqFrom).toBe(5)
    expect(empty.seqTo).toBe(4)
    expect(empty.seqFrom).toBeGreaterThan(empty.seqTo)
    expect(empty.turns).toBe(0)
    expect(empty.steps).toBe(0)
    expect(empty.buckets).toEqual(ZERO_BUCKETS)
    expect('reasoningTokens' in empty.buckets).toBe(false)
    expect(empty.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(empty).not.toHaveProperty('routes')
    expect(empty).not.toHaveProperty('reasoningRatio')
  })

  it('非 delta 累计读取不建立基线，随后首次 delta 仍返回全日志窗口', async () => {
    const events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const cumulative = await reader.read('s1', { delta: false })
    expect(cumulative.seqFrom).toBe(0)
    expect(cumulative.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])
    expect(cumulative.reasoningRatio).toBeCloseTo(2 / 3)
    const implicit = await reader.read('s1')
    expect(implicit.routes).toEqual([{ provider: 'openai', model: 'gpt-4' }])

    const delta = await reader.read('s1', { delta: true })

    expect(delta.seqFrom).toBe(0)
    expect(delta.seqTo).toBe(4)
    expect(delta.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
    expect(delta.turns).toBe(1)
    expect(delta.steps).toBe(1)
    expect(delta.coverage).toMatchObject({ usageReports: 1, reasoningReports: 1 })
    expect(delta).not.toHaveProperty('routes')
    expect(delta).not.toHaveProperty('reasoningRatio')
  })

  it('delta:false 与默认累计读取不消耗游标，后续 delta 仅包含新窗口', async () => {
    let events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first.seqTo).toBe(4)

    events = withSeq([...turn1(), ...realTurn(2, [['anthropic', 'claude', usage(4, 1, { reasoningTokens: 1 })]])])
    const cumulative = await reader.read('s1', { delta: false })
    expect(cumulative.seqFrom).toBe(0)
    expect(cumulative.seqTo).toBe(9)
    expect(cumulative.turns).toBe(2)
    expect(cumulative.routes).toEqual([
      { provider: 'openai', model: 'gpt-4' },
      { provider: 'anthropic', model: 'claude' },
    ])
    expect(cumulative.reasoningRatio).toBeCloseTo(3 / 4)
    const alsoCumulative = await reader.read('s1')
    expect(alsoCumulative.buckets).toEqual(cumulative.buckets)

    const after = await reader.read('s1', { delta: true })
    expect(after).toMatchObject({ seqFrom: 5, seqTo: 9, turns: 1, steps: 1 })
    expect(after.buckets).toEqual({
      uncachedInputTokens: 4,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
      reasoningTokens: 1,
    })
    expect(after.coverage).toMatchObject({
      complete: true,
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 2,
      excludedTurns: 0,
    })
  })

  it('后代或其他会话的读取不推进目标游标', async () => {
    const logs = new Map<string, SessionEventLike[]>([
      ['parent', withSeq(turn1())],
      ['child', withSeq(realTurn(1, [['openai', 'gpt-4', usage(5, 2, { reasoningTokens: 1 })]]))],
      ['other', withSeq(realTurn(1, [['openai', 'gpt-4', usage(1, 1, { reasoningTokens: 1 })]]))],
    ])
    const reader = createUsageReader(makeSeams({ readLog: async (id: string) => ({ events: logs.get(id) ?? [] }) }))

    const parentFirst = await reader.read('parent', { delta: true })
    expect(parentFirst.seqTo).toBe(4)
    const childCumulative = await reader.read('child', { delta: false })
    expect(childCumulative.seqFrom).toBe(0)
    expect(childCumulative.turns).toBe(1)
    const otherFirst = await reader.read('other', { delta: true })
    expect(otherFirst.seqFrom).toBe(0)

    logs.set(
      'parent',
      withSeq([...turn1(), ...realTurn(2, [['anthropic', 'claude', usage(4, 1, { reasoningTokens: 1 })]])]),
    )
    logs.set(
      'child',
      withSeq([
        ...realTurn(1, [['openai', 'gpt-4', usage(5, 2, { reasoningTokens: 1 })]]),
        ...realTurn(2, [['anthropic', 'claude', usage(2, 1, { reasoningTokens: 1 })]]),
      ]),
    )

    const parentSecond = await reader.read('parent', { delta: true })
    expect(parentSecond).toMatchObject({ seqFrom: 5, seqTo: 9, turns: 1, steps: 1 })
    expect(parentSecond.buckets).toEqual({
      uncachedInputTokens: 4,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
      reasoningTokens: 1,
    })

    const childFirstDelta = await reader.read('child', { delta: true })
    expect(childFirstDelta).toMatchObject({ seqFrom: 0, seqTo: 9, turns: 2, steps: 2 })
    expect(childFirstDelta.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
  })

  it('空日志 delta 后基线为 none，新增完整轮时给出当前 reasoning 值', async () => {
    let events: SessionEventLike[] = []
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first).toMatchObject({ seqFrom: 0, seqTo: -1, turns: 0, steps: 0 })
    expect(first.buckets).toEqual(ZERO_BUCKETS)
    expect(first.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 0,
      excludedTurns: 0,
    })
    expect(first).not.toHaveProperty('routes')

    events = withSeq(turn1())
    const second = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 0, seqTo: 4, turns: 1, steps: 1, reasoningState: 'reported' })
    expect(second.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
    expect(second.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(second).not.toHaveProperty('routes')
    expect(second).not.toHaveProperty('reasoningRatio')
  })

  it('基线 reasoning 未上报时即使当前已上报也省略 delta 的 reasoningTokens', async () => {
    let events = withSeq(realTurn(1, [['openai', 'gpt-4', usage(10, 5, { reasoningTokens: 2 })]]).slice(0, -1))
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first).toMatchObject({ seqFrom: 0, seqTo: 3, turns: 1, steps: 1, reasoningState: 'unreported' })
    expect(first.buckets).toEqual({
      uncachedInputTokens: 10,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 5,
    })
    expect(first.coverage).toMatchObject({
      complete: false,
      gaps: ['incomplete-turns'],
      usageReports: 1,
      reasoningReports: 1,
      completeTurns: 0,
      excludedTurns: 1,
    })

    events = withSeq(realTurn(1, [['openai', 'gpt-4', usage(10, 5, { reasoningTokens: 2 })]]))
    const second = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 4, seqTo: 4, turns: 0, steps: 0, reasoningState: 'reported' })
    expect(second.buckets).toEqual(ZERO_BUCKETS)
    expect('reasoningTokens' in second.buckets).toBe(false)
    expect(second.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 1,
      excludedTurns: 0,
    })
    expect(second).not.toHaveProperty('routes')
    expect(second).not.toHaveProperty('reasoningRatio')
  })

  it('当前 reasoning 未上报时省略 delta 的 reasoningTokens 与 routes/ratio', async () => {
    let events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first.buckets.reasoningTokens).toBe(2)

    events = withSeq([...turn1(), ...realTurn(2, [['anthropic', 'claude', usage(4, 1)]])])
    const second = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 5, seqTo: 9, turns: 1, steps: 1, reasoningState: 'unreported' })
    expect(second.buckets).toEqual({
      uncachedInputTokens: 4,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
    })
    expect(second.coverage).toEqual({
      complete: true,
      sources: ['events'],
      gaps: [],
      usageReports: 1,
      reasoningReports: 0,
      completeTurns: 2,
      excludedTurns: 0,
    })
    expect(second).not.toHaveProperty('routes')
    expect(second).not.toHaveProperty('reasoningRatio')
  })

  it('首次 delta 且当前 reasoning 未上报时省略 reasoningTokens', async () => {
    const events = withSeq(realTurn(1, [['openai', 'gpt-4', usage(4, 1)]]))
    const reading = await createUsageReader(makeSeams({ readLog: async () => ({ events }) })).read('s1', {
      delta: true,
    })

    expect(reading.buckets).toEqual({
      uncachedInputTokens: 4,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
    })
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading).not.toHaveProperty('routes')
    expect(reading).not.toHaveProperty('reasoningRatio')
  })

  it('delta 的 complete 与 gaps 沿用当前累计完整度判据', async () => {
    const events = withSeq([
      ...turn1(),
      { type: 'turn/start', data: { turn: 2 } },
      {
        type: 'assistant/message',
        data: {
          turn: 2,
          step: 1,
          usage: usage(5, 2, { reasoningTokens: 1 }),
          message: { source: { provider: 'anthropic', model: 'claude' } },
        },
      },
    ])
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first).toMatchObject({ seqFrom: 0, seqTo: 6, turns: 2, steps: 2 })
    expect(first.buckets).toEqual({
      uncachedInputTokens: 12,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 5,
      reasoningTokens: 2,
    })
    expect(first.coverage).toMatchObject({
      complete: false,
      gaps: ['incomplete-turns'],
      completeTurns: 1,
      excludedTurns: 1,
    })

    const second = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 7, seqTo: 6, turns: 0, steps: 0 })
    expect(second.buckets).toEqual(ZERO_BUCKETS)
    expect(second.coverage).toMatchObject({
      complete: false,
      gaps: ['incomplete-turns'],
      usageReports: 0,
      reasoningReports: 0,
      completeTurns: 1,
      excludedTurns: 1,
    })
  })

  it('事件与采样异常时 delta 不抛错并跳过非法样本', async () => {
    const malformed = [
      {
        type: 'assistant/message',
        seq: 5,
        data: {
          turn: 1,
          step: 2,
          usage: { inputTokens: 'bad', outputTokens: null, cacheReadTokens: 0, cacheWriteTokens: 0 },
        },
      },
      null,
    ] as unknown as SessionEventLike[]
    let events = [...withSeq(turn1()), ...malformed]
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const first = await reader.read('s1', { delta: true })
    expect(first).toMatchObject({ seqFrom: 0, seqTo: 6, turns: 1, steps: 1 })
    expect(first.buckets).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
      reasoningTokens: 2,
    })
    expect(first.coverage).toMatchObject({ usageReports: 1, reasoningReports: 1 })

    events = [...events, ...withSeq(realTurn(2, [['anthropic', 'claude', usage(5, 2, { reasoningTokens: 1 })]]), 7)]
    const second = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 7, seqTo: 11, turns: 1, steps: 1 })
    expect(second.buckets).toEqual({
      uncachedInputTokens: 5,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 2,
      reasoningTokens: 1,
    })
    expect(second.coverage).toMatchObject({ usageReports: 1, reasoningReports: 1, complete: true })
  })

  it('同一日志重复累计查询与重复 delta 查询均幂等', async () => {
    const events = withSeq(turn1())
    const reader = createUsageReader(makeSeams({ readLog: async () => ({ events }) }))

    const cumulativeA = await reader.read('s1', { delta: false })
    const cumulativeB = await reader.read('s1', { delta: false })
    expect(cumulativeB).toEqual(cumulativeA)

    const first = await reader.read('s1', { delta: true })
    expect(first.seqFrom).toBe(0)
    expect(first.buckets.reasoningTokens).toBe(2)

    const second = await reader.read('s1', { delta: true })
    const third = await reader.read('s1', { delta: true })
    expect(second).toMatchObject({ seqFrom: 5, seqTo: 4, turns: 0, steps: 0 })
    expect(second.buckets).toEqual(ZERO_BUCKETS)
    expect(third).toEqual(second)

    const cumulativeC = await reader.read('s1', { delta: false })
    expect(cumulativeC).toEqual(cumulativeA)
  })

  it('超过 256 个会话后淘汰最久未使用项，并刷新被再次 delta 读取的会话', async () => {
    const logs = new Map<string, SessionEventLike[]>()
    for (let index = 0; index < 256; index += 1) {
      logs.set(`s${index}`, withSeq(realTurn(1, [['openai', 'gpt-4', usage(1, 1, { reasoningTokens: 1 })]])))
    }
    const reader = createUsageReader(makeSeams({ readLog: async (id: string) => ({ events: logs.get(id) ?? [] }) }))

    for (let index = 0; index < 256; index += 1) {
      const reading = await reader.read(`s${index}`, { delta: true })
      expect(reading.seqFrom).toBe(0)
      expect(reading.seqTo).toBe(4)
      expect(reading.buckets.outputTokens).toBe(1)
    }

    const refreshed = await reader.read('s0', { delta: true })
    expect(refreshed.seqFrom).toBe(5)
    expect(refreshed.seqTo).toBe(4)
    expect(refreshed.buckets).toEqual(ZERO_BUCKETS)

    logs.set('s256', withSeq(realTurn(1, [['openai', 'gpt-4', usage(2, 2, { reasoningTokens: 1 })]])))
    const added = await reader.read('s256', { delta: true })
    expect(added.seqFrom).toBe(0)
    expect(added.buckets.outputTokens).toBe(2)

    const s0After = await reader.read('s0', { delta: true })
    expect(s0After.seqFrom).toBe(5)
    expect(s0After.buckets).toEqual(ZERO_BUCKETS)

    const s1Reset = await reader.read('s1', { delta: true })
    expect(s1Reset).toMatchObject({ seqFrom: 0, seqTo: 4, turns: 1, steps: 1 })
    expect(s1Reset.buckets).toEqual({
      uncachedInputTokens: 1,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
      reasoningTokens: 1,
    })
    const s1Again = await reader.read('s1', { delta: true })
    expect(s1Again.seqFrom).toBe(5)
    expect(s1Again.buckets).toEqual(ZERO_BUCKETS)

    const s2Reset = await reader.read('s2', { delta: true })
    expect(s2Reset).toMatchObject({ seqFrom: 0, seqTo: 4, turns: 1, steps: 1 })
    expect(s2Reset.buckets.outputTokens).toBe(1)
  })

  it('累计读取不刷新 LRU 顺序，最久未使用会话仍会被淘汰重置', async () => {
    const logs = new Map<string, SessionEventLike[]>()
    for (let index = 0; index < 256; index += 1) {
      logs.set(`s${index}`, withSeq(realTurn(1, [['openai', 'gpt-4', usage(1, 1, { reasoningTokens: 1 })]])))
    }
    const reader = createUsageReader(makeSeams({ readLog: async (id: string) => ({ events: logs.get(id) ?? [] }) }))

    for (let index = 0; index < 256; index += 1) {
      await reader.read(`s${index}`, { delta: true })
    }
    const cumulative = await reader.read('s0', { delta: false })
    expect(cumulative.seqFrom).toBe(0)
    expect(cumulative.buckets.outputTokens).toBe(1)

    logs.set('s256', withSeq(realTurn(1, [['openai', 'gpt-4', usage(2, 2, { reasoningTokens: 1 })]])))
    await reader.read('s256', { delta: true })
    const s0Delta = await reader.read('s0', { delta: true })
    expect(s0Delta).toMatchObject({ seqFrom: 0, seqTo: 4, turns: 1, steps: 1 })
    expect(s0Delta.buckets).toEqual({
      uncachedInputTokens: 1,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 1,
      reasoningTokens: 1,
    })
  })
})
