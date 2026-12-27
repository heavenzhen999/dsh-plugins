/**
 * dsh-session-notification — host half：只装配语音字节转发路由，并在模块根导出 `Config` schema 供 Host 派生设置表单。
 *
 * @module dsh-session-notification/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type { Config } from '../shared/types/index.ts'
import { makeRoutes, type VoiceEndpointBus } from './routes/index.ts'

/** 原样转出 schema：loader 从模块根读 `Config`，`dsh-settings` 再按 volatile 字段派生设置表单。 */
export { Config } from './behaviors/config.ts'

/** 服务依赖：webServer（语音路由注册）。设置值由 Host 从模块根 `Config` schema 派生，host 侧不读不写，故不走 `ctx.inject(['settings'])`。 */
export const inject = ['webServer']

/** apply：只装配语音路由，宿主侧不持有任何会话状态。 */
export function apply(ctx: Context, _config?: Config): void {
  ctx.effect(() => {
    // 能力探测：webServer 服务缺失或 register 不是函数时静默跳过（降级由 client 自查承担）。
    const webServer: VoiceEndpointBus['webServer'] = ctx.webServer
    if (typeof webServer?.register !== 'function') return () => undefined
    const register = webServer.register.bind(webServer)
    const disposers = makeRoutes().routes.map((route) => register(route))
    return () => {
      for (const dispose of disposers) dispose()
    }
  }, 'dsh-session-notification: voice-route')
}
