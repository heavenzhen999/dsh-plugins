/**
 * dsh-prompt-hub — host 半区入口（服务装配与端点注册都发生在这一处）。
 *
 * @module dsh-prompt-hub/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { Config } from '../shared/types/index.ts'
import { createPromptService } from './behaviors/prompt-service.ts'
import { createPromptStore } from './behaviors/store.ts'
import { makeRoutes, type PromptHubRoutesDeps } from './routes/index.ts'
import type { PromptHubRouteLogError } from './routes/route-face.ts'

/** 重新导出 schema：loader 从模块根导出读 `Config`，与 `llm-deepseek` 等官方函数式插件同款形态。 */
export { Config } from './behaviors/config.ts'

/** 宿主服务依赖：只有 webServer 是硬依赖（没有它就没有可注册的端点）。 */
export const inject = ['webServer']

/** `ctx.webServer` 的最小面（不 import 宿主包的值，只声明注册动词）。 */
interface WebServerFace {
  register(route: WebRoute): () => void
}

/** `ctx.logger` 的最小面：只用到 warn，且允许整体缺席。 */
interface LoggerFace {
  warn?(message: string): void
}

/** 宿主 context 上本文件用到的非常规成员（结构化收窄，不 `as never`）。 */
interface HostExtras {
  get(name: string): unknown
  logger?: LoggerFace
}

/** 造路由依赖面：词库服务、存储面与日志接缝；不带 `config`：本包唯一的配置项（按钮开关）只由浏览器侧面读，host 路由面不消费任何配置。 */
function buildRouteDeps(ctx: Context): PromptHubRoutesDeps {
  const store = createPromptStore()
  const promptService = createPromptService({ store })

  // 未预期异常只记「端点 / 错误类名」：异常原文既不进响应也不进日志。
  const logError: PromptHubRouteLogError = (message, context) => {
    try {
      ;(ctx as unknown as HostExtras).logger?.warn?.(`${message} path=${context.path}`)
    } catch {
      // 日志失败绝不能影响 HTTP 响应。
    }
  }

  return { promptService, store, logError }
}

/** host 插件体：服务 → 路由（`ctx.effect` 持有回收）；（设置卡与按钮挂摘都在浏览器侧面读同一份快照），保留形参是为了与插件签名一致。 */
export function apply(ctx: Context, _config: Config): void {
  const deps = buildRouteDeps(ctx)
  // 必需服务直接属性读取（`inject` 已声明）；裸 Context（smoke 用例）读到 undefined。
  const webServer: WebServerFace | undefined = ctx.webServer
  // 没有 webServer 就没有可注册的端点：host 侧安静退化，不抛错（smoke 用例在裸 Context 上跑）。
  if (webServer === undefined) return

  ctx.effect(() => {
    const disposers = makeRoutes(deps).routes.map((route) => webServer.register(route))
    return (): void => {
      for (const dispose of disposers) dispose()
    }
  }, 'dsh-prompt-hub: routes')
}
