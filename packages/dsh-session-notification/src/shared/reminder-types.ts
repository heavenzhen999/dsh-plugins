/**
 * 共享提醒协议：宿主归一化信号、提醒决定、播放/通知帧、角色常量、通知文案与计时窗口。
 *
 * 宿主判定侧产出信号与决定，客户端只消费帧、角色常量与通知文案；本模块不引入校验库。
 *
 * @module dsh-session-notification/shared/reminder-types
 */
import type { EventKind } from './sound.ts'
import { EVENTS_ENDPOINT_PATH } from './protocol.ts'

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
  | { type: 'turnEnd'; sessionId: string; reason: 'completed' | 'error' | 'aborted' | 'unknown' }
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
}

/** 事件流连接角色：播放与通知各用一条连接，避免串投。 */
export const SINK_ROLES = ['play', 'notify'] as const
/** 角色取值面。 */
export type SinkRole = (typeof SINK_ROLES)[number]

/** 单播帧：播放帧只投给 role=play，通知帧只投给 role=notify。 */
export type ReminderFrame =
  | { type: 'play'; occurrenceId: OccurrenceId; kind: EventKind; volume: number }
  | { type: 'notify'; occurrenceId: OccurrenceId; sessionId: string; kind: EventKind; sessionTitle?: string }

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

/** 系统通知的固定正文：只按事件种类取文案，不拼接消息正文或凭据。 */
export const NOTIFICATION_BODIES: Record<EventKind, string> = {
  completed: '会话已完成',
  question: '会话正在等待你的回答',
  approval: '会话正在等待你的授权',
}

/** 系统通知的带标题模板：标题只来自规范化后的会话标题，不拼接其他内容。 */
const NOTIFICATION_TEMPLATES: Record<EventKind, (sessionTitle: string) => string> = {
  completed: (sessionTitle) => `会话「${sessionTitle}」已完成`,
  question: (sessionTitle) => `会话「${sessionTitle}」正在等待你的回答`,
  approval: (sessionTitle) => `会话「${sessionTitle}」正在等待你的授权`,
}

/** 生成系统通知正文：有标题按事件模板拼接，标题缺失或为空串时回落固定文案。 */
export function notificationBody(kind: EventKind, sessionTitle?: string): string {
  if (sessionTitle === undefined || sessionTitle === '') return NOTIFICATION_BODIES[kind]
  return NOTIFICATION_TEMPLATES[kind](sessionTitle)
}
