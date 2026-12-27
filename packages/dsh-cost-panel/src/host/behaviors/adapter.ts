/**
 * 余额适配器共享工具：失败视图构造、金额与币种解析、错误归一。
 *
 * @module dsh-cost-panel/host/behaviors/adapter
 */
import type {
  BalanceView,
  ChannelCode,
  ChannelId,
  Currency,
  ReadingSchemeId,
  WindowDimension,
} from '../../shared/types/index.ts'
import { BalanceHttpError } from './http.ts'
import { REASON_NO_ENDPOINT } from '../../shared/protocol.ts'

/** 适配器失败状态（`ok` / `disabled` 由成功路径或调度层产生）。 */
export type AdapterFailureStatus = Extract<ChannelCode, 'no-credentials' | 'unauthorized' | 'error'>

/** 未配置凭据的 reason code。 */
export const REASON_NO_CREDENTIALS = 'no-credentials'

export { REASON_NO_ENDPOINT }

/** 适配器上下文的方案侧输入：只含方案标识（端点一律从 `ctx.baseUrl` 取）。 */
export interface AdapterScheme {
  readonly scheme: ReadingSchemeId
}

/** 适配器运行上下文：由 registry 组装，不含任何 env/配置读取逻辑。 */
export interface AdapterContext {
  channelId: ChannelId
  spec: AdapterScheme
  apiKey: string
  baseUrl: string
  timeoutMs: number
  fetchImpl: typeof fetch
  now: () => number
  /** 主进度条维度（`providers[p].progress.dimension`）；缺省由适配器回落 `rolling`。 */
  dimension?: WindowDimension
}

/** 统一失败视图：`fetchedAt: 0`（从未成功）。 */
export function failureView(channelId: ChannelId, status: AdapterFailureStatus, reason?: string): BalanceView {
  const view: BalanceView = { providerId: channelId, currency: null, status, fetchedAt: 0 }
  if (reason !== undefined) view.reason = reason
  return view
}

/** 成功视图：调用方补齐数值字段（total/used/percentUsed/resetsAt）。 */
export function okView(
  channelId: ChannelId,
  currency: Currency | null,
  fetchedAt: number,
  fields: Partial<Pick<BalanceView, 'total' | 'used' | 'percentUsed' | 'resetsAt'>> = {},
): BalanceView {
  return { providerId: channelId, currency, status: 'ok', fetchedAt, ...fields }
}

/** 金额解析：字符串金额（deepseek）与数字都接受，NaN/非数 → undefined。 */
export function parseAmount(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

/** 币种归一：只认 `CNY`/`USD`，其余（含缺省）→ null。 */
export function asCurrency(value: unknown): Currency | null {
  return value === 'CNY' || value === 'USD' ? value : null
}

/** 把适配器抛出的任意错误归一成失败视图（凭据永不出现在 reason/message）。 */
export function toFailure(channelId: ChannelId, error: unknown): BalanceView {
  if (error instanceof BalanceHttpError) return failureView(channelId, error.status, error.reason)
  return failureView(channelId, 'error', 'unexpected-error')
}
