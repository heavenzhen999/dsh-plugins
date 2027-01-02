/**
 * 共享提醒协议：宿主归一化信号、提醒决定、播放/通知帧、角色常量、通知文案与计时窗口。
 *
 * 宿主判定侧产出信号与决定，客户端只消费帧、角色常量与通知文案；本模块不引入校验库。
 *
 * @module dsh-session-notification/shared/reminder-types
 */
import type { EventKind } from './sound.ts'
import { EVENTS_ENDPOINT_PATH } from './protocol.ts'

/**
 * 归一回合结束原因：成功、出错、中止、阻塞与其他；宿主归一与客户端解析共用这一值域。
 */
export const TURN_END_KINDS = ['completed', 'error', 'aborted', 'blocked', 'unknown'] as const
/** 回合结束原因的取值面。 */
export type TurnEndKind = (typeof TURN_END_KINDS)[number]

/** 会话来源：主会话、子 Agent、未知（来源不明按静默处理）。 */
export type HostOrigin = 'main' | 'subagent' | 'unknown'

/** 归一化后的会话元数据（首帧快照与增量信号共用）。 */
export interface HostSessionMeta {
  readonly sessionId: string
  readonly parentId?: string
  readonly origin: HostOrigin
  readonly running: boolean
}

/** 宿主归一化信号：首帧快照、会话运行态、回合结束、挂起请求与后台任务。 */
export type HostSignal =
  | { type: 'snapshot'; sessions: readonly HostSessionMeta[]; jobsAvailable: boolean }
  | { type: 'activity'; sessionId: string; running: boolean; parentId?: string; origin: HostOrigin }
  | { type: 'turnEnd'; sessionId: string; reason: TurnEndKind }
  | { type: 'pending'; sessionId: string; kind: 'question' | 'approval'; key: string; active: boolean }
  | { type: 'jobs'; sessionId: string; jobIds: readonly string[]; available: true }
  | { type: 'jobs'; available: false }

/** 提醒发生标识：一次提醒输出一个，全局唯一，帧内用于客户端去重。 */
export type OccurrenceId = string

/** 提醒决定：声音与系统通知两路已含配置开关与静音门禁结果。 */
export interface ReminderDecision {
  readonly occurrenceId: OccurrenceId
  readonly kind: EventKind
  readonly sessionId: string
  readonly sound: boolean
  readonly system: boolean
  readonly reason?: TurnEndKind
}

/** 事件流连接角色：播放与通知各用一条连接，避免串投。 */
export const SINK_ROLES = ['play', 'notify'] as const
/** 角色取值面。 */
export type SinkRole = (typeof SINK_ROLES)[number]

/** 单播帧：播放帧只投给 role=play，通知帧只投给 role=notify。 */
export type ReminderFrame =
  | { type: 'play'; occurrenceId: OccurrenceId; kind: EventKind; volume: number }
  | {
      type: 'notify'
      occurrenceId: OccurrenceId
      sessionId: string
      kind: EventKind
      reason?: TurnEndKind
      sessionTitle?: string
    }

/** 已注册的客户端连接：宿主按角色写入帧。 */
export interface ReminderSink {
  readonly role: SinkRole
  send(frame: ReminderFrame): boolean
}

/** 无后代或未等待子 Agent 时的稳定窗口。 */
export const SETTLE_MS = 250
/** 有后代且等待子 Agent 时的稳定窗口。 */
export const TREE_SETTLE_MS = 1200
/** 等待条件清空后的后稳定窗口：与初始稳定窗口相互独立。 */
export const POST_WAIT_SETTLE_MS = 1200
/** 后台任务等待上限：到期把当时活跃任务记入已超时集合并进入后稳定期。 */
export const BACKGROUND_WAIT_TIMEOUT_MS = 30_000

/** 进程内发生序号：与创建时刻组合，宿主重启后不复用同一标识。 */
let occurrenceSeq = 0

/** 生成全局唯一的提醒发生标识（创建时刻 + 进程内序号）。 */
export function createOccurrenceId(): OccurrenceId {
  occurrenceSeq += 1
  return `occ-${Date.now().toString(36)}-${occurrenceSeq}`
}

/** 按角色构造提醒事件流连接地址：角色取自共享常量，调用方不拼裸角色字面量。 */
export function reminderEventsEndpoint(role: SinkRole): string {
  return `${EVENTS_ENDPOINT_PATH}?role=${role}`
}

/** 系统通知的固定标题：不含会话内容，客户端通知与宿主原生通知共用同一取值。 */
export const NOTIFICATION_TITLE = 'DeepSeek Harness'

/** 完成类通知按原因的固定正文：成功沿用既有完成文案，出错与阻塞各自表明结果。 */
export const NOTIFICATION_OUTCOME_BODIES = {
  completed: '会话已完成',
  error: '会话出错',
  blocked: '会话被阻塞',
} as const

/** 系统通知的固定正文：按事件种类取文案，完成类再由归一原因细分，不拼接消息正文或凭据。 */
export const NOTIFICATION_BODIES: Record<EventKind, string> = {
  completed: NOTIFICATION_OUTCOME_BODIES.completed,
  question: '会话正在等待你的回答',
  approval: '会话正在等待你的授权',
}

/** 按事件与可选归一原因取固定通知正文；原因缺失或无法识别时回退既有完成文案。 */
export function notificationBodyOf(kind: EventKind, reason?: TurnEndKind): string {
  if (kind !== 'completed') return NOTIFICATION_BODIES[kind]
  if (reason === 'error' || reason === 'blocked') return NOTIFICATION_OUTCOME_BODIES[reason]
  return NOTIFICATION_OUTCOME_BODIES.completed
}

/** 完成类通知按结果生成带标题正文；成功 / 出错 / 阻塞各有模板。 */
const NOTIFICATION_OUTCOME_TEMPLATES: Record<
  keyof typeof NOTIFICATION_OUTCOME_BODIES,
  (sessionTitle: string) => string
> = {
  completed: (sessionTitle) => `会话「${sessionTitle}」已完成`,
  error: (sessionTitle) => `会话「${sessionTitle}」出错`,
  blocked: (sessionTitle) => `会话「${sessionTitle}」被阻塞`,
}

/** 非完成事件的带标题模板：标题只来自规范化后的会话标题，不拼接其他内容。 */
const NOTIFICATION_TEMPLATES: Record<Exclude<EventKind, 'completed'>, (sessionTitle: string) => string> = {
  question: (sessionTitle) => `会话「${sessionTitle}」正在等待你的回答`,
  approval: (sessionTitle) => `会话「${sessionTitle}」正在等待你的授权`,
}

/** 生成系统通知正文：有标题按事件与可选原因取带标题模板，否则回落对应固定文案。 */
export function notificationBody(kind: EventKind, sessionTitle?: string, reason?: TurnEndKind): string {
  if (sessionTitle === undefined || sessionTitle === '') return notificationBodyOf(kind, reason)
  if (kind === 'completed') {
    const outcome = reason === 'error' || reason === 'blocked' ? reason : 'completed'
    return NOTIFICATION_OUTCOME_TEMPLATES[outcome](sessionTitle)
  }
  return NOTIFICATION_TEMPLATES[kind](sessionTitle)
}
