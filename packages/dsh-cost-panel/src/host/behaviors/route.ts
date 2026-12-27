/**
 * 额度路由判定纯函数 `evaluateRoute`：判定次序固定，先损坏实例、再时段声明、后余额。
 *
 * @module dsh-cost-panel/host/behaviors/route
 */
import {
  DEFAULT_LIMIT_MODE,
  type LimitMode,
  type RouteEntry,
  type RouteRecommendation,
  type RouteSkipReason,
  type RouteVerdict,
} from '../../shared/route.ts'
import type { BalanceView, ProviderPriceTierName } from '../../shared/types/index.ts'
import { evaluateWindowQuota, WINDOW_ORDER, type QuotaThresholds } from './quota.ts'

/** 判定所需的实例视图：只带展示与「是否损坏」两项，不携带 provider 配置或凭据。 */
export interface RouteInstanceView {
  id: string
  /** 实例显示名，推荐档位里原样带出。 */
  label: string
  /** 实例已损坏：引用它的条目直接跳过。 */
  broken: boolean
}

/** 判定入参：**全部由调用方注入**，本模块不自己去取任何一份。 */
export interface RouteEvaluationInput {
  entries: readonly RouteEntry[]
  instances: ReadonlyMap<string, RouteInstanceView>
  views: ReadonlyMap<string, BalanceView | undefined>
  limitModes: Readonly<Record<string, LimitMode>>
  thresholds: Readonly<Record<string, QuotaThresholds>>
  /** 当前全局档位；`flat` = 无法判定峰谷（时段声明不再排除条目，一律参与路由）。 */
  tier: ProviderPriceTierName
}

/** 单条目的判定结果：可用（带出实例视图供推荐取显示名），或某个跳过原因（六值域内，不新造窗口语义）。 */
type EntryJudgement = { available: true; instance: RouteInstanceView } | { available: false; reason: RouteSkipReason }

function skip(reason: RouteSkipReason): EntryJudgement {
  return { available: false, reason }
}

/** 条目时段声明是否覆盖当前档位：`both` 两段都参与。`flat`（无法判定峰谷）下恒通过：判不了峰谷就不认「仅闲时」「仅忙时」声明，时段声明不再 排除条目，一律参与路由（用户裁定；`peak` / `offPeak` 两档仍按声明逐个比对）。 */
function windowMatches(entry: RouteEntry, tier: ProviderPriceTierName): boolean {
  if (tier === 'flat') return true
  return entry.window === 'both' || entry.window === tier
}

function judgeEntry(entry: RouteEntry, input: RouteEvaluationInput): EntryJudgement {
  const instance = input.instances.get(entry.instanceId)
  if (instance === undefined || instance.broken) return skip('instance-broken')

  if (!windowMatches(entry, input.tier)) return skip('out-of-window')

  // 3. 还没有任何余额视图 = 额度状态缺失，不是「不可用」。
  const view = input.views.get(entry.instanceId)
  if (view === undefined) return skip('status-missing')

  if (view.status === 'unauthorized') return skip('unavailable')

  // 5. 其余非 ok 状态同样是「没有状态」：`no-credentials` / `error` / `disabled` 都不构成 「确实不可用」的结论（沿用既有降级口径）。
  if (view.status !== 'ok') return skip('status-missing')

  // 6. `status = ok` 却一个窗口都没数据时分流（判定表「绝对余额制」两行）：
  // - 绝对余额制实例（只有 `remaining` / `total`，没有百分比窗口）：没有可判的窗口判据，
  // 余额 > 0 即视为可用；余额见底按档判到限 / 不可用。
  // - 其余实例（端点可用但无用量窗）：仍是「没数据」。
  // `fetchedAt === 0`（从未成功抓取）走 `fetch-failed`，两档同判缺失——哨兵值不当可用。
  const evaluation = evaluateWindowQuota(view, input.thresholds[entry.instanceId])
  const mode = input.limitModes[entry.instanceId] ?? DEFAULT_LIMIT_MODE
  if (evaluation.reason === 'fetch-failed') return skip('status-missing')
  if (evaluation.reason === 'no-data') {
    const balance = view.remaining ?? view.total
    if (balance === undefined) return skip('status-missing')
    if (balance > 0) return { available: true, instance }
    return skip(mode === 'threshold' ? 'threshold-reached' : 'unavailable')
  }

  // 7. 全部窗口剩余为 0 = 明确见底：阈值档算到限，不可用档算不可用（判定表倒数第二行）。只有「三个窗口都有数据且都为 0」才算——部分窗口为零时不可用档仍按「其余」放行，缺失的数据不被当成耗尽。
  const allWindowsZero = WINDOW_ORDER.every((dimension) => evaluation.windows[dimension]?.availablePercent === 0)
  if (allWindowsZero) return skip(mode === 'threshold' ? 'threshold-reached' : 'unavailable')

  // 8. 有 `ok` 视图且未见底：两档在此分叉——阈值档看「任一窗口低于下限」，不可用档一律放行。
  if (mode === 'threshold') {
    return evaluation.available ? { available: true, instance } : skip('threshold-reached')
  }
  return { available: true, instance }
}

/** 把条目摊成推荐档位（思考等级只在条目给了时才带出，不伪造默认档）。 */
function recommendOf(entry: RouteEntry, instance: RouteInstanceView): RouteRecommendation {
  const recommendation: RouteRecommendation = {
    entryId: entry.id,
    instanceLabel: instance.label,
    model: entry.model,
  }
  if (entry.reasoningEffort !== undefined) recommendation.reasoningEffort = entry.reasoningEffort
  return recommendation
}

/** 判定整份优先级列表：按顺序取第一条可用条目作推荐，其余给出跳过原因；逐条完整评估、不短路。 */
export function evaluateRoute(input: RouteEvaluationInput): RouteVerdict {
  const skipped: RouteVerdict['skipped'] = []
  let recommended: RouteRecommendation | undefined

  for (const entry of input.entries) {
    const judged = judgeEntry(entry, input)
    if (judged.available) {
      // 第一条自身可用的成为推荐；其后的可用条目位次更靠后，记 `lower-priority`。
      if (recommended === undefined) {
        recommended = recommendOf(entry, judged.instance)
      } else {
        skipped.push({ entryId: entry.id, skipReason: 'lower-priority' })
      }
      continue
    }
    // 自身跳过的条目照出自身原因；`skipped` 的顺序与输入顺序一致。
    skipped.push({ entryId: entry.id, skipReason: judged.reason })
  }

  const verdict: RouteVerdict = {
    tier: input.tier,
    entriesEmpty: input.entries.length === 0,
    skipped,
  }
  if (recommended !== undefined) verdict.recommended = recommended
  return verdict
}
