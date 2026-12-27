/**
 * 实例读数的三面共用渲染投影：窗口路与金额路各只有一个「能否落地」判据，都在本模块。
 *
 * @module dsh-cost-panel/client/behaviors/instance-quota
 */
import type { Currency, WindowDimension } from '../../shared/types/index.ts'
import type { InstanceQuotaStatus, InstanceQuotaView, InstanceStateView } from '../../shared/protocol.ts'
import { KEY, type CostPanelKey } from '../i18n/index.ts'
import { REASON_NO_ENDPOINT } from '../../shared/protocol.ts'

/** 本模块的翻译函数面：键域取本包字典（`CostPanelKey`），不需要插值。 */
export type QuotaT = (key: CostPanelKey) => string

/** 额度读数的取数结论（与 {@link InstanceQuotaStatus} 同一份闭集）：`loading` / `disabled` 都不是失败，也不代表零额度。 */
export type StripQuotaStatus = InstanceQuotaStatus

/** 投影里的单窗口读数。 */
export interface StripWindowReading {
  /** 窗口维度（决定短名与取哪一条阈值）。 */
  dimension: WindowDimension
  /** 该窗口的**剩余**百分比（0–100）。 */
  remainingPercent?: number
}

/** 单个实例的额度读数投影（渲染面消费的形状）。`status` 与 host 的 `InstanceQuotaView.status` 同域；`reason` 已经过字典翻译 （host 只下发 code，文案在 client 侧），故渲染面直接写进次行即可。 */
export interface StripQuotaReading {
  status: StripQuotaStatus
  /** 取不到数时的**展示原因**（如「读取失败」）。 */
  reason?: string
  /** 最近一次成功刷新的时间（epoch ms）；`0` = 从未成功（时间位写破折号）。 */
  fetchedAt: number
  /** 订阅窗口类通道的逐窗口剩余（顺序即渲染顺序）；绝对余额类通道为空。 */
  windows?: readonly StripWindowReading[]
  /** 只有剩余金额的额度档（Command Code 月度 credits），按金额追加在读数行尾。 */
  monthlyRemaining?: number
  /** 绝对余额类通道的金额文本（币种符号已按字典拼好，如 `¥82.40`）。 */
  amountText?: string
}

/** 设置卡「当前值」列的列位：三个订阅窗口之一，或绝对余额。与设置卡次行的单元格一一对应（`data-thr-cell` 的 `rolling` / `weekly` / `monthly` / `balance`），故列位本身就是维度名，不再另立一套映射。 */
export type ReadoutColumn = WindowDimension | 'balance'

/** 状态 → 原因文案键（`loading` / `disabled` 不列；失败态各占一行、互不同值，损坏的文案是卡片上的「已损坏」）。 */
const REASON_KEY: Partial<Record<InstanceQuotaStatus, CostPanelKey>> = {
  'no-credentials': KEY.panelNoCredentials,
  unauthorized: KEY.panelUnauthorized,
  error: KEY.panelError,
}

function reasonKeyOf(quota: InstanceQuotaView): CostPanelKey | undefined {
  if (quota.status === 'error' && quota.reason === REASON_NO_ENDPOINT) return KEY.panelNoReadout
  return REASON_KEY[quota.status]
}

/** 百分比文本（截断取整：`94.92469138` → `94%`，不四舍五入）。 */
export function formatPercent(percent: number): string {
  return `${Math.trunc(percent)}%`
}

/** 币种符号（字典值：CNY = `¥` / USD = `$`；品牌与符号不翻译，走 locale 键是为了 本包「组件零硬编码文案」那条纪律）。 */
function currencySymbolOf(t: QuotaT, currency: Currency): string {
  return t(currency === 'CNY' ? KEY.chipCurrencyCNY : KEY.chipCurrencyUSD)
}

/** 金额文本（`¥82.40`）。 */
export function amountTextOf(t: QuotaT, quota: InstanceQuotaView): string | undefined {
  if (quota.remaining === undefined || !Number.isFinite(quota.remaining)) return undefined
  if (quota.currency === undefined) return undefined
  return `${currencySymbolOf(t, quota.currency)}${quota.remaining.toFixed(2)}`
}

/** 绝对金额「能不能落地」的唯一判据（设置卡 `balance` 列与额度条 / 详情金额行共用）：读数存在且本轮结论为 `ok`，两处渲染点不各自再比一次。 */
export function usableAmountTextOf(t: QuotaT, quota: InstanceQuotaView | undefined): string | undefined {
  if (quota === undefined || quota.status !== 'ok') return undefined
  return amountTextOf(t, quota)
}

/** host 读数 → 渲染面读数（额度条与详情共用；设置卡另走 {@link readoutCellText}）：只做 code → 文案与原始量 → 文本，不判档位、不着色。 */
export function stripReadingOf(t: QuotaT, quota: InstanceQuotaView | undefined): StripQuotaReading | undefined {
  if (quota === undefined) return undefined
  const reasonKey = reasonKeyOf(quota)
  const amountText = usableAmountTextOf(t, quota)
  const windows = quota.windows ?? []
  return {
    status: quota.status,
    fetchedAt: quota.fetchedAt,
    ...(reasonKey === undefined ? {} : { reason: t(reasonKey) }),
    ...(windows.length === 0 ? {} : { windows }),
    ...(amountText === undefined ? {} : { amountText }),
  }
}

/** 按实例 id 从实例集合取该实例的读数投影 —— 额度条与详情 `quotaOf` 的**唯一实现**。生产接线（`client/index.ts` 的 `quotaOf`）与本包的三面一致性用例共用本函数，故 「怎么按 id 查一条读数」只有一处：查不到实例 / 该实例本面无读数都返回 `undefined` （渲染面按无数据态，不是零额度）。 */
export function instanceReadingOf(
  t: QuotaT,
  instances: readonly InstanceStateView[],
  instanceId: string,
): StripQuotaReading | undefined {
  const instance = instances.find((entry) => entry.id === instanceId)
  return instance === undefined ? undefined : stripReadingOf(t, instance.quota)
}

/** 判定所需的最小读数面：host 的 `InstanceQuotaView`（设置卡）与渲染投影 `StripQuotaReading`（额度条 / 详情）都满足本形状。 */
export interface QuotaWindowsFace {
  status: InstanceQuotaStatus
  /** 逐窗口剩余百分比（可缺、可为 `undefined`）。 */
  windows?: readonly { dimension: WindowDimension; remainingPercent?: number }[] | undefined
}

/** 一档**可用**的窗口读数（`status === 'ok'` 且该窗口带有限剩余百分比）。 */
export interface UsableWindow {
  dimension: WindowDimension
  /** 该窗口的剩余百分比（0–100，host 已换算好）。 */
  remainingPercent: number
}

/** 逐窗口「本面有没有可用读数」的**唯一判据**（设置卡当前值列、额度条、详情三面共用）。 */
export function usableWindowsOf(reading: QuotaWindowsFace | undefined): readonly UsableWindow[] {
  if (reading === undefined || reading.status !== 'ok') return []
  const usable: UsableWindow[] = []
  for (const window of reading.windows ?? []) {
    const remainingPercent = window.remainingPercent
    if (typeof remainingPercent !== 'number' || !Number.isFinite(remainingPercent)) continue
    usable.push({ dimension: window.dimension, remainingPercent })
  }
  return usable
}

/** 设置卡「当前值」单元格的文本。判据只有一条前置门：**本轮结论不是 `ok` 就写破折号**（加载中 / 无凭据 / 无公开接口 / 取数失败 / 损坏未取数一律如此），绝不用 `0` 顶替「没数据」——那会把「读不到」读成「零额度」。 */
export function readoutCellText(t: QuotaT, quota: InstanceQuotaView | undefined, column: ReadoutColumn): string {
  const dash = t(KEY.panelUnavailable)
  if (column === 'balance') return usableAmountTextOf(t, quota) ?? dash
  const window = usableWindowsOf(quota).find((entry) => entry.dimension === column)
  return window === undefined ? dash : formatPercent(window.remainingPercent)
}
