/**
 * 事件流（SSE）写出口：写事件流响应头，把提醒帧写成 `event:` + `data:` 两行，并按间隔发心跳。
 *
 * 长连接不能走一次性写出口（`writeJson` / `writeBytes` 写完即结束响应），故本模块持有
 * `writeHead` + `write` 的最小面；路由只负责判定与登记。
 *
 * @module dsh-session-notification/host/behaviors/event-stream
 */
import type { ServerResponse } from 'node:http'
import type { ReminderFrame } from '../../shared/reminder-types.ts'

/** 心跳间隔：空闲连接按期收到 `ping`，避免代理或浏览器提前回收。 */
export const EVENT_STREAM_HEARTBEAT_MS = 15_000

/** 事件流响应头（GET 与 HEAD 共用）。 */
export const EVENT_STREAM_HEADERS = {
  'content-type': 'text/event-stream; charset=utf-8',
  'cache-control': 'no-cache, no-transform',
  connection: 'keep-alive',
  'x-accel-buffering': 'no',
} as const

/** 一条已打开的流：写帧与关闭。 */
export interface EventStream {
  /** 写一帧；连接已关闭或写入抛错返回 false（调用方据此移除该连接）。 */
  write(frame: ReminderFrame): boolean
  /** 关闭连接（幂等）：停心跳并结束响应。 */
  close(): void
}

/** 打开事件流：先写 200 与事件流头，随后按心跳间隔发 `ping`，连接关闭时自动停表。 */
export function openEventStream(out: ServerResponse, opts: { heartbeatMs?: number } = {}): EventStream {
  out.writeHead(200, EVENT_STREAM_HEADERS)
  out.flushHeaders()
  let closed = false
  let heartbeat: NodeJS.Timeout | undefined
  const stop = (): void => {
    if (closed) return
    closed = true
    if (heartbeat !== undefined) clearInterval(heartbeat)
  }
  out.on('close', stop)
  out.on('error', stop)
  heartbeat = setInterval(() => {
    if (closed) return
    try {
      out.write('event: ping\ndata: {}\n\n')
    } catch {
      stop()
    }
  }, opts.heartbeatMs ?? EVENT_STREAM_HEARTBEAT_MS)
  heartbeat.unref?.()

  return {
    write(frame: ReminderFrame): boolean {
      if (closed) return false
      try {
        out.write(`event: ${frame.type}\ndata: ${JSON.stringify(frame)}\n\n`)
        return true
      } catch {
        stop()
        return false
      }
    },
    close(): void {
      if (closed) return
      stop()
      out.end()
    },
  }
}
