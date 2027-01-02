/**
 * usage-fold 的 O(1) 四桶折叠与窗口样本统计单测：v1/v2 usage 形状、同键同值/替换、retry 与 finish 关槽、
 * 样本计数与 seq 窗口、畸形事件跳过、纯函数幂等；纯内存。
 *
 * @module dsh-cost-panel/tests/host/behaviors/usage-fold
 */
import { describe, expect, it } from 'vitest'
import type { SessionEventLike, StreamRecordLike, UsageSampleLike } from '../../../src/host/behaviors/event-source.ts'
import {
  foldUsageEvents,
  summarizeUsageSamples,
  type FourBucketTotals,
  type UsageSampleSummary,
} from '../../../src/host/behaviors/usage-fold.ts'

/** 实测样例（deepseek-v4-flash）：四桶 + reasoning。 */
const FLASH_USAGE: UsageSampleLike = {
  inputTokens: 6498,
  outputTokens: 668,
  totalTokens: 24062,
  cacheReadTokens: 16896,
  reasoningTokens: 622,
}

const FLASH_USAGE_NEXT: UsageSampleLike = {
  inputTokens: 100,
  outputTokens: 10,
  cacheReadTokens: 20,
  cacheWriteTokens: 3,
}

const FLASH_BUCKETS: FourBucketTotals = {
  uncachedInputTokens: 6498,
  cacheReadTokens: 16896,
  cacheWriteTokens: 0,
  outputTokens: 668,
}

const ZERO_BUCKETS: FourBucketTotals = {
  uncachedInputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
}

const ZERO_SUMMARY: UsageSampleSummary = {
  usageReports: 0,
  reasoningReports: 0,
  turns: 0,
  steps: 0,
}

function usageChunk(usage: unknown): StreamRecordLike {
  return { type: 'chunk', chunk: { type: 'usage', usage } }
}

function finishChunk(): StreamRecordLike {
  return { type: 'chunk', chunk: { type: 'finish' } }
}

function messageEvent(seq: number, turn: number, step: number, usage: unknown): SessionEventLike {
  return { type: 'assistant/message', seq, data: { turn, step, usage } }
}

function attemptEvent(
  seq: number,
  turn: number,
  step: number,
  usage: unknown,
  opts: { finish?: boolean } = {},
): SessionEventLike {
  const stream: StreamRecordLike[] = [{ type: 'chunk', chunk: { type: 'text-delta', text: 'hi' } }, usageChunk(usage)]
  if (opts.finish === true) stream.push(finishChunk())
  return { type: 'assistant/attempt', seq, data: { turn, step, stream } }
}

function retryEvent(seq: number, turn: number, step: number): SessionEventLike {
  return { type: 'llm/retry-started', seq, data: { turn, step } }
}

describe('foldUsageEvents · 四桶与宿主 tokenUsage 投影语义', () => {
  it('v1 data.usage 与 v2 stream 尾部 usage chunk 得到同一四桶', () => {
    const v1 = foldUsageEvents([messageEvent(1, 0, 0, FLASH_USAGE)])
    const v2 = foldUsageEvents([attemptEvent(1, 0, 0, FLASH_USAGE)])
    expect(v1).toEqual(FLASH_BUCKETS)
    expect(v2).toEqual(v1)
  })

  it('assistant/message 无 data.usage 时取 stream 尾部 usage chunk，有 data.usage 时不回落 stream', () => {
    const streamOnly: SessionEventLike = {
      type: 'assistant/message',
      seq: 1,
      data: {
        turn: 0,
        step: 0,
        stream: [
          usageChunk({ inputTokens: 1, outputTokens: 1 }),
          { type: 'meta', chunk: { type: 'usage', usage: { inputTokens: 99, outputTokens: 99 } } },
          { type: 'chunk', chunk: { type: 'text-delta', text: 'hi' } },
          usageChunk(FLASH_USAGE),
        ],
      },
    }
    expect(foldUsageEvents([streamOnly])).toEqual(FLASH_BUCKETS)

    const direct: SessionEventLike = {
      type: 'assistant/message',
      seq: 1,
      data: { turn: 0, step: 0, usage: { inputTokens: 12, outputTokens: 3 }, stream: [usageChunk(FLASH_USAGE)] },
    }
    expect(foldUsageEvents([direct])).toEqual({
      uncachedInputTokens: 12,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 3,
    })
  })

  it('同一 fixture 的折叠四桶与宿主 tokenUsage 投影 wire view 相等', () => {
    const A: UsageSampleLike = { inputTokens: 100, outputTokens: 20, cacheReadTokens: 10, cacheWriteTokens: 5 }
    const B: UsageSampleLike = { inputTokens: 30, outputTokens: 4, reasoningTokens: 2 }
    const C: UsageSampleLike = { inputTokens: 40, outputTokens: 6, cacheReadTokens: 1, cacheWriteTokens: 2 }
    const D: UsageSampleLike = { inputTokens: 50, outputTokens: 7 }
    const E: UsageSampleLike = { inputTokens: 5, outputTokens: 3, cacheReadTokens: 4, cacheWriteTokens: 1 }
    const F: UsageSampleLike = { inputTokens: 7, outputTokens: 2 }
    const G: UsageSampleLike = { inputTokens: 9, outputTokens: 8, cacheReadTokens: 6, cacheWriteTokens: 3 }
    const H: UsageSampleLike = { inputTokens: 11, outputTokens: 12, cacheReadTokens: 13, cacheWriteTokens: 14 }

    const fixture: SessionEventLike[] = [
      messageEvent(1, 0, 0, A),
      attemptEvent(2, 0, 1, B),
      attemptEvent(3, 0, 1, { ...B }),
      attemptEvent(4, 0, 1, C),
      attemptEvent(5, 0, 1, D, { finish: true }),
      attemptEvent(6, 0, 1, { ...D }),
      retryEvent(7, 0, 1),
      attemptEvent(8, 0, 1, E),
      attemptEvent(9, 0, 1, { ...E }, { finish: true }),
      messageEvent(10, 1, 0, F),
      messageEvent(11, 1, 0, { ...F }),
      attemptEvent(12, 1, 0, G, { finish: true }),
      { type: 'turn/start', seq: 13, data: { turn: 2 } },
      messageEvent(14, 2, 0, H),
    ]

    const hostWireView: FourBucketTotals = {
      uncachedInputTokens: 225,
      cacheReadTokens: 33,
      cacheWriteTokens: 23,
      outputTokens: 57,
    }
    expect(foldUsageEvents(fixture)).toEqual(hostWireView)
  })

  it('同键同值不重复计', () => {
    const events = [messageEvent(1, 3, 1, FLASH_USAGE), messageEvent(2, 3, 1, { ...FLASH_USAGE })]
    expect(foldUsageEvents(events)).toEqual(FLASH_BUCKETS)
  })

  it('同键不同四桶替换，且不影响其它键的累计', () => {
    const replacement = [messageEvent(1, 3, 1, FLASH_USAGE), messageEvent(2, 3, 1, FLASH_USAGE_NEXT)]
    expect(foldUsageEvents(replacement)).toEqual({
      uncachedInputTokens: 100,
      cacheReadTokens: 20,
      cacheWriteTokens: 3,
      outputTokens: 10,
    })

    const otherKey = [
      messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 1 }),
      messageEvent(2, 1, 0, { inputTokens: 20, outputTokens: 2 }),
      messageEvent(3, 1, 0, { inputTokens: 30, outputTokens: 3 }),
    ]
    expect(foldUsageEvents(otherKey)).toEqual({
      uncachedInputTokens: 40,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 4,
    })
  })

  it('不同键追加；非相邻旧键按单槽语义作为新键追加', () => {
    const events = [
      messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 1 }),
      messageEvent(2, 0, 1, { inputTokens: 20, outputTokens: 2 }),
      messageEvent(3, 0, 0, { inputTokens: 5, outputTokens: 5 }),
    ]
    expect(foldUsageEvents(events)).toEqual({
      uncachedInputTokens: 35,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 8,
    })
  })

  it('llm/retry-started 命中当前槽时关槽，后续同键同值累加', () => {
    const closed = [
      messageEvent(1, 3, 1, { inputTokens: 10, outputTokens: 10 }),
      retryEvent(2, 3, 1),
      attemptEvent(3, 3, 1, { inputTokens: 10, outputTokens: 10 }),
    ]
    expect(foldUsageEvents(closed)).toEqual({
      uncachedInputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 20,
    })
  })

  it('llm/retry-started 未命中当前槽时不影响该槽', () => {
    const events = [
      messageEvent(1, 3, 1, { inputTokens: 10, outputTokens: 10 }),
      retryEvent(2, 9, 9),
      messageEvent(3, 3, 1, { inputTokens: 10, outputTokens: 10 }),
    ]
    expect(foldUsageEvents(events)).toEqual({
      uncachedInputTokens: 10,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 10,
    })
  })

  it('带 finish chunk 的 assistant/attempt 处理样本后关槽，后续同键累加', () => {
    const firstAttemptClosed = [
      attemptEvent(1, 0, 1, { inputTokens: 10, outputTokens: 10 }, { finish: true }),
      attemptEvent(2, 0, 1, { inputTokens: 10, outputTokens: 10 }),
      attemptEvent(3, 0, 1, { inputTokens: 10, outputTokens: 10 }),
    ]
    expect(foldUsageEvents(firstAttemptClosed)).toEqual({
      uncachedInputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 20,
    })

    const sameValueFinish = [
      attemptEvent(1, 0, 1, { inputTokens: 10, outputTokens: 10 }),
      attemptEvent(2, 0, 1, { inputTokens: 10, outputTokens: 10 }, { finish: true }),
      attemptEvent(3, 0, 1, { inputTokens: 10, outputTokens: 10 }),
    ]
    expect(foldUsageEvents(sameValueFinish)).toEqual({
      uncachedInputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 20,
    })
  })

  it('assistant/message 内的 finish chunk 不关槽', () => {
    const messageWithFinish: SessionEventLike = {
      type: 'assistant/message',
      seq: 1,
      data: { turn: 0, step: 0, stream: [usageChunk(FLASH_USAGE), finishChunk()] },
    }
    const events = [messageWithFinish, messageEvent(2, 0, 0, FLASH_USAGE)]
    expect(foldUsageEvents(events)).toEqual(FLASH_BUCKETS)
  })

  it('finish attempt 缺合法样本时不关槽', () => {
    const events: SessionEventLike[] = [
      messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 10 }),
      { type: 'assistant/attempt', seq: 2, data: { turn: 0, step: 0, stream: [finishChunk()] } },
      messageEvent(3, 0, 0, { inputTokens: 20, outputTokens: 20 }),
    ]
    expect(foldUsageEvents(events)).toEqual({
      uncachedInputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 20,
    })
  })

  it('畸形/缺字段事件与样本跳过、不抛错', () => {
    const malformed: SessionEventLike[] = [
      null as unknown as SessionEventLike,
      undefined as unknown as SessionEventLike,
      'bad' as unknown as SessionEventLike,
      { type: 'assistant/message' },
      { type: 'assistant/message', data: null },
      { type: 'assistant/message', data: { turn: 0, step: 0, usage: null } },
      {
        type: 'assistant/message',
        data: { turn: 0, step: 0, usage: null, stream: [usageChunk(FLASH_USAGE)] },
      },
      { type: 'assistant/message', data: { turn: 0, step: 0, usage: 'bad' } },
      { type: 'assistant/message', data: { turn: 0, step: 0, usage: { outputTokens: 2 } } },
      { type: 'assistant/message', data: { turn: 0, step: 0, usage: { inputTokens: 1 } } },
      { type: 'assistant/message', data: { turn: 0, step: 0, usage: { inputTokens: Number.NaN, outputTokens: 2 } } },
      {
        type: 'assistant/message',
        data: { turn: 0, step: 0, usage: { inputTokens: 1, outputTokens: Number.POSITIVE_INFINITY } },
      },
      {
        type: 'assistant/message',
        data: { turn: 0, step: 0, usage: { inputTokens: 1, outputTokens: 2, cacheReadTokens: '3' } },
      },
      {
        type: 'assistant/message',
        data: { turn: '0' as unknown as number, step: 0, usage: { inputTokens: 1, outputTokens: 2 } },
      },
      {
        type: 'assistant/message',
        data: { turn: 0, step: Number.NaN, usage: { inputTokens: 1, outputTokens: 2 } },
      },
      {
        type: 'assistant/attempt',
        data: { turn: 0, step: 0, stream: 'bad' as unknown as readonly StreamRecordLike[] },
      },
      { type: 'assistant/attempt', data: { turn: 0, step: 0, stream: [] } },
      { type: 'assistant/attempt', data: { turn: 0, step: 0, stream: [{ type: 'chunk', chunk: null }] } },
      { type: 'llm/retry-started' },
      { type: 'llm/retry-started', data: null },
      { type: 'llm/retry-started', data: { turn: Number.NaN, step: 0 } },
      { type: 'turn/start', data: { turn: 0 } },
    ]
    expect(() => foldUsageEvents(malformed)).not.toThrow()
    expect(foldUsageEvents(malformed)).toEqual(ZERO_BUCKETS)
    expect(summarizeUsageSamples(malformed)).toEqual(ZERO_SUMMARY)

    const valid = { inputTokens: 7, outputTokens: 8 }
    expect(foldUsageEvents([...malformed, messageEvent(1, 0, 0, valid)])).toEqual({
      uncachedInputTokens: 7,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 8,
    })
    expect(summarizeUsageSamples([...malformed, messageEvent(1, 0, 0, valid)])).toEqual({
      usageReports: 1,
      reasoningReports: 0,
      turns: 1,
      steps: 1,
    })
  })

  it('纯函数幂等：同一事件序列重复折叠结果一致且不修改入参', () => {
    const events: SessionEventLike[] = [
      messageEvent(1, 0, 0, FLASH_USAGE),
      attemptEvent(2, 0, 1, { inputTokens: 5, outputTokens: 6 }),
      attemptEvent(3, 0, 1, { inputTokens: 5, outputTokens: 6 }, { finish: true }),
      retryEvent(4, 0, 1),
      messageEvent(5, 1, 0, FLASH_USAGE_NEXT),
    ]
    const snapshot = JSON.parse(JSON.stringify(events)) as SessionEventLike[]
    const firstFold = foldUsageEvents(events)
    const firstSummary = summarizeUsageSamples(events)
    expect(firstFold).toEqual({
      uncachedInputTokens: 6603,
      cacheReadTokens: 16916,
      cacheWriteTokens: 3,
      outputTokens: 684,
    })
    expect(firstSummary).toEqual({
      usageReports: 4,
      reasoningReports: 1,
      turns: 2,
      steps: 3,
    })
    expect(foldUsageEvents(events)).toEqual(firstFold)
    expect(summarizeUsageSamples(events, {})).toEqual(firstSummary)
    expect(summarizeUsageSamples(events, { minSeqExclusive: 1, maxSeqInclusive: 4 })).toEqual({
      usageReports: 2,
      reasoningReports: 0,
      turns: 1,
      steps: 1,
    })
    expect(JSON.parse(JSON.stringify(events))).toEqual(snapshot)
  })

  it('seq 乱序时按事件到达顺序折叠，不按 seq 排序', () => {
    const outOfOrder: SessionEventLike[] = [
      messageEvent(10, 0, 1, { inputTokens: 1, outputTokens: 1 }),
      messageEvent(2, 0, 1, { inputTokens: 5, outputTokens: 5 }),
    ]
    expect(foldUsageEvents(outOfOrder)).toEqual({
      uncachedInputTokens: 5,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 5,
    })

    const appended: SessionEventLike[] = [...outOfOrder, messageEvent(5, 0, 2, { inputTokens: 7, outputTokens: 3 })]
    expect(foldUsageEvents(appended)).toEqual({
      uncachedInputTokens: 12,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 8,
    })
  })

  it('只保留最近一个槽位：跨多个 (turn, step) 后旧键不常驻，重报旧键按新槽追加', () => {
    const events: SessionEventLike[] = []
    for (let step = 0; step < 200; step += 1) {
      events.push(messageEvent(step + 1, 0, step, { inputTokens: 1, outputTokens: 1 }))
    }
    expect(foldUsageEvents(events)).toEqual({
      uncachedInputTokens: 200,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 200,
    })
    events.push(messageEvent(201, 0, 0, { inputTokens: 5, outputTokens: 5 }))
    expect(foldUsageEvents(events)).toEqual({
      uncachedInputTokens: 205,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 205,
    })
  })
})

describe('summarizeUsageSamples · 样本统计与窗口', () => {
  it('usageReports 计合法样本，reasoningReports 仅计有限且 <= outputTokens 的可信 reasoning', () => {
    const events: SessionEventLike[] = [
      { type: 'turn/start', seq: 1, data: { turn: 0 } },
      attemptEvent(2, 0, 0, { inputTokens: 1, outputTokens: 10, reasoningTokens: 5 }),
      messageEvent(3, 0, 0, { inputTokens: 2, outputTokens: 10, reasoningTokens: 10 }),
      attemptEvent(4, 0, 0, { inputTokens: 3, outputTokens: 10, reasoningTokens: 11 }),
      attemptEvent(5, 0, 0, { inputTokens: 4, outputTokens: 10, reasoningTokens: 0 }),
      attemptEvent(6, 0, 0, { inputTokens: 5, outputTokens: 10 }),
      attemptEvent(7, 0, 0, { inputTokens: 6, outputTokens: 10, reasoningTokens: Number.NaN }),
      attemptEvent(8, 0, 1, { inputTokens: 7, outputTokens: 10, reasoningTokens: 3 }),
      attemptEvent(9, 1, 0, { inputTokens: 8, outputTokens: 10, reasoningTokens: 1 }),
    ]
    expect(summarizeUsageSamples(events)).toEqual({
      usageReports: 8,
      reasoningReports: 5,
      turns: 2,
      steps: 3,
    })
  })

  it('assistant/message 的 data.usage 优先于 stream usage chunk（样本统计同源）', () => {
    const event: SessionEventLike = {
      type: 'assistant/message',
      seq: 1,
      data: {
        turn: 0,
        step: 0,
        usage: { inputTokens: 1, outputTokens: 10 },
        stream: [usageChunk({ inputTokens: 99, outputTokens: 10, reasoningTokens: 5 })],
      },
    }
    expect(summarizeUsageSamples([event])).toEqual({
      usageReports: 1,
      reasoningReports: 0,
      turns: 1,
      steps: 1,
    })
    expect(foldUsageEvents([event])).toEqual({
      uncachedInputTokens: 1,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 10,
    })
  })

  it('样本窗口按 (minSeqExclusive, maxSeqInclusive] 过滤并只统计窗口内样本', () => {
    const events: SessionEventLike[] = [
      messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 10, reasoningTokens: 1 }),
      messageEvent(2, 0, 0, { inputTokens: 1, outputTokens: 10, reasoningTokens: 1 }),
      attemptEvent(3, 0, 1, { inputTokens: 1, outputTokens: 10 }),
      attemptEvent(4, 0, 2, { inputTokens: 1, outputTokens: 10, reasoningTokens: 4 }),
      messageEvent(5, 1, 0, { inputTokens: 1, outputTokens: 10, reasoningTokens: 1 }),
    ]
    expect(summarizeUsageSamples(events)).toEqual({
      usageReports: 5,
      reasoningReports: 4,
      turns: 2,
      steps: 4,
    })
    expect(summarizeUsageSamples(events, { minSeqExclusive: 2, maxSeqInclusive: 4 })).toEqual({
      usageReports: 2,
      reasoningReports: 1,
      turns: 1,
      steps: 2,
    })
    expect(summarizeUsageSamples(events, { maxSeqInclusive: 2 })).toEqual({
      usageReports: 2,
      reasoningReports: 2,
      turns: 1,
      steps: 1,
    })
    expect(summarizeUsageSamples(events, { minSeqExclusive: 4 })).toEqual({
      usageReports: 1,
      reasoningReports: 1,
      turns: 1,
      steps: 1,
    })
    expect(summarizeUsageSamples(events, { minSeqExclusive: 5, maxSeqInclusive: 5 })).toEqual(ZERO_SUMMARY)
    expect(summarizeUsageSamples([])).toEqual(ZERO_SUMMARY)
  })

  it('事件缺 seq 或 seq 非有限时用数组下标兜底，窗口按兜底 seq 过滤', () => {
    const events: SessionEventLike[] = [
      {
        type: 'assistant/message',
        data: { turn: 0, step: 0, usage: { inputTokens: 1, outputTokens: 10, reasoningTokens: 1 } },
      },
      {
        type: 'assistant/attempt',
        data: { turn: 0, step: 0, stream: [usageChunk({ inputTokens: 1, outputTokens: 10 })] },
      },
      {
        type: 'assistant/attempt',
        data: { turn: 0, step: 1, stream: [usageChunk({ inputTokens: 1, outputTokens: 10, reasoningTokens: 2 })] },
      },
      {
        type: 'assistant/message',
        data: { turn: 1, step: 0, usage: { inputTokens: 1, outputTokens: 10, reasoningTokens: 3 } },
      },
      {
        type: 'assistant/message',
        data: { turn: 1, step: 1, usage: { inputTokens: 1, outputTokens: 10, reasoningTokens: 4 } },
      },
    ]
    expect(summarizeUsageSamples(events)).toEqual({
      usageReports: 5,
      reasoningReports: 4,
      turns: 2,
      steps: 4,
    })
    expect(summarizeUsageSamples(events, { minSeqExclusive: 1, maxSeqInclusive: 3 })).toEqual({
      usageReports: 2,
      reasoningReports: 2,
      turns: 2,
      steps: 2,
    })
    expect(summarizeUsageSamples(events, { minSeqExclusive: -1, maxSeqInclusive: 0 })).toEqual({
      usageReports: 1,
      reasoningReports: 1,
      turns: 1,
      steps: 1,
    })

    const mixed: SessionEventLike[] = [
      {
        type: 'assistant/message',
        data: { turn: 0, step: 0, usage: { inputTokens: 1, outputTokens: 10 } },
      },
      {
        type: 'assistant/message',
        seq: 5,
        data: { turn: 0, step: 1, usage: { inputTokens: 1, outputTokens: 10 } },
      },
      {
        type: 'assistant/message',
        seq: Number.NaN,
        data: { turn: 1, step: 0, usage: { inputTokens: 1, outputTokens: 10 } },
      },
    ]
    expect(summarizeUsageSamples(mixed, { minSeqExclusive: 1, maxSeqInclusive: 5 })).toEqual({
      usageReports: 2,
      reasoningReports: 0,
      turns: 2,
      steps: 2,
    })
  })
})
