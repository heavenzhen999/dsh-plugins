/**
 * 系统通知通道：存在 role=notify 客户端时先投通知帧，无连接或写入失败回退宿主原生通知，点击经导航接口打开会话。
 *
 * 原生适配由组合根注入导航端口与可选的 Electron 构造面；通道选择为 Electron 通知优先，其次 macOS / Linux / Windows 命令桥。
 * 通知标题位取共享固定标题，正文由共享模板与投递时解析的会话标题生成；标题缺失或读取失败回落固定文案，不把消息正文送进通知中心。
 * 能力缺失或投递失败一律返回 false，不抛错、不影响声音通道。
 *
 * @module dsh-session-notification/host/behaviors/system-notifier
 */
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import type { EventKind } from '../../shared/sound.ts'
import {
  NOTIFICATION_TITLE,
  notificationBody,
  type ReminderFrame,
  type TurnEndKind,
} from '../../shared/reminder-types.ts'
import { normalizeNotificationTitle } from './session-title.ts'
import type { PlaybackHub } from './dispatcher.ts'

/** 通知帧：系统通知通道只消费形状固定的通知帧。 */
export type NotifyFrame = Extract<ReminderFrame, { type: 'notify' }>

/** 会话导航端口：点击通知时打开对应会话，会话不存在时返回 false（调用方忽略）。 */
export interface NavigationPort {
  /** 打开指定会话；成功返回 true，会话已不存在或无法导航返回 false。 */
  openSession(sessionId: string): Promise<boolean> | boolean
}

/** 宿主原生通知端口：能力探测与一次投递，两个方法都不得抛错。 */
export interface NativeNotifierPort {
  /** 当前平台是否存在可用的原生通知通道。 */
  isAvailable(): boolean
  /** 投递一条通知；成功返回 true，能力缺失或投递失败返回 false。原因与会话标题可选，只影响正文文案。 */
  notify(input: { sessionId: string; kind: EventKind; reason?: TurnEndKind; sessionTitle?: string }): boolean
  /** 释放平台资源（可选）：释放后不再投递。 */
  dispose?(): void
}

/** 系统通知服务：客户端优先、原生回退，失败静默。 */
export interface SystemNotifier {
  /** 投递一条通知帧：客户端通道成功即止，否则回退宿主原生通道。 */
  notify(frame: NotifyFrame): void
  /** 释放原生通道（幂等）。 */
  dispose(): void
}

/** 会话标题解析函数：按会话标识取当前可用的规范化标题，无可用标题返回 undefined。 */
export type SessionTitleResolver = (sessionId: string) => string | undefined

/** 系统通知的注入面：客户端单播集线器、宿主原生端口与可选的标题解析。 */
export interface SystemNotifierOptions {
  /** 客户端单播集线器（只用到 `send`：同角色写入失败时由集线器返回 false）。 */
  hub: Pick<PlaybackHub, 'send'>
  /** 宿主原生通知端口（组合根必接；能力缺失时自身报告不可用）。 */
  native: NativeNotifierPort
  /** 会话标题解析（可选）：投递时按通知帧的会话标识调用一次，缺失或抛错按无标题处理。 */
  resolveSessionTitle?: SessionTitleResolver
}

/** Electron 通知实例的最小面：展示与点击回调。 */
export interface ElectronNotificationInstance {
  /** 展示通知。 */
  show(): void
  /** 订阅点击事件。 */
  on(event: 'click', listener: () => void): void
}

/** Electron 通知构造面：结构类型，宿主把 `require('electron').Notification` 原样传入即可。 */
export interface ElectronNotificationConstructor {
  /** 创建通知实例。 */
  new (options: { title: string; body: string }): ElectronNotificationInstance
  /** 平台是否支持通知（Electron 的静态探测；缺省视为支持）。 */
  isSupported?(): boolean
}

/** 通知标题与正文（只由固定模板生成，不含会话正文与凭据）。 */
export interface NotificationText {
  /** 通知标题。 */
  readonly title: string
  /** 通知正文。 */
  readonly body: string
}

/** 原生通知的生产注入面：原生通道可用时组合根必传导航端口，Electron 构造面缺省按宿主解析。 */
export interface NativeNotifierOptions {
  /** 会话导航端口（生产必传）：Electron 通知点击时打开会话，会话不存在时由端口返回 false。 */
  navigation: NavigationPort
  /** Electron 通知构造面（可选）：`undefined` 按宿主解析，`null` 显式禁用并走平台命令桥。 */
  electronNotification?: ElectronNotificationConstructor | null
}

/** 平台探测与命令执行的可覆盖项（缺省走真实实现；测试替换为替身以固定平台与命令）。 */
export interface NativeNotifierOverrides {
  /** 平台（缺省 `process.platform`）：决定平台命令桥的候选集。 */
  platform?: NodeJS.Platform
  /** 命令可解析判定（缺省按 `which` / `where` 探测）：平台桥的候选筛选。 */
  commandExists?: (command: string) => boolean
  /** 执行通知命令（缺省同步 `execFileSync`，退出码 0 视为投递成功）。 */
  run?: (command: string, args: readonly string[]) => boolean
  /** 通知文案（缺省按事件种类、规范化后的会话标题与可选原因取共享文案）。 */
  text?: (kind: EventKind, sessionTitle?: string, reason?: TurnEndKind) => NotificationText
}

/** 会话导航的注入面：会话地址构造可换，缺省按宿主深链拼装。 */
export interface SessionNavigationOptions {
  /** 会话地址构造（缺省 `dsh://open?session=<id>` 深链）。 */
  urlOf?: (sessionId: string) => string
}

/** 会话导航的平台覆盖项（缺省走真实探测与命令执行；测试替换为替身以固定平台与命令）。 */
export interface SessionNavigationOverrides {
  /** 平台（缺省 `process.platform`）：决定默认浏览器打开命令。 */
  platform?: NodeJS.Platform
  /** 命令可解析判定（缺省按 `which` / `where` 探测）：装配期只探测一次。 */
  commandExists?: (command: string) => boolean
  /** 执行打开命令（缺省同步 `execFileSync`，退出码 0 视为已投递）。 */
  run?: (command: string, args: readonly string[]) => boolean
}

/** macOS 通知分组：同一插件的通知在通知中心内归组。 */
const NOTIFICATION_GROUP = 'dsh-session-notification'
/** 命令探测与投递的超时（毫秒）：命令挂住按失败处理，不拖住宿主事件循环。 */
const COMMAND_TIMEOUT_MS = 2000

/** 平台命令通道：Electron 不可用时的兜底投递。 */
type NativeChannel =
  | { readonly kind: 'electron'; readonly ctor: ElectronNotificationConstructor }
  | { readonly kind: 'command'; readonly command: string }

/** 创建系统通知：客户端通知帧优先，写入失败或无连接时回退宿主原生端口。 */
export function createSystemNotifier(options: SystemNotifierOptions): SystemNotifier {
  let disposed = false
  return {
    notify(frame: NotifyFrame): void {
      if (disposed) return
      const sessionTitle = resolveTitle(options.resolveSessionTitle, frame.sessionId)
      const outbound: NotifyFrame = {
        type: frame.type,
        occurrenceId: frame.occurrenceId,
        sessionId: frame.sessionId,
        kind: frame.kind,
        ...(frame.reason === undefined ? {} : { reason: frame.reason }),
        ...(sessionTitle === undefined ? {} : { sessionTitle }),
      }
      let delivered = false
      try {
        delivered = options.hub.send(outbound)
      } catch {
        // 客户端写入抛错按未投递处理，继续回退原生通道
      }
      if (delivered) return
      try {
        if (!options.native.isAvailable()) return
        options.native.notify({
          sessionId: frame.sessionId,
          kind: frame.kind,
          ...(frame.reason === undefined ? {} : { reason: frame.reason }),
          ...(sessionTitle === undefined ? {} : { sessionTitle }),
        })
      } catch {
        // 原生通知失败不影响声音与其他通道
      }
    },
    dispose(): void {
      if (disposed) return
      disposed = true
      try {
        options.native.dispose?.()
      } catch {
        // 原生通道释放失败忽略
      }
    },
  }
}

/** 创建原生通知端口：Electron 通知优先，否则按平台命令桥投递；都不可用时报告不可用。 */
export function createNativeNotifier(
  options: NativeNotifierOptions,
  overrides: NativeNotifierOverrides = {},
): NativeNotifierPort {
  const platform = overrides.platform ?? process.platform
  const textOf = overrides.text ?? defaultText
  const navigation = options.navigation
  const electron =
    options.electronNotification === undefined ? resolveElectronNotification() : options.electronNotification
  const commandExists = overrides.commandExists ?? ((command: string) => systemCommandExists(platform, command))
  const run = overrides.run ?? systemRunCommand
  const channel = selectChannel(platform, electron, commandExists)
  let usable = channel !== undefined

  return {
    isAvailable(): boolean {
      return usable
    },
    notify(input: { sessionId: string; kind: EventKind; reason?: TurnEndKind; sessionTitle?: string }): boolean {
      if (!usable || channel === undefined) return false
      const sessionTitle = normalizeNotificationTitle(input.sessionTitle)
      const text = textOf(input.kind, sessionTitle, input.reason)
      const delivered =
        channel.kind === 'electron'
          ? deliverElectron(channel.ctor, text, navigation, input.sessionId)
          : deliverCommand(run, channel.command, text)
      // 一次投递失败即记为该通道不可用，不再反复尝试命令
      if (!delivered) usable = false
      return delivered
    },
  }
}

/** 解析本次通知的会话标题：解析器缺席、抛错或空值一律按无标题处理，不阻断通知。 */
function resolveTitle(resolver: SessionTitleResolver | undefined, sessionId: string): string | undefined {
  if (resolver === undefined) return undefined
  try {
    return normalizeNotificationTitle(resolver(sessionId))
  } catch {
    return undefined
  }
}

function defaultText(kind: EventKind, sessionTitle?: string, reason?: TurnEndKind): NotificationText {
  return { title: NOTIFICATION_TITLE, body: notificationBody(kind, sessionTitle, reason) }
}

/** 默认浏览器打开命令的候选顺序（按平台）；命令解析不到即视为无导航能力。 */
const URL_OPENER_COMMANDS: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = {
  darwin: ['open'],
  linux: ['xdg-open'],
  win32: ['cmd'],
}

/** 各打开命令的前置参数（`cmd /c start "" <url>` 需要一个空标题位）。 */
const URL_OPENER_ARGS: Readonly<Record<string, readonly string[]>> = {
  open: [],
  'xdg-open': [],
  cmd: ['/c', 'start', ''],
}

/** 会话深链：拉起宿主的固定地址；宿主协议处理器忽略该参数时只拉起应用窗口，失败由调用方忽略。 */
function deepLinkOf(sessionId: string): string {
  return `dsh://open?session=${encodeURIComponent(sessionId)}`
}

/** 解析平台默认浏览器打开命令：取候选里第一个可解析的，装配期只判定一次。 */
function urlOpenerCommand(platform: NodeJS.Platform, exists: (command: string) => boolean): string | undefined {
  for (const command of URL_OPENER_COMMANDS[platform] ?? []) {
    if (exists(command)) return command
  }
  return undefined
}

/** 宿主原生通知与深链点击的会话导航：装配期探测一次默认浏览器打开命令，点击时尽力跳转。 */
export function createSessionNavigation(
  options: SessionNavigationOptions = {},
  overrides: SessionNavigationOverrides = {},
): NavigationPort {
  const platform = overrides.platform ?? process.platform
  const urlOf = options.urlOf ?? deepLinkOf
  const commandExists = overrides.commandExists ?? ((command: string) => systemCommandExists(platform, command))
  const run = overrides.run ?? systemRunCommand
  const command = urlOpenerCommand(platform, commandExists)

  return {
    openSession(sessionId: string): boolean {
      if (command === undefined) return false
      try {
        return run(command, [...URL_OPENER_ARGS[command], urlOf(sessionId)])
      } catch {
        return false
      }
    },
  }
}

/** Electron 通知构造面的宿主解析：非 Electron 宿主 `require` 失败即视为无此能力。 */
function resolveElectronNotification(): ElectronNotificationConstructor | undefined {
  try {
    const requireFromHere = createRequire(import.meta.url)
    const electron = requireFromHere('electron') as { Notification?: ElectronNotificationConstructor } | undefined
    return electron?.Notification
  } catch {
    return undefined
  }
}

function selectChannel(
  platform: NodeJS.Platform,
  electron: ElectronNotificationConstructor | null | undefined,
  commandExists: (command: string) => boolean,
): NativeChannel | undefined {
  if (electron !== null && electron !== undefined) {
    try {
      if (typeof electron.isSupported !== 'function' || electron.isSupported()) {
        return { kind: 'electron', ctor: electron }
      }
    } catch {
      // 能力探测失败按不可用处理，继续走平台命令桥
    }
  }
  const command = platformCommand(platform, commandExists)
  return command === undefined ? undefined : { kind: 'command', command }
}

function platformCommand(platform: NodeJS.Platform, exists: (command: string) => boolean): string | undefined {
  switch (platform) {
    case 'darwin':
      if (exists('terminal-notifier')) return 'terminal-notifier'
      return exists('osascript') ? 'osascript' : undefined
    case 'linux':
      return exists('notify-send') ? 'notify-send' : undefined
    case 'win32':
      if (exists('powershell')) return 'powershell'
      return exists('pwsh') ? 'pwsh' : undefined
    default:
      return undefined
  }
}

function deliverElectron(
  ctor: ElectronNotificationConstructor,
  text: NotificationText,
  navigation: NavigationPort | undefined,
  sessionId: string,
): boolean {
  try {
    const notification = new ctor({ title: text.title, body: text.body })
    notification.on('click', () => {
      openSessionQuietly(navigation, sessionId)
    })
    notification.show()
    return true
  } catch {
    return false
  }
}

function deliverCommand(
  run: (command: string, args: readonly string[]) => boolean,
  command: string,
  text: NotificationText,
): boolean {
  try {
    return run(command, commandArgs(command, text))
  } catch {
    return false
  }
}

/** 点击导航：会话已不存在、端口抛错或 Promise 拒绝都静默忽略。 */
function openSessionQuietly(navigation: NavigationPort | undefined, sessionId: string): void {
  if (navigation === undefined) return
  try {
    const result = navigation.openSession(sessionId)
    if (result instanceof Promise) void result.catch(() => undefined)
  } catch {
    // 会话不存在或导航失败：忽略点击
  }
}

/** 平台命令参数：固定模板 + 白名单文案，会话标识不进入命令。 */
function commandArgs(command: string, text: NotificationText): string[] {
  switch (command) {
    case 'terminal-notifier':
      return ['-title', text.title, '-message', text.body, '-group', NOTIFICATION_GROUP]
    case 'osascript':
      return ['-e', `display notification ${appleScriptString(text.body)} with title ${appleScriptString(text.title)}`]
    case 'notify-send':
      return ['-a', NOTIFICATION_TITLE, text.title, text.body]
    default:
      return ['-NoProfile', '-NonInteractive', '-Command', powershellToastScript(text)]
  }
}

function appleScriptString(value: string): string {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
}

/** PowerShell 单引号字面量：弯单引号先归一为 ASCII 单引号，再把单引号双写。 */
function powershellQuoted(value: string): string {
  return value.replaceAll(/[\u2018\u2019\u201A\u201B]/g, "'").replaceAll("'", "''")
}

function powershellToastScript(text: NotificationText): string {
  const title = powershellQuoted(text.title)
  const body = powershellQuoted(text.body)
  return [
    "$ErrorActionPreference = 'Stop'",
    '[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null',
    '$template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)',
    '$text = $template.GetElementsByTagName("text")',
    `$text.Item(0).AppendChild($template.CreateTextNode('${title}')) > $null`,
    `$text.Item(1).AppendChild($template.CreateTextNode('${body}')) > $null`,
    '$toast = [Windows.UI.Notifications.ToastNotification]::new($template)',
    `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${NOTIFICATION_TITLE}').Show($toast)`,
  ].join('; ')
}

/** 缺省命令探测：`which` / `where` 能解析即视为可用。 */
function systemCommandExists(platform: NodeJS.Platform, command: string): boolean {
  try {
    execFileSync(platform === 'win32' ? 'where' : 'which', [command], {
      stdio: 'ignore',
      timeout: COMMAND_TIMEOUT_MS,
      windowsHide: true,
    })
    return true
  } catch {
    return false
  }
}

/** 缺省命令执行：退出码 0 视为投递成功。 */
function systemRunCommand(command: string, args: readonly string[]): boolean {
  try {
    execFileSync(command, [...args], { stdio: 'ignore', timeout: COMMAND_TIMEOUT_MS, windowsHide: true })
    return true
  } catch {
    return false
  }
}
