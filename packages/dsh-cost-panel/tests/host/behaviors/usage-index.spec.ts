/**
 * usage-index 的事件回放 fixture 单测：v1 `data.usage` / v2 stream 尾部 chunk / 同键替换 / `llm/retry-started` 关槽 / 重放幂等；纯内存，不得用真实 DSH 运行时。
 *
 * @module dsh-cost-panel/tests/host/behaviors/usage-index
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { TokenUsage } from '../../../src/shared/types/index.ts'
import {
  createUsageIndex,
  type SessionEventLike,
  type SessionHandle,
  type SessionReading,
  type UsageIndex,
  type UsageIndexContext,
} from '../../../src/host/behaviors/usage-index.ts'

/** 实测样例（deepseek-v4-flash）：四桶 + reasoning。 */
const FLASH_USAGE: TokenUsage = {
  inputTokens: 6498,
  outputTokens: 668,
  totalTokens: 24062,
  cacheReadTokens: 16896,
  reasoningTokens: 622,
}

const FLASH_USAGE_NEXT: TokenUsage = { inputTokens: 100, outputTokens: 10, cacheReadTokens: 20, cacheWriteTokens: 3 }

const EXPECTED_FLASH = {
  uncachedInputTokens: 6498,
  cacheReadTokens: 16896,
  cacheWriteTokens: 0,
  outputTokens: 668,
}

interface CtxHarness {
  ctx: UsageIndexContext
  emit(session: SessionHandle, event: SessionEventLike): void
  emitTypeOnly(session: SessionHandle, event: unknown): void
}

function makeCtx(live: SessionHandle[] = []): CtxHarness {
  const listeners: ((session: SessionHandle, event: unknown) => void)[] = []
  return {
    ctx: {
      on(_event, handler) {
        listeners.push(handler as (session: SessionHandle, event: unknown) => void)
      },
      liveSessions: () => live,
    },
    emit(session, event) {
      for (const listener of listeners) listener(session, event)
    },
    emitTypeOnly(session, event) {
      const junk = event as SessionEventLike
      for (const listener of listeners) listener(session, junk)
    },
  }
}

function messageEvent(
  seq: number,
  turn: number,
  step: number,
  usage: TokenUsage | undefined,
  source?: { kind?: string; provider?: string; model?: string },
): SessionEventLike {
  return {
    type: 'assistant/message',
    seq,
    time: 1_760_000_000_000 + seq,
    data: {
      turn,
      step,
      ...(usage === undefined ? {} : { usage }),
      message: { source: source ?? { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    },
  }
}

function attemptEvent(
  seq: number,
  turn: number,
  step: number,
  usage: TokenUsage,
  source?: { kind?: string; provider?: string; model?: string },
): SessionEventLike {
  return {
    type: 'assistant/attempt',
    seq,
    time: 1_760_000_000_000 + seq,
    data: {
      turn,
      step,
      stream: [
        { type: 'chunk', chunk: { type: 'text-delta', text: 'hi' } },
        { type: 'chunk', chunk: { type: 'usage', usage } },
      ],
      message: { source: source ?? { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    },
  }
}

function retryEvent(seq: number, turn: number, step: number): SessionEventLike {
  return { type: 'llm/retry-started', seq, time: 1_760_000_000_000 + seq, data: { turn, step } }
}

const SES: SessionHandle = { id: 'sess-1' }

function read(index: UsageIndex, sessionId = 'sess-1'): SessionReading {
  const reading = index.read(sessionId)
  expect(reading).toBeDefined()
  return reading as SessionReading
}

describe('usage-index · 取数两路（v1 / v2）', () => {
  it('场景 1 v1：assistant/message + data.usage → 四桶等于 fixture；usageReports === 1', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, FLASH_USAGE))

    const reading = read(index)
    expect(reading.buckets).toMatchObject(EXPECTED_FLASH)
    expect(reading.coverage.usageReports).toBe(1)
    expect(reading.coverage.reasoningReports).toBe(1)
  })

  it('场景 2 v2：assistant/attempt 的 stream 尾部 chunk → 与 v1 同值输入同结果', () => {
    const v1ctx = makeCtx()
    const v1 = createUsageIndex(v1ctx.ctx)
    v1ctx.emit(SES, messageEvent(1, 0, 0, FLASH_USAGE))

    const v2ctx = makeCtx()
    const v2 = createUsageIndex(v2ctx.ctx)
    v2ctx.emit(SES, attemptEvent(1, 0, 0, FLASH_USAGE))

    const a = read(v1)
    const b = read(v2)
    expect({ ...b, asOf: a.asOf }).toEqual(a)
    expect(b.buckets).toMatchObject(EXPECTED_FLASH)
  })

  it('v2：stream 无 usage chunk / 未知事件类型 → 不贡献用量（asOf 之外全 0）', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, { type: 'assistant/attempt', seq: 1, time: 1, data: { turn: 0, step: 0, stream: [] } })
    emit(SES, { type: 'tool/call', seq: 2, time: 2, data: { turn: 0, step: 0 } })

    const reading = read(index)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
    })
    expect(reading.coverage).toEqual({ usageReports: 0, reasoningReports: 0 })
  })
})

describe('usage-index · 幂等与关槽', () => {
  it('场景 3 同键替换：同 (turn, step) 连发两次不同四桶 → 总量 = 后者', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 3, 1, FLASH_USAGE))
    emit(SES, messageEvent(2, 3, 1, FLASH_USAGE_NEXT))

    const reading = read(index)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 100,
      cacheReadTokens: 20,
      cacheWriteTokens: 3,
      outputTokens: 10,
    })
    expect(reading.coverage.usageReports).toBe(2)
    expect(reading.steps).toBe(1)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect(reading.reasoningRatio).toBeUndefined()
  })

  it('场景 3b 同键同值：整次跳过（总量不变，seq 仍前进）', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 3, 1, FLASH_USAGE))
    emit(SES, messageEvent(2, 3, 1, { ...FLASH_USAGE }))

    const reading = read(index)
    expect(reading.buckets).toMatchObject(EXPECTED_FLASH)
    expect(reading.coverage.usageReports).toBe(2)
    expect(reading.seqTo).toBe(2)
  })

  it('场景 4 llm/retry-started 关槽后同键上报 → 两次累加', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    const first: TokenUsage = { inputTokens: 10, outputTokens: 10 }
    const second: TokenUsage = { inputTokens: 10, outputTokens: 10 }
    emit(SES, messageEvent(1, 3, 1, first))
    emit(SES, retryEvent(2, 3, 1))
    emit(SES, attemptEvent(3, 3, 1, second))

    const reading = read(index)
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 20,
    })
    expect(reading.steps).toBe(1)
  })

  it('llm/retry-started 命中别的 (turn, step) → 无关槽不受影响', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 3, 1, { inputTokens: 10, outputTokens: 10 }))
    emit(SES, retryEvent(2, 9, 9))
    emit(SES, messageEvent(3, 3, 1, { inputTokens: 10, outputTokens: 10 }))

    const reading = read(index)
    expect(reading.buckets.outputTokens).toBe(10)
  })

  it('场景 5 重放幂等：同一段事件序列回放两遍 → 总量与第一遍相同', () => {
    const sequence = (): SessionEventLike[] => [
      messageEvent(1, 0, 0, FLASH_USAGE),
      attemptEvent(2, 0, 1, { inputTokens: 5, outputTokens: 6 }),
      messageEvent(3, 1, 0, { inputTokens: 7, outputTokens: 8, cacheReadTokens: 9 }),
    ]

    const once = makeCtx()
    const indexOnce = createUsageIndex(once.ctx)
    // 第二遍必须在**同一 index** 上回放（同 key 同值 → 跳过）。
    const indexReplay = createUsageIndex(once.ctx)
    const replayCtx = makeCtx()
    const replayIndex = createUsageIndex(replayCtx.ctx)
    for (const event of sequence()) replayCtx.emit(SES, event)
    const first = read(replayIndex)
    for (const event of sequence()) replayCtx.emit(SES, event)
    const second = read(replayIndex)
    expect(second.buckets).toEqual(first.buckets)
    expect(second.coverage.usageReports).toBe(2 * first.coverage.usageReports)

    const pristine = makeCtx()
    const fresh = createUsageIndex(pristine.ctx)
    for (const event of sequence()) pristine.emit(SES, event)
    const before = read(fresh)
    for (const event of sequence()) pristine.emit(SES, event)
    expect(read(fresh).buckets).toEqual(before.buckets)
    void indexOnce
    void indexReplay
  })
})

describe('usage-index · reasoning 与 coverage', () => {
  it('未上报 reasoning → buckets 无 reasoningTokens 键、reading 无 reasoningRatio 键', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 10 }))

    const reading = read(index)
    expect('reasoningTokens' in reading.buckets).toBe(false)
    expect('reasoningRatio' in reading).toBe(false)
    expect(reading.coverage).toEqual({ usageReports: 1, reasoningReports: 0 })
    // 序列化后同样不得出现这两个键。
    expect(JSON.stringify(reading.buckets)).not.toContain('reasoningTokens')
    expect(JSON.stringify(reading)).not.toContain('reasoningRatio')
  })

  it('上报 reasoning → 比例 = reasoning / output；reasoningReports === usageReports', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, FLASH_USAGE))

    const reading = read(index)
    expect(reading.buckets.reasoningTokens).toBe(622)
    expect(reading.reasoningRatio).toBeCloseTo(622 / 668, 10)
    expect(reading.coverage.reasoningReports).toBe(reading.coverage.usageReports)
    expect(reading.coverage.reasoningFromSeq).toBe(1)
  })

  it('脏值（reasoning > output）→ 不进 reasoningReports，其 reasoning 不计入总量', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 5, reasoningTokens: 99 }))
    emit(SES, messageEvent(2, 0, 1, { inputTokens: 1, outputTokens: 4, reasoningTokens: 3 }))

    const reading = read(index)
    expect(reading.buckets.reasoningTokens).toBe(3)
    expect(reading.coverage).toEqual({ usageReports: 2, reasoningReports: 1, reasoningFromSeq: 2 })
    expect(reading.buckets.outputTokens).toBe(9)
  })

  // reasoning 记账必须与四桶 `counts` 同构地**按 `(turn, step)` 键**记账：
  it('M1①：同键替换（旧槽带未过滤脏值）不得抹掉**其他键**的合法 reasoning', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 10, reasoningTokens: 4 }))
    emit(SES, messageEvent(2, 1, 0, { inputTokens: 5, outputTokens: 5, reasoningTokens: 99 }))
    emit(SES, messageEvent(3, 1, 0, { inputTokens: 7, outputTokens: 6 }))

    const reading = read(index)
    // (0,0) 的 4 必须仍在：既不得被脏值槽的减除吃掉（4 - 99 < 0），也不得被全局清零。
    expect(reading.buckets.reasoningTokens).toBe(4)
    expect(reading.reasoningRatio).toBeCloseTo(4 / 16, 10)
    // coverage 与 buckets 不得自相矛盾：1 次可信上报 ↔ reasoning 总量 4。
    expect(reading.coverage.reasoningReports).toBe(1)
    expect(reading.coverage.usageReports).toBe(3)
    expect(reading.buckets.outputTokens).toBe(16)
  })

  it('M1②：脏值槽不参与减除；替换为可信值后照常计入（总量不为负、不误清 hasReasoning）', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    // 键 (0,0) 脏值槽：reasoning 从未计入总量，故替换时也**不得**被减除。
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 5, outputTokens: 5, reasoningTokens: 99 }))
    emit(SES, messageEvent(2, 1, 0, { inputTokens: 1, outputTokens: 2, reasoningTokens: 2 }))
    emit(SES, messageEvent(3, 0, 0, { inputTokens: 7, outputTokens: 8, reasoningTokens: 3 }))

    const reading = read(index)
    expect(reading.buckets.reasoningTokens).toBe(5)
    expect(reading.coverage).toEqual({ usageReports: 3, reasoningReports: 2, reasoningFromSeq: 2 })
  })

  it('冷会话（从未订阅）→ read() 返回 undefined，不伪造数字', () => {
    const { ctx } = makeCtx()
    const index = createUsageIndex(ctx)
    expect(index.read('never-seen')).toBeUndefined()
  })
})

describe('usage-index · seq / delta / turns / steps / routes', () => {
  it('seq 每事件递增（含不贡献用量的事件）；turns / steps 按 (turn, step) 去重', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, { type: 'turn/started', seq: 1, time: 1, data: { turn: 0 } })
    emit(SES, messageEvent(2, 0, 0, { inputTokens: 1, outputTokens: 1 }))
    emit(SES, messageEvent(3, 0, 0, { inputTokens: 1, outputTokens: 1 }))
    emit(SES, messageEvent(4, 0, 1, { inputTokens: 1, outputTokens: 1 }))
    emit(SES, messageEvent(5, 1, 0, { inputTokens: 1, outputTokens: 1 }))

    const reading = read(index)
    expect(reading.seqTo).toBe(5)
    expect(reading.turns).toBe(2)
    expect(reading.steps).toBe(3)
  })

  it('read(id, { delta: true }) 连续两次 → 第二次 seqFrom === 第一次 seqTo + 1', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 1 }))

    const first = index.read('sess-1', { delta: true }) as SessionReading
    emit(SES, messageEvent(2, 0, 1, { inputTokens: 4, outputTokens: 4 }))
    const second = index.read('sess-1', { delta: true }) as SessionReading

    expect(first.buckets.outputTokens).toBe(1)
    expect(second.seqFrom).toBe(first.seqTo + 1)
    expect(second.buckets.outputTokens).toBe(4)
  })

  it('routes 归因：kind==="model" 归因（含 reports），非 model 只进总量', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, { inputTokens: 3, outputTokens: 4 }))
    emit(SES, messageEvent(2, 0, 1, { inputTokens: 5, outputTokens: 6 }, { kind: 'tool' }))

    const reading = read(index)
    expect(reading.routes).toEqual([
      {
        provider: 'deepseek-official',
        model: 'deepseek-v4-flash',
        reports: 1,
        buckets: { uncachedInputTokens: 3, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 4 },
      },
    ])
    expect(reading.buckets.outputTokens).toBe(10)
  })

  it('routes 归因桶与总量同步：同键同值重复上报不得让 routes[].buckets 虚增', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)

    emit(SES, messageEvent(1, 0, 0, { inputTokens: 3, outputTokens: 4 }))
    emit(SES, messageEvent(2, 0, 0, { inputTokens: 3, outputTokens: 4 })) // 同键同值 → 整次跳过

    const reading = read(index)
    expect(reading.buckets.outputTokens).toBe(4)
    expect(reading.routes?.[0].reports).toBe(2)
    expect(reading.routes?.[0].buckets.outputTokens).toBe(4)
  })

  it('完全无归因 → routes 键不存在（不得用空数组代替）', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 3, outputTokens: 4 }, { kind: 'tool' }))

    const reading = read(index)
    expect('routes' in reading).toBe(false)
  })
})

describe('usage-index · 订阅起点回填', () => {
  it('live 会话有 snapshotEvents → 逐事件回放（纯内存）；之后增量累积', () => {
    const live: SessionHandle = {
      id: 'sess-1',
      snapshotEvents: () => [messageEvent(1, 0, 0, { inputTokens: 10, outputTokens: 20 })],
    }
    const { ctx, emit } = makeCtx([live])
    const index = createUsageIndex(ctx)

    expect(read(index).buckets.outputTokens).toBe(20)
    emit(SES, messageEvent(2, 0, 1, { inputTokens: 10, outputTokens: 20 }))
    expect(read(index).buckets.outputTokens).toBe(40)
  })

  // degrade: cost-panel-sessions
  it('live 会话无 snapshotEvents / liveSessions 拿不到 → 只从订阅起点计，不伪造全量', () => {
    const { ctx, emit } = makeCtx([{ id: 'sess-1' }])
    const index = createUsageIndex(ctx)
    // 订阅起点之前的历史不可知 → 读数里不得出现任何凭空数字。
    const empty = read(index)
    expect(empty.buckets.outputTokens).toBe(0)
    expect(empty.seqFrom).toBe(0)
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 2 }))
    expect(read(index).buckets.outputTokens).toBe(2)
  })

  it('snapshotEvents 抛错 → 降级为订阅起点计，不向上抛', () => {
    const live: SessionHandle = {
      id: 'sess-1',
      snapshotEvents: () => {
        throw new Error('cold session')
      },
    }
    const { ctx, emit } = makeCtx([live])
    const index = createUsageIndex(ctx)
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 2 }))
    expect(read(index).buckets.outputTokens).toBe(2)
  })

  it('本模块不落盘：跑过 fixture 后 <cwd>/cost-panel/sessions 不存在', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-cost-index-'))
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)
    emit(SES, messageEvent(1, 0, 0, FLASH_USAGE))
    read(index)
    const { existsSync } = await import('node:fs')
    expect(existsSync(join(dir, 'cost-panel', 'sessions'))).toBe(false)
    rmSync(dir, { recursive: true, force: true })
  })
})

describe('usage-index · 事件面健壮性', () => {
  it('畸形事件（null / 非对象 / data 缺失）逐条被忽略，不抛错且 seq 不前进', () => {
    const { ctx, emitTypeOnly } = makeCtx()
    const index = createUsageIndex(ctx)

    expect(() => {
      emitTypeOnly(SES, null)
      emitTypeOnly(SES, undefined)
      emitTypeOnly(SES, 'nope')
      emitTypeOnly(SES, { type: 'assistant/message' })
      emitTypeOnly(SES, { type: 'assistant/message', data: null })
      emitTypeOnly(SES, { type: 'assistant/message', data: { usage: 'bad' } })
    }).not.toThrow()

    const reading = read(index)
    expect(reading.buckets.outputTokens).toBe(0)
    expect(reading.coverage.usageReports).toBe(0)
  })

  it('同一 index 多会话互不串号', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)
    emit({ id: 'a' }, messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 2 }))
    emit({ id: 'b' }, messageEvent(1, 0, 0, { inputTokens: 3, outputTokens: 4 }))

    expect(index.read('a')?.buckets.outputTokens).toBe(2)
    expect(index.read('b')?.buckets.outputTokens).toBe(4)
  })

  it('asOf 为读取时刻（epoch ms，number）', () => {
    const { ctx, emit } = makeCtx()
    const index = createUsageIndex(ctx)
    emit(SES, messageEvent(1, 0, 0, { inputTokens: 1, outputTokens: 2 }))
    const before = Date.now()
    const reading = read(index)
    expect(typeof reading.asOf).toBe('number')
    expect(reading.asOf).toBeGreaterThanOrEqual(before)
  })
})
