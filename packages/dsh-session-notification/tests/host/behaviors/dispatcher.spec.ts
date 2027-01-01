/**
 * 播放集线器与提醒分派器：集线器按角色登记连接并定向单播；分派器把一次决定分别送进播放与系统通知两路，同 occurrence 只分派一次且两路互不影响。
 *
 * @module dsh-session-notification/tests/host/behaviors/dispatcher
 */
import { describe, expect, it } from 'vitest'
import {
  createPlaybackHub,
  createReminderDispatcher,
  DISPATCHED_OCCURRENCE_LIMIT,
} from '../../../src/host/behaviors/dispatcher.ts'
import {
  createSystemNotifier,
  type NativeNotifierPort,
  type NotifyFrame,
  type SystemNotifier,
} from '../../../src/host/behaviors/system-notifier.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import type { ReminderDecision, ReminderFrame, SinkRole } from '../../../src/shared/reminder-types.ts'
import type { EventKind } from '../../../src/shared/sound.ts'

/** 记录型连接：`send` 记录收到的帧，`failWrite` 模拟客户端写入失败（长连接已断开）。 */
interface RecordingSink {
  readonly role: SinkRole
  readonly frames: ReminderFrame[]
  failWrite: boolean
  readonly closes: number
  send(frame: ReminderFrame): boolean
  close(): void
}

function makeSink(role: SinkRole, opts: { failWrite?: boolean } = {}): RecordingSink {
  const frames: ReminderFrame[] = []
  let failWrite = opts.failWrite ?? false
  let closes = 0
  return {
    role,
    frames,
    get failWrite() {
      return failWrite
    },
    set failWrite(value: boolean) {
      failWrite = value
    },
    get closes() {
      return closes
    },
    send(frame: ReminderFrame): boolean {
      if (failWrite) return false
      frames.push(frame)
      return true
    },
    close(): void {
      closes += 1
    },
  }
}

const PLAY_FRAME: ReminderFrame = { type: 'play', occurrenceId: 'occ-play', kind: 'completed', volume: 0.8 }
const NOTIFY_FRAME: ReminderFrame = {
  type: 'notify',
  occurrenceId: 'occ-notify',
  sessionId: 'session-1',
  kind: 'question',
}

describe('播放集线器：按角色定向单播', () => {
  it('同角色两条连接只收到一份帧，后登记的连接保持静默', () => {
    const hub = createPlaybackHub()
    const first = makeSink('play')
    const second = makeSink('play')
    hub.register(first)
    hub.register(second)

    expect(hub.send(PLAY_FRAME)).toBe(true)

    expect(first.frames).toEqual([PLAY_FRAME])
    expect(second.frames).toEqual([])
  })

  it('通知帧不投给只登记了播放连接的集线器，并返回未投递', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)

    expect(hub.send(NOTIFY_FRAME)).toBe(false)

    expect(play.frames).toEqual([])
  })

  it('播放帧不投给只登记了通知连接的集线器，并返回未投递', () => {
    const hub = createPlaybackHub()
    const notify = makeSink('notify')
    hub.register(notify)

    expect(hub.send(PLAY_FRAME)).toBe(false)

    expect(notify.frames).toEqual([])
  })

  it('写入失败的连接被移除，同一帧改投同角色下一条连接', () => {
    const hub = createPlaybackHub()
    const broken = makeSink('play', { failWrite: true })
    const healthy = makeSink('play')
    hub.register(broken)
    hub.register(healthy)

    expect(hub.send(PLAY_FRAME)).toBe(true)

    expect(broken.frames).toEqual([])
    expect(healthy.frames).toEqual([PLAY_FRAME])
    expect(broken.closes).toBe(1)

    hub.send(PLAY_FRAME)
    expect(healthy.frames).toEqual([PLAY_FRAME, PLAY_FRAME])
  })

  it('同角色连接全部写入失败时返回未投递并清空该角色', () => {
    const hub = createPlaybackHub()
    const only = makeSink('notify', { failWrite: true })
    hub.register(only)

    expect(hub.send(NOTIFY_FRAME)).toBe(false)

    expect(hub.hasSink('notify')).toBe(false)
    expect(only.frames).toEqual([])
  })

  it('注销函数移除连接后该连接不再收到帧', () => {
    const hub = createPlaybackHub()
    const first = makeSink('play')
    const second = makeSink('play')
    hub.register(first)
    const unregister = hub.register(second)

    unregister()
    expect(hub.send(PLAY_FRAME)).toBe(true)

    expect(second.frames).toEqual([])
    expect(first.frames).toEqual([PLAY_FRAME])
  })

  it('无对应角色连接时不缓存，随后登记的连接不补收旧帧', () => {
    const hub = createPlaybackHub()

    expect(hub.send(PLAY_FRAME)).toBe(false)

    const late = makeSink('play')
    hub.register(late)
    expect(late.frames).toEqual([])
    expect(hub.hasSink('play')).toBe(true)
  })

  it('释放集线器时关闭已登记连接并停止投递', () => {
    const hub = createPlaybackHub()
    const sink = makeSink('play')
    hub.register(sink)

    hub.dispose()

    expect(sink.closes).toBe(1)
    expect(hub.hasSink('play')).toBe(false)
    expect(hub.send(PLAY_FRAME)).toBe(false)
  })
})

/** 一次完整提醒决定：两路通道都开启，分派用例按需改写字段。 */
const DECISION: ReminderDecision = {
  occurrenceId: 'occ-1',
  kind: 'completed',
  sessionId: 'session-1',
  sound: true,
  system: true,
}

/** 记录型原生通知端口：`calls` 记录投递内容，`available` 控制能力探测。 */
interface RecordingNative {
  readonly calls: Array<{ sessionId: string; kind: EventKind }>
  readonly port: NativeNotifierPort
}

function makeNative(available = true): RecordingNative {
  const calls: Array<{ sessionId: string; kind: EventKind }> = []
  return {
    calls,
    port: {
      isAvailable: () => available,
      notify(input) {
        calls.push(input)
        return true
      },
    },
  }
}

/** 记录型系统通知通道：`failNotify` 模拟通道自身抛错。 */
interface RecordingNotifier extends SystemNotifier {
  readonly frames: NotifyFrame[]
  failNotify: boolean
}

function makeNotifier(opts: { failNotify?: boolean } = {}): RecordingNotifier {
  const frames: NotifyFrame[] = []
  let failNotify = opts.failNotify ?? false
  return {
    frames,
    get failNotify() {
      return failNotify
    },
    set failNotify(value: boolean) {
      failNotify = value
    },
    notify(frame: NotifyFrame): void {
      if (failNotify) throw new Error('notifier down')
      frames.push(frame)
    },
    dispose(): void {},
  }
}

describe('提醒分派器：播放与系统通知两通道', () => {
  it('两路各收到一帧：播放帧带 occurrenceId/kind/volume，通知帧带 occurrenceId/sessionId/kind', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    const notify = makeSink('notify')
    hub.register(play)
    hub.register(notify)
    const native = makeNative()
    const dispatcher = createReminderDispatcher({
      hub,
      notifier: createSystemNotifier({ hub, native: native.port }),
      readVolume: () => 55,
    })

    dispatcher.dispatch(DECISION)

    expect(play.frames).toEqual([{ type: 'play', occurrenceId: 'occ-1', kind: 'completed', volume: 55 }])
    expect(notify.frames).toEqual([
      { type: 'notify', occurrenceId: 'occ-1', sessionId: 'session-1', kind: 'completed' },
    ])
    expect(native.calls).toEqual([])
  })

  it('带原因的完成决定：通知帧携带原因，播放帧不带原因字段', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    const notify = makeSink('notify')
    hub.register(play)
    hub.register(notify)
    const dispatcher = createReminderDispatcher({
      hub,
      notifier: createSystemNotifier({ hub, native: makeNative().port }),
      readVolume: () => 55,
    })

    dispatcher.dispatch({ ...DECISION, occurrenceId: 'occ-reason', reason: 'error' })

    expect(notify.frames).toEqual([
      {
        type: 'notify',
        occurrenceId: 'occ-reason',
        sessionId: 'session-1',
        kind: 'completed',
        reason: 'error',
      },
    ])
    expect(play.frames).toEqual([{ type: 'play', occurrenceId: 'occ-reason', kind: 'completed', volume: 55 }])
    expect(play.frames[0]).not.toHaveProperty('reason')
  })

  it('无原因决定：通知帧保持旧形状，不含原因键', () => {
    const hub = createPlaybackHub()
    const notify = makeSink('notify')
    hub.register(notify)
    const dispatcher = createReminderDispatcher({
      hub,
      notifier: createSystemNotifier({ hub, native: makeNative().port }),
      readVolume: () => CONFIG_DEFAULTS.volume,
    })

    dispatcher.dispatch({ ...DECISION, occurrenceId: 'occ-ask', kind: 'question' })

    expect(notify.frames).toEqual([
      { type: 'notify', occurrenceId: 'occ-ask', sessionId: 'session-1', kind: 'question' },
    ])
    expect(notify.frames[0]).not.toHaveProperty('reason')
  })

  it('播放通道抛错时系统通知照常投递，分派不抛错', () => {
    const hub = createPlaybackHub()
    hub.register({
      role: 'play',
      send(): boolean {
        throw new Error('play socket closed')
      },
    })
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    expect(() => dispatcher.dispatch(DECISION)).not.toThrow()

    expect(notifier.frames).toEqual([
      { type: 'notify', occurrenceId: 'occ-1', sessionId: 'session-1', kind: 'completed' },
    ])
  })

  it('系统通知通道抛错时播放照常投递，分派不抛错', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const dispatcher = createReminderDispatcher({
      hub,
      notifier: makeNotifier({ failNotify: true }),
      readVolume: () => 80,
    })

    expect(() => dispatcher.dispatch(DECISION)).not.toThrow()

    expect(play.frames).toEqual([{ type: 'play', occurrenceId: 'occ-1', kind: 'completed', volume: 80 }])
  })

  it('系统提醒关闭时只播放声音，不调用通知通道', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    dispatcher.dispatch({ ...DECISION, system: false })

    expect(play.frames).toHaveLength(1)
    expect(notifier.frames).toEqual([])
  })

  it('声音关闭时只发系统通知，不投播放帧', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    dispatcher.dispatch({ ...DECISION, sound: false })

    expect(play.frames).toEqual([])
    expect(notifier.frames).toEqual([
      { type: 'notify', occurrenceId: 'occ-1', sessionId: 'session-1', kind: 'completed' },
    ])
  })

  it('没有播放连接时仍尝试系统通知，声音静默跳过且不抛错', () => {
    const hub = createPlaybackHub()
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    expect(() => dispatcher.dispatch(DECISION)).not.toThrow()

    expect(hub.hasSink('play')).toBe(false)
    expect(notifier.frames).toHaveLength(1)
  })

  it('同一决定重复投递只分派一次', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    dispatcher.dispatch(DECISION)
    dispatcher.dispatch(DECISION)
    dispatcher.dispatch({ ...DECISION })

    expect(play.frames).toHaveLength(1)
    expect(notifier.frames).toHaveLength(1)
  })

  it('不同 occurrence 各自分派，互不吞掉', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    dispatcher.dispatch(DECISION)
    dispatcher.dispatch({ ...DECISION, occurrenceId: 'occ-2' })

    expect(play.frames).toHaveLength(2)
    expect(notifier.frames).toHaveLength(2)
  })

  it('释放后不再分派，重复释放幂等，已分派记录随之清空', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const notifier = makeNotifier()
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 80 })

    dispatcher.dispatch(DECISION)
    dispatcher.dispose()
    dispatcher.dispose()
    dispatcher.dispatch({ ...DECISION, occurrenceId: 'occ-2' })

    expect(play.frames).toHaveLength(1)
    expect(notifier.frames).toHaveLength(1)
  })

  it('音量读取抛错时按默认音量投递，不阻断分派', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const dispatcher = createReminderDispatcher({
      hub,
      notifier: makeNotifier(),
      readVolume: () => {
        throw new Error('config unavailable')
      },
    })

    expect(() => dispatcher.dispatch(DECISION)).not.toThrow()

    expect(play.frames).toEqual([
      { type: 'play', occurrenceId: 'occ-1', kind: 'completed', volume: CONFIG_DEFAULTS.volume },
    ])
  })

  it('分派记录有上限：越界后最早一条被淘汰，记录不随运行时长增长', () => {
    const hub = createPlaybackHub()
    const play = makeSink('play')
    hub.register(play)
    const dispatcher = createReminderDispatcher({ hub, notifier: makeNotifier(), readVolume: () => 80 })
    const soundOnly = { ...DECISION, system: false }

    for (let index = 0; index <= DISPATCHED_OCCURRENCE_LIMIT; index += 1) {
      dispatcher.dispatch({ ...soundOnly, occurrenceId: `occ-${index}` })
    }
    expect(play.frames).toHaveLength(DISPATCHED_OCCURRENCE_LIMIT + 1)

    dispatcher.dispatch({ ...soundOnly, occurrenceId: 'occ-0' })

    expect(play.frames).toHaveLength(DISPATCHED_OCCURRENCE_LIMIT + 2)
  })
})
