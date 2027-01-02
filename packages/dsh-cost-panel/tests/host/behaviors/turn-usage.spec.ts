/**
 * turn-usage 的完整轮次归集单测：边界切段、reasoning/routes 全有才出的聚合、排除轮次与缺口码、
 * 空日志、derive 抛错降级、路线首次出现顺序与重复调用幂等；真实宿主 derive 与注入 derive 结合。
 *
 * @module dsh-cost-panel/tests/host/behaviors/turn-usage
 */
import { describe, expect, it } from 'vitest'
import type { TurnTokenUsage, TurnTokenUsageRoute } from '@deepseek-ai/dsh-token-meter/client'
import type { SessionEventLike, UsageSampleLike } from '../../../src/host/behaviors/event-source.ts'
import { aggregateTurnUsage, type DeriveTurnUsage, type RouteRef } from '../../../src/host/behaviors/turn-usage.ts'

type ScriptedReply = TurnTokenUsage | 'throw' | undefined

const turnStart = (turn: number): SessionEventLike => ({ type: 'turn/start', data: { turn } })
const turnEnd = (turn: number): SessionEventLike => ({ type: 'turn/end', data: { turn } })

const sampleUsage = (reasoningTokens?: number): UsageSampleLike => {
  const outputTokens = Math.max(5, reasoningTokens ?? 0)
  return {
    inputTokens: 10,
    outputTokens,
    totalTokens: 10 + outputTokens,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    ...(reasoningTokens === undefined ? {} : { reasoningTokens }),
  }
}

const sampleEvent = (turn: number, usage: UsageSampleLike = sampleUsage()): SessionEventLike => ({
  type: 'assistant/message',
  data: { turn, step: 1, usage },
})

const turnResult = (over: Partial<TurnTokenUsage> = {}): TurnTokenUsage => ({
  uncachedInputTokens: 10,
  outputTokens: 5,
  totalTokens: 15,
  ...over,
})

const route = (provider: string, model: string): TurnTokenUsageRoute => ({ provider, model })

const ref = (provider: string, model: string): RouteRef => ({ provider, model })

/** 构造真实 derive 能证明的完整轮：turn/start + 多步 assistant/message + turn/end。 */
function realTurn(turn: number, steps: ReadonlyArray<readonly [string, string, UsageSampleLike?]>): SessionEventLike[] {
  const events: SessionEventLike[] = [turnStart(turn)]
  steps.forEach(([provider, model, usage], index) => {
    const step = index + 1
    events.push(
      { type: 'step/start', data: { turn, step } },
      {
        type: 'assistant/message',
        data: { turn, step, usage: usage ?? sampleUsage(3), message: { source: { provider, model } } },
      },
      { type: 'step/end', data: { turn, step } },
    )
  })
  events.push(turnEnd(turn))
  return events
}

/** 注入 derive：按段首事件（turn/start）的 turn 号查表返回结果、undefined 或抛错。 */
function scriptedDerive(replies: Record<number, ScriptedReply>): {
  derive: DeriveTurnUsage
  calls: Array<readonly SessionEventLike[]>
} {
  const calls: Array<readonly SessionEventLike[]> = []
  const derive = ((segment: readonly SessionEventLike[]) => {
    calls.push(segment)
    const turn = segment[0]?.data?.turn
    if (typeof turn !== 'number') throw new Error('segment does not start at turn/start')
    const reply = replies[turn]
    if (reply === 'throw') throw new Error(`derive failed for turn ${turn}`)
    return reply
  }) as unknown as DeriveTurnUsage
  return { derive, calls }
}

describe('aggregateTurnUsage', () => {
  it('完整轮聚合 reasoning 求和与 routes 去重并保持首次出现顺序（真实宿主 derive）', () => {
    const events = [
      ...realTurn(1, [
        ['openai', 'gpt-4', sampleUsage(3)],
        ['anthropic', 'claude', sampleUsage(4)],
      ]),
      ...realTurn(2, [
        ['anthropic', 'claude', sampleUsage(5)],
        ['google', 'gemini', sampleUsage(6)],
      ]),
    ]
    expect(aggregateTurnUsage(events)).toEqual({
      completeTurns: 2,
      excludedTurns: 0,
      reasoningState: 'reported',
      reasoningTokens: 18,
      routes: [ref('openai', 'gpt-4'), ref('anthropic', 'claude'), ref('google', 'gemini')],
      gaps: [],
    })
  })

  it('routes 按 provider\\0model 去重：同 provider 不同 model 分开，重复路线保持首次出现位置', () => {
    const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
    const { derive } = scriptedDerive({
      1: turnResult({
        reasoningTokens: 1,
        routes: [route('openai', 'gpt-4'), route('openai', 'gpt-5')],
      }),
      2: turnResult({
        reasoningTokens: 2,
        routes: [route('openai', 'gpt-4'), route('azure', 'gpt-4')],
      }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 2,
      excludedTurns: 0,
      reasoningState: 'reported',
      reasoningTokens: 3,
      routes: [ref('openai', 'gpt-4'), ref('openai', 'gpt-5'), ref('azure', 'gpt-4')],
      gaps: [],
    })
  })

  it('上报的 reasoning 为 0 仍视为已上报并参与求和', () => {
    const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
    const { derive } = scriptedDerive({
      1: turnResult({ reasoningTokens: 0 }),
      2: turnResult({ reasoningTokens: 4 }),
    })
    const result = aggregateTurnUsage(events, derive)
    expect(result).toEqual({
      completeTurns: 2,
      excludedTurns: 0,
      reasoningState: 'reported',
      reasoningTokens: 4,
      gaps: [],
    })
    expect('routes' in result).toBe(false)
  })

  it('混合轮中任一轮缺 reasoning 时整体省略 reasoningTokens，绝不填 0', () => {
    const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
    const { derive } = scriptedDerive({
      1: turnResult({ reasoningTokens: 5, routes: [route('a', 'm1')] }),
      2: turnResult({ routes: [route('b', 'm2')] }),
    })
    const result = aggregateTurnUsage(events, derive)
    expect(result).toEqual({
      completeTurns: 2,
      excludedTurns: 0,
      reasoningState: 'unreported',
      routes: [ref('a', 'm1'), ref('b', 'm2')],
      gaps: [],
    })
    expect('reasoningTokens' in result).toBe(false)
  })

  it('混合轮中任一轮缺 routes 时整体省略 routes，reasoning 仍可求和', () => {
    const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
    const { derive } = scriptedDerive({
      1: turnResult({ reasoningTokens: 5, routes: [route('a', 'm1')] }),
      2: turnResult({ reasoningTokens: 7 }),
    })
    const result = aggregateTurnUsage(events, derive)
    expect(result).toEqual({
      completeTurns: 2,
      excludedTurns: 0,
      reasoningState: 'reported',
      reasoningTokens: 12,
      gaps: [],
    })
    expect('routes' in result).toBe(false)
  })

  it('route 归因不完整（provider/model 为空）时整体省略 routes', () => {
    const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
    const { derive } = scriptedDerive({
      1: turnResult({ routes: [route('', 'gpt')] }),
      2: turnResult({ routes: [route('anthropic', 'claude')] }),
    })
    const result = aggregateTurnUsage(events, derive)
    expect('routes' in result).toBe(false)
    expect(result.completeTurns).toBe(2)
    expect(result.gaps).toEqual([])
  })

  it('route 的 model 为空或 provider/model 非字符串时整体省略 routes', () => {
    const badRoutes: TurnTokenUsageRoute[] = [
      route('anthropic', ''),
      { provider: 42, model: 'm' } as unknown as TurnTokenUsageRoute,
      { provider: 'p', model: null } as unknown as TurnTokenUsageRoute,
      { provider: 'p' } as unknown as TurnTokenUsageRoute,
    ]
    for (const bad of badRoutes) {
      const events = [turnStart(1), turnEnd(1), turnStart(2), turnEnd(2)]
      const { derive } = scriptedDerive({
        1: turnResult({ reasoningTokens: 1, routes: [route('openai', 'gpt-4')] }),
        2: turnResult({ reasoningTokens: 2, routes: [bad] }),
      })
      const result = aggregateTurnUsage(events, derive)
      expect('routes' in result).toBe(false)
      expect(result.completeTurns).toBe(2)
      expect(result.reasoningTokens).toBe(3)
    }
  })

  it('未闭合轮（缺 turn/end）计 excludedTurns 与 incomplete-turns，且不调用 derive', () => {
    const events = [turnStart(1), sampleEvent(1), turnEnd(1), turnStart(2), sampleEvent(2)]
    const { derive, calls } = scriptedDerive({
      1: turnResult({ reasoningTokens: 3, routes: [route('a', 'm')] }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 1,
      excludedTurns: 1,
      reasoningState: 'reported',
      reasoningTokens: 3,
      routes: [ref('a', 'm')],
      gaps: ['incomplete-turns'],
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toEqual(events.slice(0, 3))
  })

  it('被新 turn/start 截断的未闭合轮计 incomplete，无匹配的 turn/end 不产生完整段', () => {
    const events = [turnStart(1), sampleEvent(1), turnStart(2), sampleEvent(2), turnEnd(2), turnEnd(3)]
    const { derive, calls } = scriptedDerive({
      2: turnResult({ reasoningTokens: 4, routes: [route('b', 'm')] }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 1,
      excludedTurns: 1,
      reasoningState: 'reported',
      reasoningTokens: 4,
      routes: [ref('b', 'm')],
      gaps: ['incomplete-turns'],
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toEqual(events.slice(2, 5))
  })

  it('边界完整但 derive 返回 undefined（真实 derive 的非法计数与总量矛盾）计入 unproven-turns', () => {
    const events = [
      ...realTurn(1, [['openai', 'gpt', sampleUsage(3)]]),
      ...realTurn(2, [
        [
          'openai',
          'gpt',
          {
            inputTokens: 10,
            outputTokens: 5,
            totalTokens: 999,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
          },
        ],
      ]),
      ...realTurn(3, [
        [
          'openai',
          'gpt',
          {
            inputTokens: 10,
            outputTokens: 5,
            totalTokens: 15,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
            reasoningTokens: 9,
          },
        ],
      ]),
    ]
    expect(aggregateTurnUsage(events)).toEqual({
      completeTurns: 1,
      excludedTurns: 2,
      reasoningState: 'reported',
      reasoningTokens: 3,
      routes: [ref('openai', 'gpt')],
      gaps: ['unproven-turns'],
    })
  })

  it('边界完整但 derive 返回 undefined 的轮次不阻断其它完整轮汇总', () => {
    const events = [
      turnStart(1),
      sampleEvent(1),
      turnEnd(1),
      turnStart(2),
      sampleEvent(2),
      turnEnd(2),
      turnStart(3),
      sampleEvent(3),
      turnEnd(3),
    ]
    const { derive, calls } = scriptedDerive({
      1: turnResult({ reasoningTokens: 5, routes: [route('a', 'm1')] }),
      3: turnResult({ reasoningTokens: 7, routes: [route('b', 'm2')] }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 2,
      excludedTurns: 1,
      reasoningState: 'reported',
      reasoningTokens: 12,
      routes: [ref('a', 'm1'), ref('b', 'm2')],
      gaps: ['unproven-turns'],
    })
    expect(calls).toHaveLength(3)
  })

  it('derive 抛错按未证明轮次降级，不向调用方抛出，其余完整轮仍汇总', () => {
    const events = [
      turnStart(1),
      sampleEvent(1),
      turnEnd(1),
      turnStart(2),
      sampleEvent(2),
      turnEnd(2),
      turnStart(3),
      sampleEvent(3),
      turnEnd(3),
    ]
    const { derive } = scriptedDerive({
      1: turnResult({ reasoningTokens: 5, routes: [route('a', 'm1')] }),
      2: 'throw',
      3: turnResult({ reasoningTokens: 7, routes: [route('b', 'm2')] }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 2,
      excludedTurns: 1,
      reasoningState: 'reported',
      reasoningTokens: 12,
      routes: [ref('a', 'm1'), ref('b', 'm2')],
      gaps: ['unproven-turns'],
    })
  })

  it('derive 全部抛错时没有任何完整轮，可选字段缺席且 reasoningState 为 unreported', () => {
    const events = [turnStart(1), sampleEvent(1), turnEnd(1)]
    const { derive } = scriptedDerive({ 1: 'throw' })
    const result = aggregateTurnUsage(events, derive)
    expect(result).toEqual({
      completeTurns: 0,
      excludedTurns: 1,
      reasoningState: 'unreported',
      gaps: ['unproven-turns'],
    })
    expect('reasoningTokens' in result).toBe(false)
    expect('routes' in result).toBe(false)
  })

  it('完整段之外带用量样本的轮按 turn 去重计入 unproven-turns', () => {
    const events = [sampleEvent(7), turnStart(1), sampleEvent(1), turnEnd(1), sampleEvent(7), sampleEvent(8)]
    const { derive, calls } = scriptedDerive({
      1: turnResult({ reasoningTokens: 3 }),
    })
    expect(aggregateTurnUsage(events, derive)).toEqual({
      completeTurns: 1,
      excludedTurns: 2,
      reasoningState: 'reported',
      reasoningTokens: 3,
      gaps: ['unproven-turns'],
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toEqual(events.slice(1, 4))
  })

  it('未闭合轮与未证明轮同时存在时按 turn 去重排除并给出两种缺口码', () => {
    const events = [
      sampleEvent(9),
      turnStart(1),
      sampleEvent(1),
      turnStart(2),
      sampleEvent(2),
      turnEnd(2),
      sampleEvent(9),
    ]
    const { derive, calls } = scriptedDerive({ 2: undefined })
    const result = aggregateTurnUsage(events, derive)
    expect(result).toEqual({
      completeTurns: 0,
      excludedTurns: 3,
      reasoningState: 'unreported',
      gaps: ['incomplete-turns', 'unproven-turns'],
    })
    expect('reasoningTokens' in result).toBe(false)
    expect('routes' in result).toBe(false)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toEqual(events.slice(3, 6))
  })

  it('未闭合轮且没有任何 usage 样本时 reasoningState 为 none', () => {
    const { derive, calls } = scriptedDerive({})
    expect(aggregateTurnUsage([turnStart(1)], derive)).toEqual({
      completeTurns: 0,
      excludedTurns: 1,
      reasoningState: 'none',
      gaps: ['incomplete-turns'],
    })
    expect(calls).toHaveLength(0)
  })

  it('空日志与无轮次日志返回零值且两个可选字段缺席、reasoningState 为 none', () => {
    const empty = aggregateTurnUsage([])
    expect(empty).toEqual({
      completeTurns: 0,
      excludedTurns: 0,
      reasoningState: 'none',
      gaps: [],
    })
    expect('reasoningTokens' in empty).toBe(false)
    expect('routes' in empty).toBe(false)

    expect(aggregateTurnUsage([{ type: 'session/title', data: { title: 'x' } }])).toEqual({
      completeTurns: 0,
      excludedTurns: 0,
      reasoningState: 'none',
      gaps: [],
    })
  })

  it('仅对完整边界段调用 derive，且原样传入 turn/start..turn/end 切片', () => {
    const events = [
      sampleEvent(9),
      turnStart(1),
      sampleEvent(1),
      turnEnd(1),
      turnStart(2),
      sampleEvent(2),
      turnEnd(2),
      turnStart(3),
      sampleEvent(3),
    ]
    const { derive, calls } = scriptedDerive({
      1: turnResult(),
      2: turnResult(),
    })
    const result = aggregateTurnUsage(events, derive)
    expect(result.completeTurns).toBe(2)
    expect(result.excludedTurns).toBe(2)
    expect(result.gaps).toEqual(['incomplete-turns', 'unproven-turns'])
    expect(calls).toHaveLength(2)
    expect(calls[0]).toHaveLength(3)
    expect(calls[0]?.[0]).toBe(events[1])
    expect(calls[0]?.[1]).toBe(events[2])
    expect(calls[0]?.[2]).toBe(events[3])
    expect(calls[1]).toHaveLength(3)
    expect(calls[1]?.[0]).toBe(events[4])
    expect(calls[1]?.[1]).toBe(events[5])
    expect(calls[1]?.[2]).toBe(events[6])
  })

  it('同一事件序列重复调用结果相同且不修改事件', () => {
    const events = [
      ...realTurn(1, [
        ['openai', 'gpt', sampleUsage(3)],
        ['anthropic', 'claude', sampleUsage(4)],
      ]),
      ...realTurn(2, [
        [
          'openai',
          'gpt',
          {
            inputTokens: 10,
            outputTokens: 5,
            totalTokens: 999,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
          },
        ],
      ]),
      turnStart(3),
      sampleEvent(3),
      sampleEvent(9),
    ]
    const snapshot = JSON.parse(JSON.stringify(events)) as unknown
    const first = aggregateTurnUsage(events)
    const second = aggregateTurnUsage(events)
    expect(first).toEqual({
      completeTurns: 1,
      excludedTurns: 3,
      reasoningState: 'reported',
      reasoningTokens: 7,
      routes: [ref('openai', 'gpt'), ref('anthropic', 'claude')],
      gaps: ['incomplete-turns', 'unproven-turns'],
    })
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
    expect(events).toEqual(snapshot)
  })
})
