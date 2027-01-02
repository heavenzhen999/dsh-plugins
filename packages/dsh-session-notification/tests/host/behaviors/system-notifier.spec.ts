/**
 * 系统通知通道：有通知连接时走客户端单播，无连接或写入失败回退宿主原生；原生不可用静默跳过，点击经导航接口打开会话。
 *
 * @module dsh-session-notification/tests/host/behaviors/system-notifier
 */
import { describe, expect, it } from 'vitest'
import { createPlaybackHub, createReminderDispatcher } from '../../../src/host/behaviors/dispatcher.ts'
import {
  createNativeNotifier,
  createSessionNavigation,
  createSystemNotifier,
  type ElectronNotificationInstance,
  type NativeNotifierPort,
  type NavigationPort,
} from '../../../src/host/behaviors/system-notifier.ts'
import { eventKinds, type EventKind } from '../../../src/shared/sound.ts'
import {
  NOTIFICATION_BODIES,
  NOTIFICATION_OUTCOME_BODIES,
  NOTIFICATION_TITLE,
  notificationBody,
  notificationBodyOf,
  type ReminderFrame,
  type TurnEndKind,
} from '../../../src/shared/reminder-types.ts'

const NOTIFY_FRAME: ReminderFrame = {
  type: 'notify',
  occurrenceId: 'occ-notify',
  sessionId: 'session-1',
  kind: 'question',
}

/** 记录型通知连接：`failWrite` 模拟长连接已断开。 */
interface RecordingSink {
  readonly role: 'notify'
  readonly frames: ReminderFrame[]
  failWrite: boolean
  send(frame: ReminderFrame): boolean
}

function makeNotifySink(opts: { failWrite?: boolean } = {}): RecordingSink {
  const frames: ReminderFrame[] = []
  return {
    role: 'notify',
    frames,
    failWrite: opts.failWrite ?? false,
    send(frame: ReminderFrame): boolean {
      if (this.failWrite) return false
      frames.push(frame)
      return true
    },
  }
}

/** 记录型原生端口：可切换能力与投递结果，记录调用与释放次数。 */
interface FakeNative extends NativeNotifierPort {
  available: boolean
  fail: boolean
  throwing: boolean
  readonly calls: Array<{
    sessionId: string
    kind: EventKind
    reason?: TurnEndKind
    sessionTitle?: string
  }>
  readonly disposed: number
}

function makeNative(opts: { available?: boolean; fail?: boolean; throwing?: boolean } = {}): FakeNative {
  const calls: Array<{
    sessionId: string
    kind: EventKind
    reason?: TurnEndKind
    sessionTitle?: string
  }> = []
  let disposed = 0
  return {
    available: opts.available ?? true,
    fail: opts.fail ?? false,
    throwing: opts.throwing ?? false,
    calls,
    get disposed() {
      return disposed
    },
    isAvailable(): boolean {
      return this.available
    },
    notify(input: { sessionId: string; kind: EventKind; reason?: TurnEndKind; sessionTitle?: string }): boolean {
      calls.push(input)
      if (this.throwing) throw new Error('native failed')
      return !this.fail
    },
    dispose(): void {
      disposed += 1
    },
  }
}

describe('系统通知：客户端通道优先', () => {
  it('存在通知连接时把通知帧投给客户端，宿主原生通道不参与', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify(NOTIFY_FRAME)

    expect(sink.frames).toEqual([NOTIFY_FRAME])
    expect(native.calls).toEqual([])
  })

  it('只有播放连接时不把通知帧投给播放连接，改由宿主原生通道承担', () => {
    const hub = createPlaybackHub()
    const playFrames: ReminderFrame[] = []
    hub.register({
      role: 'play',
      send(frame: ReminderFrame): boolean {
        playFrames.push(frame)
        return true
      },
    })
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify(NOTIFY_FRAME)

    expect(playFrames).toEqual([])
    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question' }])
  })

  it('通知连接写入失败时回退宿主原生通道且只投递一次', () => {
    const hub = createPlaybackHub()
    const broken = makeNotifySink({ failWrite: true })
    hub.register(broken)
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify(NOTIFY_FRAME)

    expect(broken.frames).toEqual([])
    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question' }])
  })

  it('客户端集线器写入抛错时回退宿主原生通道且不抛错', () => {
    const hub = {
      send(): boolean {
        throw new Error('write failed')
      },
    }
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question' }])
  })

  it('没有任何客户端连接时直接由宿主原生通道承担', () => {
    const hub = createPlaybackHub()
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify(NOTIFY_FRAME)

    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question' }])
  })

  it('通知帧携带原因时把它透传给宿主原生端口', () => {
    const hub = createPlaybackHub()
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify({
      type: 'notify',
      occurrenceId: 'occ-notify',
      sessionId: 'session-1',
      kind: 'completed',
      reason: 'error',
    })

    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'completed', reason: 'error' }])
  })

  it('通知帧没有原因时原生端口收到的原因为空', () => {
    const hub = createPlaybackHub()
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.notify(NOTIFY_FRAME)

    expect(native.calls[0]?.reason).toBeUndefined()
  })
})

describe('系统通知：会话标题解析与回落', () => {
  it('有标题时通知帧附带本次解析标题，并按会话标识只解析一次', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const native = makeNative()
    const requested: string[] = []
    const notifier = createSystemNotifier({
      hub,
      native,
      resolveSessionTitle: (sessionId) => {
        requested.push(sessionId)
        return '修复登录流程'
      },
    })

    notifier.notify(NOTIFY_FRAME)

    expect(requested).toEqual(['session-1'])
    expect(sink.frames).toEqual([{ ...NOTIFY_FRAME, sessionTitle: '修复登录流程' }])
    expect(native.calls).toEqual([])
  })

  it('上游帧自带的标题不作为输入，出站帧只用本次解析结果', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const native = makeNative()
    const requested: string[] = []
    const notifier = createSystemNotifier({
      hub,
      native,
      resolveSessionTitle: (sessionId) => {
        requested.push(sessionId)
        return '最新标题'
      },
    })

    notifier.notify({ ...NOTIFY_FRAME, sessionTitle: '上游旧标题' })

    expect(requested).toEqual(['session-1'])
    expect(sink.frames).toEqual([{ ...NOTIFY_FRAME, sessionTitle: '最新标题' }])
  })

  it('无可用标题时通知帧不带 sessionTitle，且不沿用上游帧标题', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const notifier = createSystemNotifier({ hub, native: makeNative(), resolveSessionTitle: () => undefined })

    notifier.notify({ ...NOTIFY_FRAME, sessionTitle: '上游旧标题' })

    expect(sink.frames).toEqual([NOTIFY_FRAME])
    expect(sink.frames[0]).not.toHaveProperty('sessionTitle')
  })

  it('标题解析抛错时按无标题投递且不向调用方抛出', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const native = makeNative()
    let requests = 0
    const notifier = createSystemNotifier({
      hub,
      native,
      resolveSessionTitle: () => {
        requests += 1
        throw new Error('title lookup failed')
      },
    })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(requests).toBe(1)
    expect(sink.frames).toEqual([NOTIFY_FRAME])
    expect(native.calls).toEqual([])
  })

  it('标题为空串或仅空白时按无标题投递', () => {
    for (const resolved of ['', '   ']) {
      const hub = createPlaybackHub()
      const sink = makeNotifySink()
      hub.register(sink)
      const notifier = createSystemNotifier({
        hub,
        native: makeNative(),
        resolveSessionTitle: () => resolved,
      })

      notifier.notify(NOTIFY_FRAME)

      expect(sink.frames).toEqual([NOTIFY_FRAME])
      expect(sink.frames[0]).not.toHaveProperty('sessionTitle')
    }
  })

  it('解析出的标题先规范化再送进通知帧', () => {
    const hub = createPlaybackHub()
    const sink = makeNotifySink()
    hub.register(sink)
    const notifier = createSystemNotifier({
      hub,
      native: makeNative(),
      resolveSessionTitle: () => '  修复\n\t登录  流程  ',
    })

    notifier.notify(NOTIFY_FRAME)

    expect(sink.frames).toEqual([{ ...NOTIFY_FRAME, sessionTitle: '修复 登录 流程' }])
  })

  it('客户端写入失败回退原生时把同一标题传给原生端口', () => {
    const hub = createPlaybackHub()
    const broken = makeNotifySink({ failWrite: true })
    hub.register(broken)
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native, resolveSessionTitle: () => '修复登录流程' })

    notifier.notify(NOTIFY_FRAME)

    expect(broken.frames).toEqual([])
    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question', sessionTitle: '修复登录流程' }])
  })

  it('无客户端连接且标题解析抛错时原生通道按无标题投递且不抛错', () => {
    const hub = createPlaybackHub()
    const native = makeNative()
    const notifier = createSystemNotifier({
      hub,
      native,
      resolveSessionTitle: () => {
        throw new Error('title lookup failed')
      },
    })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(native.calls).toEqual([{ sessionId: 'session-1', kind: 'question' }])
  })

  it('标题解析失败时声音播放帧与分派保持不变', () => {
    const hub = createPlaybackHub()
    const playFrames: ReminderFrame[] = []
    hub.register({
      role: 'play',
      send(frame: ReminderFrame): boolean {
        playFrames.push(frame)
        return true
      },
    })
    const notifySink = makeNotifySink()
    hub.register(notifySink)
    const native = makeNative()
    const notifier = createSystemNotifier({
      hub,
      native,
      resolveSessionTitle: () => {
        throw new Error('title lookup failed')
      },
    })
    const dispatcher = createReminderDispatcher({ hub, notifier, readVolume: () => 70 })

    dispatcher.dispatch({
      occurrenceId: 'occ-both',
      kind: 'completed',
      sessionId: 'session-1',
      sound: true,
      system: true,
    })

    expect(playFrames).toEqual([{ type: 'play', occurrenceId: 'occ-both', kind: 'completed', volume: 70 }])
    expect(notifySink.frames).toEqual([
      { type: 'notify', occurrenceId: 'occ-both', sessionId: 'session-1', kind: 'completed' },
    ])
    expect(native.calls).toEqual([])
  })
})

describe('系统通知：降级静默', () => {
  it('宿主原生通道不可用时静默跳过且不抛错', () => {
    const hub = createPlaybackHub()
    const native = makeNative({ available: false })
    const notifier = createSystemNotifier({ hub, native })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(native.calls).toEqual([])
  })

  it('宿主原生通道投递失败时静默返回', () => {
    const hub = createPlaybackHub()
    const native = makeNative({ fail: true })
    const notifier = createSystemNotifier({ hub, native })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(native.calls).toHaveLength(1)
  })

  it('宿主原生通道抛错时被吞掉，不向调用方抛出', () => {
    const hub = createPlaybackHub()
    const native = makeNative({ throwing: true })
    const notifier = createSystemNotifier({ hub, native })

    expect(() => notifier.notify(NOTIFY_FRAME)).not.toThrow()
    expect(native.calls).toHaveLength(1)
  })

  it('释放时释放原生通道，重复释放只释放一次', () => {
    const hub = createPlaybackHub()
    const native = makeNative()
    const notifier = createSystemNotifier({ hub, native })

    notifier.dispose()
    notifier.dispose()

    expect(native.disposed).toBe(1)
  })
})

describe('原生通知：平台适配与点击导航', () => {
  it('Electron 通知可用时优先使用它，点击回调经导航接口打开会话', () => {
    const factory = makeElectronFactory()
    const opened: string[] = []
    const navigation: NavigationPort = {
      openSession(sessionId: string): boolean {
        opened.push(sessionId)
        return true
      },
    }
    const native = createNativeNotifier(
      { navigation, electronNotification: factory.ctor },
      {
        platform: 'darwin',
        commandExists: () => {
          throw new Error('Electron 可用时不应探测平台命令')
        },
        run: () => {
          throw new Error('Electron 可用时不应执行平台命令')
        },
      },
    )

    expect(native.isAvailable()).toBe(true)
    expect(native.notify({ sessionId: 'session-1', kind: 'completed' })).toBe(true)
    expect(factory.instances).toHaveLength(1)
    expect(factory.instances[0]?.options).toEqual({
      title: NOTIFICATION_TITLE,
      body: NOTIFICATION_BODIES.completed,
    })

    factory.instances[0]?.click()
    expect(opened).toEqual(['session-1'])
  })

  it('点击时会话已不存在时忽略导航结果且不抛错', () => {
    const factory = makeElectronFactory()
    const opened: string[] = []
    const native = createNativeNotifier(
      {
        navigation: {
          openSession(sessionId: string): boolean {
            opened.push(sessionId)
            return false
          },
        },
        electronNotification: factory.ctor,
      },
      { platform: 'linux' },
    )

    native.notify({ sessionId: 'gone', kind: 'question' })

    expect(() => factory.instances[0]?.click()).not.toThrow()
    expect(opened).toEqual(['gone'])
  })

  it('导航接口抛错时点击静默忽略', () => {
    const factory = makeElectronFactory()
    const native = createNativeNotifier(
      {
        navigation: {
          openSession(): boolean {
            throw new Error('session missing')
          },
        },
        electronNotification: factory.ctor,
      },
      { platform: 'linux' },
    )

    native.notify({ sessionId: 'session-2', kind: 'approval' })

    expect(() => factory.instances[0]?.click()).not.toThrow()
  })

  it('导航接口返回拒绝的 Promise 时点击静默忽略', async () => {
    const factory = makeElectronFactory()
    const native = createNativeNotifier(
      {
        navigation: {
          openSession(): Promise<boolean> {
            return Promise.reject(new Error('no route'))
          },
        },
        electronNotification: factory.ctor,
      },
      { platform: 'linux' },
    )

    native.notify({ sessionId: 'session-3', kind: 'completed' })

    expect(() => factory.instances[0]?.click()).not.toThrow()
    await Promise.resolve()
  })

  it('Electron 通知构造失败时返回未投递且不抛错', () => {
    const factory = makeElectronFactory({ throwOnShow: true })
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: factory.ctor },
      { platform: 'darwin' },
    )

    expect(native.notify({ sessionId: 'session-4', kind: 'completed' })).toBe(false)
    expect(native.notify({ sessionId: 'session-4', kind: 'completed' })).toBe(false)
  })

  it('macOS 无 Electron 时优先用 terminal-notifier 投递固定文案', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'darwin',
        commandExists: (command: string) => command === 'terminal-notifier',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    expect(native.isAvailable()).toBe(true)
    expect(native.notify({ sessionId: 'session-1', kind: 'approval' })).toBe(true)
    expect(runs).toHaveLength(1)
    expect(runs[0]?.command).toBe('terminal-notifier')
    expect(runs[0]?.args).toContain(NOTIFICATION_TITLE)
    expect(runs[0]?.args).toContain(NOTIFICATION_BODIES.approval)
  })

  it('macOS 缺 terminal-notifier 时退回 osascript', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'darwin',
        commandExists: (command: string) => command === 'osascript',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'completed' })

    expect(runs[0]?.command).toBe('osascript')
    expect(runs[0]?.args[0]).toBe('-e')
    expect(runs[0]?.args[1]).toContain(NOTIFICATION_BODIES.completed)
  })

  it('Linux 用 notify-send 投递标题与正文', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'question' })

    expect(runs[0]?.command).toBe('notify-send')
    expect(runs[0]?.args[0]).toBe('-a')
    expect(runs[0]?.args[1]).toBe(NOTIFICATION_TITLE)
    expect(runs[0]?.args.at(-1)).toBe(NOTIFICATION_BODIES.question)
  })

  it('Windows 用 PowerShell 投递 toast 脚本', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'win32',
        commandExists: (command: string) => command === 'powershell',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'completed' })

    expect(runs[0]?.command).toBe('powershell')
    expect(runs[0]?.args).toContain('-NoProfile')
    expect(runs[0]?.args.at(-1)).toContain('ToastNotification')
    expect(runs[0]?.args.at(-1)).toContain(NOTIFICATION_TITLE)
    expect(runs[0]?.args.at(-1)).toContain(NOTIFICATION_BODIES.completed)
  })

  it('平台无通知能力时报告不可用且不执行命令', () => {
    const commands: string[] = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'aix',
        commandExists: (command: string) => {
          commands.push(command)
          return true
        },
        run: () => {
          throw new Error('不可用平台不应执行命令')
        },
      },
    )

    expect(native.isAvailable()).toBe(false)
    expect(native.notify({ sessionId: 'session-1', kind: 'completed' })).toBe(false)
    expect(commands).toEqual([])
  })

  it('平台命令缺失时报告不可用且不执行命令', () => {
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: () => false,
        run: () => {
          throw new Error('命令缺失时不应执行')
        },
      },
    )

    expect(native.isAvailable()).toBe(false)
    expect(native.notify({ sessionId: 'session-1', kind: 'completed' })).toBe(false)
  })

  it('平台命令投递失败后不再重复尝试', () => {
    let runs = 0
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: () => true,
        run: () => {
          runs += 1
          return false
        },
      },
    )

    expect(native.notify({ sessionId: 'session-1', kind: 'completed' })).toBe(false)
    expect(native.notify({ sessionId: 'session-2', kind: 'question' })).toBe(false)

    expect(runs).toBe(1)
  })

  it('命令桥文案按事件种类取共享常量', () => {
    const bodies: Array<string | undefined> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (_command: string, args: readonly string[]) => {
          bodies.push(args.at(-1))
          return true
        },
      },
    )

    for (const kind of eventKinds) native.notify({ sessionId: 'session-1', kind })

    expect(bodies).toEqual(eventKinds.map((kind) => NOTIFICATION_BODIES[kind]))
  })

  it('只注入导航端口时按平台命令桥投递成功', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: { openSession: () => true } },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    expect(native.isAvailable()).toBe(true)
    expect(native.notify({ sessionId: 'session-1', kind: 'completed' })).toBe(true)
    expect(runs.map((item) => item.command)).toEqual(['notify-send'])
  })
})

describe('原生通知：按原因取固定正文', () => {
  it('Electron 通道按成功、出错、阻塞取对应固定正文，标题不变', () => {
    const factory = makeElectronFactory()
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: factory.ctor },
      { platform: 'darwin' },
    )

    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'completed' })
    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'error' })
    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'blocked' })

    expect(factory.instances.map((instance) => instance.options)).toEqual([
      { title: NOTIFICATION_TITLE, body: NOTIFICATION_OUTCOME_BODIES.completed },
      { title: NOTIFICATION_TITLE, body: NOTIFICATION_OUTCOME_BODIES.error },
      { title: NOTIFICATION_TITLE, body: NOTIFICATION_OUTCOME_BODIES.blocked },
    ])
  })

  it('缺省、unknown 与 aborted 原因回退完成文案', () => {
    const bodies: Array<string | undefined> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (_command: string, args: readonly string[]) => {
          bodies.push(args.at(-1))
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'completed' })
    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'unknown' })
    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'aborted' })

    expect(bodies).toEqual(Array.from({ length: 3 }, () => notificationBodyOf('completed')))
  })

  it('文案覆盖函数收到事件种类、会话标题与原因', () => {
    const seen: Array<{ kind: EventKind; sessionTitle?: string; reason?: TurnEndKind }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: () => true,
        text: (kind: EventKind, sessionTitle?: string, reason?: TurnEndKind) => {
          seen.push({ kind, sessionTitle, reason })
          return { title: NOTIFICATION_TITLE, body: notificationBody(kind, sessionTitle, reason) }
        },
      },
    )

    native.notify({
      sessionId: 'session-1',
      kind: 'completed',
      sessionTitle: '修复登录流程',
      reason: 'blocked',
    })

    expect(seen).toEqual([{ kind: 'completed', sessionTitle: '修复登录流程', reason: 'blocked' }])
  })

  it('无客户端连接时原生回退通道按原因发出与共享解析一致的正文', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )
    const notifier = createSystemNotifier({ hub: createPlaybackHub(), native })

    notifier.notify({
      type: 'notify',
      occurrenceId: 'occ-notify',
      sessionId: 'session-1',
      kind: 'completed',
      reason: 'blocked',
    })

    expect(runs).toHaveLength(1)
    expect(runs[0]?.args[1]).toBe(NOTIFICATION_TITLE)
    expect(runs[0]?.args.at(-1)).toBe(notificationBodyOf('completed', 'blocked'))
    expect(runs[0]?.args.join(' ')).not.toContain('session-1')
  })
})

/** 不记录点击的导航端口：平台命令桥用例只关心投递，不关心点击。 */
const idleNavigation: NavigationPort = { openSession: () => false }

/** Electron 通知替身：记录构造参数与点击回调，`throwOnShow` 模拟展示失败。 */
interface ElectronFactory {
  readonly ctor: new (options: { title: string; body: string }) => ElectronNotificationInstance
  readonly instances: FakeNotification[]
}

interface FakeNotification extends ElectronNotificationInstance {
  readonly options: { title: string; body: string }
  click(): void
}

function makeElectronFactory(opts: { throwOnShow?: boolean } = {}): ElectronFactory {
  const instances: FakeNotification[] = []
  class FakeNotificationCtor implements FakeNotification {
    readonly options: { title: string; body: string }
    private handler: (() => void) | undefined
    constructor(options: { title: string; body: string }) {
      this.options = options
      instances.push(this)
    }
    show(): void {
      if (opts.throwOnShow === true) throw new Error('cannot show')
    }
    on(_event: 'click', listener: () => void): void {
      this.handler = listener
    }
    click(): void {
      this.handler?.()
    }
  }
  return { ctor: FakeNotificationCtor, instances }
}

describe('原生通知：标题正文与命令转义', () => {
  it('Electron 通知三类事件都使用固定标题位与带标题正文', () => {
    for (const kind of eventKinds) {
      const factory = makeElectronFactory()
      const native = createNativeNotifier(
        { navigation: idleNavigation, electronNotification: factory.ctor },
        { platform: 'darwin' },
      )

      expect(native.notify({ sessionId: 'session-1', kind, sessionTitle: '修复登录流程' })).toBe(true)
      expect(factory.instances[0]?.options).toEqual({
        title: NOTIFICATION_TITLE,
        body: notificationBody(kind, '修复登录流程'),
      })
    }
  })

  it('Electron 通知无标题时三类事件回落固定标题位与固定正文', () => {
    for (const kind of eventKinds) {
      const factory = makeElectronFactory()
      const native = createNativeNotifier(
        { navigation: idleNavigation, electronNotification: factory.ctor },
        { platform: 'darwin' },
      )

      expect(native.notify({ sessionId: 'session-1', kind })).toBe(true)
      expect(factory.instances[0]?.options).toEqual({
        title: NOTIFICATION_TITLE,
        body: NOTIFICATION_BODIES[kind],
      })
    }
  })

  it('命令桥三类事件有标题时正文使用共享模板', () => {
    const bodies: Array<string | undefined> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (_command: string, args: readonly string[]) => {
          bodies.push(args.at(-1))
          return true
        },
      },
    )

    for (const kind of eventKinds) native.notify({ sessionId: 'session-1', kind, sessionTitle: '修复登录流程' })

    expect(bodies).toEqual(eventKinds.map((kind) => notificationBody(kind, '修复登录流程')))
  })

  it('terminal-notifier 有标题时标题位保持固定应用名且正文含标题', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'darwin',
        commandExists: (command: string) => command === 'terminal-notifier',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'question', sessionTitle: '修复登录流程' })

    expect(runs[0]?.args).toEqual([
      '-title',
      NOTIFICATION_TITLE,
      '-message',
      notificationBody('question', '修复登录流程'),
      '-group',
      'dsh-session-notification',
    ])
  })

  it('osascript 转义标题中的引号与反斜杠', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'darwin',
        commandExists: (command: string) => command === 'osascript',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )
    const title = '引号"与\\反斜杠'
    const body = notificationBody('approval', title)
    const quoted = (value: string): string => `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`

    native.notify({ sessionId: 'session-1', kind: 'approval', sessionTitle: title })

    expect(runs[0]?.args).toEqual([
      '-e',
      `display notification ${quoted(body)} with title ${quoted(NOTIFICATION_TITLE)}`,
    ])
    const script = runs[0]?.args[1] ?? ''
    expect(script).not.toContain(title)
    expect(script).not.toContain(body)
  })

  it('PowerShell 双写转义标题与正文中的单引号', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'win32',
        commandExists: (command: string) => command === 'powershell',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )
    const title = "标题'; Write-Output '注入"
    const body = notificationBody('completed', title)
    const escapedBody = body.replaceAll("'", "''")

    native.notify({ sessionId: 'session-1', kind: 'completed', sessionTitle: title })

    const script = runs[0]?.args.at(-1)
    expect(script).toContain(`CreateTextNode('${escapedBody}')`)
    expect(script).not.toContain(`CreateTextNode('${body}')`)
    expect(script).toContain(`CreateToastNotifier('${NOTIFICATION_TITLE}')`)
  })

  it('PowerShell 把四类弯单引号归一为 ASCII 单引号并双写', () => {
    for (const quote of ['\u2018', '\u2019', '\u201A', '\u201B']) {
      const runs: Array<{ command: string; args: readonly string[] }> = []
      const native = createNativeNotifier(
        { navigation: idleNavigation, electronNotification: null },
        {
          platform: 'win32',
          commandExists: (command: string) => command === 'powershell',
          run: (command: string, args: readonly string[]) => {
            runs.push({ command, args })
            return true
          },
        },
      )
      const title = `x${quote}; Write-Output pwn;${quote}`
      const normalizedTitle = "x'; Write-Output pwn;'"
      const body = notificationBody('completed', normalizedTitle)
      const escapedBody = body.replaceAll("'", "''")

      native.notify({ sessionId: 'session-1', kind: 'completed', sessionTitle: title })

      const script = runs[0]?.args.at(-1) ?? ''
      expect(script).toContain(`CreateTextNode('${escapedBody}')`)
      expect(script).not.toContain(`CreateTextNode('${body}')`)
      expect(script).not.toContain(title)
      expect(script).not.toMatch(/[\u2018\u2019\u201A\u201B]/)
    }
  })

  it('notify-send 把标题作为独立正文参数传递', () => {
    const runs: Array<{ command: string; args: readonly string[] }> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (command: string, args: readonly string[]) => {
          runs.push({ command, args })
          return true
        },
      },
    )
    const title = '标题; rm -rf /'

    native.notify({ sessionId: 'session-1', kind: 'question', sessionTitle: title })

    expect(runs[0]?.args).toEqual(['-a', NOTIFICATION_TITLE, NOTIFICATION_TITLE, notificationBody('question', title)])
  })

  it('原生命令参数中的标题先折叠换行与控制字符', () => {
    const bodies: Array<string | undefined> = []
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: null },
      {
        platform: 'linux',
        commandExists: (command: string) => command === 'notify-send',
        run: (_command: string, args: readonly string[]) => {
          bodies.push(args.at(-1))
          return true
        },
      },
    )

    native.notify({ sessionId: 'session-1', kind: 'question', sessionTitle: '第一行\n第二行\u0007' })

    expect(bodies).toEqual([notificationBody('question', '第一行 第二行')])
  })
})

describe('原生通知：标题与原因同时生效', () => {
  it('Electron 通知按标题与原因生成正文，缺标题时按原因回落固定文案', () => {
    const factory = makeElectronFactory()
    const native = createNativeNotifier(
      { navigation: idleNavigation, electronNotification: factory.ctor },
      { platform: 'darwin' },
    )

    native.notify({
      sessionId: 'session-1',
      kind: 'completed',
      sessionTitle: '修复登录流程',
      reason: 'error',
    })
    native.notify({ sessionId: 'session-1', kind: 'completed', reason: 'blocked' })

    expect(factory.instances.map((instance) => instance.options)).toEqual([
      { title: NOTIFICATION_TITLE, body: '会话「修复登录流程」出错' },
      { title: NOTIFICATION_TITLE, body: '会话被阻塞' },
    ])
  })
})

describe('会话导航：宿主原生通知点击打开对应会话', () => {
  it('macOS 可解析 open 时点击打开会话深链', () => {
    const calls: Array<{ command: string; args: readonly string[] }> = []
    const navigation = createSessionNavigation(
      {},
      {
        platform: 'darwin',
        commandExists: (command) => command === 'open',
        run: (command, args) => {
          calls.push({ command, args })
          return true
        },
      },
    )

    expect(navigation.openSession('session-1')).toBe(true)
    expect(calls).toEqual([{ command: 'open', args: ['dsh://open?session=session-1'] }])
  })

  it('会话标识进入深链前按 URL 编码', () => {
    const args: string[] = []
    const navigation = createSessionNavigation(
      {},
      {
        platform: 'darwin',
        commandExists: () => true,
        run: (_command, received) => {
          args.push(...received)
          return true
        },
      },
    )

    navigation.openSession('session/with space')

    expect(args).toEqual(['dsh://open?session=session%2Fwith%20space'])
  })

  it('平台没有可用的打开命令时返回未导航且不执行命令', () => {
    let ran = 0
    const navigation = createSessionNavigation(
      {},
      {
        platform: 'linux',
        commandExists: () => false,
        run: () => {
          ran += 1
          return true
        },
      },
    )

    expect(navigation.openSession('session-1')).toBe(false)
    expect(ran).toBe(0)
  })

  it('打开命令执行失败或抛错时导航返回 false 且不外抛', () => {
    const failed = createSessionNavigation({}, { platform: 'darwin', commandExists: () => true, run: () => false })
    const thrown = createSessionNavigation(
      {},
      {
        platform: 'darwin',
        commandExists: () => true,
        run: () => {
          throw new Error('opener unavailable')
        },
      },
    )

    expect(failed.openSession('session-1')).toBe(false)
    expect(thrown.openSession('session-1')).toBe(false)
  })

  it('Windows 经 cmd 的 start 打开深链', () => {
    const calls: Array<{ command: string; args: readonly string[] }> = []
    const navigation = createSessionNavigation(
      {},
      {
        platform: 'win32',
        commandExists: (command) => command === 'cmd',
        run: (command, args) => {
          calls.push({ command, args })
          return true
        },
      },
    )

    navigation.openSession('session-1')

    expect(calls).toEqual([{ command: 'cmd', args: ['/c', 'start', '', 'dsh://open?session=session-1'] }])
  })
})
