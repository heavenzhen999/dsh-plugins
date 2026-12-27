/** 状态帧构建：帧承载全部会话行、`origin` 三态、`running` 缺失按空闲、挂起类别归一。 */
import { describe, expect, it } from 'vitest'
import {
  kindOfPending,
  statusFrameOf,
  type StatusRow,
  type StatusSourceRow,
} from '../../../src/client/behaviors/status-frame.ts'

function statuses(entries: ReadonlyArray<readonly [string, StatusSourceRow]>): Map<string, StatusSourceRow> {
  return new Map(entries)
}

/** 按 id 取帧内某行（输出顺序不作承诺）。 */
function rowOf(frame: readonly StatusRow[], sessionId: string): StatusRow {
  const row = frame.find((r) => r.sessionId === sessionId)
  if (!row) throw new Error(`帧中缺少会话 ${sessionId}`)
  return row
}

/** 帧内会话 id 集合（排序后比较，输出顺序不作承诺）。 */
function idsOf(frame: readonly StatusRow[]): string[] {
  return frame.map((r) => r.sessionId).sort()
}

describe('StatusFrameBuilder：帧承载全部会话行', () => {
  it('命中主行 → 入帧，origin 为 main', () => {
    const frame = statusFrameOf(statuses([['s-main', { running: true }]]), {
      's-main': { origin: 'main' },
    })
    expect(idsOf(frame)).toEqual(['s-main'])
    expect(rowOf(frame, 's-main').origin).toBe('main')
  })

  it('子代理行入帧：origin 为 subagent，父标识透传', () => {
    const frame = statusFrameOf(
      statuses([['s-sub', { running: true, pendingInteraction: { kind: 'question', key: 'k-sub' } }]]),
      { 's-sub': { origin: 'subagent', parentId: 's-main' } },
    )
    expect(idsOf(frame)).toEqual(['s-sub'])
    const row = rowOf(frame, 's-sub')
    expect(row.origin).toBe('subagent')
    expect(row.parentId).toBe('s-main')
  })

  it('列表行完全缺失 → 入帧，origin 为 unknown', () => {
    const frame = statusFrameOf(statuses([['s-gone', { running: false }]]), {})
    expect(idsOf(frame)).toEqual(['s-gone'])
    const row = rowOf(frame, 's-gone')
    expect(row.origin).toBe('unknown')
    expect('parentId' in row).toBe(false)
  })

  it('列表行存在但值为 undefined → 入帧，origin 为 unknown', () => {
    const frame = statusFrameOf(statuses([['s-gone', { running: false }]]), { 's-gone': undefined })
    expect(idsOf(frame)).toEqual(['s-gone'])
    const row = rowOf(frame, 's-gone')
    expect(row.origin).toBe('unknown')
    expect('parentId' in row).toBe(false)
  })

  it('列表行存在但 origin 缺失 / 无法解析 → 仍按主会话入帧', () => {
    const frame = statusFrameOf(
      statuses([
        ['s-no-origin', {}],
        ['s-weird', {}],
      ]),
      { 's-no-origin': { parentId: '' }, 's-weird': { origin: 'worker' } },
    )
    expect(idsOf(frame)).toEqual(['s-no-origin', 's-weird'])
    expect(rowOf(frame, 's-no-origin').origin).toBe('main')
    expect(rowOf(frame, 's-weird').origin).toBe('main')
    expect('parentId' in rowOf(frame, 's-no-origin')).toBe(false)
  })

  it('一主会话 + 两子代理 → 三行，父标识与列表一致', () => {
    const frame = statusFrameOf(
      statuses([
        ['s-main', { running: true }],
        ['s-sub-a', { running: true }],
        ['s-sub-b', { running: false, pendingInteraction: { kind: 'approval', key: 'k-b' } }],
      ]),
      {
        's-main': { origin: 'main' },
        's-sub-a': { origin: 'subagent', parentId: 's-main' },
        's-sub-b': { origin: 'subagent', parentId: 's-main' },
      },
    )
    expect(idsOf(frame)).toEqual(['s-main', 's-sub-a', 's-sub-b'])
    expect('parentId' in rowOf(frame, 's-main')).toBe(false)
    expect(rowOf(frame, 's-sub-a').parentId).toBe('s-main')
    expect(rowOf(frame, 's-sub-b').parentId).toBe('s-main')
  })
})

describe('StatusFrameBuilder：运行标志', () => {
  it('running 缺失按空闲（false）', () => {
    const frame = statusFrameOf(statuses([['s1', {}]]), { s1: { origin: 'main' } })
    expect(rowOf(frame, 's1').running).toBe(false)
  })

  it('running 显式 false / true 原样透传', () => {
    const frame = statusFrameOf(
      statuses([
        ['s-idle', { running: false }],
        ['s-busy', { running: true }],
      ]),
      { 's-idle': { origin: 'main' }, 's-busy': { origin: 'main' } },
    )
    expect(rowOf(frame, 's-idle').running).toBe(false)
    expect(rowOf(frame, 's-busy').running).toBe(true)
  })
})

describe('StatusFrameBuilder：挂起类别归一', () => {
  it('question → pendingKind question，pendingKey 透传', () => {
    const frame = statusFrameOf(
      statuses([['s1', { running: false, pendingInteraction: { kind: 'question', key: 'k-1' } }]]),
      { s1: { origin: 'main' } },
    )
    const row = rowOf(frame, 's1')
    expect(row.pendingKind).toBe('question')
    expect(row.pendingKey).toBe('k-1')
  })

  it('plan-review 并入提问 → pendingKind question', () => {
    const frame = statusFrameOf(
      statuses([['s1', { running: false, pendingInteraction: { kind: 'plan-review', key: 'k-2' } }]]),
      { s1: { origin: 'main' } },
    )
    const row = rowOf(frame, 's1')
    expect(row.pendingKind).toBe('question')
    expect(row.pendingKey).toBe('k-2')
  })

  it('approval 单列 → pendingKind approval', () => {
    const frame = statusFrameOf(
      statuses([['s1', { running: false, pendingInteraction: { kind: 'approval', key: 'k-3' } }]]),
      { s1: { origin: 'main' } },
    )
    const row = rowOf(frame, 's1')
    expect(row.pendingKind).toBe('approval')
    expect(row.pendingKey).toBe('k-3')
  })

  it('无法映射的类别不产生任何挂起字段', () => {
    const frame = statusFrameOf(
      statuses([['s1', { running: false, pendingInteraction: { kind: 'blocked', key: 'k-4' } }]]),
      { s1: { origin: 'main' } },
    )
    const row = rowOf(frame, 's1')
    expect('pendingKind' in row).toBe(false)
    expect('pendingKey' in row).toBe(false)
  })

  it('pendingInteraction 缺失 / kind 缺失 → 不产生挂起字段', () => {
    const frame = statusFrameOf(
      statuses([
        ['s-none', { running: true }],
        ['s-nokind', { running: true, pendingInteraction: {} }],
      ]),
      {
        's-none': { origin: 'main' },
        's-nokind': { origin: 'main' },
      },
    )
    for (const id of ['s-none', 's-nokind']) {
      const row = rowOf(frame, id)
      expect('pendingKind' in row).toBe(false)
      expect('pendingKey' in row).toBe(false)
    }
  })

  it('kind 可映射但 key 未下发 → 有 pendingKind、无 pendingKey', () => {
    const frame = statusFrameOf(statuses([['s1', { running: false, pendingInteraction: { kind: 'approval' } }]]), {
      s1: { origin: 'main' },
    })
    const row = rowOf(frame, 's1')
    expect(row.pendingKind).toBe('approval')
    expect('pendingKey' in row).toBe(false)
  })
})

describe('StatusFrameBuilder：空集与全量', () => {
  it('空状态表 → 空帧', () => {
    expect(statusFrameOf(new Map(), {})).toEqual([])
  })

  it('状态表空但列表行非空 → 仍为空帧', () => {
    expect(statusFrameOf(new Map(), { orphan: { origin: 'main' } })).toEqual([])
  })

  it('多个主会话 → 每个主会话恰好一行', () => {
    const frame = statusFrameOf(
      statuses([
        ['s-main-a', { running: true }],
        ['s-main-b', { running: false, pendingInteraction: { kind: 'question', key: 'k' } }],
      ]),
      { 's-main-a': { origin: 'main' }, 's-main-b': { origin: 'main' } },
    )
    expect(idsOf(frame)).toEqual(['s-main-a', 's-main-b'])
    expect(rowOf(frame, 's-main-b').pendingKind).toBe('question')
  })
})

describe('kindOfPending：类别归一矩阵', () => {
  it('question / plan-review → question', () => {
    expect(kindOfPending('question')).toBe('question')
    expect(kindOfPending('plan-review')).toBe('question')
  })

  it('approval → approval', () => {
    expect(kindOfPending('approval')).toBe('approval')
  })

  it('其余一律 null（含空值与大小写不符）', () => {
    for (const value of [null, undefined, '', 'blocked', 'failed', 'completed', 'Question', 'plan_review']) {
      expect(kindOfPending(value)).toBeNull()
    }
  })
})
