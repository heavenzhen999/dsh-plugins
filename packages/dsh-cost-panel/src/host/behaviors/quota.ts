/**
 * 三窗口额度判定纯函数真源（零 IO）：阈值由调用方注入，故额度路由可直接复用同一判据。判定次序与口径已对外确认，不得改动。
 *
 * @module dsh-cost-panel/host/behaviors/quota
 */
import {
  type BalanceView,
  type ConfigProviderRow,
  type QuotaThresholds,
  type WindowDimension,
} from '../../shared/types/index.ts'
import { DEFAULT_QUOTA_THRESHOLDS } from '../../shared/constants.ts'

export { DEFAULT_QUOTA_THRESHOLDS } from '../../shared/constants.ts'
export type { QuotaThresholds } from '../../shared/types/index.ts'

/** 窗口枚举顺序 = 判定顺序（`reason` 取**第一个**命中的窗口）。 */
export const WINDOW_ORDER: readonly WindowDimension[] = ['rolling', 'weekly', 'monthly']

/** 单窗口判定结果（有数据的窗口才出现；无数据的窗口**整个键省略**）。 */
export interface QuotaWindowResult {
  usedPercent: number
  availablePercent: number
  minAvailablePercent: number
  ok: boolean
}

/** 判定结论的机器可读原因（枚举，调用方按此分流）。 */
export type QuotaReason =
  | 'ok'
  | 'rolling-exhausted'
  | 'weekly-exhausted'
  | 'monthly-exhausted'
  | 'no-data'
  | 'fetch-failed'

/** 三个窗口的结果集（无数据的窗口省略该键）。 */
export type QuotaWindows = Partial<Record<WindowDimension, QuotaWindowResult>>

/** 判定结果的白名单形状：消费方（额度路由）只读 `windows` 与生效阈值，不读原始视图。 */
export interface QuotaEvaluation {
  /** 必需：还有空闲额度 = true。**无法判定时同样为 false**（保守侧）。 */
  available: boolean
  reason: QuotaReason
  /** 可选：host 视图的 `status` 原样（有视图时带上，便于区分「没抓成功」与「没数据」）。 */
  sourceStatus?: string
  thresholds: QuotaThresholds
  /** 必需：逐窗口结果（无数据的窗口省略键）。 */
  windows: QuotaWindows
  /** 可选：上次**成功**抓取的 epoch ms；没数据时省略（**不填 0**）。 */
  fetchedAt?: number
}

/** 维度 → `reason` 文案（避免字符串拼接绕过类型检查）。 */
const EXHAUSTED_REASON: Record<WindowDimension, QuotaReason> = {
  rolling: 'rolling-exhausted',
  weekly: 'weekly-exhausted',
  monthly: 'monthly-exhausted',
}

function clampThreshold(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(100, Math.max(0, value))
}

/** 阈值归一（缺省 / 非法回落默认，越界钳制 `[0,100]`）。入参类型是 `Partial`：schema 有默认值，但**手改配置文件**与老版本残留配置 都可能给到半截或越界的值，故判定侧不假设调用方已经校验过。 */
export function normalizeThresholds(thresholds?: Partial<QuotaThresholds>): QuotaThresholds {
  return {
    rolling: clampThreshold(thresholds?.rolling, DEFAULT_QUOTA_THRESHOLDS.rolling),
    weekly: clampThreshold(thresholds?.weekly, DEFAULT_QUOTA_THRESHOLDS.weekly),
    monthly: clampThreshold(thresholds?.monthly, DEFAULT_QUOTA_THRESHOLDS.monthly),
  }
}

/** 从 provider 配置行取生效阈值（与既有 `progressDimensionOf` 同风格：缺省 / 非法回落默认值，越界钳制）。 */
export function quotaThresholdsOf(row: ConfigProviderRow | undefined): QuotaThresholds {
  const quota = row?.quota
  return normalizeThresholds({
    rolling: quota?.rollingMinAvailablePercent,
    weekly: quota?.weeklyMinAvailablePercent,
    monthly: quota?.monthlyMinAvailablePercent,
  })
}

/** 判定一份余额视图的三窗口是否还有空闲额度（provider 无关的通用判据）。 */
export function evaluateWindowQuota(
  view: BalanceView | undefined,
  thresholds?: Partial<QuotaThresholds>,
  now?: number,
): QuotaEvaluation {
  // 有意未使用：口径里没有任何一项依赖「现在几点」（见文档注释）。
  void now
  const effective = normalizeThresholds(thresholds)

  if (view === undefined) {
    // 视图缺失 = 还没有任何数据（还没抓过 / 该家不在面板里）——不是「抓取失败」。
    return { available: false, reason: 'no-data', thresholds: effective, windows: {} }
  }

  if (view.status !== 'ok' || view.fetchedAt === 0) {
    // 抓取失败 / 从未成功：保守侧一律 `false`，但 reason 与 sourceStatus 让调用方 能把它与「真的额度不够」区分开（`available` 本身仍是二值布尔，不自造第三态）。
    return {
      available: false,
      reason: 'fetch-failed',
      sourceStatus: view.status,
      thresholds: effective,
      windows: {},
    }
  }

  const windows: QuotaWindows = {}
  for (const dimension of WINDOW_ORDER) {
    const usedPercent = view.percentByWindow?.[dimension]?.percentUsed
    // 该窗无数据 / 百分比非法：跳过（键省略），不影响其余窗。
    if (typeof usedPercent !== 'number' || !Number.isFinite(usedPercent)) continue
    const availablePercent = 100 - usedPercent
    const minAvailablePercent = effective[dimension]
    windows[dimension] = {
      usedPercent,
      availablePercent,
      minAvailablePercent,
      // 严格小于才不可用：恰好等于阈值算可用。
      ok: availablePercent >= minAvailablePercent,
    }
  }

  if (WINDOW_ORDER.every((dimension) => windows[dimension] === undefined)) {
    // status=ok 但一个窗口都没数据（端点可用、无用量窗）：同样是「没数据」。
    return {
      available: false,
      reason: 'no-data',
      sourceStatus: view.status,
      thresholds: effective,
      windows,
    }
  }

  let reason: QuotaReason = 'ok'
  for (const dimension of WINDOW_ORDER) {
    const window = windows[dimension]
    if (window !== undefined && !window.ok) {
      reason = EXHAUSTED_REASON[dimension]
      break
    }
  }

  const out: QuotaEvaluation = {
    available: reason === 'ok',
    reason,
    sourceStatus: view.status,
    thresholds: effective,
    windows,
  }
  // 没数据时省略 `fetchedAt`（**不填 0**）：`0` 是「从未成功」的哨兵值，不是时间。
  if (typeof view.fetchedAt === 'number' && view.fetchedAt !== 0) out.fetchedAt = view.fetchedAt
  return out
}
