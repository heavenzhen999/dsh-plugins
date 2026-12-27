/**
 * OpenRouter 余额通道。
 *
 * @module dsh-cost-panel/host/behaviors/openrouter
 */
import type { BalanceView } from '../../shared/types/index.ts'
import type { AdapterContext } from './adapter.ts'
import { failureView, okView, parseAmount, toFailure } from './adapter.ts'
import { getJson } from './http.ts'

interface OpenrouterCreditsPayload {
  data?: { total_credits?: unknown; total_usage?: unknown }
}

/** 拉取 OpenRouter credits；永不抛错（失败归一为失败视图）。 */
export async function fetchOpenrouterBalance(ctx: AdapterContext): Promise<BalanceView> {
  try {
    const data = await getJson(`${ctx.baseUrl}/credits`, {
      apiKey: ctx.apiKey,
      timeoutMs: ctx.timeoutMs,
      fetchImpl: ctx.fetchImpl,
    })
    const payload = (data ?? {}) as OpenrouterCreditsPayload
    const total = parseAmount(payload.data?.total_credits)
    if (total === undefined) return failureView(ctx.channelId, 'error', 'invalid-credits')

    const used = parseAmount(payload.data?.total_usage)
    // `okView.fields` 的类型面只列 total/used/percentUsed/resetsAt，故用变量传递（跳过对象字面量多余属性检查）；字段集合见 `BalanceView.remaining`。
    const fields: Pick<BalanceView, 'total' | 'used' | 'remaining'> =
      used === undefined ? { total } : { total, used, remaining: total - used }
    return okView(ctx.channelId, 'USD', ctx.now(), fields)
  } catch (error) {
    return toFailure(ctx.channelId, error)
  }
}
