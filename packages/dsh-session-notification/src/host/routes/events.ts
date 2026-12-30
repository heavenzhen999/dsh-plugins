/**
 * 路由面动作文件：`GET|HEAD /dsh-session-notification/events?role=play|notify`——按角色登记事件流连接，集线器据此单播。
 *
 * 集线器由组合根注入（与本包分派器、系统通知通道共用同一实例），本文件不自建：缺注入属装配错误，由类型面拦下。
 * 判定顺序：信任围栏（403）→ 方法（405 + Allow）→ role 白名单（400）→ 建流并登记。
 *
 * @module dsh-session-notification/host/routes/events
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  createRouteErrorWriter,
  guardRoute,
  writeEmpty,
  type RouteGuardOptions,
} from '@heavenzhen999/dsh-plugin-shared'
import { EVENTS_ENDPOINT_PATH } from '../../shared/protocol.ts'
import { SINK_ROLES, type ReminderFrame, type SinkRole } from '../../shared/reminder-types.ts'
import type { PlaybackHub, PlaybackSink } from '../behaviors/dispatcher.ts'
import { EVENT_STREAM_HEADERS, openEventStream } from '../behaviors/event-stream.ts'

export { EVENTS_ENDPOINT_PATH }

/** 事件流端点错误码：闭集。 */
type EventsErrorCode = 'untrusted' | 'role'

/** 错误码 → 状态码满键表（403 不可信来源 / 400 非法角色）。 */
const EVENTS_ERROR_STATUS: Readonly<Record<EventsErrorCode, number>> = { untrusted: 403, role: 400 }

/** 只读事件流：方法白名单。 */
const METHODS = ['GET', 'HEAD'] as const

const writeEventsError = createRouteErrorWriter(EVENTS_ERROR_STATUS)

/** 前置守卫：围栏 → 方法；405 走裸响应 + Allow（与本包语音端点同一形态）。 */
const EVENTS_GUARD: RouteGuardOptions<EventsErrorCode> = {
  loopbackDenied: 'untrusted',
  methods: METHODS,
  methodDenied: (res) => writeEmpty(res, 405, { Allow: 'GET, HEAD' }),
}

/** 角色白名单的成员判定：取值面来自共享常量。 */
function isSinkRole(value: string | null): value is SinkRole {
  return value !== null && (SINK_ROLES as readonly string[]).includes(value)
}

/** 从请求 URL 读 role：缺失或非法值一律 null。 */
function parseRole(url: string | undefined): SinkRole | null {
  try {
    const value = new URL(url ?? '/', 'http://localhost').searchParams.get('role')
    return isSinkRole(value) ? value : null
  } catch {
    return null
  }
}

/** 路由结构视图（本文件即唯一真源）：handler 形参用 Node 实型。 */
export interface EventsWebRoute {
  kind: 'exact'
  path: string
  handler: (req: IncomingMessage, res: ServerResponse) => void
}

/** 事件流端点依赖面：集线器必填——组合根注入与本包分派器共用的同一个实例。 */
export interface EventsEndpointOptions {
  readonly hub: PlaybackHub
}

/** 创建事件流请求处理器（纯函数）：围栏与方法 → role 白名单 → 建流登记；客户端断开时按角色注销。 */
export function createEventsHandler(opts: EventsEndpointOptions): (req: IncomingMessage, res: ServerResponse) => void {
  const { hub } = opts

  return (req, res) => {
    if (!guardRoute(req, res, writeEventsError, EVENTS_GUARD)) return

    const role = parseRole(req.url)
    if (role === null) {
      writeEventsError(res, 'role')
      return
    }

    if (req.method === 'HEAD') {
      writeEmpty(res, 200, EVENT_STREAM_HEADERS)
      return
    }

    const stream = openEventStream(res)
    const sink: PlaybackSink = {
      role,
      send: (frame: ReminderFrame) => stream.write(frame),
      close: () => stream.close(),
    }
    const unregister = hub.register(sink)
    const detach = (): void => {
      unregister()
      stream.close()
    }
    res.on('close', detach)
    res.on('error', detach)
  }
}

/** 单条路由装配：`GET|HEAD /dsh-session-notification/events` → 按角色登记的事件流（本动作唯一路由定义）。 */
export function makeEventsRoute(opts: EventsEndpointOptions): EventsWebRoute {
  return { kind: 'exact', path: EVENTS_ENDPOINT_PATH, handler: createEventsHandler(opts) }
}
