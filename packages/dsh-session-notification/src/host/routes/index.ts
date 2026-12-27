/**
 * 路由面清单：本面只有语音一条动作（`host/routes/voice.ts`）；纯工厂不触碰 `ctx`，注册由组合根在 `ctx.effect` 内逐条完成。
 *
 * @module dsh-session-notification/host/routes
 */
import { makeVoiceRoute, type VoiceEndpointOptions } from './voice.ts'

export type { VoiceEndpointBus, VoiceEndpointOptions } from './voice.ts'
type RouteFaceShape = ReturnType<typeof makeVoiceRoute>

/** 路由面依赖面（组合根注入）：只剩语音端点的可选配置。 */
export interface RouteFaceDeps {
  readonly voice?: VoiceEndpointOptions
}

/** 面清单：组合本面全部路由（单条 voice）。 */
export function makeRoutes(deps: RouteFaceDeps = {}): { routes: readonly RouteFaceShape[] } {
  return { routes: [makeVoiceRoute(deps.voice)] }
}
