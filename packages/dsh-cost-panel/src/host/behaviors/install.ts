/**
 * 活跃会话追踪：订阅一次 `session/event`，只记录最近一个带非空字符串 id 的活跃会话；
 * 不读取事件载荷、不累积用量，订阅失败不抛给装配。
 *
 * @module dsh-cost-panel/host/behaviors/install
 */

/** 活跃会话追踪器所需的宿主上下文投影。 */
export interface ActiveSessionTrackerContext {
  on(event: 'session/event', handler: (session: { id?: unknown }, event: unknown) => void): unknown
}

/** 活跃会话追踪器：读取最近活跃会话 id。 */
export interface ActiveSessionTracker {
  activeSessionId(): string | undefined
}

/** 订阅 `session/event` 并跟踪最近活跃会话 id；无有效 id 时返回 `undefined`。 */
export function installActiveSessionTracker(ctx: ActiveSessionTrackerContext): ActiveSessionTracker {
  let activeSessionId: string | undefined

  try {
    const handle = (session: { id?: unknown } | null | undefined): void => {
      const id = session?.id
      if (typeof id === 'string' && id.length > 0) activeSessionId = id
    }
    ctx.on('session/event', handle)
  } catch {
    // 订阅失败不抛给装配：追踪器保持无活跃会话。
  }

  return {
    activeSessionId: () => activeSessionId,
  }
}
