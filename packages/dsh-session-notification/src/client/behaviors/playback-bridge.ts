/**
 * 客户端播放桥（browser 半区）：连上宿主播放事件流，收到播放帧就调既有声音播放链。
 *
 * 播放帧按 occurrence 在本次连接内去重；播放失败静默、断线交给 EventSource 自重连、
 * 卸载时关连接并清空去重。不读会话状态、不自行判定提醒，也不 import host 文件。
 *
 * @module dsh-session-notification/client/behaviors/playback-bridge
 */
import { reminderEventsEndpoint, SINK_ROLES, type SinkRole } from '../../shared/reminder-types.ts'
import { eventKinds, type EventKind } from '../../shared/sound.ts'
import { playKindSound } from './sounds.ts'

/** 本桥订阅的连接角色：播放帧只投给 role=play 的连接，取值来自共享角色常量。 */
const PLAYBACK_ROLE: SinkRole = SINK_ROLES[0]

/** 事件流连接的最小面：只用到播放帧监听与关闭，测试可注入同接口假实现。 */
export interface EventSourceLike {
  addEventListener(type: 'play', listener: (event: Event) => void): void
  close(): void
}

/** 播放桥依赖面：地址、播放实现与连接工厂都可注入。 */
export interface PlaybackBridgeOptions {
  /** 事件流地址；缺省由共享端点常量与角色常量构造。 */
  readonly endpoint?: string
  /** 播放实现，音量单位 0–100；缺省走 `playKindSound`。 */
  readonly play?: (kind: EventKind, volume: number) => void
  /** 连接工厂；缺省用全局 `EventSource`。 */
  readonly eventSourceFactory?: (url: string) => EventSourceLike
}

/** 播放桥：启动与卸载均幂等。 */
export interface PlaybackBridge {
  start(): void
  dispose(): void
}

/** 播放帧的字段视图：帧来自网络，读之前先逐字段收窄。 */
interface PlayFrame {
  readonly occurrenceId: string
  readonly kind: EventKind
  readonly volume: number
}

/** 事件类型白名单：取值面与素材键同源。 */
function isEventKind(value: unknown): value is EventKind {
  return typeof value === 'string' && (eventKinds as readonly string[]).includes(value)
}

/** 解析播放帧：类型不符、字段缺失、音量非有限数一律 null（静默丢弃，不猜测补齐）。 */
function parsePlayFrame(raw: unknown): PlayFrame | null {
  if (typeof raw !== 'string') return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const frame = value as Record<string, unknown>
  if (frame.type !== 'play') return null
  const { occurrenceId, kind, volume } = frame
  if (typeof occurrenceId !== 'string' || occurrenceId === '') return null
  if (!isEventKind(kind)) return null
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return null
  return { occurrenceId, kind, volume }
}

/** 缺省连接：浏览器原生 EventSource（断线由其自身重试）。 */
function defaultEventSourceFactory(url: string): EventSourceLike {
  return new EventSource(url)
}

/** 缺省播放：既有声音播放链（0–100 音量入参）。 */
function defaultPlay(kind: EventKind, volume: number): void {
  playKindSound(kind, { volume })
}

/** 创建播放桥：一条角色连接、一个去重集合，生命周期由调用方的 effect 释放。 */
export function createPlaybackBridge(options: PlaybackBridgeOptions = {}): PlaybackBridge {
  const endpoint = options.endpoint ?? reminderEventsEndpoint(PLAYBACK_ROLE)
  const play = options.play ?? defaultPlay
  const createSource = options.eventSourceFactory ?? defaultEventSourceFactory
  const played = new Set<string>()
  let source: EventSourceLike | null = null

  const handle = (event: Event): void => {
    const frame = parsePlayFrame((event as { readonly data?: unknown }).data)
    if (frame === null || played.has(frame.occurrenceId)) return
    played.add(frame.occurrenceId)
    try {
      play(frame.kind, frame.volume)
    } catch {
      /* 播放失败静默：不重试、不外抛 */
    }
  }

  return {
    start(): void {
      if (source !== null) return
      try {
        const next = createSource(endpoint)
        next.addEventListener('play', handle)
        source = next
      } catch {
        source = null // 建连失败静默，下次 start 再试
      }
    },
    dispose(): void {
      const current = source
      source = null
      played.clear()
      if (current === null) return
      try {
        current.close()
      } catch {
        /* 关闭失败静默 */
      }
    },
  }
}
