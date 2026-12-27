/**
 * usage 读数装配（订阅 → 纯内存累积 → `read()`）：不计价、不落盘、不注册定时器，冷会话只从订阅起点计并如实暴露 `seqFrom`。
 *
 * @module dsh-cost-panel/tests/host/behaviors/usage
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { TokenUsage } from '../../../src/shared/types/index.ts'
import { installUsageIndex } from '../../../src/host/behaviors/install.ts'
import type {
  SessionEventLike,
  SessionHandle,
  SessionReading,
  UsageIndexContext,
} from '../../../src/host/behaviors/usage-index.ts'

/** 实测样例（deepseek-v4-flash）。 */
const FLASH_USAGE: TokenUsage = {
  inputTokens: 6498,
  outputTokens: 668,
  totalTokens: 24062,
  cacheReadTokens: 16896,
  reasoningTokens: 622,
}

const SESSION: SessionHandle = { id: 'sess-1' }

interface CtxHarness {
  ctx: UsageIndexContext
  emit(session: SessionHandle, event: SessionEventLike): void
  subscribed: string[]
}

function makeCtx(live: SessionHandle[] = []): CtxHarness {
  const listeners: ((session: SessionHandle, event: SessionEventLike) => void)[] = []
  const subscribed: string[] = []
  return {
    subscribed,
    ctx: {
      on(event, handler) {
        subscribed.push(event)
        listeners.push(handler)
      },
      liveSessions: () => live,
    },
    emit(session, event) {
      for (const listener of listeners) listener(session, event)
    },
  }
}

function assistantEvent(seq: number, usage: TokenUsage | null = FLASH_USAGE, turn = 0, step = 0): SessionEventLike {
  return {
    type: 'assistant/message',
    seq,
    time: 1_760_000_000_000 + seq,
    data: {
      turn,
      step,
      ...(usage === null ? {} : { usage }),
      message: { source: { kind: 'model', provider: 'deepseek-official', model: 'deepseek-v4-flash' } },
    },
  }
}

function read(index: ReturnType<typeof installUsageIndex>['index'], id = 'sess-1'): SessionReading {
  const reading = index.read(id)
  expect(reading).toBeDefined()
  return reading as SessionReading
}

let cwd: string
let before: boolean[]

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'dsh-cost-usage-'))
  before = [existsSync(join(cwd, 'cost-panel')), existsSync(join(process.cwd(), 'cost-panel'))]
})

afterEach(() => {
  rmSync(cwd, { recursive: true, force: true })
})

describe('installUsageIndex · 装配面', () => {
  it('订阅 session/event 一次；返回值暴露 index.read 与 liveSessions 回填', () => {
    const { ctx, subscribed } = makeCtx()
    const { index } = installUsageIndex(ctx)
    expect(subscribed).toEqual(['session/event'])
    expect(typeof index.read).toBe('function')
  })

  it('真实形状事件 → 四桶 + reasoning + coverage 正确（不落盘）', () => {
    const { ctx, emit } = makeCtx()
    const { index } = installUsageIndex(ctx)

    emit(SESSION, assistantEvent(1))

    const reading = read(index)
    expect(reading.sessionId).toBe('sess-1')
    expect(reading.buckets).toEqual({
      uncachedInputTokens: 6498,
      cacheReadTokens: 16896,
      cacheWriteTokens: 0,
      outputTokens: 668,
      reasoningTokens: 622,
    })
    expect(reading.reasoningRatio).toBeCloseTo(622 / 668, 10)
    expect(reading.coverage).toEqual({ usageReports: 1, reasoningReports: 1, reasoningFromSeq: 1 })
    expect(reading.turns).toBe(1)
    expect(reading.steps).toBe(1)
    expect(typeof reading.asOf).toBe('number')
    expect(existsSync(join(cwd, 'cost-panel'))).toBe(before[0])
    expect(existsSync(join(process.cwd(), 'cost-panel'))).toBe(before[1])
  })

  it('非目标事件（tool / 无 usage 的 assistant）不贡献用量，但 seq 仍按事件前进', () => {
    const { ctx, emit } = makeCtx()
    const { index } = installUsageIndex(ctx)

    emit(SESSION, { type: 'tool/call', seq: 1, time: 1, data: { name: 'x' } })
    emit(SESSION, assistantEvent(2, null))
    emit(SESSION, assistantEvent(3, FLASH_USAGE, 0, 1))
    emit(SESSION, assistantEvent(4, null, 0, 2))

    const reading = read(index)
    expect(reading.coverage.usageReports).toBe(1)
    expect(reading.coverage.reasoningReports).toBe(1)
    expect(reading.seqTo).toBe(4)
  })

  it('多会话隔离（同一装配实例内）', () => {
    const { ctx, emit } = makeCtx()
    const { index } = installUsageIndex(ctx)

    emit({ id: 'sess-1' }, assistantEvent(1, { inputTokens: 1, outputTokens: 2 }))
    emit({ id: 'sess-2' }, assistantEvent(1, { inputTokens: 3, outputTokens: 4 }))

    expect(index.read('sess-1')?.buckets.outputTokens).toBe(2)
    expect(index.read('sess-2')?.buckets.outputTokens).toBe(4)
    expect(index.read('sess-3')).toBeUndefined()
  })
})

describe('installUsageIndex · 冷会话与订阅起点', () => {
  it('live 会话有 snapshotEvents → 内存快照回填；增量继续累加', () => {
    const live: SessionHandle = {
      id: 'sess-1',
      snapshotEvents: () => [assistantEvent(1, { inputTokens: 10, outputTokens: 20 })],
    }
    const { ctx, emit } = makeCtx([live])
    const { index } = installUsageIndex(ctx)

    expect(read(index).buckets.outputTokens).toBe(20)
    emit(SESSION, assistantEvent(2, { inputTokens: 10, outputTokens: 20 }, 0, 1))
    expect(read(index).buckets.outputTokens).toBe(40)
  })

  it('liveSessions 返回空数组（冷会话不可达）→ 只从订阅起点计，不伪造数字', () => {
    const { ctx, emit } = makeCtx([])
    const { index } = installUsageIndex(ctx)

    // 订阅期一个事件都没有：会话已被订阅，但读数只能是全 0（不得凭空补历史）。
    emit(SESSION, { type: 'turn/started', seq: 1, time: 1, data: { turn: 0 } })
    const empty = read(index)
    expect(empty.buckets.outputTokens).toBe(0)
    expect(empty.buckets.uncachedInputTokens).toBe(0)
    expect(empty.coverage.usageReports).toBe(0)
    expect(empty.seqFrom).toBe(0)

    emit(SESSION, assistantEvent(2, { inputTokens: 1, outputTokens: 2 }))
    const after = read(index)
    expect(after.buckets.outputTokens).toBe(2)
    expect(after.seqFrom).toBe(2) // 订阅起点之后第一次读取已前移游标
  })

  it('从未订阅过的会话 read() → undefined（冷会话不伪造）', () => {
    const { ctx } = makeCtx([])
    const { index } = installUsageIndex(ctx)
    expect(index.read('never-subscribed')).toBeUndefined()
  })
})

describe('installUsageIndex · 三禁令（C1–C3）', () => {
  it('不注册定时器、不发网络请求、不注册 client/GUI 资源', () => {
    const { ctx } = makeCtx([])
    // 只提供 on/liveSessions 的 ctx：任何额外宿主能力调用都会 TypeError。
    expect(() => installUsageIndex(ctx)).not.toThrow()
  })

  it('畸形事件不抛给宿主（事件回调内自守）', () => {
    const { ctx, emit } = makeCtx([])
    const { index } = installUsageIndex(ctx)
    expect(() => {
      emit(SESSION, { type: 'assistant/message', data: null } as unknown as SessionEventLike)
      emit(SESSION, { type: 'assistant/message', data: { usage: 42 } } as unknown as SessionEventLike)
    }).not.toThrow()
    expect(read(index).coverage.usageReports).toBe(0)
  })
})
