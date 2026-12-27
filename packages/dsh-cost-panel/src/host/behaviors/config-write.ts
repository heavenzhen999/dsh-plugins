/**
 * 实例数组与路由配置的写面：两个写都只经领域存储（`CostPanelDomainStore`），成功后再通知一次提交。
 *
 * @module dsh-cost-panel/host/behaviors/config-write
 */
import type { ConfigProviderInstance } from '../../shared/types/index.ts'
import type { RouteConfig } from '../../shared/route.ts'
import type { CostPanelDomainStore } from './storage-domain.ts'

/** 写面依赖：领域存储的两个写方法 + 可选的提交通知。 */
export interface ConfigWriteDeps {
  /** 领域存储的写方法（本层只消费这两个，不读插件配置、不另开写通路）。 */
  store: Pick<CostPanelDomainStore, 'writeConfigProviders' | 'writeRoute'>
  /** 每次写入成功后的通知（组合根据此重试清旧键）；写入失败不触发。 */
  onCommitted?(): void
}

/** JSON 形状的深拷贝：去掉 `undefined` 值、切断与调用方对象的引用。写面只接受 JSON 兼容数据（宿主 `cloneJsonShaped` 同口径），故这里先归一再交出。 */
function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** 路由配置的写面：`RouteConfig` → 领域记录的 `route` 字段。
 * 接受 / 提交分离：写入口同步受理，端点随后 `settled` 把异步失败转成 `500 write-failed`。 */
export interface RouteConfigWriteSurface {
  /** 发起一次落盘（同步返回 = 已受理；错误经 {@link RouteConfigWriteSurface.settled} 上报）。 */
  write(next: RouteConfig): void
  /** 等**最早一次尚未被等待的**落盘（与发起顺序一一对应）；失败原样抛出（端点据此回 `500 write-failed`）。 */
  settled(): Promise<void>
}

/** 造路由配置的写面：每次 `write` 按发起顺序入队，`settled` 取最靠前的那一次，每个写请求只等自己那次（别人的失败不污染自己的成功）。 */
export function createRouteConfigWriter(deps: ConfigWriteDeps): RouteConfigWriteSurface {
  const pending: Promise<void>[] = []
  return {
    write(next: RouteConfig): void {
      const payload = cloneJson(next)
      const run = (async () => {
        await deps.store.writeRoute(payload)
        notifyCommitted(deps)
      })()
      // 失败不在这里炸（调用方尚未 await）：挂一个空 catch 避免 unhandledRejection，错误经 settled 原样上报，端点才是唯一的报错出口。
      run.catch(() => undefined)
      pending.push(run)
    },
    async settled(): Promise<void> {
      const run = pending.shift()
      if (run !== undefined) await run
    },
  }
}

/** 造实例数组的写面：`next` → 领域记录的 `configProviders` 字段。
 * 失败语义（一律原样上抛，端点回 `write-failed`）：领域未就绪 / 形状校验失败 / 后端持久化失败。 */
export function createConfigProvidersWriter(deps: ConfigWriteDeps): (next: ConfigProviderInstance[]) => Promise<void> {
  return async (next) => {
    await deps.store.writeConfigProviders(cloneJson(next))
    notifyCommitted(deps)
  }
}

/** 成功写后的提交通知：钩子自身的异常不改写「已落盘」这一结论（清旧键的重试与告警由迁移层自管），故就地吞掉。 */
function notifyCommitted(deps: ConfigWriteDeps): void {
  try {
    deps.onCommitted?.()
  } catch {
    // 通知只影响清旧键的重试时机，不影响本次写入结果。
  }
}
