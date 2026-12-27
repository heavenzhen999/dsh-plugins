/**
 * client 半区模块单例读取口：REST client 与 store 当前快照。
 *
 * @module dsh-cost-panel/client/behaviors/runtime
 */
import { createApiClient, type ApiClient } from './api.ts'
import { getCostPanelStore, type CostPanelStore } from './store.ts'

/** module-scope REST client（设置卡的「刷新」按钮经 getApi 取用）。 */
let api: ApiClient | undefined

function ensureApi(): ApiClient {
  api ??= createApiClient()
  return api
}

/** 读 REST client（供各 UI 模块的 register(ctx, deps) 消费）。 */
export function getApi(): ApiClient {
  return ensureApi()
}

/** 读 store 单例（供各 UI 模块的 `register(ctx, deps)` 消费）。未装配（apply 前 / dispose 后）返回 undefined。 */
export function getStore(): CostPanelStore | undefined {
  return getCostPanelStore()
}
