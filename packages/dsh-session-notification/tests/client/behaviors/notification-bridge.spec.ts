/** 客户端通知桥：注入假事件流连接与全局通知构造面，验证角色地址、权限门禁、点击回会话、去重与卸载。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createNotificationBridge,
  type EventSourceLike,
  type NotificationBridgeOptions,
  type NotificationLike,
} from '../../../src/client/behaviors/notification-bridge.ts'
import {
  NOTIFICATION_BODIES,
  NOTIFICATION_OUTCOME_BODIES,
  NOTIFICATION_TITLE,
  notificationBody,
  type ReminderFrame,
  type TurnEndKind,
} from '../../../src/shared/reminder-types.ts'
import { EVENTS_ENDPOINT_PATH } from '../../../src/shared/protocol.ts'
import type { EventKind } from '../../../src/shared/sound.ts'

/** 假事件流连接：记录地址、监听器与关闭次数，用例据此投递帧。 */
class FakeEventSource implements EventSourceLike {
  readonly listeners: Array<(event: Event) => void> = []
  closed = 0

  constructor(readonly url: string) {}

  addEventListener(_type: 'notify', listener: (event: Event) => void): void {
    this.listeners.push(listener)
  }

  close(): void {
    this.closed += 1
  }

  /** 投递一帧：对象按宿主格式序列化，字符串原样发送（用于喂畸形数据）。 */
  emit(frame: ReminderFrame | string): void {
    const data = typeof frame === 'string' ? frame : JSON.stringify(frame)
    for (const listener of this.listeners) listener(Object.assign(new Event('notify'), { data }))
  }
}

/** 假浏览器通知：静态权限面模拟 `Notification.permission`，实例记录构造入参与点击回调。 */
class FakeNotification implements NotificationLike {
  static permission: NotificationPermission = 'granted'
  static created: FakeNotification[] = []

  onclick: ((event: Event) => void) | null = null

  constructor(
    readonly title: string,
    readonly options: NotificationOptions,
  ) {
    FakeNotification.created.push(this)
  }
}

/** 装配全局通知构造面：权限由用例给定，构造记录清零后重新挂到全局。 */
function stubNotifications(permission: NotificationPermission = 'granted'): void {
  FakeNotification.permission = permission
  FakeNotification.created = []
  vi.stubGlobal('Notification', FakeNotification)
}

/** 触发第 index 条通知的点击回调：桥只挂回调，不解释点击事件本身。 */
function clickNotification(index = 0): void {
  FakeNotification.created[index]?.onclick?.(new Event('click'))
}

function notifyFrame(
  occurrenceId: string,
  sessionId = 's-1',
  kind: EventKind = 'completed',
  sessionTitle?: string,
  reason?: TurnEndKind,
): ReminderFrame {
  return {
    type: 'notify',
    occurrenceId,
    sessionId,
    kind,
    ...(sessionTitle === undefined ? {} : { sessionTitle }),
    ...(reason === undefined ? {} : { reason }),
  }
}

/** 装配被测桥：假连接工厂 + 会话打开桩，返回建连地址与连接实例供断言。 */
function harness(overrides: Partial<NotificationBridgeOptions> = {}) {
  const urls: string[] = []
  const sources: FakeEventSource[] = []
  const openSession = vi.fn()
  const bridge = createNotificationBridge({
    openSession,
    eventSourceFactory: (url) => {
      const source = new FakeEventSource(url)
      urls.push(url)
      sources.push(source)
      return source
    },
    ...overrides,
  })
  return { bridge, openSession, urls, sources }
}

beforeEach(() => {
  stubNotifications()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('通知桥连接', () => {
  it('用共享常量构造 role=notify 地址并只建一条连接', () => {
    const h = harness()

    h.bridge.start()
    h.bridge.start()

    expect(h.urls).toEqual([`${EVENTS_ENDPOINT_PATH}?role=notify`])
    expect(h.sources).toHaveLength(1)
    // 建连本身不弹通知：桥不拉取历史帧，只展示连接后收到的帧
    expect(FakeNotification.created).toHaveLength(0)
  })

  it('端点可由调用方覆写', () => {
    const h = harness({ endpoint: '/custom/events?role=notify' })

    h.bridge.start()

    expect(h.urls).toEqual(['/custom/events?role=notify'])
  })
})

describe('通知展示', () => {
  it('有权限时按事件种类展示通知', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-1', 's-1', 'question'))

    expect(FakeNotification.created).toHaveLength(1)
    const shown = FakeNotification.created[0]
    expect(shown.title).toBe(NOTIFICATION_TITLE)
    expect(shown.options.body).toBe(NOTIFICATION_BODIES.question)
  })

  it('权限被拒绝时静默跳过且不报错', () => {
    stubNotifications('denied')
    const h = harness()
    h.bridge.start()

    expect(() => h.sources[0].emit(notifyFrame('occ-2'))).not.toThrow()
    expect(FakeNotification.created).toHaveLength(0)
  })

  it('权限尚未授予时静默跳过', () => {
    stubNotifications('default')
    const h = harness()
    h.bridge.start()

    expect(() => h.sources[0].emit(notifyFrame('occ-3'))).not.toThrow()
    expect(FakeNotification.created).toHaveLength(0)
  })

  it('浏览器没有通知能力时静默跳过', () => {
    vi.stubGlobal('Notification', undefined)
    const h = harness()
    h.bridge.start()

    expect(() => h.sources[0].emit(notifyFrame('occ-4'))).not.toThrow()
    expect(FakeNotification.created).toHaveLength(0)
  })

  it('注入的通知构造面优先于全局构造', () => {
    const factory = vi.fn(
      (title: string, options: NotificationOptions): NotificationLike =>
        ({
          onclick: null,
          title,
          options,
        }) as unknown as NotificationLike,
    )
    const h = harness({ notificationFactory: factory })
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-5', 's-1', 'approval'))

    expect(factory).toHaveBeenCalledTimes(1)
    expect(factory.mock.calls[0]?.[0]).toBe(NOTIFICATION_TITLE)
    expect(factory.mock.calls[0]?.[1].body).toBe(NOTIFICATION_BODIES.approval)
  })

  it('通知构造失败静默，不影响后续帧', () => {
    const factory = vi
      .fn<(title: string, options: NotificationOptions) => NotificationLike>()
      .mockImplementationOnce(() => {
        throw new Error('notification unavailable')
      })
      .mockImplementation((title, options) => ({ onclick: null, title, options }) as unknown as NotificationLike)
    const h = harness({ notificationFactory: factory })
    h.bridge.start()
    const source = h.sources[0]

    expect(() => source.emit(notifyFrame('occ-6'))).not.toThrow()
    expect(() => source.emit(notifyFrame('occ-7'))).not.toThrow()
    expect(factory).toHaveBeenCalledTimes(2)
  })

  it('非通知帧与畸形数据被忽略', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit('{"type":"play","occurrenceId":"occ-8","kind":"completed","volume":80}')
    source.emit('not-json')
    source.emit('{}')
    source.emit('{"type":"notify","occurrenceId":"occ-9","sessionId":"s-1","kind":"unknown"}')
    source.emit('{"type":"notify","occurrenceId":"occ-10","sessionId":"","kind":"completed"}')

    expect(FakeNotification.created).toHaveLength(0)
  })
})

describe('通知标题与正文', () => {
  it.each(['completed', 'question', 'approval'] as const)('带标题的 %s 帧使用固定标题与共享带标题正文', (kind) => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame(`occ-title-${kind}`, 's-1', kind, '修复登录流程'))

    expect(FakeNotification.created).toHaveLength(1)
    const shown = FakeNotification.created[0]
    expect(shown.title).toBe(NOTIFICATION_TITLE)
    expect(shown.options.body).toBe(notificationBody(kind, '修复登录流程'))
    expect(shown.options.body).not.toBe(NOTIFICATION_BODIES[kind])
  })

  it.each(['completed', 'question', 'approval'] as const)('无标题的旧 %s 帧回落共享固定文案', (kind) => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame(`occ-old-${kind}`, 's-1', kind))

    expect(FakeNotification.created).toHaveLength(1)
    const shown = FakeNotification.created[0]
    expect(shown.title).toBe(NOTIFICATION_TITLE)
    expect(shown.options.body).toBe(NOTIFICATION_BODIES[kind])
    expect(shown.options.body).toBe(notificationBody(kind))
  })

  it('空标题帧仍展示通知并回落固定文案', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-empty-title', 's-1', 'question', ''))

    expect(FakeNotification.created).toHaveLength(1)
    const shown = FakeNotification.created[0]
    expect(shown.title).toBe(NOTIFICATION_TITLE)
    expect(shown.options.body).toBe(NOTIFICATION_BODIES.question)
    expect(shown.options.body).toBe(notificationBody('question', ''))
  })
})

describe('通知点击', () => {
  it('点击通知调用注入的会话打开能力', () => {
    const h = harness()
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-11', 's-42'))

    clickNotification()

    expect(h.openSession).toHaveBeenCalledTimes(1)
    expect(h.openSession).toHaveBeenCalledWith('s-42')
  })

  it('会话打开返回 false 时忽略且不报错', () => {
    const h = harness({ openSession: vi.fn(() => false) })
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-12', 's-missing'))

    expect(() => clickNotification()).not.toThrow()
  })

  it('会话打开抛出同步错误时忽略且不报错', () => {
    const h = harness({
      openSession: vi.fn(() => {
        throw new Error('session gone')
      }),
    })
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-13'))

    expect(() => clickNotification()).not.toThrow()
  })

  it('会话打开返回拒绝的 Promise 时不产生未处理拒绝', async () => {
    const openSession = vi.fn(() => Promise.reject(new Error('session gone')))
    const h = harness({ openSession })
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-14', 's-missing'))

    expect(() => clickNotification()).not.toThrow()
    expect(openSession).toHaveBeenCalledWith('s-missing')
    // 让拒绝处理跑完：实现若未挂拒绝处理，未处理拒绝会由用例环境的 unhandledRejection 报出
    await Promise.resolve()
    await Promise.resolve()
  })

  it('没有注入会话打开能力时点击不报错', () => {
    const h = harness({ openSession: undefined })
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-15'))

    expect(() => clickNotification()).not.toThrow()
  })
})

describe('通知去重', () => {
  it('同一 occurrence 的重复帧只展示一次', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(notifyFrame('occ-16'))
    source.emit(notifyFrame('occ-16'))
    source.emit(notifyFrame('occ-16', 's-2', 'question'))

    expect(FakeNotification.created).toHaveLength(1)
  })

  it('不同 occurrence 各自展示', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(notifyFrame('occ-17'))
    source.emit(notifyFrame('occ-18'))

    expect(FakeNotification.created).toHaveLength(2)
  })
})

describe('通知桥卸载', () => {
  it('关闭连接并可重复调用不重复关闭', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    h.bridge.dispose()
    h.bridge.dispose()

    expect(source.closed).toBe(1)
  })

  it('清空去重记录，重连后同一 occurrence 可再次展示', () => {
    const h = harness()
    h.bridge.start()
    h.sources[0].emit(notifyFrame('occ-19'))
    h.bridge.dispose()

    h.bridge.start()
    h.sources[1].emit(notifyFrame('occ-19'))

    expect(FakeNotification.created).toHaveLength(2)
    expect(h.urls).toHaveLength(2)
  })
})

describe('通知正文按原因', () => {
  it('成功原因沿用既有完成文案', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-r1', 's-1', 'completed', undefined, 'completed'))

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0].title).toBe(NOTIFICATION_TITLE)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
  })

  it('出错原因显示会话出错', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-r2', 's-1', 'completed', undefined, 'error'))

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.error)
  })

  it('阻塞原因显示会话被阻塞', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(notifyFrame('occ-r3', 's-1', 'completed', undefined, 'blocked'))

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.blocked)
  })

  it('旧宿主帧缺少原因字段时仍按完成文案展示', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit('{"type":"notify","occurrenceId":"occ-r4","sessionId":"s-1","kind":"completed"}')

    expect(FakeNotification.created).toHaveLength(1)
    expect(FakeNotification.created[0].title).toBe(NOTIFICATION_TITLE)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
  })

  it('非法原因忽略该字段但不丢帧', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit('{"type":"notify","occurrenceId":"occ-r5","sessionId":"s-1","kind":"completed","reason":"max-tokens"}')
    source.emit('{"type":"notify","occurrenceId":"occ-r6","sessionId":"s-1","kind":"completed","reason":42}')

    expect(FakeNotification.created).toHaveLength(2)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
    expect(FakeNotification.created[1].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
  })

  it('中止与未知原因回退完成文案', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(notifyFrame('occ-r7', 's-1', 'completed', undefined, 'aborted'))
    source.emit(notifyFrame('occ-r8', 's-1', 'completed', undefined, 'unknown'))

    expect(FakeNotification.created).toHaveLength(2)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
    expect(FakeNotification.created[1].options.body).toBe(NOTIFICATION_OUTCOME_BODIES.completed)
  })

  it('提问与授权不因原因改变正文', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(notifyFrame('occ-r9', 's-1', 'question', undefined, 'error'))
    source.emit(notifyFrame('occ-r10', 's-1', 'approval', undefined, 'blocked'))

    expect(FakeNotification.created).toHaveLength(2)
    expect(FakeNotification.created[0].options.body).toBe(NOTIFICATION_BODIES.question)
    expect(FakeNotification.created[1].options.body).toBe(NOTIFICATION_BODIES.approval)
  })
  it('带标题的完成通知同时按原因区分正文，提问与授权不受原因影响', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(notifyFrame('occ-tr1', 's-1', 'completed', '修复登录流程', 'error'))
    source.emit(notifyFrame('occ-tr2', 's-1', 'completed', '修复登录流程', 'blocked'))
    source.emit(notifyFrame('occ-tr3', 's-1', 'completed', '修复登录流程', 'aborted'))
    source.emit(notifyFrame('occ-tr4', 's-1', 'question', '修复登录流程', 'error'))

    expect(FakeNotification.created.map((created) => created.options.body)).toEqual([
      '会话「修复登录流程」出错',
      '会话「修复登录流程」被阻塞',
      '会话「修复登录流程」已完成',
      '会话「修复登录流程」正在等待你的回答',
    ])
  })
})
