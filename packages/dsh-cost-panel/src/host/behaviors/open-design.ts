/**
 * Open Design 订阅用量通道（两跳）：窗口只按 `durationSeconds` 识别，不看数组顺序。
 *
 * @module dsh-cost-panel/host/behaviors/open-design
 */
import { type BalanceView, type WindowDimension, type WindowUsage } from '../../shared/types/index.ts'
import { DEFAULT_PRIMARY_DIMENSION } from '../../shared/constants.ts'
import { trimmedText as nonEmptyString } from '@heavenzhen999/dsh-plugin-shared'
import { asRecord, parseEpochMs as parseResetsAt, clampPercent } from '../../shared/values.ts'
import type { AdapterContext } from './adapter.ts'
import { failureView, okView, toFailure } from './adapter.ts'
import { getJson } from './http.ts'

/** 面板维度：5 小时窗与周窗（月窗无映射，结构上不可能被写入）。 */
export type OpenDesignDimension = Extract<WindowDimension, 'rolling' | 'weekly'>

/** 窗口身份映射：上游 `durationSeconds` → 面板维度。顺序无关，缺键即无该窗；表外时长一律忽略。 */
const WINDOW_DURATIONS: ReadonlyArray<readonly [number, OpenDesignDimension]> = [
  [18_000, 'rolling'],
  [604_800, 'weekly'],
]

interface CodingPlanWindow {
  durationSeconds?: unknown
  limitCredits?: unknown
  usedCredits?: unknown
  resetsAt?: unknown
}

const CURRENT_WORKSPACE_PATH = '/api/v1/workspaces/current'

/** 拉取 Open Design 套餐窗口；永不抛错（失败归一为失败视图）。 */
export async function fetchOpenDesignBalance(ctx: AdapterContext): Promise<BalanceView> {
  try {
    const apiUrl = ctx.baseUrl

    // 第一跳：识别当前工作区。标识缺失即失败，不发起第二跳。
    const current = await getJson(`${apiUrl}${CURRENT_WORKSPACE_PATH}`, {
      apiKey: ctx.apiKey,
      timeoutMs: ctx.timeoutMs,
      fetchImpl: ctx.fetchImpl,
    })
    const workspaceId = nonEmptyString(asRecord(current)?.workspaceId)
    if (workspaceId === undefined) return failureView(ctx.channelId, 'error', 'workspace-id-missing')

    // 第二跳：同一把控制密钥取该工作区的计费窗口。
    const funding = await getJson(
      `${apiUrl}/api/v1/workspaces/${encodeURIComponent(workspaceId)}/billing/funding-check`,
      { apiKey: ctx.apiKey, timeoutMs: ctx.timeoutMs, fetchImpl: ctx.fetchImpl },
    )

    // 串号校验：两跳标识必须一致，否则整家失败且不展示任何窗口。
    const fundingWorkspaceId = nonEmptyString(asRecord(funding)?.workspaceId)
    if (fundingWorkspaceId === undefined || fundingWorkspaceId !== workspaceId) {
      return failureView(ctx.channelId, 'error', 'workspace-mismatch')
    }

    const windows = readWindows(funding)
    if (windows === undefined) return failureView(ctx.channelId, 'error', 'no-usage-windows')

    const parsed = parseWindows(windows)
    if (parsed.status === 'duplicate') {
      return failureView(ctx.channelId, 'error', 'duplicate-window-duration')
    }

    // 两窗全缺/全非法 → 端点可用但无可解析窗口（降级为「请求失败」，绝不补 0%）。
    if (parsed.percentByWindow.rolling === undefined && parsed.percentByWindow.weekly === undefined) {
      return failureView(ctx.channelId, 'error', 'no-usage-windows')
    }

    // 同其他 percent 通道：`okView.fields` 类型面未含 `percentByWindow`，用变量传递跳过多余属性检查。主维度回填：只认 rolling / weekly（本通道无月窗映射）；缺省 `rolling`，显式 `monthly` 既无窗口可填，也不得被误判为 `rolling`。
    const requestedDimension = ctx.dimension ?? DEFAULT_PRIMARY_DIMENSION
    const primary =
      requestedDimension === 'rolling' || requestedDimension === 'weekly'
        ? parsed.percentByWindow[requestedDimension]
        : undefined
    const fields: Pick<BalanceView, 'percentByWindow' | 'percentUsed' | 'resetsAt'> = {
      percentByWindow: parsed.percentByWindow,
      ...(primary === undefined ? {} : { percentUsed: primary.percentUsed }),
      ...(primary?.resetsAt === undefined ? {} : { resetsAt: primary.resetsAt }),
    }
    return okView(ctx.channelId, null, ctx.now(), fields)
  } catch (error) {
    return toFailure(ctx.channelId, error)
  }
}

/** 第二跳响应形状：只取 `codingPlan.windows`（钱包余额等字段一律不读）。 */
function readWindows(payload: unknown): unknown[] | undefined {
  const codingPlan = asRecord(asRecord(payload)?.codingPlan)
  const windows = codingPlan?.windows
  return Array.isArray(windows) ? windows : undefined
}

/** 逐窗解析结果：`duplicate` 表示同一已知时长出现两次（整家失败）。 */
interface ParsedWindows {
  status: 'ok' | 'duplicate'
  percentByWindow: Partial<Record<OpenDesignDimension, WindowUsage>>
}

function parseWindows(windows: readonly unknown[]): ParsedWindows {
  const seen = new Set<OpenDesignDimension>()
  const percentByWindow: Partial<Record<OpenDesignDimension, WindowUsage>> = {}

  for (const window of windows) {
    const record = asRecord(window) as CodingPlanWindow | undefined
    const dimension = WINDOW_DURATIONS.find(([seconds]) => seconds === record?.durationSeconds)?.[1]
    // 未知时长忽略（不报错，也不参与重复判定）。
    if (dimension === undefined) continue
    // 同一已知时长重复出现 → 失败，而不是任取其一。
    if (seen.has(dimension)) return { status: 'duplicate', percentByWindow: {} }
    seen.add(dimension)

    const percentUsed = parseWindowPercent(record)
    if (percentUsed === undefined) continue
    const usage = parseResetsAt(record?.resetsAt)
    percentByWindow[dimension] = usage === undefined ? { percentUsed } : { percentUsed, resetsAt: usage }
  }

  return { status: 'ok', percentByWindow }
}

function parseWindowPercent(window: CodingPlanWindow | undefined): number | undefined {
  const limit = parseCredits(window?.limitCredits)
  const used = parseCredits(window?.usedCredits)
  if (limit === undefined || used === undefined || limit <= 0) return undefined
  return clampPercent((used / limit) * 100)
}

/** 额度解析：只接受十进制整数字符串（`/^\d+$/` 且安全整数）或安全整数本身。小数、科学计数、空格、十六进制、超安全整数、非字符串/非数 → undefined。 */
function parseCredits(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : undefined
  if (typeof value !== 'string') return undefined
  if (!/^\d+$/.test(value)) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : undefined
}
