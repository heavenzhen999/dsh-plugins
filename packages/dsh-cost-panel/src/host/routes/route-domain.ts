/**
 * 路由面共用领域逻辑：路径常量、出参形状、换算、结论求值与落盘提交（两个及以上动作共用的一律落这里）。
 *
 * @module dsh-cost-panel/host/routes/route-domain
 */
import type { ServerResponse } from 'node:http'
import type {
  BalanceView,
  ConfigValues,
  ChannelId,
  ModelCandidate,
  ProviderPriceTierName,
  WindowDimension,
  WindowUsage,
} from '../../shared/types/index.ts'
import { API_PREFIX, type InstanceQuotaStatus, type InstanceQuotaView } from '../../shared/protocol.ts'
import {
  type LimitMode,
  type RouteConfig,
  type RouteVerdict,
  type RouteWriteResponse,
  isLimitMode,
  isRouteWindow,
} from '../../shared/route.ts'
import { DEFAULT_IDLE_BUSY, tierAt } from '../behaviors/pricing.ts'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { PROVIDER_PRESETS } from '../behaviors/pricing-table.ts'
import { normalizeThresholds, type QuotaThresholds } from '../behaviors/quota.ts'
import { evaluateRoute, type RouteInstanceView } from '../behaviors/route.ts'
import type { NewRouteEntry, RouteConfigStore, RouteEntryPatch } from '../behaviors/route-config.ts'
import type { RouteStore } from '../behaviors/route-store.ts'
import { isInstanceDiscovered, type HarnessActiveProviders } from '../behaviors/harness-providers.ts'
import { sendError, type CostPanelRoutesDeps, type ModelCatalogLike } from './route-face.ts'
import { asRecord as asObject, isNonEmptyString as nonEmptyString } from '../../shared/values.ts'
export { asRecord as asObject } from '../../shared/values.ts'

export type { RouteInstanceOption, RouteReadResponse, RouteWriteResponse } from '../../shared/route.ts'

/** `GET` 读取面（配置 + 结论 + 当前时段 + 候选）：常量在 host 侧自持，两侧一致性由用例里的字面值断言钉住。 */
export const PATH_ROUTE = `${API_PREFIX}/route`

/** 条目增删改序。 */
export const PATH_ROUTE_ENTRIES = `${PATH_ROUTE}/entries`

/** 按实例写入限制模式。 */
export const PATH_ROUTE_LIMIT_MODE = `${PATH_ROUTE}/limit-mode`

// 出参形状（host 侧镜像 `client/behaviors/route-api.ts` 的消费契约）

/** 把能力目录里的思考等级附到候选上。 */
export function attachReasoningEfforts(
  models: readonly ModelCandidate[],
  catalog: ModelCatalogLike | undefined,
): ModelCandidate[] {
  const byKey = new Map<string, Pick<ModelCandidate, 'efforts' | 'defaultEffort'>>()
  for (const group of catalog?.groups ?? []) {
    const provider = group.id
    for (const model of group.models ?? []) {
      const reasoning = model.reasoning
      if (reasoning === undefined) continue
      const efforts = (reasoning.efforts ?? []).filter((effort) => effort.id !== '')
      if (efforts.length === 0) continue
      byKey.set(`${provider}\u0000${model.id}`, {
        efforts: efforts.map((effort) => ({ id: effort.id, name: effort.name })),
        ...(reasoning.defaultEffort === undefined ? {} : { defaultEffort: reasoning.defaultEffort }),
      })
    }
  }
  return models.map((candidate) => {
    const hit = byKey.get(`${candidate.provider}\u0000${candidate.model}`)
    return hit === undefined ? { ...candidate } : { ...candidate, ...hit }
  })
}

/** 判定装配的注入面（组合根提供；测试注入字面量）。 */
export interface RouteEvaluatorDeps {
  getConfig(): ConfigValues
  /** 当前 provider 发现结果（损坏态的判据：关联 provider 是否仍在存在集合里）。 */
  getActive(): HarnessActiveProviders
  /** 逐实例读数（缺省 = 本面没有读数，条目按「额度状态缺失」判定）。 */
  getInstanceQuota?(instanceId: string): InstanceQuotaView | undefined
  /** 计费档判定基准时刻（缺省 `Date.now`）。 */
  now?(): number
  /** 档位测试缝（缺省按 {@link resolveRouteTier} 现算）。 */
  tier?(): ProviderPriceTierName
}

/** 实例读数（`InstanceQuotaStatus`）→ 余额视图状态（`BalanceView.status`）。`loading` 不在 `BalanceView.status` 域内：首轮尚未返回既不是「不可用」也不是「有数据」，按非 `ok` 处理（判定链据此落 `status-missing`），不伪造 `ok`。 */
function balanceStatusOf(status: InstanceQuotaStatus): BalanceView['status'] {
  return status === 'loading' ? 'error' : status
}

function balanceViewOf(instance: { sourceProviderId: ChannelId }, quota: InstanceQuotaView): BalanceView {
  const view: BalanceView = {
    providerId: instance.sourceProviderId,
    currency: quota.currency ?? null,
    status: balanceStatusOf(quota.status),
    fetchedAt: quota.fetchedAt,
  }
  if (quota.windows !== undefined && quota.windows.length > 0) {
    const percentByWindow: Partial<Record<WindowDimension, WindowUsage>> = {}
    for (const window of quota.windows) {
      percentByWindow[window.dimension] = { percentUsed: 100 - window.remainingPercent }
    }
    view.percentByWindow = percentByWindow
  }
  if (quota.remaining !== undefined) view.remaining = quota.remaining
  return view
}

/** 当前档位：复用 `host/behaviors/pricing.ts` 的既有时钟消费者，不新写一份峰谷表；档位是全局单值，窗口来源取首个实例的 `sourceProviderId`，无闲时窗口或无预设 → `flat`（与 `host/routes/state.ts` 的 `tierOf` 同口径）。 */
export function resolveRouteTier(
  instances: readonly { sourceProviderId: ChannelId }[],
  atMs: number,
): ProviderPriceTierName {
  const providerId = instances[0]?.sourceProviderId
  const preset = PROVIDER_PRESETS.find((item) => item.providerId === providerId)
  if (preset === undefined || preset.offPeak === null) return 'flat'
  return tierAt(atMs, DEFAULT_IDLE_BUSY, preset.offPeak)
}

/** 建判定装配：`RouteConfig` → `RouteVerdict`。入参的每一份都由本函数现取，`evaluateRoute` 仍是纯函数；`entries` 在传入判定前再按当前 实例列表过滤一次（`route-config` 的读取投影已剔除悬空条目，这里是同一条不变量的兜底）。 */
export function createRouteEvaluator(
  deps: RouteEvaluatorDeps,
): (routeConfig: RouteConfig, discovery?: HarnessActiveProviders) => RouteVerdict {
  return (routeConfig, discovery) => {
    const instances = deps.getConfig().configProviders
    const known = new Set(instances.map((instance) => instance.id))
    const entries = routeConfig.entries.filter((entry) => known.has(entry.instanceId))
    const tier = deps.tier?.() ?? resolveRouteTier(instances, deps.now?.() ?? Date.now())

    // 空列表的判定**不需要**实例视图与读数（结论恒为 `entriesEmpty`）——故不取发现结果、不逐实例取数。这不是缓存，是「按需取数」：既有的「一次组装一次发现」收敛纪律 （`/state` 组装点只取一次）因此不会被一次空列表重算平白多消费一次。
    if (entries.length === 0) {
      return evaluateRoute({
        entries: [],
        instances: new Map<string, RouteInstanceView>(),
        views: new Map<string, BalanceView | undefined>(),
        limitModes: routeConfig.limitModeByInstance,
        thresholds: {},
        tier,
      })
    }

    // 交进来的快照优先：读组装点据此让候选与损坏态、本结论同源，也不再另发一次发现。
    const active = discovery ?? deps.getActive()
    const instanceViews = new Map<string, RouteInstanceView>()
    const views = new Map<string, BalanceView | undefined>()
    const thresholds: Record<string, QuotaThresholds> = {}
    for (const instance of instances) {
      instanceViews.set(instance.id, {
        id: instance.id,
        label: instance.label,
        // 损坏态与 `/state` 同判：关联 provider 不在发现结果的存在集合里。
        broken: !isInstanceDiscovered(instance, active),
      })
      const quota = deps.getInstanceQuota?.(instance.id)
      views.set(instance.id, quota === undefined ? undefined : balanceViewOf(instance, quota))
      // 阈值取实例自身的三窗口下限，经既有归一（越界/缺键回落默认值）。
      thresholds[instance.id] = normalizeThresholds({
        rolling: instance.thresholds?.rollingMinAvailablePercent,
        weekly: instance.thresholds?.weeklyMinAvailablePercent,
        monthly: instance.thresholds?.monthlyMinAvailablePercent,
      })
    }

    return evaluateRoute({
      entries,
      instances: instanceViews,
      views,
      limitModes: routeConfig.limitModeByInstance,
      thresholds,
      tier,
    })
  }
}

type ParsedEntryWrite =
  | { ok: true; op: 'add'; entry: NewRouteEntry }
  | { ok: true; op: 'update'; entry: RouteEntryPatch }
  | { ok: true; op: 'remove'; id: string }
  | { ok: true; op: 'move'; id: string; delta: -1 | 1 }
  | { ok: false; detail: string }

function invalid(detail: string): { ok: false; detail: string } {
  return { ok: false, detail }
}

/** 校验并归一 `POST /route/entries` 的请求体。只判**结构**：`op` 闭集、各 op 必填字段非空、`delta` 严格 ±1、`window` / `mode` 在枚举内。引用是否存在（条目 id / 实例 id）留给调用方——那是 200 幂等空操作与 409 的分界。 */
export function parseEntryWrite(body: Record<string, unknown>): ParsedEntryWrite {
  const op = body['op']
  if (op !== 'add' && op !== 'update' && op !== 'remove' && op !== 'move') {
    return invalid(`op must be one of add / update / remove / move (got ${JSON.stringify(op)})`)
  }
  const entry = asObject(body['entry'])
  if (entry === undefined) return invalid('entry must be a JSON object')

  if (op === 'add') {
    const instanceId = entry['instanceId']
    const model = entry['model']
    if (!nonEmptyString(instanceId)) return invalid('entry.instanceId must be a non-empty string')
    if (!nonEmptyString(model)) return invalid('entry.model must be a non-empty string')
    const window = entry['window']
    if (window !== undefined && !isRouteWindow(window)) {
      return invalid('entry.window must be one of offPeak / peak / both')
    }
    const reasoningEffort = entry['reasoningEffort']
    if (reasoningEffort !== undefined && typeof reasoningEffort !== 'string') {
      return invalid('entry.reasoningEffort must be a string when given')
    }
    const parsed: NewRouteEntry = { instanceId, model }
    if (window !== undefined) parsed.window = window
    if (reasoningEffort !== undefined) parsed.reasoningEffort = reasoningEffort
    return { ok: true, op, entry: parsed }
  }

  const id = entry['id']
  if (!nonEmptyString(id)) return invalid('entry.id must be a non-empty string')

  if (op === 'remove') return { ok: true, op, id }

  if (op === 'move') {
    const delta = entry['delta']
    if (delta !== -1 && delta !== 1) return invalid('entry.delta must be -1 or 1')
    return { ok: true, op, id, delta }
  }

  // update：只覆盖**给出**的字段（未声明的字段不参与覆盖，避免一次改模型顺手清掉时段）。
  const patch: RouteEntryPatch = { id }
  const instanceId = entry['instanceId']
  if (instanceId !== undefined) {
    if (!nonEmptyString(instanceId)) return invalid('entry.instanceId must be a non-empty string when given')
    patch.instanceId = instanceId
  }
  const model = entry['model']
  if (model !== undefined) {
    if (!nonEmptyString(model)) return invalid('entry.model must be a non-empty string when given')
    patch.model = model
  }
  const window = entry['window']
  if (window !== undefined) {
    if (!isRouteWindow(window)) return invalid('entry.window must be one of offPeak / peak / both')
    patch.window = window
  }
  const reasoningEffort = entry['reasoningEffort']
  if (reasoningEffort !== undefined) {
    if (typeof reasoningEffort !== 'string') return invalid('entry.reasoningEffort must be a string when given')
    // 空串 = 清除该字段（该模型默认档），归一化交给 `route-config`。
    patch.reasoningEffort = reasoningEffort
  }
  return { ok: true, op, entry: patch }
}

type ParsedLimitModeWrite = { ok: true; instanceId: string; mode: LimitMode } | { ok: false; detail: string }

/** 校验并归一 `POST /route/limit-mode` 的请求体。 */
export function parseLimitModeWrite(body: Record<string, unknown>): ParsedLimitModeWrite {
  const instanceId = body['instanceId']
  if (!nonEmptyString(instanceId)) return invalid('instanceId must be a non-empty string')
  const mode = body['mode']
  if (!isLimitMode(mode)) return invalid('mode must be one of threshold / unavailable')
  return { ok: true, instanceId, mode }
}

interface RouteSurface {
  routeConfig: RouteConfigStore
  routeStore: RouteStore
  /** 第二入参是发现快照：读端点交进本次组装那一份，写端点不交（按缓存快照判定）。 */
  evaluate(routeConfig: RouteConfig, discovery?: HarnessActiveProviders): RouteVerdict
}

/** 取路由依赖三元组；缺任一项返回 undefined（端点回 500）。 */
export function surfaceOf(deps: CostPanelRoutesDeps): RouteSurface | undefined {
  if (deps.routeConfig === undefined || deps.routeStore === undefined || deps.evaluateRoute === undefined) {
    return undefined
  }
  return { routeConfig: deps.routeConfig, routeStore: deps.routeStore, evaluate: deps.evaluateRoute }
}

interface RouteWriteSurface extends RouteSurface {
  awaitWrite(): Promise<void>
}

/** 取写端点依赖；缺任一项返回 undefined（端点回 `500 internal-error`）。落盘等待面与另外三项**同档**：它缺失时端点没有「本次落盘成没成」的判据，按缺省跳过只会 把真实的异步落盘失败静默回成 200——同一类「漏装配即丢错误面」的通道，一律 fail-closed。 */
export function writeSurfaceOf(deps: CostPanelRoutesDeps): RouteWriteSurface | undefined {
  const surface = surfaceOf(deps)
  const awaitWrite = deps.awaitRouteWrite
  if (surface === undefined || awaitWrite === undefined) return undefined
  return { ...surface, awaitWrite }
}

/** 该实例 id 是否在当前实例列表里（409 的判据）。 */
export function instanceExists(deps: CostPanelRoutesDeps, instanceId: string): boolean {
  return (deps.getConfig().configProviders ?? []).some((instance) => instance.id === instanceId)
}

/** 写操作收尾：等落盘 → 重算 → 覆盖内存态 → 回传。 */
export async function commitWrite(res: ServerResponse, surface: RouteWriteSurface, next: RouteConfig): Promise<void> {
  try {
    await surface.awaitWrite()
  } catch {
    sendError(res, 'write-failed')
    return
  }
  try {
    const verdict = surface.routeStore.update(surface.evaluate(next))
    const payload: RouteWriteResponse = { config: next, verdict }
    writeJson(res, 200, payload)
  } catch {
    sendError(res, 'internal-error')
  }
}
