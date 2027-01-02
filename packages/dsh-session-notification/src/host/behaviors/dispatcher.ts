/**
 * 宿主播放集线器与提醒分派器：集线器按角色（play / notify）登记客户端长连接并定向单播，分派器把一条提醒决定分别送进播放与系统通知两路。
 *
 * 同角色写入失败即移除该连接并转向下一条；无对应角色连接返回未投递——不缓存、不重放。
 * 两路通道互不等待，任一抛错只吞掉本路；同一 occurrence 只分派一次，记录有界且随释放清空。
 *
 * @module dsh-session-notification/host/behaviors/dispatcher
 */
import { CONFIG_DEFAULTS } from '../../shared/config.ts'
import type { ReminderDecision, ReminderFrame, ReminderSink, SinkRole } from '../../shared/reminder-types.ts'
import type { SystemNotifier } from './system-notifier.ts'

/** 已登记连接：共享契约只有 `role` / `send`，`close` 供集线器释放时收尾长连接。 */
export interface PlaybackSink extends ReminderSink {
  /** 收尾连接（可选）：集线器释放或判定该连接不可写时调用。 */
  close?(): void
}

/** 单播集线器：按角色维护登记顺序，投递只取该角色下第一条能写入的连接。 */
export interface PlaybackHub {
  /** 登记一条连接，返回注销函数（幂等）。 */
  register(sink: PlaybackSink): () => void
  /** 按帧类型投递一帧；该角色无可用连接返回 false。 */
  send(frame: ReminderFrame): boolean
  /** 该角色当前是否有已登记连接。 */
  hasSink(role: SinkRole): boolean
  /** 释放全部登记连接并停止投递。 */
  dispose(): void
}

function closeQuietly(sink: PlaybackSink): void {
  try {
    sink.close?.()
  } catch {
    // 单条连接收尾失败不影响其余连接的清理
  }
}

/** 创建集线器：宿主机内存态，无持久化、无重放。 */
export function createPlaybackHub(): PlaybackHub {
  const sinks = new Map<SinkRole, PlaybackSink[]>()

  const remove = (sink: PlaybackSink): void => {
    const list = sinks.get(sink.role)
    if (list === undefined) return
    const index = list.indexOf(sink)
    if (index >= 0) list.splice(index, 1)
  }

  return {
    register(sink: PlaybackSink): () => void {
      const list = sinks.get(sink.role)
      if (list === undefined) sinks.set(sink.role, [sink])
      else list.push(sink)
      let registered = true
      return () => {
        if (!registered) return
        registered = false
        remove(sink)
      }
    },
    send(frame: ReminderFrame): boolean {
      const list = sinks.get(frame.type)
      if (list === undefined) return false
      while (list.length > 0) {
        const sink = list[0]
        if (sink.send(frame)) return true
        list.shift()
        closeQuietly(sink)
      }
      return false
    },
    hasSink(role: SinkRole): boolean {
      return (sinks.get(role)?.length ?? 0) > 0
    },
    dispose(): void {
      const all = [...sinks.values()].flat()
      sinks.clear()
      for (const sink of all) closeQuietly(sink)
    },
  }
}

/** 已分派 occurrence 的记录上限：越界按登记顺序淘汰最早一条，记录不随运行时长增长。 */
export const DISPATCHED_OCCURRENCE_LIMIT = 256

/** 分派器装配参数：播放集线器、系统通知通道与现取音量。 */
export interface ReminderDispatcherOptions {
  /** 播放集线器：播放帧经它投给一条 role=play 连接。 */
  readonly hub: PlaybackHub
  /** 系统通知通道：通知帧经它投给客户端或宿主原生通道。 */
  readonly notifier: SystemNotifier
  /** 现取音量（0–100 配置刻度）：每次分派读取，配置热更新即时生效。 */
  readonly readVolume: () => number
}

/** 提醒分派器：一次决定拆成播放帧与通知帧，两路各自独立投递。 */
export interface ReminderDispatcher {
  /** 分派一条决定：同一 occurrence 重复投递只生效一次。 */
  dispatch(decision: ReminderDecision): void
  /** 清空分派记录并停止后续分派（幂等）；集线器与通知通道由组合根释放。 */
  dispose(): void
}

/** 创建分派器：只持有进程内去重记录，不持久化；两路通道各带独立异常边界。 */
export function createReminderDispatcher(options: ReminderDispatcherOptions): ReminderDispatcher {
  const dispatched = new Set<string>()
  let disposed = false

  /** 记录本次 occurrence：超出上限时淘汰最早一条，去重范围有界。 */
  const remember = (occurrenceId: string): void => {
    dispatched.add(occurrenceId)
    while (dispatched.size > DISPATCHED_OCCURRENCE_LIMIT) {
      const oldest = dispatched.values().next().value
      if (oldest === undefined) return
      dispatched.delete(oldest)
    }
  }

  /** 现取音量：读取器抛错时按默认音量投递，配置面异常不阻断分派。 */
  const volumeNow = (): number => {
    try {
      return options.readVolume()
    } catch {
      return CONFIG_DEFAULTS.volume
    }
  }

  return {
    dispatch(decision: ReminderDecision): void {
      if (disposed) return
      if (dispatched.has(decision.occurrenceId)) return
      remember(decision.occurrenceId)
      if (decision.sound) {
        try {
          options.hub.send({
            type: 'play',
            occurrenceId: decision.occurrenceId,
            kind: decision.kind,
            volume: volumeNow(),
          })
        } catch {
          // 播放通道异常不影响系统通知通道
        }
      }
      if (decision.system) {
        try {
          options.notifier.notify({
            type: 'notify',
            occurrenceId: decision.occurrenceId,
            sessionId: decision.sessionId,
            kind: decision.kind,
            // 仅完成类决定带原因；提问/授权等无原因决定保持旧帧形状
            ...(decision.reason === undefined ? {} : { reason: decision.reason }),
          })
        } catch {
          // 通知通道异常不影响播放通道
        }
      }
    },
    dispose(): void {
      if (disposed) return
      disposed = true
      dispatched.clear()
    },
  }
}
