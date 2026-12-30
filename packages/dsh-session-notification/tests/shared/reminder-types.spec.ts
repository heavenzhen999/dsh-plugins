/** 共享提醒协议：角色常量与带 role 端点、发生标识、会话/帧/决定形状、计时常量与共享层零校验库。 */
import { readdir, readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { EVENTS_ENDPOINT_PATH, REMINDER_FRAME_VERSION } from '../../src/shared/protocol.ts'
import {
  BACKGROUND_WAIT_TIMEOUT_MS,
  SETTLE_MS,
  SINK_ROLES,
  TREE_SETTLE_MS,
  createOccurrenceId,
  reminderEventsEndpoint,
} from '../../src/shared/reminder-types.ts'
import type { HostSignal, ReminderDecision, ReminderFrame } from '../../src/shared/reminder-types.ts'

const SHARED_DIR = new URL('../../src/shared/', import.meta.url)

/** 递归收集共享层源码，用于零校验库与半区隔离的静态判定。 */
async function sharedSources(dir: URL): Promise<URL[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const found: URL[] = []
  for (const entry of entries) {
    if (entry.isDirectory()) found.push(...(await sharedSources(new URL(`${entry.name}/`, dir))))
    else if (entry.name.endsWith('.ts')) found.push(new URL(entry.name, dir))
  }
  return found
}

describe('SinkRole 与带 role 的事件流端点', () => {
  it('角色取值域恰为 play 与 notify', () => {
    expect(SINK_ROLES).toEqual(['play', 'notify'])
  })

  it('事件流端点路径固定为 /dsh-session-notification/events', () => {
    expect(EVENTS_ENDPOINT_PATH).toBe('/dsh-session-notification/events')
  })

  it('两种角色各自构造出带 role 参数的端点', () => {
    expect(reminderEventsEndpoint('play')).toBe('/dsh-session-notification/events?role=play')
    expect(reminderEventsEndpoint('notify')).toBe('/dsh-session-notification/events?role=notify')
  })

  it('端点由共享路径常量派生，两个角色地址互不相同', () => {
    const endpoints = SINK_ROLES.map((role) => reminderEventsEndpoint(role))

    expect(new Set(endpoints).size).toBe(SINK_ROLES.length)
    for (const endpoint of endpoints) expect(endpoint.startsWith(EVENTS_ENDPOINT_PATH)).toBe(true)
  })
})

describe('提醒帧与提醒决定', () => {
  it('播放帧与通知帧的类型与角色取值域一致', () => {
    const frames: readonly ReminderFrame[] = [
      { type: 'play', occurrenceId: 'occ-1', kind: 'completed', volume: 80 },
      { type: 'notify', occurrenceId: 'occ-2', sessionId: 'main', kind: 'question' },
    ]

    expect(frames.map((frame) => frame.type)).toEqual([...SINK_ROLES])
  })

  it('提醒决定携带发生标识与两路通道开关', () => {
    const decision: ReminderDecision = {
      occurrenceId: createOccurrenceId(),
      kind: 'approval',
      sessionId: 'main',
      sound: true,
      system: false,
    }

    expect(decision.occurrenceId.length).toBeGreaterThan(0)
    expect(decision.sound).toBe(true)
    expect(decision.system).toBe(false)
  })

  it('帧版本常量为正整数', () => {
    expect(Number.isInteger(REMINDER_FRAME_VERSION)).toBe(true)
    expect(REMINDER_FRAME_VERSION).toBeGreaterThan(0)
  })
})

describe('宿主归一化信号', () => {
  it('覆盖快照、运行态、回合结束、挂起与后台任务五类', () => {
    const signals: readonly HostSignal[] = [
      {
        type: 'snapshot',
        sessions: [{ sessionId: 'main', origin: 'main', running: false }],
        jobsAvailable: true,
      },
      { type: 'activity', sessionId: 'main', running: true, origin: 'main' },
      { type: 'turnEnd', sessionId: 'main', reason: 'completed' },
      { type: 'pending', sessionId: 'main', kind: 'question', key: 'ask-1', active: true },
      { type: 'jobs', sessionId: 'main', activeCount: 0, available: true },
    ]

    expect(signals.map((signal) => signal.type)).toEqual(['snapshot', 'activity', 'turnEnd', 'pending', 'jobs'])
  })
})

describe('提醒发生标识', () => {
  it('连续生成互不重复', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => createOccurrenceId()))

    expect(ids.size).toBe(1000)
  })

  it('标识为非空字符串并带固定前缀', () => {
    const id = createOccurrenceId()

    expect(typeof id).toBe('string')
    expect(id.startsWith('occ-')).toBe(true)
    expect(id.length).toBeGreaterThan('occ-'.length)
  })
})

describe('提醒计时常量', () => {
  it('无后代稳定窗口 250ms、有后代 1200ms、后台等待超时 30 秒', () => {
    expect(SETTLE_MS).toBe(250)
    expect(TREE_SETTLE_MS).toBe(1200)
    expect(BACKGROUND_WAIT_TIMEOUT_MS).toBe(30_000)
  })

  it('有后代的稳定窗口长于无后代', () => {
    expect(TREE_SETTLE_MS).toBeGreaterThan(SETTLE_MS)
  })
})

describe('共享层依赖约束', () => {
  it('src/shared 下不出现 schemastery 引用', async () => {
    const sources = await sharedSources(SHARED_DIR)

    expect(sources.length).toBeGreaterThan(0)
    for (const source of sources) {
      expect(await readFile(source, 'utf8'), source.pathname).not.toContain('schemastery')
    }
  })

  it('共享提醒协议不向 host / client 半区反向引用', async () => {
    const source = await readFile(new URL('reminder-types.ts', SHARED_DIR), 'utf8')

    expect(source).not.toMatch(/from '\.\.\/(host|client)\//)
  })
})
