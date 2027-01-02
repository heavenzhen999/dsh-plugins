/**
 * 完整轮次归集器：按 `turn/start` 到匹配 `turn/end` 切段，仅对闭环段调用宿主 `deriveTurnTokenUsage()`，
 * 聚合同上报的 `reasoningTokens` 与 `routes`，并暴露未计入轮次与缺口码；纯函数，不读日志、不写状态。
 *
 * @module dsh-cost-panel/host/behaviors/turn-usage
 */

import {
  deriveTurnTokenUsage,
  type TurnTokenUsage,
  type TurnTokenUsageRoute,
} from '@deepseek-ai/dsh-token-meter/client'
import { rawUsageOf, usageCountsOf, type SessionEventLike } from './event-source.ts'

/** 路线的 provider/model 归因引用。 */
export interface RouteRef {
  provider: string
  model: string
}

/** 完整轮次 reasoning 的可证状态：已上报、未上报、无尝试。 */
export type ReasoningState = 'reported' | 'unreported' | 'none'

/** 完整轮次归集结果；可选字段仅在全部完整轮都具备时出现。 */
export interface TurnUsageAggregate {
  completeTurns: number
  excludedTurns: number
  reasoningState: ReasoningState
  reasoningTokens?: number
  routes?: RouteRef[]
  gaps: Array<'incomplete-turns' | 'unproven-turns'>
}

/** 宿主 `deriveTurnTokenUsage` 的函数类型；仅供测试注入替代实现。 */
export type DeriveTurnUsage = typeof import('@deepseek-ai/dsh-token-meter/client').deriveTurnTokenUsage

interface OpenSegment {
  turn: number | undefined
  start: number
}

interface CompleteSegment {
  turn: number | undefined
  start: number
  end: number
}

const eventAt = (events: readonly SessionEventLike[], index: number): SessionEventLike | undefined => {
  const raw: unknown = events[index]
  return raw !== null && typeof raw === 'object' ? (raw as SessionEventLike) : undefined
}

const finiteTurn = (event: SessionEventLike): number | undefined => {
  const turn = event.data?.turn
  return typeof turn === 'number' && Number.isFinite(turn) ? turn : undefined
}

const turnKey = (turn: number | undefined, fallbackIndex: number): string =>
  turn === undefined ? `#${fallbackIndex}` : `t:${turn}`

const hasRouteAttribution = (route: unknown): route is TurnTokenUsageRoute => {
  if (route === null || typeof route !== 'object') return false
  const { provider, model } = route as { provider?: unknown; model?: unknown }
  return typeof provider === 'string' && provider.length > 0 && typeof model === 'string' && model.length > 0
}

const segmentEvents = (events: readonly SessionEventLike[], segment: CompleteSegment): readonly SessionEventLike[] =>
  events.slice(segment.start, segment.end + 1)

/**
 * 按完整 `turn/start`..匹配 `turn/end` 边界切分轮次段并归集：
 * 仅对闭环段调用 `derive`（缺省宿主 `deriveTurnTokenUsage`），`undefined` 或抛错按未证明轮次降级；
 * 缺结束边界的轮次记 `incomplete-turns`，完整段之外带用量样本的 turn 与未证明段记 `unproven-turns`。
 */
export function aggregateTurnUsage(
  events: readonly SessionEventLike[],
  derive: DeriveTurnUsage = deriveTurnTokenUsage,
): TurnUsageAggregate {
  const complete: CompleteSegment[] = []
  const incompleteKeys = new Set<string>()
  let open: OpenSegment | null = null

  for (let index = 0; index < events.length; index += 1) {
    const event = eventAt(events, index)
    if (event === undefined) continue
    if (event.type === 'turn/start') {
      if (open !== null) incompleteKeys.add(turnKey(open.turn, open.start))
      open = { turn: finiteTurn(event), start: index }
      continue
    }
    if (event.type === 'turn/end' && open !== null) {
      const endTurn = finiteTurn(event)
      if (endTurn !== undefined && endTurn === open.turn) {
        complete.push({ turn: open.turn, start: open.start, end: index })
        open = null
      }
    }
  }
  if (open !== null) incompleteKeys.add(turnKey(open.turn, open.start))

  const results: TurnTokenUsage[] = []
  const unprovenKeys = new Set<string>()
  for (const segment of complete) {
    let derived: TurnTokenUsage | undefined
    try {
      derived = derive(segmentEvents(events, segment) as unknown as Parameters<DeriveTurnUsage>[0])
    } catch {
      derived = undefined
    }
    if (derived === undefined) unprovenKeys.add(turnKey(segment.turn, segment.start))
    else results.push(derived)
  }

  let hasUsageSample = false
  for (let index = 0; index < events.length; index += 1) {
    const event = eventAt(events, index)
    if (event !== undefined && usageCountsOf(rawUsageOf(event)) !== undefined) {
      hasUsageSample = true
      break
    }
  }

  let rangeIndex = 0
  for (let index = 0; index < events.length; index += 1) {
    let range = rangeIndex < complete.length ? complete[rangeIndex] : undefined
    while (range !== undefined && range.end < index) {
      rangeIndex += 1
      range = rangeIndex < complete.length ? complete[rangeIndex] : undefined
    }
    if (range !== undefined && index >= range.start) continue
    const event = eventAt(events, index)
    if (event === undefined || usageCountsOf(rawUsageOf(event)) === undefined) continue
    const turn = finiteTurn(event)
    if (turn !== undefined) {
      const key = turnKey(turn, index)
      if (!incompleteKeys.has(key)) unprovenKeys.add(key)
    } else {
      unprovenKeys.add(turnKey(undefined, index))
    }
  }

  const completeTurns = results.length
  let reasoningTokens: number | undefined
  if (completeTurns > 0) {
    const values = results.map((result) => result.reasoningTokens)
    if (values.every((value): value is number => typeof value === 'number' && Number.isFinite(value))) {
      let sum = 0
      for (const value of values) sum += value
      if (Number.isSafeInteger(sum)) reasoningTokens = sum
    }
  }

  let routes: RouteRef[] | undefined
  if (completeTurns > 0) {
    const lists = results.map((result) => result.routes)
    if (
      lists.every(
        (list): list is readonly TurnTokenUsageRoute[] => Array.isArray(list) && list.every(hasRouteAttribution),
      )
    ) {
      const seen = new Set<string>()
      const unique: RouteRef[] = []
      for (const list of lists) {
        for (const route of list as readonly TurnTokenUsageRoute[]) {
          const key = `${route.provider}\0${route.model}`
          if (seen.has(key)) continue
          seen.add(key)
          unique.push({ provider: route.provider, model: route.model })
        }
      }
      routes = unique
    }
  }

  let reasoningState: ReasoningState
  if (completeTurns > 0 && reasoningTokens !== undefined) reasoningState = 'reported'
  else if (completeTurns === 0 && !hasUsageSample) reasoningState = 'none'
  else reasoningState = 'unreported'

  const excluded = new Set<string>([...incompleteKeys, ...unprovenKeys])
  const gaps: TurnUsageAggregate['gaps'] = []
  if (incompleteKeys.size > 0) gaps.push('incomplete-turns')
  if (unprovenKeys.size > 0) gaps.push('unproven-turns')

  return {
    completeTurns,
    excludedTurns: excluded.size,
    reasoningState,
    ...(reasoningTokens === undefined ? {} : { reasoningTokens }),
    ...(routes === undefined ? {} : { routes }),
    gaps,
  }
}
