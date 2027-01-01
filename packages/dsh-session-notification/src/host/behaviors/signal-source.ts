/**
 * 宿主信号源：订阅宿主事件、读取会话目录，把原始事件归一化为 HostSignal。
 *
 * 纯适配层：宿主事件名与服务形状只在本文件收口；订阅失败、服务缺失或载荷不符
 * 一律降级为「能力不可用」，绝不向宿主抛错。
 *
 * @module dsh-session-notification/host/behaviors/signal-source
 */
import type { HostOrigin, HostSessionMeta, HostSignal } from '../../shared/reminder-types.ts'

/** 宿主 ctx 的结构投影：只依赖事件订阅与可选服务读面，由组合根传入真实 ctx。 */
export interface HostSignalSourceContext {
  on(event: string, listener: (...args: unknown[]) => void): (() => void) | undefined
  get?(name: string): unknown
  logger?: { warn?(message: string): void }
}

/** 信号源契约：订阅归一化信号、取首帧基线、释放全部宿主订阅。 */
export interface HostSignalSource {
  subscribe(listener: (signal: HostSignal) => void): () => void
  snapshot(): Promise<HostSignal>
  dispose(): void
}

/** 提问工具白名单：只有这些工具的调用会建立问询挂起。 */
const QUESTION_TOOL_NAMES: readonly string[] = ['ask_user_question']

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** 会话来源三元组：快照与增量信号共用的归一化标识。 */
interface SessionIdentity {
  readonly sessionId: string
  readonly parentId?: string
  readonly origin: HostOrigin
}

/** 从宿主会话对象读标识；会话头缺失时来源记未知（引擎按静默处理）。 */
function identityOf(session: unknown): SessionIdentity | undefined {
  if (!isRecord(session)) return undefined
  const sessionId = textOf(session.id)
  if (sessionId === undefined) return undefined
  const header = isRecord(session.header) ? session.header : undefined
  if (header === undefined) return { sessionId, origin: 'unknown' }
  const parentId = textOf(header.parentSession)
  const delegated =
    header.origin === 'subagent' || (typeof header.delegationDepth === 'number' && header.delegationDepth > 0)
  const origin: HostOrigin = delegated ? 'subagent' : 'main'
  return parentId === undefined ? { sessionId, origin } : { sessionId, parentId, origin }
}

/** 从智能体对象读标识：优先其会话，其次智能体自身 id。 */
function agentIdentityOf(agent: unknown): SessionIdentity | undefined {
  if (!isRecord(agent)) return undefined
  const fromSession = identityOf(agent.session)
  if (fromSession !== undefined) return fromSession
  const agentId = textOf(agent.id)
  return agentId === undefined ? undefined : { sessionId: agentId, origin: 'unknown' }
}

/** 回合结束原因：只区分完成、失败与中止，其余宿主原因归 unknown。 */
function turnEndReasonOf(reason: unknown): 'completed' | 'error' | 'aborted' | 'unknown' {
  const kind = isRecord(reason) ? textOf(reason.kind) : undefined
  switch (kind) {
    case 'completed':
      return 'completed'
    case 'error':
      return 'error'
    case 'aborted':
      return 'aborted'
    default:
      return 'unknown'
  }
}

/** 读服务对象的列表方法：服务缺失、方法非函数或调用抛错一律读作空。 */
function listOf(service: unknown): readonly unknown[] {
  if (!isRecord(service) || typeof service.list !== 'function') return []
  try {
    const value = service.list()
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

/** 首帧运行态：智能体服务不可用时读作「无运行中的会话」。 */
function runningSessionIds(ctx: HostSignalSourceContext): ReadonlySet<string> {
  const running = new Set<string>()
  for (const agent of listOf(ctx.get?.('agents'))) {
    if (!isRecord(agent) || agent.status !== 'running') continue
    const identity = agentIdentityOf(agent)
    if (identity !== undefined) running.add(identity.sessionId)
  }
  return running
}

/** 首帧基线：会话目录不可读时读作空目录，不伪造历史。 */
function readSessionCatalog(ctx: HostSignalSourceContext): readonly HostSessionMeta[] {
  const sessions = listOf(ctx.get?.('sessions'))
  if (sessions.length === 0) return []
  const running = runningSessionIds(ctx)
  const catalog: HostSessionMeta[] = []
  for (const session of sessions) {
    const identity = identityOf(session)
    if (identity === undefined) continue
    const meta: HostSessionMeta = {
      sessionId: identity.sessionId,
      ...(identity.parentId === undefined ? {} : { parentId: identity.parentId }),
      origin: identity.origin,
      running: running.has(identity.sessionId),
    }
    catalog.push(meta)
  }
  return catalog
}

/** 建信号源：立即尝试订阅宿主事件，返回按需读取与释放的句柄。 */
export function createHostSignalSource(ctx: HostSignalSourceContext): HostSignalSource {
  let disposed = false
  let jobsAvailable = false
  const listeners = new Set<(signal: HostSignal) => void>()
  const questionKeys = new Set<string>()
  const activeJobs = new Map<string, Set<string>>()
  const disposers: Array<() => void> = []

  const warn = (message: string): void => {
    try {
      ctx.logger?.warn?.(message)
    } catch {
      // 日志出口失败不影响信号通路。
    }
  }

  const deliver = (listener: (signal: HostSignal) => void, signal: HostSignal): void => {
    try {
      listener(signal)
    } catch (error) {
      warn(`提醒信号监听器抛错：${String(error)}`)
    }
  }

  const publish = (signal: HostSignal): void => {
    if (disposed) return
    for (const listener of [...listeners]) deliver(listener, signal)
  }

  const connect = (event: string, handler: (...args: unknown[]) => void): boolean => {
    if (typeof ctx.on !== 'function') return false
    try {
      const disposer = ctx.on(event, handler)
      if (typeof disposer === 'function') disposers.push(disposer)
      return true
    } catch (error) {
      warn(`订阅宿主事件 ${event} 失败：${String(error)}`)
      return false
    }
  }

  const applyJob = (owner: string, jobId: string, registered: boolean): void => {
    let active = activeJobs.get(owner)
    if (active === undefined) {
      if (!registered) {
        publish({ type: 'jobs', sessionId: owner, jobIds: [], available: true })
        return
      }
      active = new Set()
      activeJobs.set(owner, active)
    }
    if (registered) active.add(jobId)
    else active.delete(jobId)
    const jobIds = [...active]
    if (active.size === 0) activeJobs.delete(owner)
    publish({ type: 'jobs', sessionId: owner, jobIds, available: true })
  }

  const onSessionEvent = (...args: unknown[]): void => {
    const identity = identityOf(args[0])
    const event = args[1]
    if (identity === undefined || !isRecord(event)) return
    const type = textOf(event.type)
    const data = isRecord(event.data) ? event.data : undefined
    if (type === undefined || data === undefined) return
    switch (type) {
      case 'turn/end':
        publish({ type: 'turnEnd', sessionId: identity.sessionId, reason: turnEndReasonOf(data.reason) })
        return
      case 'approval/asked': {
        const key = textOf(data.id)
        if (key === undefined) return
        publish({ type: 'pending', sessionId: identity.sessionId, kind: 'approval', key, active: true })
        return
      }
      case 'approval/decided': {
        const key = textOf(data.id)
        if (key === undefined) return
        publish({ type: 'pending', sessionId: identity.sessionId, kind: 'approval', key, active: false })
        return
      }
      case 'tool/call': {
        const key = textOf(data.callId)
        const name = textOf(data.name)
        if (key === undefined || name === undefined || !QUESTION_TOOL_NAMES.includes(name)) return
        questionKeys.add(key)
        publish({ type: 'pending', sessionId: identity.sessionId, kind: 'question', key, active: true })
        return
      }
      case 'tool/result': {
        const message = isRecord(data.message) ? data.message : undefined
        const key = message === undefined ? undefined : textOf(message.toolCallId)
        if (key === undefined || !questionKeys.delete(key)) return
        publish({ type: 'pending', sessionId: identity.sessionId, kind: 'question', key, active: false })
        return
      }
      case 'job/registered':
      case 'job/settled': {
        const jobId = textOf(data.jobId)
        if (jobId === undefined) return
        const owner = textOf(data.owner) ?? identity.sessionId
        applyJob(owner, jobId, type === 'job/registered')
        return
      }
      default:
        return
    }
  }

  const onAgentStatus = (...args: unknown[]): void => {
    const payload = args[0]
    if (!isRecord(payload)) return
    const status = textOf(payload.status)
    if (status !== 'running' && status !== 'idle') return
    const identity = agentIdentityOf(payload.agent)
    if (identity === undefined) return
    publish({
      type: 'activity',
      sessionId: identity.sessionId,
      ...(identity.parentId === undefined ? {} : { parentId: identity.parentId }),
      running: status === 'running',
      origin: identity.origin,
    })
  }

  jobsAvailable = connect('session/event', onSessionEvent)
  connect('agent/status', onAgentStatus)

  return {
    subscribe(listener) {
      listeners.add(listener)
      if (!jobsAvailable) deliver(listener, { type: 'jobs', available: false })
      return () => {
        listeners.delete(listener)
      }
    },
    async snapshot() {
      if (disposed) return { type: 'snapshot', sessions: [], jobsAvailable: false }
      return { type: 'snapshot', sessions: readSessionCatalog(ctx), jobsAvailable }
    },
    dispose() {
      if (disposed) return
      disposed = true
      listeners.clear()
      activeJobs.clear()
      for (const disposer of disposers.splice(0)) {
        try {
          disposer()
        } catch (error) {
          warn(`释放宿主订阅失败：${String(error)}`)
        }
      }
    },
  }
}
