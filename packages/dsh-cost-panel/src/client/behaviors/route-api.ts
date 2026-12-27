/**
 * 浏览器侧额度路由 REST 封装：三条调用（读、条目写、限制模式写）。
 *
 * @module dsh-cost-panel/client/behaviors/route-api
 */
import { ApiError, INVALID_RESPONSE_CODE, createFetchJson, type TransportOptions } from './http.ts'
import { API_PREFIX } from '../../shared/protocol.ts'
import type {
  LimitMode,
  RouteConfig,
  RouteEntryRequest,
  RouteInstanceOption,
  RouteReadResponse,
  RouteVerdict,
  RouteWriteResponse,
} from '../../shared/route.ts'

export type {
  NewRouteEntry,
  RouteEntryPayload,
  RouteEntryRequest,
  RouteInstanceOption,
  RouteReadResponse,
  RouteWriteResponse,
} from '../../shared/route.ts'
import type { ModelCandidate } from '../../shared/types/index.ts'
import { asObject, isChannelId, isPanelProviderId, isRecord as isObjectItem } from '../../shared/values.ts'

/** `GET /cost-panel/route`（配置与结论的读取面）。 */
export const PATH_ROUTE = `${API_PREFIX}/route`

/** `POST /cost-panel/route/entries`（条目增删改序）。 */
export const PATH_ROUTE_ENTRIES = `${PATH_ROUTE}/entries`

/** `POST /cost-panel/route/limit-mode`（限制模式写入）。 */
export const PATH_ROUTE_LIMIT_MODE = `${PATH_ROUTE}/limit-mode`

/** 条目写操作的四种（ 的 `op` 闭集）。 */
export type RouteEntryOp = 'add' | 'update' | 'remove' | 'move'

/** client 侧额度路由面（面板与实例卡的唯一写入入口）。 */
export interface RouteApiClient {
  getRoute(): Promise<RouteReadResponse>
  postEntry(request: RouteEntryRequest): Promise<RouteWriteResponse>
  /** POST /cost-panel/route/limit-mode（按实例 id 写停用口径）。 */
  postLimitMode(input: { instanceId: string; mode: LimitMode }): Promise<RouteWriteResponse>
}

/** 模型候选行谓词（缺通道标识或空模型名的行不可展示）。 */
function isModelCandidate(value: unknown): value is ModelCandidate {
  const row = asObject(value)
  return isChannelId(row.provider) && typeof row.model === 'string' && row.model !== ''
}

/** 实例选择项谓词（缺 id / 缺通道标识 / 方案未知的行不可选）。 */
function isInstanceOption(value: unknown): value is RouteInstanceOption {
  const row = asObject(value)
  return (
    typeof row.id === 'string' &&
    row.id !== '' &&
    typeof row.label === 'string' &&
    isChannelId(row.sourceProviderId) &&
    isPanelProviderId(row.kind) &&
    (row.broken === undefined || typeof row.broken === 'boolean')
  )
}

/** 建 REST 封装。所有方法只做「取数 + 解包 + 抛 ApiError」，不含缓存、重试或状态迁移 （轮询与状态归 store）。 */
export function createRouteApi(options: TransportOptions = {}): RouteApiClient {
  const fetchJson = createFetchJson(options)

  /** 两个写端点共用的收尾：成功体必须带 `config` 与 `verdict` 两段，否则按 `invalid-response` 抛出——消费方拿到的一定是「新配置 + 同源结论」。 */
  function readWriteResponse(value: Record<string, unknown>, path: string): RouteWriteResponse {
    if (!isObjectItem(value.config) || !isObjectItem(value.verdict)) {
      throw new ApiError(INVALID_RESPONSE_CODE, { detail: `${path} response missing config or verdict` })
    }
    return {
      config: value.config as unknown as RouteConfig,
      verdict: value.verdict as unknown as RouteVerdict,
    }
  }

  async function postWrite(path: string, body: unknown): Promise<RouteWriteResponse> {
    const value = asObject(
      await fetchJson(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
    return readWriteResponse(value, path)
  }

  return {
    async getRoute(): Promise<RouteReadResponse> {
      const value = asObject(await fetchJson(PATH_ROUTE, { method: 'GET' }))
      const { config, verdict } = readWriteResponse(value, PATH_ROUTE)
      return {
        config,
        verdict,
        // 档位以响应的顶层 `tier` 为准（三值：`peak` / `offPeak` / `flat`）；它缺席或不合法（旧 host）时 回落结论里的同名字段。
        tier: value.tier === 'peak' || value.tier === 'offPeak' || value.tier === 'flat' ? value.tier : verdict.tier,
        // 候选与实例是下拉来源：非数组 / 未知行一律丢弃，绝不半解析——残缺行会让弹窗少项。
        models: (Array.isArray(value.models) ? value.models : []).filter(isModelCandidate),
        instances: (Array.isArray(value.instances) ? value.instances : [])
          .filter(isInstanceOption)
          .map((option) => ({ ...option, broken: option.broken === true })),
      }
    },

    async postEntry(request: RouteEntryRequest): Promise<RouteWriteResponse> {
      return postWrite(PATH_ROUTE_ENTRIES, request)
    },

    async postLimitMode(input: { instanceId: string; mode: LimitMode }): Promise<RouteWriteResponse> {
      return postWrite(PATH_ROUTE_LIMIT_MODE, { instanceId: input.instanceId, mode: input.mode })
    },
  }
}
