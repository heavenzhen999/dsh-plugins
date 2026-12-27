/** client 触发引擎（按根聚合的整树空闲边契约）：订阅 / 播放 / 延时调度全部经 deps 注入，稳定窗口用 fake timers 推进、不真实等待；环境 node。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_DEFAULTS as defaultConfig } from '../../../src/shared/config.ts'
import type { ConfigValues } from '../../../src/shared/types/index.ts'
import type { EventKind } from '../../../src/shared/sound.ts'
import {
  MAX_PLAY_MEMORY,
  MAX_SESSIONS,
  SETTLE_MS,
  TREE_SETTLE_MS,
  shouldPlay,
  startEngine,
  type EngineDeps,
  type OriginEvidence,
  type StatusRow,
} from '../../../src/client/behaviors/engine.ts'

interface PlayCall {
  kind: EventKind
  cfg: { volume: number }
}

interface Harness {
  plays: PlayCall[]
  config: Partial<ConfigValues>
  emit: (rows: readonly StatusRow[]) => void
  stop: () => void
  unsub: ReturnType<typeof vi.fn>
}

function row(
  sessionId: string,
  running: boolean,
  pending?: { kind: EventKind; key?: string },
  origin: OriginEvidence = 'main',
  parentId?: string,
): StatusRow {
  const out: StatusRow = { sessionId, running, origin }
  if (parentId !== undefined) out.parentId = parentId
  if (pending !== undefined) {
    out.pendingKind = pending.kind
    if (pending.key !== undefined) out.pendingKey = pending.key
  }
  return out
}

/** 组装引擎测试台：`getConfig` 每次发声现读（改配置立即生效）；`firstFrame` 给定即模拟「statusSubscribe 立即回调首帧」。 */
function makeHarness(opts: { firstFrame?: readonly StatusRow[] } = {}): Harness {
  const plays: PlayCall[] = []
  const config: Partial<ConfigValues> = structuredClone(defaultConfig)
  const unsub = vi.fn()
  let emitRows: ((rows: readonly StatusRow[]) => void) | undefined
  const statusSubscribe = vi.fn((fn: (rows: readonly StatusRow[]) => void) => {
    emitRows = fn
    if (opts.firstFrame !== undefined) fn(opts.firstFrame)
    return unsub
  })
  const play = vi.fn((kind: EventKind, cfg: { volume: number }) => {
    plays.push({ kind, cfg })
  })
  /** 延时调度注入面：与装配层同形，宿主计时器实现 + 取消句柄。 */
  const schedule: EngineDeps['schedule'] = (ms, fn) => {
    const timer = setTimeout(fn, ms)
    return () => {
      clearTimeout(timer)
    }
  }
  const stop = startEngine({ getConfig: () => config, statusSubscribe, play, schedule })
  return {
    plays,
    config,
    emit: (rows) => emitRows?.(rows),
    stop,
    unsub,
  }
}

function kinds(h: Harness): EventKind[] {
  return h.plays.map((p) => p.kind)
}

describe('engine 行差分（单订阅，完成音经稳定窗口）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('E1 首帧只基线：running 与挂起都不发声', () => {
    const h = makeHarness({
      firstFrame: [row('s1', true), row('s2', false, { kind: 'question', key: 'q1' })],
    })
    expect(h.plays).toEqual([])
  })

  it('E2 值不变不重发：重复同一帧零调用', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.emit([row('s1', true)])
    h.emit([row('s1', true)])
    expect(h.plays).toEqual([])
  })

  it('E3 完成边：窗口到期才响一次，同空闲重复帧不再响', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.emit([row('s1', false)])
    h.emit([row('s1', false)])
    h.emit([row('s1', false)])
    expect(h.plays).toEqual([])
    vi.advanceTimersByTime(SETTLE_MS)
    expect(kinds(h)).toEqual(['completed'])
  })

  it('E4 两轮 turn 两声', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', true)])
    h.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS)
    h.emit([row('s1', true)])
    h.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS)
    expect(kinds(h)).toEqual(['completed', 'completed'])
  })

  it('E5 跑→停→停→跑→停 恰好两声', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    const sequence: boolean[] = [true, false, false, true, false]
    for (const running of sequence) {
      h.emit([row('s1', running)])
      vi.advanceTimersByTime(SETTLE_MS)
    }
    expect(kinds(h)).toEqual(['completed', 'completed'])
  })

  it('E6 挂起即时：出现即发、同 key 不重发、key 更替再发', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false, { kind: 'question', key: 'q2' })])
    expect(kinds(h)).toEqual(['question', 'question'])
  })

  it('E7 消失后同 key 重现不再发：窗口内沿用同 key 保持静默', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'approval', key: 'a1' })])
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'approval', key: 'a1' })])
    expect(kinds(h)).toEqual(['approval'])
  })

  it('E8 去重与标识更替矩阵', () => {
    const cases: ReadonlyArray<{
      name: string
      from?: { kind: EventKind; key?: string }
      to?: { kind: EventKind; key?: string }
      play: number
    }> = [
      {
        name: '同 kind 同 key → 不重发',
        from: { kind: 'question', key: 'q1' },
        to: { kind: 'question', key: 'q1' },
        play: 0,
      },
      {
        name: '同 kind 新 key → 再发',
        from: { kind: 'question', key: 'q1' },
        to: { kind: 'question', key: 'q2' },
        play: 1,
      },
      {
        name: 'kind 更替 → 再发',
        from: { kind: 'question', key: 'x1' },
        to: { kind: 'approval', key: 'x1' },
        play: 1,
      },
      { name: '同 kind 且都无 key → 不重发', from: { kind: 'question' }, to: { kind: 'question' }, play: 0 },
      { name: '无 key 新 key → 再发', from: { kind: 'approval' }, to: { kind: 'approval', key: 'a2' }, play: 1 },
    ]
    for (const c of cases) {
      const h = makeHarness()
      h.emit([row('s1', false, c.from)])
      h.emit([row('s1', false, c.to)])
      expect(kinds(h), c.name).toHaveLength(c.play)
    }
  })

  it('E9 plan-review 归一后的 question 行照常发声', () => {
    // 归一发生在 status-frame：引擎只看归一后的 EventKind。
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'question', key: 'plan-review:1' })])
    expect(kinds(h)).toEqual(['question'])
  })

  it('E10 子代理静默：完成边与挂起边均零调用', () => {
    const h = makeHarness({ firstFrame: [row('sub', true, undefined, 'subagent')] })
    h.emit([row('sub', false, { kind: 'approval', key: 'a1' }, 'subagent')])
    vi.advanceTimersByTime(SETTLE_MS) // 窗口到期后仍静默：来源判据挡在派发前
    expect(h.plays).toEqual([])
  })

  it('E11 未知来源静默：列表行缺失时 fail-closed', () => {
    const h = makeHarness({ firstFrame: [row('ghost', true, undefined, 'unknown')] })
    h.emit([row('ghost', false, { kind: 'question', key: 'q1' }, 'unknown')])
    vi.advanceTimersByTime(SETTLE_MS) // 窗口到期后仍静默：来源判据挡在派发前
    expect(h.plays).toEqual([])
  })

  it('E12 开关关闭静默：该类别零调用，其余类别不受影响', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.config.completed = { enabled: false }
    h.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS) // 窗口到期后仍静默：该类别已关闭
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'approval', key: 'a1' })])
    expect(kinds(h)).toEqual(['approval'])
  })

  it('E13 派发形状：只传 volume，取当前配置音量；缺失回落 80', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.config.volume = 35
    h.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS)
    expect(h.plays[0]?.cfg).toEqual({ volume: 35 })
    expect(Object.keys(h.plays[0]!.cfg)).toEqual(['volume'])

    const h2 = makeHarness({ firstFrame: [row('s1', true)] })
    delete h2.config.volume
    h2.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS)
    expect(h2.plays[0]?.cfg).toEqual({ volume: 80 })
  })

  it('E14 停止幂等：重复 stop 不抛且只解绑一次；停止取消挂起计时且其后不发声', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.emit([row('s1', false)])
    expect(vi.getTimerCount()).toBe(1)
    h.stop()
    expect(() => h.stop()).not.toThrow()
    expect(h.unsub).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(SETTLE_MS)
    h.emit([row('s1', false)])
    expect(h.plays).toEqual([])
  })

  it('E15 订阅建立失败原样上抛', () => {
    const boom = new Error('status subscribe exploded')
    const deps: EngineDeps = {
      getConfig: () => ({}),
      statusSubscribe: () => {
        throw boom
      },
      play: () => {
        throw new Error('play must not be called')
      },
      schedule: () => () => {},
    }
    expect(() => startEngine(deps)).toThrow(boom)
  })

  it('E16a 容量 MAX_SESSIONS（2048）按插入序淘汰最老：淘汰后的会话不伪造完成边', () => {
    const firstFrame = Array.from({ length: MAX_SESSIONS + 1 }, (_, i) => row(`s${i}`, true))
    const h = makeHarness({ firstFrame })
    // s0 是最老插入项 → 已被淘汰；idle 重现没有上一帧可差，不应发完成音。
    h.emit([row('s0', false)])
    vi.advanceTimersByTime(SETTLE_MS) // 窗口到期后仍静默：淘汰清理没留下忙态
    expect(h.plays).toEqual([])
  })

  it('E16b 淘汰后同 key 重现不再发：新出现派发同样过已播记忆', () => {
    const firstFrame = Array.from({ length: MAX_SESSIONS + 1 }, (_, i) => row(`s${i}`, true))
    const h = makeHarness({ firstFrame })
    h.emit([row('s0', false, { kind: 'question', key: 'q1' })])
    h.emit(Array.from({ length: MAX_SESSIONS }, (_, i) => row(`n${i}`, true)))
    h.emit([row('s0', false, { kind: 'question', key: 'q1' })])
    expect(kinds(h)).toEqual(['question'])
  })

  it('E17 窗口内同 key 重现静默：撤下后同标识重现不再发', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    expect(kinds(h)).toEqual(['question'])
  })

  it('E18 窗口外同 key 重现再播：第 11 条之后最老条目已淘汰', () => {
    expect(MAX_PLAY_MEMORY).toBe(10)
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    for (let i = 2; i <= MAX_PLAY_MEMORY + 1; i += 1) {
      h.emit([row('s1', false, { kind: 'question', key: `q${i}` })])
    }
    expect(kinds(h)).toHaveLength(MAX_PLAY_MEMORY + 1)
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    expect(kinds(h)).toEqual(Array.from({ length: MAX_PLAY_MEMORY + 2 }, () => 'question'))
  })

  it('E19 新 key 一律再播：含首帧外新出现会话的派发路径', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false, { kind: 'question', key: 'q2' })])
    h.emit([row('s2', false, { kind: 'question', key: 'q1' })])
    expect(kinds(h)).toEqual(['question', 'question', 'question'])
  })

  it('E20 命中不续命：命中后位置不刷新，最老条目仍按插入序淘汰', () => {
    const h = makeHarness({ firstFrame: [row('s1', false)] })
    for (let i = 1; i <= MAX_PLAY_MEMORY; i += 1) {
      h.emit([row('s1', false, { kind: 'question', key: `q${i}` })])
    }
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    h.emit([row('s1', false, { kind: 'question', key: 'q11' })])
    h.emit([row('s1', false)])
    h.emit([row('s1', false, { kind: 'question', key: 'q1' })])
    expect(kinds(h)).toEqual(Array.from({ length: MAX_PLAY_MEMORY + 2 }, () => 'question'))
  })
})

describe('engine 整树聚合（按根忙闲）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const settle = (): void => {
    vi.advanceTimersByTime(TREE_SETTLE_MS)
  }

  const sub = (sessionId: string, running: boolean, parentId: string): StatusRow =>
    row(sessionId, running, undefined, 'subagent', parentId)

  it('T1 主会话带两子代理：子代理逐个停下零声，最后一个停下恰好一声', () => {
    const h = makeHarness({
      firstFrame: [row('main', true), sub('a', true, 'main'), sub('b', true, 'main')],
    })
    h.emit([row('main', true), sub('a', false, 'main'), sub('b', true, 'main')])
    h.emit([row('main', true), sub('a', false, 'main'), sub('b', false, 'main')])
    expect(kinds(h)).toEqual([])
    h.emit([row('main', false), sub('a', false, 'main'), sub('b', false, 'main')])
    expect(h.plays).toEqual([])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T2 最后停下的是子代理：整树转闲由根发声', () => {
    const h = makeHarness({ firstFrame: [row('main', false), sub('a', true, 'main')] })
    h.emit([row('main', false), sub('a', false, 'main')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T3 子代理单独停下而整树仍忙：零声', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([row('main', true), sub('a', false, 'main')])
    settle()
    expect(h.plays).toEqual([])
  })

  it('T4 根来源非主会话：整树停下也不发声', () => {
    const h = makeHarness({
      firstFrame: [row('root', true, undefined, 'subagent'), sub('kid', true, 'root')],
    })
    h.emit([row('root', false, undefined, 'subagent'), sub('kid', false, 'root')])
    settle()
    expect(h.plays).toEqual([])
  })

  it('T5 根行本帧缺席：子树停下不发声', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([sub('a', false, 'main')])
    settle()
    expect(h.plays).toEqual([])
  })

  it('T6 父从未出现：该行自身为根，停下时发声', () => {
    const h = makeHarness({ firstFrame: [row('orphan', true, undefined, 'main', 'ghost')] })
    h.emit([row('orphan', false, undefined, 'main', 'ghost')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T7 缺席的子代理仍留在父子映射里：其子行照旧上溯到原根', () => {
    const h = makeHarness({ firstFrame: [row('main', false), sub('a', true, 'main')] })
    h.emit([row('main', false), sub('b', true, 'a')])
    h.emit([row('main', false), sub('b', false, 'a')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T8 子代理本帧缺席按已停止处理：整树忙闲随之收敛', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([row('main', true)])
    expect(h.plays).toEqual([])
    h.emit([row('main', false)])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T9 父子互为父（环）：逐个停下零声，全停恰好一声', () => {
    // 两行的父子关系互相指向（数据自相矛盾）：整环收敛到同一代表根，不拆成两个根。
    const h = makeHarness({
      firstFrame: [row('a', true, undefined, 'main', 'b'), row('b', true, undefined, 'main', 'a')],
    })
    h.emit([row('a', false, undefined, 'main', 'b'), row('b', true, undefined, 'main', 'a')])
    expect(kinds(h)).toEqual([])
    h.emit([row('a', false, undefined, 'main', 'b'), row('b', false, undefined, 'main', 'a')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T10 父行后出现导致根 id 漂移：先子后父的帧序仍恰好一声', () => {
    const h = makeHarness({ firstFrame: [sub('a', true, 'main')] })
    h.emit([row('main', false), sub('a', false, 'main')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
  })

  it('T11 两棵主会话树并行：各自停稳各一声', () => {
    const h = makeHarness({
      firstFrame: [row('m1', true), sub('x1', true, 'm1'), row('m2', true), sub('x2', true, 'm2')],
    })
    h.emit([row('m1', true), sub('x1', false, 'm1'), row('m2', true), sub('x2', true, 'm2')])
    expect(kinds(h)).toEqual([])
    h.emit([row('m1', false), sub('x1', false, 'm1'), row('m2', true), sub('x2', true, 'm2')])
    settle()
    expect(kinds(h)).toEqual(['completed'])
    h.emit([row('m1', false), sub('x1', false, 'm1'), row('m2', false), sub('x2', false, 'm2')])
    settle()
    expect(kinds(h)).toEqual(['completed', 'completed'])
  })
})

describe('engine 稳定窗口（可注入延时调度）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const sub = (sessionId: string, running: boolean, parentId: string): StatusRow =>
    row(sessionId, running, undefined, 'subagent', parentId)

  it('W1 无后代的根：窗口结束前零声，250 毫秒后响一声', () => {
    const h = makeHarness({ firstFrame: [row('s1', true)] })
    h.emit([row('s1', false)])
    vi.advanceTimersByTime(SETTLE_MS - 1)
    expect(h.plays).toEqual([])
    vi.advanceTimersByTime(1)
    expect(kinds(h)).toEqual(['completed'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('W2 有后代的根：窗口结束前零声，1200 毫秒后响一声', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([row('main', false), sub('a', false, 'main')])
    vi.advanceTimersByTime(TREE_SETTLE_MS - 1)
    expect(h.plays).toEqual([])
    vi.advanceTimersByTime(1)
    expect(kinds(h)).toEqual(['completed'])
  })

  it('W3 窗口内重新变忙：取消计时且不发声，再次停稳后才响一声', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([row('main', false), sub('a', false, 'main')])
    vi.advanceTimersByTime(TREE_SETTLE_MS - 1)
    h.emit([row('main', true), sub('a', false, 'main')])
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(h.plays).toEqual([])
    h.emit([row('main', false), sub('a', false, 'main')])
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(kinds(h)).toEqual(['completed'])
  })

  it('W4 根行在窗口期间缺席：取消计时，到期不发声', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    h.emit([row('main', false), sub('a', false, 'main')])
    h.emit([sub('a', false, 'main')])
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(h.plays).toEqual([])
  })

  it('W5 停止取消全部挂起计时：多根挂起一并清空，其后不发声', () => {
    const h = makeHarness({
      firstFrame: [row('m1', true), sub('x1', true, 'm1'), row('m2', true), sub('x2', true, 'm2')],
    })
    h.emit([row('m1', false), sub('x1', false, 'm1'), row('m2', false), sub('x2', false, 'm2')])
    expect(vi.getTimerCount()).toBe(2)
    h.stop()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(h.plays).toEqual([])
  })
})

describe('engine 挂起通道（立即发声，与整树忙闲无关）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const sub = (sessionId: string, running: boolean, parentId: string): StatusRow =>
    row(sessionId, running, undefined, 'subagent', parentId)

  it('P1 主会话挂起：question 与 approval 均在帧到达即响一次，不启动稳定窗口', () => {
    // 整树仍在跑（主会话与子代理都 running）：挂起不受整树空闲判定与稳定窗口约束。
    for (const kind of ['question', 'approval'] as const) {
      const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
      h.emit([row('main', true, { kind, key: 'k1' }), sub('a', true, 'main')])
      expect(kinds(h), `${kind} 帧到达即响一次`).toEqual([kind])
      expect(vi.getTimerCount(), `${kind} 不启动稳定窗口`).toBe(0)
      vi.advanceTimersByTime(TREE_SETTLE_MS)
      expect(kinds(h), `${kind} 不补发完成音`).toEqual([kind])
    }
  })

  it('P2 整树忙闲下根行 running 摆动不产生额外声：同 key 连报共一声', () => {
    // 本用例验的是「整树全程忙、根行 running 来回摆动、挂起 key 不变」这一帧序的发声总数，不声称覆盖挂起去重机制（对差分粒度与 played 记忆均不敏感，属等价变异）。
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    const frame = (running: boolean): readonly StatusRow[] => [
      row('main', running, { kind: 'question', key: 'q1' }),
      sub('a', true, 'main'),
    ]
    h.emit(frame(true))
    expect(kinds(h), '首报响一次').toEqual(['question'])
    h.emit(frame(false)) // 主会话这一行走停，整树仍因子代理在跑而忙
    h.emit(frame(true))
    h.emit(frame(true))
    expect(kinds(h), '同标识重复上报共一次').toEqual(['question'])
    vi.advanceTimersByTime(TREE_SETTLE_MS) // 整树全程未空闲：不补发完成音
    expect(kinds(h), '不混入完成音').toEqual(['question'])
  })

  it('P3 子代理挂起零次：根为主会话时由行级来源判据挡住，同帧主会话照常响', () => {
    const h = makeHarness({ firstFrame: [row('main', true), sub('a', true, 'main')] })
    // 同一帧里主会话等待回答该响、子代理等待授权该静默：挡住子代理的只能是 shouldPlay 的行级来源判据。
    h.emit([
      row('main', true, { kind: 'question', key: 'q1' }),
      row('a', true, { kind: 'approval', key: 'a1' }, 'subagent', 'main'),
    ])
    expect(kinds(h), '子代理授权零次').toEqual(['question'])
    h.emit([row('main', true), row('a', true, { kind: 'question', key: 'q2' }, 'subagent', 'main')])
    expect(kinds(h), '子代理挂起累计零次').toEqual(['question'])
  })
})

describe('shouldPlay 纯函数矩阵', () => {
  it('只放行 main，且该类别未被关闭；缺行按默认开启', () => {
    const config: Partial<ConfigValues> = { completed: { enabled: true }, question: { enabled: false } }
    expect(shouldPlay(config, 'completed', 'main')).toBe(true)
    expect(shouldPlay(config, 'question', 'main')).toBe(false)
    expect(shouldPlay(config, 'completed', 'subagent')).toBe(false)
    expect(shouldPlay(config, 'completed', 'unknown')).toBe(false)
    expect(shouldPlay({}, 'approval', 'main')).toBe(true)
  })
})
