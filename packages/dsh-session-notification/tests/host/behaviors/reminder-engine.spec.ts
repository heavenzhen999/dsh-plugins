/**
 * 提醒引擎：完成候选与等待状态机。
 *
 * 计时全部经伪计时器驱动，断言稳定窗口、两种等待开关、后台超时、取消、首帧基线与计时器清理。
 * 整树完成、多根并行与两轮运行段等规则由旧客户端引擎用例迁移而来。
 *
 * @module dsh-session-notification/tests/host/behaviors/reminder-engine
 */
import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import {
  POST_WAIT_SETTLE_MS,
  type HostSessionMeta,
  type HostSignal,
  type ReminderDecision,
} from '../../../src/shared/reminder-types.ts'
import type { ConfigValues } from '../../../src/shared/types/config.ts'
import {
  type ReminderEngine,
  type TimerPort,
  createReminderEngine,
} from '../../../src/host/behaviors/reminder-engine.ts'

const MAIN = 's-main'
const CHILD = 's-child'

/** 伪计时器：`advance` 按到期顺序触发回调，`jump` 只改时间以便用 `tick` 驱动。 */
interface FakeClock {
  readonly port: TimerPort
  advance(ms: number): void
  jump(ms: number): void
  pending(): number
}

/** 建伪计时器：`startMs` 为起点时刻，`pending` 给出尚未触发也未清理的计时器数量。 */
function makeClock(startMs = 0): FakeClock {
  let current = startMs
  let seq = 0
  const timers = new Map<number, { at: number; fire: () => void }>()
  const port: TimerPort = {
    now: () => current,
    setTimer(fire, delayMs) {
      seq += 1
      timers.set(seq, { at: current + Math.max(0, delayMs), fire })
      return seq
    },
    clearTimer(handle) {
      if (typeof handle === 'number') timers.delete(handle)
    },
  }
  const dueOf = (target: number): number | undefined => {
    let earliest: number | undefined
    let earliestAt = Number.POSITIVE_INFINITY
    for (const [id, timer] of timers) {
      if (timer.at > target || timer.at >= earliestAt) continue
      earliest = id
      earliestAt = timer.at
    }
    return earliest
  }
  return {
    port,
    advance(ms) {
      const target = current + ms
      for (let id = dueOf(target); id !== undefined; id = dueOf(target)) {
        const due = timers.get(id)
        if (due === undefined) return
        timers.delete(id)
        current = due.at
        due.fire()
      }
      current = target
    },
    jump(ms) {
      current += ms
    },
    pending() {
      return timers.size
    },
  }
}

/** 引擎装配面：伪计时器、已发出的决定与可改写的配置读值。 */
interface Harness {
  readonly engine: ReminderEngine
  readonly clock: FakeClock
  readonly decisions: ReminderDecision[]
  setConfig(next: ConfigValues): void
}

/** 建引擎：配置以 `CONFIG_DEFAULTS` 为底，覆盖项来自参数；`setConfig` 模拟保存后的新值。 */
function makeHarness(overrides: Partial<ConfigValues> = {}, startMs = 0): Harness {
  const clock = makeClock(startMs)
  const decisions: ReminderDecision[] = []
  let config: ConfigValues = { ...CONFIG_DEFAULTS, ...overrides }
  const engine = createReminderEngine({
    timers: clock.port,
    emit(decision) {
      decisions.push(decision)
    },
    readConfig: () => config,
  })
  return {
    engine,
    clock,
    decisions,
    setConfig(next) {
      config = next
    },
  }
}

/** 主会话元数据。 */
function mainMeta(running: boolean): HostSessionMeta {
  return { sessionId: MAIN, origin: 'main', running }
}

/** 挂在主会话下的子 Agent 元数据。 */
function childMeta(running: boolean): HostSessionMeta {
  return { sessionId: CHILD, parentId: MAIN, origin: 'subagent', running }
}

/** 任意标识与归属的会话元数据：多根与多子 Agent 用例用。 */
function sessionMeta(
  sessionId: string,
  running: boolean,
  origin: HostSessionMeta['origin'] = 'main',
  parentId?: string,
): HostSessionMeta {
  return { sessionId, origin, running, ...(parentId === undefined ? {} : { parentId }) }
}

/** 首帧快照信号。 */
function snapshot(sessions: readonly HostSessionMeta[], jobsAvailable = true): HostSignal {
  return { type: 'snapshot', sessions, jobsAvailable }
}

/** 会话运行态信号。 */
function activity(meta: HostSessionMeta): HostSignal {
  return {
    type: 'activity',
    sessionId: meta.sessionId,
    ...(meta.parentId === undefined ? {} : { parentId: meta.parentId }),
    running: meta.running,
    origin: meta.origin,
  }
}

/** 后台任务信号：携带该会话当前完整活跃任务标识集合。 */
function jobs(owner: string, jobIds: readonly string[]): HostSignal {
  return { type: 'jobs', sessionId: owner, jobIds, available: true }
}

/** 后台任务信息不可用信号。 */
function jobsUnavailable(): HostSignal {
  return { type: 'jobs', available: false }
}

/** 挂起请求信号：`active=false` 表示请求已被回答、拒绝或取消。 */
function pending(sessionId: string, kind: 'question' | 'approval', key: string, active = true): HostSignal {
  return { type: 'pending', sessionId, kind, key, active }
}

/** 回合结束信号：`aborted` 的回合可能没有对应的 `tool/result`。 */
function turnEnd(sessionId: string, reason: 'completed' | 'error' | 'aborted' | 'blocked' | 'unknown'): HostSignal {
  return { type: 'turnEnd', sessionId, reason }
}

/** 本地时间戳：按运行环境本地时区构造，静音判定不依赖时区常量。 */
function localAt(hour: number, minute: number, day = 29): number {
  return new Date(2026, 11, day, hour, minute, 0).getTime()
}

describe('提醒引擎：稳定窗口', () => {
  it('主会话由忙转闲后等满 250ms 才发出一次完成提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(249)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })

  it('存在后代且开启等待子 Agent 时稳定窗口为 1200ms', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(false)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('子 Agent 在稳定窗口内结束后窗口到期即提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(600)
    harness.engine.ingest(activity(childMeta(false)))
    harness.clock.advance(599)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('稳定窗口内重新运行则本段空闲不提醒，再次空闲后只提醒一次', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(100)
    harness.engine.ingest(activity(mainMeta(true)))
    harness.clock.advance(5000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(249)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('同一段空闲在提醒后不再重复发出', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(60_000)
    harness.engine.ingest(activity(mainMeta(false)))
    harness.engine.tick()
    expect(harness.decisions).toHaveLength(1)
  })

  it('两轮运行与空闲各提醒一次：第二段空闲重新计时', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.ingest(activity(mainMeta(true)))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(249)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(2)
    expect(harness.decisions[1]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })
})

describe('提醒引擎：等待子 Agent', () => {
  it('等待开关开启时子 Agent 运行中先挂起，全部结束后经 1200ms 后稳定期发出一次', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('等待开关关闭时子 Agent 仍在运行也按主会话空闲提醒', () => {
    const harness = makeHarness({ waitForSubagents: false })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)
  })

  it('关闭等待时主会话空闲先提醒，子 Agent 随后结束不再补发', () => {
    const harness = makeHarness({ waitForSubagents: false })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.ingest(activity(childMeta(false)))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })
})

describe('提醒引擎：等待后台任务', () => {
  it('等待开关开启时后台任务未结束不发，任务清空后经后稳定期发出', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2']))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, []))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('等待开关关闭时后台任务运行中也直接提醒', () => {
    const harness = makeHarness({ waitForBackground: false })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2', 'j-3']))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台任务超过 30 秒未结束时超时后经后稳定期提醒一次', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    harness.clock.advance(29_999)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台任务信息不可用时不为后台等待延长窗口', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)], false))
    harness.engine.ingest(jobsUnavailable())
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)
  })

  it('等待子 Agent 期间后台超时不为子 Agent 提前结束等待', () => {
    const harness = makeHarness({ waitForSubagents: true, waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(1200)
    harness.clock.advance(30_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.clock.advance(5_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })
})

describe('提醒引擎：取消与重算', () => {
  it('等待期间主会话重新运行取消本次等待，重新空闲后只提醒一次', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(true)))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, []))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('取消候选时清空后台计时器', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.clock.pending()).toBe(1)

    harness.engine.ingest(activity(mainMeta(true)))
    expect(harness.clock.pending()).toBe(0)
  })
})

describe('提醒引擎：首帧基线', () => {
  it('首帧快照中的空闲主会话不补发历史提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(false), childMeta(false)]))

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)
  })

  it('只有子 Agent 运行态变化时保持静默', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(false), childMeta(false)]))
    harness.engine.ingest(activity(childMeta(true)))
    harness.engine.ingest(activity(childMeta(false)))

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)
  })
})

describe('提醒引擎：整树完成与多根', () => {
  it('多个子 Agent 逐个结束、主会话最后停下时整树只提醒一次', () => {
    const harness = makeHarness({ waitForSubagents: true })
    const first = sessionMeta('s-first', true, 'subagent', MAIN)
    const second = sessionMeta('s-second', true, 'subagent', MAIN)
    harness.engine.ingest(snapshot([mainMeta(true), first, second]))

    harness.engine.ingest(activity({ ...first, running: false }))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity({ ...second, running: false }))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('主会话仍在运行时子 Agent 停下不提醒，整树转闲只提醒一次', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(childMeta(false)))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })

  it('两棵主会话树各自转闲各提醒一次，互不吞掉', () => {
    const otherMain = 's-other'
    const harness = makeHarness()
    harness.engine.ingest(
      snapshot([
        mainMeta(true),
        childMeta(false),
        sessionMeta(otherMain, true),
        sessionMeta('s-other-child', false, 'subagent', otherMain),
      ]),
    )

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]?.sessionId).toBe(MAIN)

    harness.engine.ingest(activity(sessionMeta(otherMain, false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(2)
    expect(harness.decisions[1]?.sessionId).toBe(otherMain)

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('来源不是主会话的会话树不产生完成提醒', () => {
    const harness = makeHarness()
    const agent = sessionMeta('s-agent', true, 'subagent')
    harness.engine.ingest(snapshot([agent]))
    harness.engine.ingest(activity({ ...agent, running: false }))
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(0)
  })
})

describe('提醒引擎：信息缺失', () => {
  it('没有已知后代时不因等待子 Agent 延长窗口', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(249)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('子 Agent 缺少父会话归属时不并入本树等待', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest({ type: 'activity', sessionId: 's-orphan', running: true, origin: 'subagent' })
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(249)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })
})

describe('提醒引擎：计时驱动与释放', () => {
  it('tick 在稳定窗口到期后推进候选', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.jump(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.tick()
    expect(harness.decisions).toHaveLength(1)
  })

  it('tick 在后台超时到期后进入后稳定期并在期满发出提醒', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    harness.clock.jump(30_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.tick()
    expect(harness.decisions).toHaveLength(0)

    harness.clock.jump(1200)
    harness.engine.tick()
    expect(harness.decisions).toHaveLength(1)
  })

  it('dispose 清空计时器且其后不再提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    expect(harness.clock.pending()).toBeGreaterThan(0)

    harness.engine.dispose()
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60_000)
    harness.engine.ingest(activity(mainMeta(false)))
    harness.engine.tick()
    expect(harness.decisions).toHaveLength(0)
  })

  it('配置变更通知不打断进行中的稳定窗口也不提前提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(100)
    harness.engine.handleConfigChange()
    harness.clock.advance(149)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })
})

describe('提醒引擎：等待后稳定期与超时任务排除', () => {
  it('等待条件清空后 1199ms 不发、满 1200ms 只发一次', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN })

    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后稳定期内主会话重新运行取消本轮，再次空闲走初始稳定窗口只提醒一次', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(500)
    harness.engine.ingest(activity(mainMeta(true)))
    expect(harness.clock.pending()).toBe(0)
    harness.clock.advance(5000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后稳定期内后代重新开始运行不重置倒计时，到期回 waiting 不发提醒', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    harness.engine.ingest(activity(childMeta(false)))
    harness.clock.advance(500)
    harness.engine.ingest(activity(childMeta(true)))
    expect(harness.clock.pending()).toBe(1)

    harness.clock.advance(699)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(5000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后稳定期内新后台任务不重置倒计时，到期回 waiting 并按新任务重新布防', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.clock.advance(30_000)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(500)
    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2']))
    expect(harness.clock.pending()).toBe(1)

    harness.clock.advance(699)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(1)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后稳定期内配置变更不重启计时，到期按新配置重判是否等待', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.setConfig({ ...CONFIG_DEFAULTS, waitForBackground: false })
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(1)

    harness.clock.advance(500)
    harness.setConfig({ ...CONFIG_DEFAULTS, waitForBackground: true })
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(1)

    harness.clock.advance(699)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(1)

    harness.engine.ingest(jobs(MAIN, []))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台超时经后稳定期只发一次，已超时任务仍活跃或反复上报不重入等待', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.clock.advance(30_000)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.clock.advance(60_000)
    harness.engine.tick()
    expect(harness.decisions).toHaveLength(1)
    expect(harness.clock.pending()).toBe(0)
  })

  it('后台超时时有子 Agent 仍在运行保持 waiting，结束后再经 1200ms 发出一次', () => {
    const harness = makeHarness({ waitForSubagents: true, waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    harness.clock.advance(30_000)
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(0)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.clock.advance(5_000)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台超时后新出现的 jobId 仍算等待条件，结束后再经 1200ms 只发一次', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.clock.advance(30_000)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(500)
    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2']))
    harness.clock.advance(699)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, ['j-1']))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台超时后新 jobId 也会按 30 秒超时，之后仅再发一次', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.clock.advance(30_000)
    harness.clock.advance(500)
    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2']))
    harness.clock.advance(700)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(29_999)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, ['j-1', 'j-2']))
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('后台任务信息转为不可用时按无后台任务处理并进入后稳定期', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobsUnavailable())
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('完成提醒后主会话再次运行开启新候选并清空超时任务集合', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.clock.advance(30_000)
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.ingest(activity(mainMeta(true)))
    harness.clock.advance(5000)
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(29_999)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(2)
    expect(harness.decisions[1]).toMatchObject({ kind: 'completed', sessionId: MAIN })
  })
})

describe('提醒引擎：挂起请求与重复提醒', () => {
  it('主会话出现提问时立即发出一次提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({
      kind: 'question',
      sessionId: MAIN,
      sound: true,
      system: true,
    })
  })

  it('同一请求键重复上报只发一次初始提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))

    expect(harness.decisions).toHaveLength(1)
  })

  it('未处理时按设定间隔持续提醒', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(10 * 60_000 - 1)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(2)

    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(3)
    expect(harness.decisions[2]).toMatchObject({ kind: 'question', sessionId: MAIN })
  })

  it('重复间隔为 0 时只提醒一次且不排计时', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 0 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    expect(harness.decisions).toHaveLength(1)
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('请求被处理后立即停止重复并清空计时', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.engine.ingest(pending(MAIN, 'approval', 'a-1', false))
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('新请求替换旧请求时重置计时且不再提醒旧请求', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(6 * 60_000)
    harness.engine.ingest(pending(MAIN, 'question', 'q-2'))
    expect(harness.decisions).toHaveLength(2)

    harness.clock.advance(4 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.clock.advance(6 * 60_000)
    expect(harness.decisions).toHaveLength(3)
  })

  it('完成提醒不安排重复计时', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(1)

    expect(harness.clock.pending()).toBe(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('子 Agent 的提问与授权不建立挂起请求', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(false), childMeta(false)]))
    harness.engine.ingest(pending(CHILD, 'question', 'c-1'))
    harness.engine.ingest(pending(CHILD, 'approval', 'c-2'))

    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(0)
  })

  it('来源不明的挂起请求保持静默', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(false)]))
    harness.engine.ingest(pending('s-unknown', 'approval', 'a-9'))

    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(0)
  })

  it('回合中止时失效该会话的挂起请求并停止重复', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.engine.ingest(turnEnd(MAIN, 'aborted'))
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('tick 推进到期的重复提醒', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    harness.clock.jump(10 * 60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.engine.tick()
    expect(harness.decisions).toHaveLength(2)
  })
})

describe('提醒引擎：输出门禁', () => {
  it('完成事件关闭时不发完成提醒', () => {
    const harness = makeHarness({ completed: { enabled: false } })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)
  })

  it('提问事件关闭时不发提问提醒也不重复', () => {
    const harness = makeHarness({ question: { enabled: false }, repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(0)
  })

  it('授权事件关闭时不发授权提醒', () => {
    const harness = makeHarness({ approval: { enabled: false }, repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))

    expect(harness.decisions).toHaveLength(0)
  })

  it('系统提醒关闭时声音照发而系统通道为假', () => {
    const harness = makeHarness({ systemNotification: false })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ sound: true, system: false })
  })

  it('系统提醒关闭时重复提醒同样只走声音通道', () => {
    const harness = makeHarness({ systemNotification: false, repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    harness.clock.advance(10 * 60_000)

    expect(harness.decisions).toHaveLength(2)
    for (const decision of harness.decisions) {
      expect(decision).toMatchObject({ sound: true, system: false })
    }
  })
})

describe('提醒引擎：静音时段门禁', () => {
  it('静音时段为空时提醒照常发出', () => {
    const harness = makeHarness({ quietHours: '' }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
  })

  it('本地时间落入静音时段时不发完成与提问提醒', () => {
    const harness = makeHarness({ quietHours: '23:00-08:00' }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    expect(harness.decisions).toHaveLength(0)
  })

  it('静音时段之外的时间照常提醒', () => {
    const harness = makeHarness({ quietHours: '23:00-08:00' }, localAt(12, 0))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
  })

  it('多组静音时段任一组命中即静音', () => {
    const harness = makeHarness({ quietHours: '23:00-08:00\n12:00-13:00' }, localAt(12, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))

    expect(harness.decisions).toHaveLength(0)
  })

  it('跨午夜静音期间不发出，结束后按原节拍继续且不补发', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10, quietHours: '23:00-08:00' }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))

    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance((8 * 3600 + 29 * 60 + 59) * 1000)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1000)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('静音期间到期的重复不发出，结束后只从当前约期恢复', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10, quietHours: '23:00-00:00' }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(30 * 60_000)
    expect(harness.decisions).toHaveLength(1)
  })
})

describe('提醒引擎：配置热更新', () => {
  /** 以默认值为底构造整份配置，模拟设置页保存后读到的下一个值。 */
  const configWith = (overrides: Partial<ConfigValues>): ConfigValues => ({
    ...CONFIG_DEFAULTS,
    ...overrides,
  })

  it('等待后台任务时关闭等待开关进入 1200ms 后稳定期，原超时到点不再补发', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(20_000)
    harness.setConfig(configWith({ waitForBackground: false }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(1)

    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(20_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('等待子 Agent 时关闭等待开关经后稳定期发出完成提醒且同一段空闲只发一次', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(0)

    harness.setConfig(configWith({ waitForSubagents: false }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })

    harness.engine.ingest(activity(childMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(1)
  })

  it('等待子 Agent 中开启后台等待后仍要等后台任务结束', () => {
    const harness = makeHarness({ waitForBackground: false })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(0)

    harness.setConfig(configWith({ waitForBackground: true }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBeGreaterThan(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(jobs(MAIN, []))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1199)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
  })

  it('稳定窗口进行中改等待开关不重开窗口，窗口到期按新策略判定', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(activity(mainMeta(false)))

    harness.clock.advance(300)
    harness.setConfig(configWith({ waitForSubagents: false }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(899)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(1)
    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', reason: 'unknown' })
  })

  it('重复提醒中把间隔改小到已过期时立即到期并按新节拍继续', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 30 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(6 * 60_000)
    harness.setConfig(configWith({ repeatIntervalMinutes: 5 }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(2)

    harness.clock.advance(4 * 60_000)
    expect(harness.decisions).toHaveLength(3)
  })

  it('重复提醒中把间隔改大后从最近提醒时间重排', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 5 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(3 * 60_000)
    harness.setConfig(configWith({ repeatIntervalMinutes: 30 }))
    harness.engine.handleConfigChange()

    harness.clock.advance(2 * 60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(25 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('重复间隔改为 0 时清除重复计时', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    expect(harness.decisions).toHaveLength(1)
    expect(harness.clock.pending()).toBe(1)

    harness.setConfig(configWith({ repeatIntervalMinutes: 0 }))
    harness.engine.handleConfigChange()
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(1)
  })

  it('关闭事件开关暂停重复计时，重新开启后按遗留约期重排', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(3 * 60_000)

    harness.setConfig(configWith({ question: { enabled: false } }))
    harness.engine.handleConfigChange()
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(30 * 60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.setConfig(configWith({ repeatIntervalMinutes: 10 }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(2)
    expect(harness.decisions[1]).toMatchObject({ kind: 'question', sessionId: MAIN })

    harness.clock.advance(7 * 60_000)
    expect(harness.decisions).toHaveLength(3)
  })

  it('事件关闭期间新挂起请求不排计时，重新开启后开始重复', () => {
    const harness = makeHarness({ question: { enabled: false }, repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(20 * 60_000)
    expect(harness.decisions).toHaveLength(0)

    harness.setConfig(configWith({ repeatIntervalMinutes: 10 }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('静音时段从下一次判定起生效，解除后下一次判定即提醒', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions).toHaveLength(1)

    harness.setConfig(configWith({ repeatIntervalMinutes: 10, quietHours: '23:00-08:00' }))
    harness.engine.handleConfigChange()
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(1)
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.setConfig(configWith({ repeatIntervalMinutes: 10 }))
    harness.engine.handleConfigChange()
    expect(harness.decisions).toHaveLength(2)

    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(3)
  })

  it('系统提醒开关与间隔同批变更时下一次判定同时生效', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    expect(harness.decisions[0]).toMatchObject({ sound: true, system: true })

    harness.setConfig(configWith({ repeatIntervalMinutes: 30, systemNotification: false }))
    harness.engine.handleConfigChange()

    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(1)

    harness.clock.advance(20 * 60_000)
    expect(harness.decisions).toHaveLength(2)
    expect(harness.decisions[1]).toMatchObject({ sound: true, system: false })
  })
})

describe('提醒引擎：回合结束原因', () => {
  it('成功原因在停稳时发出一次带成功原因的完成提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'completed'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'completed' })
  })

  it('出错原因在停稳时发出一次带出错原因的完成提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({
      kind: 'completed',
      sessionId: MAIN,
      reason: 'error',
      sound: true,
      system: true,
    })
  })

  it('阻塞原因在停稳时发出一次带阻塞原因的完成提醒', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'blocked'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'blocked' })
  })

  it('其他原因在停稳时保持既有完成提醒并携带其他原因', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'unknown'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })

  it('中止原因在停稳时不发完成提醒也不补发', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'aborted'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(0)
    expect(harness.clock.pending()).toBe(0)

    harness.clock.advance(60 * 60_000)
    harness.engine.tick()
    expect(harness.decisions).toHaveLength(0)
  })

  it('同一段空闲前收到多次结束原因时按最近一次归类', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(turnEnd(MAIN, 'blocked'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'blocked' })
  })

  it('根重新进入运行态后清空上一段原因，下段停稳不继承', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.engine.ingest(activity(mainMeta(true)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })

  it('子 Agent 的结束原因不作为主会话根的归类', () => {
    const harness = makeHarness({ waitForSubagents: false })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(turnEnd(CHILD, 'aborted'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'unknown' })
  })

  it('子 Agent 的终态原因不清理主会话的挂起请求', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.engine.ingest(turnEnd(CHILD, 'aborted'))
    harness.clock.advance(10 * 60_000)

    expect(harness.decisions).toHaveLength(2)
  })

  it('中止原因到达时收敛该会话的挂起请求并停止重复', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.engine.ingest(turnEnd(MAIN, 'aborted'))
    expect(harness.clock.pending()).toBe(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('出错原因到达时收敛该会话的挂起请求并停止重复', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.engine.ingest(turnEnd(MAIN, 'error'))
    expect(harness.clock.pending()).toBe(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('阻塞原因到达时收敛该会话的挂起请求并停止重复', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    harness.clock.advance(10 * 60_000)
    expect(harness.decisions).toHaveLength(2)

    harness.engine.ingest(turnEnd(MAIN, 'blocked'))
    expect(harness.clock.pending()).toBe(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(2)
  })

  it('成功原因不清除仍然有效的挂起请求', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    harness.engine.ingest(turnEnd(MAIN, 'completed'))
    harness.clock.advance(10 * 60_000)

    expect(harness.decisions).toHaveLength(2)
  })

  it('其他原因不清除仍然有效的挂起请求', () => {
    const harness = makeHarness({ repeatIntervalMinutes: 10 })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))
    harness.engine.ingest(turnEnd(MAIN, 'unknown'))
    harness.clock.advance(10 * 60_000)

    expect(harness.decisions).toHaveLength(2)
  })

  it('等待子 Agent 结束时发出的完成提醒携带原因', () => {
    const harness = makeHarness({ waitForSubagents: true })
    harness.engine.ingest(snapshot([mainMeta(true), childMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(1200)
    expect(harness.decisions).toHaveLength(0)

    harness.engine.ingest(activity(childMeta(false)))
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(POST_WAIT_SETTLE_MS)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'error' })
  })

  it('后台任务超时发出的完成提醒携带原因', () => {
    const harness = makeHarness({ waitForBackground: true })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(jobs(MAIN, ['j-1']))
    harness.engine.ingest(turnEnd(MAIN, 'blocked'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)
    expect(harness.decisions).toHaveLength(0)

    harness.clock.advance(30_000)
    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(POST_WAIT_SETTLE_MS)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', sessionId: MAIN, reason: 'blocked' })
  })

  it('完成事件开关关闭时出错原因不发完成提醒', () => {
    const harness = makeHarness({ completed: { enabled: false } })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(0)
  })

  it('静音时段内阻塞原因不发完成提醒也不补发', () => {
    const harness = makeHarness({ quietHours: '23:00-08:00' }, localAt(23, 30))
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'blocked'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(0)
    harness.clock.advance(60 * 60_000)
    expect(harness.decisions).toHaveLength(0)
  })

  it('系统提醒关闭时出错原因只走声音通道', () => {
    const harness = makeHarness({ systemNotification: false })
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(turnEnd(MAIN, 'error'))
    harness.engine.ingest(activity(mainMeta(false)))
    harness.clock.advance(250)

    expect(harness.decisions).toHaveLength(1)
    expect(harness.decisions[0]).toMatchObject({ kind: 'completed', reason: 'error', sound: true, system: false })
  })

  it('提问与授权决定不携带原因', () => {
    const harness = makeHarness()
    harness.engine.ingest(snapshot([mainMeta(true)]))
    harness.engine.ingest(pending(MAIN, 'question', 'q-1'))
    harness.engine.ingest(pending(MAIN, 'approval', 'a-1'))

    expect(harness.decisions).toHaveLength(2)
    for (const decision of harness.decisions) expect(decision).not.toHaveProperty('reason')
  })
})

describe('提醒引擎：降级不抛错', () => {
  it('配置读取抛错时按默认值提醒且不外抛', () => {
    const clock = makeClock()
    const decisions: ReminderDecision[] = []
    const engine = createReminderEngine({
      timers: clock.port,
      emit: (decision) => {
        decisions.push(decision)
      },
      readConfig: () => {
        throw new Error('config unavailable')
      },
    })
    engine.ingest(snapshot([mainMeta(true)]))
    engine.ingest(activity(mainMeta(false)))
    clock.advance(250)

    expect(decisions).toHaveLength(1)
    expect(decisions[0]).toMatchObject({ kind: 'completed', reason: 'unknown' })
    engine.dispose()
  })

  it('输出抛错时不外抛且同一段空闲不重复提醒', () => {
    const clock = makeClock()
    let calls = 0
    const engine = createReminderEngine({
      timers: clock.port,
      emit: () => {
        calls += 1
        throw new Error('sink down')
      },
      readConfig: () => ({ ...CONFIG_DEFAULTS }),
    })
    engine.ingest(snapshot([mainMeta(true)]))
    engine.ingest(activity(mainMeta(false)))
    expect(() => clock.advance(250)).not.toThrow()
    expect(calls).toBe(1)

    clock.advance(60 * 60_000)
    engine.ingest(activity(mainMeta(false)))
    expect(calls).toBe(1)
    engine.dispose()
  })
})
