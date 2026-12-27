/**
 * Command Code 订阅用量通道：`GET {base}/credits`，窗口按 `{cap, used, resetAt}` 读。
 *
 * @module dsh-cost-panel/host/behaviors/command-code
 */
import { type BalanceView, type WindowDimension, type WindowUsage } from '../../shared/types/index.ts'
import { DEFAULT_PRIMARY_DIMENSION } from '../../shared/constants.ts'
import { asRecord, parseEpochMs as parseResetsAt, clampPercent } from '../../shared/values.ts'
import type { AdapterContext } from './adapter.ts'
import { failureView, okView, parseAmount, toFailure } from './adapter.ts'
import { getJson } from './http.ts'

interface CreditsWindow {
  cap?: unknown
  used?: unknown
  resetAt?: unknown
}

interface CreditsPayload {
  windowLimits?: { fiveHour?: CreditsWindow; weekly?: CreditsWindow }
  /** 只有剩余额度的档（月度 `credits`，无上限字段）。 */
  credits?: { monthlyCredits?: unknown }
}

/** 窗口身份映射：上游键名即身份（缺键即无该窗），月窗**恒不映射**。面板维度取 `shared/types/index.ts` 的 `WindowDimension` 真源。 */
const WINDOW_KEYS: ReadonlyArray<readonly [WindowDimension, 'fiveHour' | 'weekly']> = [
  ['rolling', 'fiveHour'],
  ['weekly', 'weekly'],
]

/** 拉取 Command Code 两窗用量；永不抛错（失败归一为失败视图）。 */
export async function fetchCommandCodeBalance(ctx: AdapterContext): Promise<BalanceView> {
  try {
    const data = await getJson(`${ctx.baseUrl}/credits`, {
      apiKey: ctx.apiKey,
      timeoutMs: ctx.timeoutMs,
      fetchImpl: ctx.fetchImpl,
    })
    const limits = readWindowLimits(data)

    const percentByWindow: Partial<Record<WindowDimension, WindowUsage>> = {}
    for (const [dimension, key] of WINDOW_KEYS) {
      const parsed = parseWindow(limits?.[key])
      if (parsed !== undefined) percentByWindow[dimension] = parsed
    }

    // 两窗全缺/全非法 → 端点可用但无可解析窗口（降级为「请求失败」）。
    if (Object.keys(percentByWindow).length === 0) {
      return failureView(ctx.channelId, 'error', 'no-usage-windows')
    }

    // 同 opencode-go：`okView.fields` 类型面未含 `percentByWindow`，用变量传递跳过多余属性检查。
    const primaryDimension = ctx.dimension ?? DEFAULT_PRIMARY_DIMENSION
    const primary = percentByWindow[primaryDimension]
    const monthlyRemaining = readMonthlyCredits(data)
    const fields: Pick<BalanceView, 'percentByWindow' | 'percentUsed' | 'resetsAt' | 'monthlyRemaining'> = {
      percentByWindow,
      ...(primary === undefined ? {} : { percentUsed: primary.percentUsed }),
      ...(primary?.resetsAt === undefined ? {} : { resetsAt: primary.resetsAt }),
      ...(monthlyRemaining === undefined ? {} : { monthlyRemaining }),
    }
    return okView(ctx.channelId, null, ctx.now(), fields)
  } catch (error) {
    return toFailure(ctx.channelId, error)
  }
}

/** 解外层 `data` 信封：`data` 为对象时从其内层取 `windowLimits`，否则回落外层。两种形状必须都能读出窗口。 */
function readWindowLimits(payload: unknown): CreditsPayload['windowLimits'] {
  const outer = asRecord(payload)
  const inner = asRecord(outer?.data)
  const source = inner ?? outer
  return asRecord(source?.windowLimits) as CreditsPayload['windowLimits']
}

/** 月度剩余额度：`credits.monthlyCredits`（无可解析值 → undefined）。 */
function readMonthlyCredits(payload: unknown): number | undefined {
  const outer = asRecord(payload)
  const source = asRecord(outer?.data) ?? outer
  return parseAmount(asRecord(source?.credits)?.monthlyCredits)
}

function parseWindow(window: unknown): WindowUsage | undefined {
  const record = asRecord(window)
  if (record === undefined) return undefined
  const cap = parseAmount(record.cap)
  const used = parseAmount(record.used)
  if (cap === undefined || used === undefined || cap <= 0) return undefined
  const percentUsed = clampPercent((used / cap) * 100)
  const resetsAt = parseResetsAt(record.resetAt)
  return resetsAt === undefined ? { percentUsed } : { percentUsed, resetsAt }
}
