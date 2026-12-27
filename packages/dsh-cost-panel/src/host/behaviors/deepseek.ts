/**
 * DeepSeek 官方余额通道。
 *
 * @module dsh-cost-panel/host/behaviors/deepseek
 */
import type { BalanceView } from '../../shared/types/index.ts'
import type { AdapterContext } from './adapter.ts'
import { asCurrency, failureView, okView, parseAmount, toFailure } from './adapter.ts'
import { getJson } from './http.ts'

interface DeepseekBalanceInfo {
  currency?: unknown
  total_balance?: unknown
}

interface DeepseekBalancePayload {
  is_available?: unknown
  balance_infos?: unknown
}

/** 拉取 DeepSeek 余额；永不抛错（失败归一为失败视图）。 */
export async function fetchDeepseekBalance(ctx: AdapterContext): Promise<BalanceView> {
  try {
    const data = await getJson(`${ctx.baseUrl}/user/balance`, {
      apiKey: ctx.apiKey,
      timeoutMs: ctx.timeoutMs,
      fetchImpl: ctx.fetchImpl,
    })
    const payload = (data ?? {}) as DeepseekBalancePayload

    if (payload.is_available === false) {
      return failureView(ctx.channelId, 'error', 'account-not-available')
    }

    const infos = Array.isArray(payload.balance_infos) ? payload.balance_infos : []
    const first = infos[0] as DeepseekBalanceInfo | undefined
    if (first === undefined) return failureView(ctx.channelId, 'error', 'no-balance-info')

    const total = parseAmount(first.total_balance)
    if (total === undefined) return failureView(ctx.channelId, 'error', 'invalid-balance')

    return okView(ctx.channelId, asCurrency(first.currency), ctx.now(), { total })
  } catch (error) {
    return toFailure(ctx.channelId, error)
  }
}
