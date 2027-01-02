/**
 * 客户端通知桥（browser 半区）：连上宿主通知事件流，收到通知帧就弹浏览器/Electron 通知。
 *
 * 通知标题位固定为共享应用名，正文由共享 `notificationBody` 按事件类型、可选归一原因与会话标题生成；
 * 标题、原因缺失或非法时回落对应固定文案。桥不读取也不推导会话标题。能力与权限只读不请求；不支持、被拒绝或构造失败一律静默返回。点击走注入的会话打开能力，
 * 返回 false、Promise 拒绝或会话不存在都忽略。通知帧按 occurrence 在本次连接内去重，卸载时
 * 关连接并清空去重。不读会话树、不判开关，也不 import host 文件。
 *
 * @module dsh-session-notification/client/behaviors/notification-bridge
 */
import {
  NOTIFICATION_TITLE,
  notificationBody,
  reminderEventsEndpoint,
  SINK_ROLES,
  TURN_END_KINDS,
  type SinkRole,
  type TurnEndKind,
} from '../../shared/reminder-types.ts'
import { eventKinds, type EventKind } from '../../shared/sound.ts'

/** 本桥订阅的连接角色：通知帧只投给 role=notify 的连接，取值来自共享角色常量。 */
const NOTIFICATION_ROLE: SinkRole = SINK_ROLES[1]

/** 事件流连接的最小面：只用到通知帧监听与关闭，测试可注入同接口假实现。 */
export interface EventSourceLike {
  addEventListener(type: 'notify', listener: (event: Event) => void): void
  close(): void
}

/** 浏览器通知的最小面：桥只设置点击回调，关闭能力可选（浏览器原生通知自带）。 */
export interface NotificationLike {
  /** 点击回调；浏览器原生通知会把点击事件传进来，桥不使用事件参数。 */
  onclick: ((event: Event) => void) | null
  close?(): void
}

/** 通知桥依赖面：地址、会话打开能力、通知构造面与连接工厂都可注入。 */
export interface NotificationBridgeOptions {
  /** 事件流地址；缺省由共享端点常量与角色常量构造。 */
  readonly endpoint?: string
  /** 会话打开能力；返回值或被拒绝只表示跳转结果，桥一律忽略失败。 */
  readonly openSession?: (sessionId: string) => void | boolean | Promise<unknown>
  /** 通知构造面；缺省用全局 `Notification`。 */
  readonly notificationFactory?: (title: string, options: NotificationOptions) => NotificationLike
  /** 连接工厂；缺省用全局 `EventSource`。 */
  readonly eventSourceFactory?: (url: string) => EventSourceLike
}

/** 通知桥：启动与卸载均幂等。 */
export interface NotificationBridge {
  start(): void
  dispose(): void
}

/** 通知帧的字段视图：帧来自网络，读之前先逐字段收窄。 */
interface NotifyFrame {
  readonly occurrenceId: string
  readonly sessionId: string
  readonly kind: EventKind
  readonly reason?: TurnEndKind
  readonly sessionTitle?: string
}

/** 全局通知构造面：能力探测与权限读取都只经这一处。 */
interface NotificationConstructor {
  readonly permission: NotificationPermission
  new (title: string, options: NotificationOptions): NotificationLike
}

/** 事件类型白名单：取值面与素材键同源。 */
function isEventKind(value: unknown): value is EventKind {
  return typeof value === 'string' && (eventKinds as readonly string[]).includes(value)
}

/** 归一原因白名单：不在此列的取值只当作没有原因，不影响整帧的必需字段校验。 */
function isTurnEndKind(value: unknown): value is TurnEndKind {
  return typeof value === 'string' && (TURN_END_KINDS as readonly string[]).includes(value)
}

/** 解析通知帧：必需字段类型不符或为空一律 null；可选原因不是白名单成员时忽略该字段。 */
function parseNotifyFrame(raw: unknown): NotifyFrame | null {
  if (typeof raw !== 'string') return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const frame = value as Record<string, unknown>
  if (frame.type !== 'notify') return null
  const { occurrenceId, sessionId, kind } = frame
  if (typeof occurrenceId !== 'string' || occurrenceId === '') return null
  if (typeof sessionId !== 'string' || sessionId === '') return null
  if (!isEventKind(kind)) return null
  const { reason } = frame
  const sessionTitle = typeof frame.sessionTitle === 'string' ? frame.sessionTitle : undefined
  return {
    occurrenceId,
    sessionId,
    kind,
    ...(isTurnEndKind(reason) ? { reason } : {}),
    ...(sessionTitle === undefined ? {} : { sessionTitle }),
  }
}

/** 取全局通知构造面：缺失或不是构造器即视为不支持，返回 null 由调用方静默跳过。 */
function resolveNotificationConstructor(): NotificationConstructor | null {
  if (typeof globalThis.Notification !== 'function') return null
  return globalThis.Notification as NotificationConstructor
}

/** 缺省通知构造：浏览器/Electron 原生 `Notification`。 */
function defaultNotificationFactory(title: string, options: NotificationOptions): NotificationLike {
  return new Notification(title, options)
}

/** 缺省连接：浏览器原生 EventSource（断线由其自身重试）。 */
function defaultEventSourceFactory(url: string): EventSourceLike {
  return new EventSource(url)
}

/** 会话打开结果里的异步失败一律吞掉：thenable 只挂空拒绝处理，避免未处理拒绝。 */
function ignoreAsyncFailure(result: unknown): void {
  if (typeof result !== 'object' || result === null) return
  if (typeof (result as { then?: unknown }).then !== 'function') return
  void Promise.resolve(result).catch(() => {
    /* 打开失败静默：会话可能已不存在 */
  })
}

/** 创建通知桥：一条角色连接、一个去重集合，生命周期由调用方的 effect 释放。 */
export function createNotificationBridge(options: NotificationBridgeOptions = {}): NotificationBridge {
  const endpoint = options.endpoint ?? reminderEventsEndpoint(NOTIFICATION_ROLE)
  const openSession = options.openSession
  const createNotification = options.notificationFactory ?? defaultNotificationFactory
  const createSource = options.eventSourceFactory ?? defaultEventSourceFactory
  const shown = new Set<string>()
  let source: EventSourceLike | null = null

  const openQuietly = (sessionId: string): void => {
    if (openSession === undefined) return
    try {
      ignoreAsyncFailure(openSession(sessionId))
    } catch {
      /* 同步失败静默：会话不存在或导航不可用时忽略点击 */
    }
  }

  const show = (frame: NotifyFrame): void => {
    const ctor = resolveNotificationConstructor()
    if (ctor === null || ctor.permission !== 'granted') return
    let notification: NotificationLike
    try {
      notification = createNotification(NOTIFICATION_TITLE, {
        body: notificationBody(frame.kind, frame.sessionTitle, frame.reason),
      })
    } catch {
      return // 构造失败静默：不支持或被拒绝的能力面不外抛
    }
    try {
      notification.onclick = () => openQuietly(frame.sessionId)
    } catch {
      /* 点击回调绑定失败静默：通知已展示，点击不生效但不报错 */
    }
  }

  const handle = (event: Event): void => {
    const frame = parseNotifyFrame((event as { readonly data?: unknown }).data)
    if (frame === null || shown.has(frame.occurrenceId)) return
    shown.add(frame.occurrenceId)
    show(frame)
  }

  return {
    start(): void {
      if (source !== null) return
      try {
        const next = createSource(endpoint)
        next.addEventListener('notify', handle)
        source = next
      } catch {
        source = null // 建连失败静默，下次 start 再试
      }
    },
    dispose(): void {
      const current = source
      source = null
      shown.clear()
      if (current === null) return
      try {
        current.close()
      } catch {
        /* 关闭失败静默 */
      }
    },
  }
}
