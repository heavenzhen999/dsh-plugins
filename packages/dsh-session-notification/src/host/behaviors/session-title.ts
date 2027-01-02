/**
 * 会话标题查询：投递时从可选宿主服务读取活会话最新标题并规范化为单行通知标题。
 *
 * 无缓存、无订阅、不写回宿主；任一能力缺失或读取抛错均回落为 undefined。
 *
 * @module dsh-session-notification/host/behaviors/session-title
 */

/** 宿主 ctx 的结构投影：只依赖可选服务读面，由组合根传入真实 ctx。 */
export interface SessionTitleLookupContext {
  get?(name: string): unknown
}

/** 标题查询契约：每次调用时取当前可用的规范化标题。 */
export interface SessionTitleLookup {
  /** 取当前可用的规范化标题；无可用标题返回 undefined，不抛错。 */
  resolve(sessionId: string): string | undefined
}

/** 通知标题允许的最大 Unicode 码点数。 */
export const MAX_NOTIFICATION_TITLE_CHARS = 120

const CONTROL_AND_BIDI = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/gu
const WHITESPACE_RUN = /\s+/gu

/** 规范化标题文本；非字符串或规范化后为空时返回 undefined。 */
export function normalizeNotificationTitle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const normalized = value.replace(CONTROL_AND_BIDI, ' ').replace(WHITESPACE_RUN, ' ').trim()
  if (normalized === '') return undefined
  const codePoints = Array.from(normalized)
  if (codePoints.length <= MAX_NOTIFICATION_TITLE_CHARS) return normalized
  return `${codePoints.slice(0, MAX_NOTIFICATION_TITLE_CHARS - 1).join('')}…`
}

type UnknownRecord = Record<string, unknown>

function asRecord(value: unknown): UnknownRecord | undefined {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : undefined
}

function readRawTitle(ctx: SessionTitleLookupContext, sessionId: string): unknown {
  try {
    const sessions = asRecord(ctx.get?.('sessions'))
    const getSession = sessions?.get
    if (typeof getSession !== 'function') return undefined
    const session = getSession.call(sessions, sessionId)
    if (session === undefined || session === null) return undefined

    const sessionTitle = asRecord(ctx.get?.('sessionTitle'))
    const getTitle = sessionTitle?.get
    if (typeof getTitle !== 'function') return undefined
    const snapshot = getTitle.call(sessionTitle, session)
    return asRecord(snapshot)?.title
  } catch {
    return undefined
  }
}

/** 创建标题查询；仅在 resolve 时读取宿主服务。 */
export function createSessionTitleLookup(ctx: SessionTitleLookupContext): SessionTitleLookup {
  return {
    resolve(sessionId: string): string | undefined {
      return normalizeNotificationTitle(readRawTitle(ctx, sessionId))
    },
  }
}
