/**
 * 路由面动作文件（`dsh-cost-panel`）：`POST /api/dsh-cost-panel/refresh`。
 *
 * @module dsh-cost-panel/host/routes/refresh
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type { ChannelId } from '../../shared/types/index.ts'
import { PATH_REFRESH } from '../../shared/protocol.ts'
import { createMethodGuard, sendError, type CostPanelRoutesDeps } from './route-face.ts'
import { buildInstanceViews } from './state.ts'

/** `/refresh` 的 `?provider=` 解析：只按「非空字符串」校验，通道不限预置五家；不认识的通道由刷新链回「本轮无变化」。 */
function providerQuery(url: string | undefined): ChannelId | undefined {
  const raw = new URL(url ?? '', 'http://localhost').searchParams.get('provider')
  if (raw === null || raw.length === 0) return undefined
  return raw
}

/** 单条路由装配：`POST /refresh` → 200 `{ ok, balances }`（本动作唯一路由定义）。 */
export function makeRefreshRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['POST'])
  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return
    const providerId = providerQuery(req.url)
    try {
      const balances = providerId === undefined ? await deps.refreshNow() : await deps.refreshProvider(providerId)
      // 逐实例投影与 `/state` 同一份组装（`buildInstanceViews`）：读数挂在实例上，三面（设置卡当前值 / 额度条 / 详情）读的是同一个对象。发现结果每请求取一次（与 `/state` 同一份判据），让本回包里的 `broken` 与新读数 同帧落地：否则 store 用本回包覆盖实例数组时会把损坏标记冲掉。
      const instances = await buildInstanceViews(deps.getConfig().configProviders ?? [], deps, deps.getActive())
      writeJson(res, 200, { ok: true, balances, instances })
    } catch {
      sendError(res, 'internal-error')
    }
  }
  return { kind: 'exact', path: PATH_REFRESH, handler }
}
