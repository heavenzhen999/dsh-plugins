/**
 * event-source 的宽松事件形状与样本抽取辅助单测：v1 `data.usage`、v2 stream 尾部 usage chunk、finish chunk 与原始 usage 计数字段；纯内存。
 *
 * @module dsh-cost-panel/tests/host/behaviors/event-source
 */
import { describe, expect, it } from 'vitest'
import {
  hasFinishChunk,
  rawUsageOf,
  turnStepOf,
  usageCountsOf,
  type SessionEventDataLike,
  type SessionEventLike,
  type SessionLike,
  type StreamRecordLike,
  type UsageSampleLike,
} from '../../../src/host/behaviors/event-source.ts'

const FLASH_USAGE: UsageSampleLike = {
  inputTokens: 6498,
  outputTokens: 668,
  totalTokens: 24062,
  cacheReadTokens: 16896,
  reasoningTokens: 622,
}

function usageChunk(usage: unknown): StreamRecordLike {
  return { type: 'chunk', chunk: { type: 'usage', usage } }
}

describe('rawUsageOf：统一抽取 data.usage 与 stream 尾部 usage chunk', () => {
  it('assistant/message 的 data.usage 优先原样返回', () => {
    const direct: UsageSampleLike = { inputTokens: 12, outputTokens: 3 }
    const fallback: UsageSampleLike = { inputTokens: 99, outputTokens: 99 }
    const event: SessionEventLike = {
      type: 'assistant/message',
      seq: 1,
      data: { turn: 0, step: 0, usage: direct, stream: [usageChunk(fallback)] },
    }
    expect(rawUsageOf(event)).toBe(direct)
  })

  it('assistant/message 无 data.usage 时取 stream 尾部 usage chunk，忽略其它记录', () => {
    const first: UsageSampleLike = { inputTokens: 1, outputTokens: 1 }
    const last: UsageSampleLike = { inputTokens: 2, outputTokens: 4 }
    const event: SessionEventLike = {
      type: 'assistant/message',
      seq: 2,
      data: {
        turn: 1,
        step: 2,
        stream: [
          usageChunk(first),
          { type: 'meta', chunk: { type: 'usage', usage: { inputTokens: 50, outputTokens: 50 } } },
          { type: 'chunk', chunk: { type: 'text-delta', text: 'hi' } },
          usageChunk(last),
          { type: 'chunk', chunk: { type: 'text-delta', text: 'tail' } },
        ],
      },
    }
    expect(rawUsageOf(event)).toBe(last)
  })

  it('assistant/attempt 取 stream 尾部 usage chunk', () => {
    const usage: UsageSampleLike = { inputTokens: 6498, outputTokens: 668, cacheReadTokens: 16896 }
    const event: SessionEventLike = {
      type: 'assistant/attempt',
      seq: 3,
      data: { turn: 0, step: 1, stream: [usageChunk(usage)] },
    }
    expect(rawUsageOf(event)).toBe(usage)
  })

  it('assistant/attempt 无 usage chunk 或 stream 非数组 → undefined', () => {
    expect(rawUsageOf({ type: 'assistant/attempt', data: { turn: 0, step: 1, stream: [] } })).toBeUndefined()
    expect(
      rawUsageOf({
        type: 'assistant/attempt',
        data: { turn: 0, step: 1, stream: [{ type: 'chunk', chunk: { type: 'text-delta', text: 'x' } }] },
      }),
    ).toBeUndefined()
    expect(
      rawUsageOf({
        type: 'assistant/attempt',
        data: { turn: 0, step: 1, stream: 'bad' as unknown as readonly StreamRecordLike[] },
      }),
    ).toBeUndefined()
  })

  it('llm/retry-started 与非 assistant 事件不产出样本', () => {
    expect(rawUsageOf({ type: 'llm/retry-started', seq: 4, data: { turn: 0, step: 1 } })).toBeUndefined()
    expect(
      rawUsageOf({
        type: 'turn/start',
        seq: 5,
        data: { turn: 0, stream: [usageChunk(FLASH_USAGE)] },
      }),
    ).toBeUndefined()
    expect(rawUsageOf(null)).toBeUndefined()
    expect(rawUsageOf(undefined)).toBeUndefined()
  })

  it('data 缺失或 data.usage 非对象 → undefined，且不回落 stream', () => {
    expect(rawUsageOf({ type: 'assistant/message' })).toBeUndefined()
    expect(rawUsageOf({ type: 'assistant/message', data: null })).toBeUndefined()
    expect(
      rawUsageOf({
        type: 'assistant/message',
        data: { usage: 'bad' },
      }),
    ).toBeUndefined()
    expect(
      rawUsageOf({
        type: 'assistant/message',
        data: { usage: null, stream: [usageChunk(FLASH_USAGE)] },
      }),
    ).toBeUndefined()
  })

  it('畸形 stream 记录被跳过，仍可取到有效 usage chunk', () => {
    const usage: UsageSampleLike = { inputTokens: 7, outputTokens: 8 }
    const event: SessionEventLike = {
      type: 'assistant/attempt',
      data: {
        stream: [
          usageChunk(usage),
          null as unknown as StreamRecordLike,
          { type: 'chunk' },
          { type: 'chunk', chunk: null },
        ],
      },
    }
    expect(rawUsageOf(event)).toBe(usage)
    expect(
      rawUsageOf({ type: 'assistant/attempt', data: { stream: [{ type: 'chunk', chunk: { type: 'usage' } }] } }),
    ).toBeUndefined()
  })
})

describe('hasFinishChunk：finish chunk 判定', () => {
  it('assistant/attempt 流内含 finish chunk → true', () => {
    const finished: SessionEventLike = {
      type: 'assistant/attempt',
      data: {
        stream: [usageChunk(FLASH_USAGE), { type: 'chunk', chunk: { type: 'finish' } }],
      },
    }
    expect(hasFinishChunk(finished)).toBe(true)
    const finishThenTail: SessionEventLike = {
      type: 'assistant/attempt',
      data: {
        stream: [
          { type: 'chunk', chunk: { type: 'finish' } },
          { type: 'chunk', chunk: { type: 'text-delta', text: 'tail' } },
        ],
      },
    }
    expect(hasFinishChunk(finishThenTail)).toBe(true)
  })

  it('仅 text-delta / usage chunk → false', () => {
    const open: SessionEventLike = {
      type: 'assistant/attempt',
      data: {
        stream: [{ type: 'chunk', chunk: { type: 'text-delta', text: 'hi' } }, usageChunk(FLASH_USAGE)],
      },
    }
    expect(hasFinishChunk(open)).toBe(false)
  })

  it('非 chunk 记录、chunk 缺失或 stream 缺失 → false', () => {
    expect(
      hasFinishChunk({
        type: 'assistant/attempt',
        data: {
          stream: [{ type: 'meta', chunk: { type: 'finish' } }, { type: 'chunk' }, { type: 'chunk', chunk: null }],
        },
      }),
    ).toBe(false)
    expect(hasFinishChunk({ type: 'assistant/attempt', data: { stream: [] } })).toBe(false)
    expect(hasFinishChunk({ type: 'assistant/attempt' })).toBe(false)
    expect(hasFinishChunk(null)).toBe(false)
    expect(hasFinishChunk(undefined)).toBe(false)
  })
})

describe('usageCountsOf：原始 usage 计数字段读取', () => {
  it('完整样本返回四桶计数字段与有限 reasoningTokens，忽略额外字段', () => {
    expect(usageCountsOf(FLASH_USAGE)).toEqual({
      inputTokens: 6498,
      outputTokens: 668,
      cacheReadTokens: 16896,
      cacheWriteTokens: 0,
      reasoningTokens: 622,
    })
  })

  it('cache 桶缺省或为 null 时按 0 计', () => {
    expect(usageCountsOf({ inputTokens: 10, outputTokens: 20 })).toEqual({
      inputTokens: 10,
      outputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    })
    expect(usageCountsOf({ inputTokens: 10, outputTokens: 20, cacheReadTokens: null, cacheWriteTokens: null })).toEqual(
      {
        inputTokens: 10,
        outputTokens: 20,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
      },
    )
  })

  it('reasoningTokens 缺省或非有限时省略该键（绝不填 0），为 0 时保留', () => {
    const absent = usageCountsOf({ inputTokens: 1, outputTokens: 2 })
    expect(absent).toBeDefined()
    expect('reasoningTokens' in (absent as object)).toBe(false)
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, '5']) {
      const counts = usageCountsOf({ inputTokens: 1, outputTokens: 2, reasoningTokens: bad })
      expect(counts).toBeDefined()
      expect('reasoningTokens' in (counts as object)).toBe(false)
    }
    expect(usageCountsOf({ inputTokens: 1, outputTokens: 2, reasoningTokens: 0 })?.reasoningTokens).toBe(0)
  })

  it('缺 inputTokens 或 outputTokens → undefined', () => {
    expect(usageCountsOf({ outputTokens: 2 })).toBeUndefined()
    expect(usageCountsOf({ inputTokens: 1 })).toBeUndefined()
    expect(usageCountsOf({})).toBeUndefined()
  })

  it('必填或 cache 桶为非有限/非数值 → undefined', () => {
    expect(usageCountsOf({ inputTokens: Number.NaN, outputTokens: 2 })).toBeUndefined()
    expect(usageCountsOf({ inputTokens: 1, outputTokens: Number.POSITIVE_INFINITY })).toBeUndefined()
    expect(usageCountsOf({ inputTokens: '1', outputTokens: 2 })).toBeUndefined()
    expect(usageCountsOf({ inputTokens: 1, outputTokens: 2, cacheReadTokens: Number.NaN })).toBeUndefined()
    expect(usageCountsOf({ inputTokens: 1, outputTokens: 2, cacheWriteTokens: '3' })).toBeUndefined()
  })

  it('原始样本非对象 → undefined；四桶为 0 的合法样本保留', () => {
    expect(usageCountsOf(null)).toBeUndefined()
    expect(usageCountsOf(undefined)).toBeUndefined()
    expect(usageCountsOf('bad')).toBeUndefined()
    expect(usageCountsOf(5)).toBeUndefined()
    expect(usageCountsOf([1, 2])).toBeUndefined()
    expect(usageCountsOf({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 })).toEqual({
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    })
  })
})

describe('turnStepOf：事件 (turn, step) 解析', () => {
  it('assistant/message、assistant/attempt、llm/retry-started 均可解析', () => {
    expect(turnStepOf({ type: 'assistant/message', data: { turn: 0, step: 0 } })).toEqual({ turn: 0, step: 0 })
    expect(turnStepOf({ type: 'assistant/attempt', data: { turn: 2, step: 5 } })).toEqual({ turn: 2, step: 5 })
    expect(turnStepOf({ type: 'llm/retry-started', data: { turn: 3, step: 1 } })).toEqual({ turn: 3, step: 1 })
  })

  it('data 缺失、字段缺失或非有限 → null', () => {
    expect(turnStepOf({ type: 'assistant/message' })).toBeNull()
    expect(turnStepOf({ type: 'assistant/message', data: null })).toBeNull()
    expect(turnStepOf({ type: 'assistant/message', data: { turn: 1 } })).toBeNull()
    expect(turnStepOf({ type: 'assistant/message', data: { turn: 1, step: Number.NaN } })).toBeNull()
    expect(turnStepOf({ type: 'assistant/message', data: { turn: Number.POSITIVE_INFINITY, step: 1 } })).toBeNull()
    expect(turnStepOf({ type: 'assistant/message', data: { turn: '1' as unknown as number, step: 1 } })).toBeNull()
  })
})

describe('宽松事件形状：新老事件均可直接构造', () => {
  it('SessionEventLike 承载三类事件，SessionLike 仅需 id（宽松结构面）', () => {
    const data: SessionEventDataLike = {
      turn: 0,
      step: 0,
      usage: FLASH_USAGE,
      message: { source: { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    }
    const events: SessionEventLike[] = [
      { type: 'assistant/message', seq: 1, time: 1, data },
      { type: 'assistant/attempt', seq: 2, time: 2, data: { turn: 0, step: 1, stream: [usageChunk(FLASH_USAGE)] } },
      { type: 'llm/retry-started', seq: 3, time: 3, data: { turn: 0, step: 1 } },
    ]
    expect(events.map((event) => turnStepOf(event))).toEqual([
      { turn: 0, step: 0 },
      { turn: 0, step: 1 },
      { turn: 0, step: 1 },
    ])
    const session: SessionLike = { id: 'sess-1' }
    expect(session.id).toBe('sess-1')
  })
})
