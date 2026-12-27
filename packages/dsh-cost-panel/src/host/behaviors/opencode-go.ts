/**
 * OpenCode Go 订阅用量通道（未文档化、不稳定）：只有百分比，`currency` 为 null。
 *
 * @module dsh-cost-panel/host/behaviors/opencode-go
 */
import { type BalanceView, type WindowDimension, type WindowUsage } from '../../shared/types/index.ts'
import { DEFAULT_PRIMARY_DIMENSION } from '../../shared/constants.ts'
import { parseEpochMs as parseResetsAt } from '../../shared/values.ts'
import type { AdapterContext } from './adapter.ts'
import { failureView, okView, parseAmount, toFailure } from './adapter.ts'
import { getJson } from './http.ts'

interface UsageWindow {
  status?: unknown
  percent?: unknown
  resetsAt?: unknown
}

interface OpencodeUsagePayload {
  usage?: { weekly?: UsageWindow; rolling?: UsageWindow; monthly?: UsageWindow }
}

/** 窗口枚举本层真源 = `shared/types/index.ts`（禁止手写等价字符串 fake）。 */
const WINDOW_DIMENSIONS: readonly WindowDimension[] = ['rolling', 'weekly', 'monthly']

/** 拉取 opencode-go 三维度用量；永不抛错（失败归一为失败视图）。 */
export async function fetchOpencodeGoBalance(ctx: AdapterContext): Promise<BalanceView> {
  try {
    const data = await getJson(`${ctx.baseUrl}/usage`, {
      apiKey: ctx.apiKey,
      timeoutMs: ctx.timeoutMs,
      fetchImpl: ctx.fetchImpl,
    })
    const payload = (data ?? {}) as OpencodeUsagePayload
    const usage = payload.usage

    const percentByWindow: Partial<Record<WindowDimension, WindowUsage>> = {}
    for (const dimension of WINDOW_DIMENSIONS) {
      const parsed = parseWindow(usage?.[dimension])
      if (parsed !== undefined) percentByWindow[dimension] = parsed
    }

    // 三维全缺/全非法 → 无任何可用窗口（端点可用但无数据）。
    if (Object.keys(percentByWindow).length === 0) {
      return failureView(ctx.channelId, 'error', 'no-usage-windows')
    }

    // 同 openrouter：`okView.fields` 类型面未含 `percentByWindow`，用变量传递跳过多余属性检查。
    const primaryDimension = ctx.dimension ?? DEFAULT_PRIMARY_DIMENSION
    const primary = percentByWindow[primaryDimension]
    const fields: Pick<BalanceView, 'percentByWindow' | 'percentUsed' | 'resetsAt'> = {
      percentByWindow,
      ...(primary === undefined ? {} : { percentUsed: primary.percentUsed }),
      ...(primary?.resetsAt === undefined ? {} : { resetsAt: primary.resetsAt }),
    }
    return okView(ctx.channelId, null, ctx.now(), fields)
  } catch (error) {
    return toFailure(ctx.channelId, error)
  }
}

function parseWindow(window: UsageWindow | undefined): WindowUsage | undefined {
  if (window === undefined || window === null) return undefined
  const percentUsed = parseAmount(window.percent)
  if (percentUsed === undefined) return undefined
  const resetsAt = parseResetsAt(window.resetsAt)
  return resetsAt === undefined ? { percentUsed } : { percentUsed, resetsAt }
}
