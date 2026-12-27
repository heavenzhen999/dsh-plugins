/**
 * 路由结论的内存态与对外投影白名单：整份覆盖写、直读、不落盘（重启后首次重算补齐）。
 *
 * @module dsh-cost-panel/host/behaviors/route-store
 */
import type { RouteEntryVerdict, RouteRecommendation, RouteVerdict } from '../../shared/route.ts'

/** 结论的对外字段白名单（顺序即文档顺序，比对时先排序）。 */
export const ROUTE_VERDICT_FIELDS = ['tier', 'entriesEmpty', 'recommended', 'skipped'] as const

/** 推荐档位的字段白名单（`reasoningEffort` 同样「没给就不出现」）。 */
export const ROUTE_RECOMMENDATION_FIELDS = ['entryId', 'instanceLabel', 'model', 'reasoningEffort'] as const

/** 跳过行的字段白名单（只有条目 id 与原因，不带额度数据）。 */
export const ROUTE_ENTRY_VERDICT_FIELDS = ['entryId', 'skipReason'] as const

function projectRecommendation(recommendation: RouteRecommendation): RouteRecommendation {
  const projected: RouteRecommendation = {
    entryId: recommendation.entryId,
    instanceLabel: recommendation.instanceLabel,
    model: recommendation.model,
  }
  // 思考等级只在条目给了时才带出：不伪造默认档（与判定链同一口径）。
  if (recommendation.reasoningEffort !== undefined) projected.reasoningEffort = recommendation.reasoningEffort
  return projected
}

/** 结论投影：按白名单**重建**一份结论，而不是挑掉已知的敏感键。 */
export function projectRouteVerdict(verdict: RouteVerdict): RouteVerdict {
  const skipped: RouteEntryVerdict[] = []
  for (const row of verdict.skipped) skipped.push({ entryId: row.entryId, skipReason: row.skipReason })

  const projected: RouteVerdict = {
    tier: verdict.tier,
    entriesEmpty: verdict.entriesEmpty,
    skipped,
  }
  if (verdict.recommended !== undefined) projected.recommended = projectRecommendation(verdict.recommended)
  return projected
}

/** 结论内存态依赖面（全部由组合根注入）。 */
export interface RouteStoreDeps {
  compute(): RouteVerdict
}

/** 结论内存态对外入口。 */
export interface RouteStore {
  /** 覆盖写：整份替换最近一次结论（不做字段合并，旧 `recommended` 不残留）。 */
  update(verdict: RouteVerdict): RouteVerdict
  /** 直读最近一次结论的副本；尚未重算过 = `undefined`（结论不落盘，不读盘上残留）。 */
  current(): RouteVerdict | undefined
  /** 现算一次并覆盖写（刷新链与写操作的唯一重算入口）。同步：判定链纯函数且不读时钟，故调用方拿到返回值时结论已就位——`POST /route/entries` 因此能在同一请求内「落配置 → 重算 → 覆盖 → 回传」。 */
  recompute(): RouteVerdict
}

/** 建一份结论内存态（组合根持有一份 = 每进程单例，同一实例注入工具面与端点面）。 */
export function createRouteStore(deps: RouteStoreDeps): RouteStore {
  let latest: RouteVerdict | undefined

  /** 内部存放与对外返回都走投影：进入与出去各重建一次，消费方改不到内部对象。 */
  const clone = (verdict: RouteVerdict): RouteVerdict => projectRouteVerdict(verdict)

  return {
    update(verdict: RouteVerdict): RouteVerdict {
      latest = clone(verdict)
      return clone(latest)
    },

    current(): RouteVerdict | undefined {
      return latest === undefined ? undefined : clone(latest)
    },

    recompute(): RouteVerdict {
      latest = clone(deps.compute())
      return clone(latest)
    },
  }
}
