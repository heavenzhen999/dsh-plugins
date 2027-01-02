/** 共享提醒协议：角色与端点、发生标识、帧/决定/信号形状、归一原因取值域、按原因与会话标题生成通知文案、计时窗口与共享层零校验库。 */
import { readdir, readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { EVENTS_ENDPOINT_PATH, REMINDER_FRAME_VERSION } from '../../src/shared/protocol.ts'
import { eventKinds } from '../../src/shared/sound.ts'
import {
  BACKGROUND_WAIT_TIMEOUT_MS,
  NOTIFICATION_BODIES,
  NOTIFICATION_OUTCOME_BODIES,
  NOTIFICATION_TITLE,
  POST_WAIT_SETTLE_MS,
  SETTLE_MS,
  SINK_ROLES,
  TREE_SETTLE_MS,
  TURN_END_KINDS,
  createOccurrenceId,
  notificationBody,
  notificationBodyOf,
  reminderEventsEndpoint,
} from '../../src/shared/reminder-types.ts'
import type { HostSignal, ReminderDecision, ReminderFrame, TurnEndKind } from '../../src/shared/reminder-types.ts'

/** 类型面断言：字段是否存在由 tsc 判定，运行期只把结论带进断言。 */
type HasReasonField<T> = 'reason' extends keyof T ? true : false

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

  it('通知帧可选携带会话标题，缺省时不带该字段', () => {
    const titled: ReminderFrame = {
      type: 'notify',
      occurrenceId: 'occ-3',
      sessionId: 'main',
      kind: 'approval',
      sessionTitle: '修复登录流程',
    }
    const plain: ReminderFrame = { type: 'notify', occurrenceId: 'occ-4', sessionId: 'main', kind: 'completed' }

    expect(JSON.parse(JSON.stringify(titled))).toEqual({
      type: 'notify',
      occurrenceId: 'occ-3',
      sessionId: 'main',
      kind: 'approval',
      sessionTitle: '修复登录流程',
    })
    expect('sessionTitle' in plain).toBe(false)
  })

  it('提醒决定不携带会话标题，播放帧形状不变', () => {
    const decision: ReminderDecision = {
      occurrenceId: 'occ-5',
      kind: 'completed',
      sessionId: 'main',
      sound: true,
      system: true,
    }
    // @ts-expect-error 标题只属于通知帧，不进入提醒决定
    const withTitle: ReminderDecision = { ...decision, sessionTitle: '修复登录流程' }
    const play: ReminderFrame = { type: 'play', occurrenceId: 'occ-6', kind: 'completed', volume: 80 }

    expect(withTitle.occurrenceId).toBe('occ-5')
    expect(play).toEqual({ type: 'play', occurrenceId: 'occ-6', kind: 'completed', volume: 80 })
    expect(Object.keys(play).sort()).toEqual(['kind', 'occurrenceId', 'type', 'volume'])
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
      { type: 'jobs', sessionId: 'main', jobIds: ['job-1', 'job-2'], available: true },
    ]

    expect(signals.map((signal) => signal.type)).toEqual(['snapshot', 'activity', 'turnEnd', 'pending', 'jobs'])
  })

  it('后台任务可用时携带完整活跃任务标识集合，不可用时仅声明不可用', () => {
    const available: HostSignal = { type: 'jobs', sessionId: 'main', jobIds: ['job-1', 'job-2'], available: true }
    const unavailable: HostSignal = { type: 'jobs', available: false }

    expect(available).toEqual({ type: 'jobs', sessionId: 'main', jobIds: ['job-1', 'job-2'], available: true })
    expect(unavailable).toEqual({ type: 'jobs', available: false })
    expect('jobIds' in unavailable).toBe(false)
    expect('sessionId' in unavailable).toBe(false)
  })

  it('后台任务信号不再接受旧的数量形状 activeCount', () => {
    // @ts-expect-error 后台任务信号只接受完整 jobIds 集合或 available=false
    const legacy: HostSignal = { type: 'jobs', sessionId: 'main', activeCount: 0, available: true }
    expect(legacy.type).toBe('jobs')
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

  it('等待条件清空后的后稳定窗口固定 1200ms，独立于初始稳定窗口', () => {
    expect(POST_WAIT_SETTLE_MS).toBe(1200)
    expect(POST_WAIT_SETTLE_MS).toBeGreaterThan(SETTLE_MS)
  })
})

describe('通知正文', () => {
  it('固定通知标题与三类固定回落文案保留', () => {
    expect(NOTIFICATION_TITLE).toBe('DeepSeek Harness')
    expect(NOTIFICATION_BODIES).toEqual({
      completed: '会话已完成',
      question: '会话正在等待你的回答',
      approval: '会话正在等待你的授权',
    })
  })

  it('三类事件带会话标题时按模板生成正文', () => {
    expect(notificationBody('completed', '修复登录流程')).toBe('会话「修复登录流程」已完成')
    expect(notificationBody('question', '修复登录流程')).toBe('会话「修复登录流程」正在等待你的回答')
    expect(notificationBody('approval', '修复登录流程')).toBe('会话「修复登录流程」正在等待你的授权')
  })

  it('标题缺失或为空串时三类事件都回落到固定文案', () => {
    for (const kind of eventKinds) {
      expect(notificationBody(kind)).toBe(NOTIFICATION_BODIES[kind])
      expect(notificationBody(kind, undefined)).toBe(NOTIFICATION_BODIES[kind])
      expect(notificationBody(kind, '')).toBe(NOTIFICATION_BODIES[kind])
    }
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

describe('归一回合结束原因', () => {
  it('取值域恰为成功、出错、中止、阻塞与其他五值', () => {
    expect(TURN_END_KINDS).toEqual(['completed', 'error', 'aborted', 'blocked', 'unknown'])
    expect(new Set(TURN_END_KINDS).size).toBe(5)
  })

  it('回合结束信号的原因可取五值中的任一值', () => {
    const signals = TURN_END_KINDS.map((reason) => ({ type: 'turnEnd' as const, sessionId: 'main', reason }))

    expect(signals.map((signal) => signal.reason)).toEqual([...TURN_END_KINDS])
  })

  it('通知帧与提醒决定可带原因，也可省略原因保持旧形状', () => {
    const withReason: ReminderFrame = {
      type: 'notify',
      occurrenceId: 'occ-1',
      sessionId: 'main',
      kind: 'completed',
      reason: 'error',
    }
    const withoutReason: ReminderFrame = { type: 'notify', occurrenceId: 'occ-2', sessionId: 'main', kind: 'completed' }
    const decision: ReminderDecision = {
      occurrenceId: 'occ-3',
      kind: 'completed',
      sessionId: 'main',
      sound: true,
      system: true,
      reason: 'blocked',
    }

    expect(withReason).toMatchObject({ reason: 'error' })
    expect('reason' in withoutReason).toBe(false)
    expect(decision.reason).toBe('blocked')
  })

  it('播放帧无原因字段，通知帧与回合结束信号带原因字段', () => {
    const playFrameLacksReason: HasReasonField<Extract<ReminderFrame, { type: 'play' }>> = false
    const notifyFrameCarriesReason: HasReasonField<Extract<ReminderFrame, { type: 'notify' }>> = true
    const turnEndCarriesReason: HasReasonField<Extract<HostSignal, { type: 'turnEnd' }>> = true

    expect([playFrameLacksReason, notifyFrameCarriesReason, turnEndCarriesReason]).toEqual([false, true, true])
  })
})

describe('按原因取固定通知正文', () => {
  it('完成类固定正文为成功、出错、阻塞三句', () => {
    expect(NOTIFICATION_OUTCOME_BODIES).toEqual({
      completed: '会话已完成',
      error: '会话出错',
      blocked: '会话被阻塞',
    })
  })

  it('成功沿用完成文案，出错与阻塞各自表明结果', () => {
    expect(notificationBodyOf('completed', 'completed')).toBe('会话已完成')
    expect(notificationBodyOf('completed', 'error')).toBe('会话出错')
    expect(notificationBodyOf('completed', 'blocked')).toBe('会话被阻塞')
  })

  it('原因缺省时回退完成文案', () => {
    expect(notificationBodyOf('completed')).toBe('会话已完成')
  })

  it('其他、中止与无法识别的原因值回退完成文案', () => {
    const unrecognized = 'max-tokens' as unknown as TurnEndKind

    expect(notificationBodyOf('completed', 'unknown')).toBe('会话已完成')
    expect(notificationBodyOf('completed', 'aborted')).toBe('会话已完成')
    expect(notificationBodyOf('completed', unrecognized)).toBe('会话已完成')
  })

  it('提问与授权正文不随原因变化', () => {
    for (const reason of TURN_END_KINDS) {
      expect(notificationBodyOf('question', reason)).toBe('会话正在等待你的回答')
      expect(notificationBodyOf('approval', reason)).toBe('会话正在等待你的授权')
    }
    expect(notificationBodyOf('question')).toBe(NOTIFICATION_BODIES.question)
    expect(notificationBodyOf('approval')).toBe(NOTIFICATION_BODIES.approval)
  })

  it('固定标题、既有正文、帧版本、事件种类与端点角色常量不因原因扩展而变', () => {
    expect(NOTIFICATION_TITLE).toBe('DeepSeek Harness')
    expect(NOTIFICATION_BODIES).toEqual({
      completed: '会话已完成',
      question: '会话正在等待你的回答',
      approval: '会话正在等待你的授权',
    })
    expect(NOTIFICATION_BODIES.completed).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
    expect(REMINDER_FRAME_VERSION).toBe(1)
    expect(eventKinds).toEqual(['completed', 'question', 'approval'])
    expect(SINK_ROLES).toEqual(['play', 'notify'])
    expect(EVENTS_ENDPOINT_PATH).toBe('/dsh-session-notification/events')
  })
})
