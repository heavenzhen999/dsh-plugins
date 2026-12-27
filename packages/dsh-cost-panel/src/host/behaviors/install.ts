/** 读数核心装配：组合根把宿主 ctx 适配成 {@link UsageIndexContext} 的两个能力，拿不到即降级。
 *
 * @module dsh-cost-panel/host/behaviors/install
 */

import {
  createUsageIndex,
  type SessionEventLike,
  type SessionHandle,
  type UsageIndex,
  type UsageIndexContext,
} from './usage-index.ts'

/** {@link installUsageIndex} 的返回值。 */
export interface InstalledUsageIndex {
  index: UsageIndex
  /** 已订阅的事件名（恒定 `['session/event']`；便于测试与自检）。 */
  subscriptions: string[]
}

/** 宿主 ctx 的宽松投影（组合根传入真实 cordis ctx；结构兼容）。 */
export interface UsageHostContext {
  on(event: 'session/event', handler: (session: SessionHandle, event: SessionEventLike) => void): unknown
  /** `ctx.sessions.list` 等；拿不到就返回空数组（触发「只从订阅起点计」的降级）。 */
  liveSessions?: () => SessionHandle[]
}

/** 装配读数核心：订阅 `session/event` + 回填 live 会话内存快照。 */
export function installUsageIndex(ctx: UsageHostContext): InstalledUsageIndex {
  const subscriptions: string[] = []
  const adapter: UsageIndexContext = {
    on(event, handler) {
      subscriptions.push(event)
      return ctx.on(event, handler)
    },
    liveSessions: () => {
      try {
        return ctx.liveSessions?.() ?? []
      } catch {
        // 拿不到 live 会话 → 全部会话走「只从订阅起点计」的降级路径。
        return []
      }
    },
  }
  return { index: createUsageIndex(adapter), subscriptions }
}
