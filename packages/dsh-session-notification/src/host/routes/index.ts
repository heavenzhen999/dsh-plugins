/**
 * 路由面清单：语音字节与提醒事件流两条动作；纯工厂不触碰 `ctx`，注册由组合根在 `ctx.effect` 内逐条完成。
 *
 * 事件流依赖面必填：集线器由组合根注入，与分派器、系统通知通道共用同一实例。
 *
 * @module dsh-session-notification/host/routes
 */
import { makeEventsRoute, type EventsEndpointOptions, type EventsWebRoute } from './events.ts'
import { makeVoiceRoute, type VoiceEndpointOptions, type VoiceWebRoute } from './voice.ts'

export type { EventsEndpointOptions, EventsWebRoute } from './events.ts'
export type { VoiceEndpointBus, VoiceEndpointOptions, VoiceWebRoute } from './voice.ts'

type RouteFaceShape = VoiceWebRoute | EventsWebRoute

/** 路由面依赖面（组合根注入）：语音端点的可选配置与事件流端点的共享集线器（必填）。 */
export interface RouteFaceDeps {
  readonly voice?: VoiceEndpointOptions
  readonly events: EventsEndpointOptions
}

/** 面清单：组合本面全部路由（语音 + 事件流）。 */
export function makeRoutes(deps: RouteFaceDeps): { routes: readonly RouteFaceShape[] } {
  return { routes: [makeVoiceRoute(deps.voice), makeEventsRoute(deps.events)] }
}
