/**
 * 余额快照的落盘缓存（重启首帧即上次值）：只挑白名单字段，永不含 `apiKey`。
 *
 * @module dsh-cost-panel/host/behaviors/balance-cache
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeFileAtomicSync } from '@heavenzhen999/dsh-plugin-shared'
import type { BalanceView, Currency, PanelProviderId, WindowDimension, WindowUsage } from '../../shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../shared/constants.ts'

/** 落盘子目录（相对数据根；与 `cost-panel/sessions` 同根）。 */
export const BALANCE_CACHE_DIR_SEGMENTS = ['cost-panel'] as const

/** 缓存文件名。 */
export const BALANCE_CACHE_FILENAME = 'balance-cache.json'

/** 缓存结构版本；不匹配一律视为「无缓存」（不做迁移）。 */
export const BALANCE_CACHE_VERSION = 1

/** 缓存文件绝对路径（与 `sessions/` 同根）。 */
export function balanceCachePath(getDataDir: string): string {
  return join(getDataDir, ...BALANCE_CACHE_DIR_SEGMENTS, BALANCE_CACHE_FILENAME)
}

/** 缓存文件结构（写入面）。 */
export interface BalanceCacheFile {
  version: number
  savedAt: number
  views: BalanceView[]
}

const WINDOW_DIMENSIONS = ['rolling', 'weekly', 'monthly'] as const satisfies readonly WindowDimension[]

const CURRENCIES = ['USD', 'CNY'] as const satisfies readonly Currency[]

/** 状态白名单：缓存**只**承载成功视图，故这里固定 `'ok'`。 */
const CACHED_STATUS = 'ok'

function finiteOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function sanitizeWindow(value: unknown): WindowUsage | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const raw = value as Record<string, unknown>
  const percentUsed = finiteOrUndefined(raw.percentUsed)
  if (percentUsed === undefined) return undefined
  const resetsAt = finiteOrUndefined(raw.resetsAt)
  return { percentUsed, ...(resetsAt === undefined ? {} : { resetsAt }) }
}

/** `BalanceView` → 缓存白名单对象（未知键一律丢弃，故 `apiKey` 结构上不可能入库）。
 * 只接受 `status:'ok'` 且在 `PANEL_PROVIDERS` 内的视图；`currency` 为 `null` 或 `CURRENCIES` 成员；还须至少一项可用数值（`used` 不计），否则不存空壳。 */
export function sanitizeView(view: unknown): BalanceView | null {
  if (view === null || typeof view !== 'object') return null
  const raw = view as Record<string, unknown>
  const providerId = raw.providerId
  if (typeof providerId !== 'string' || !(PANEL_PROVIDERS as readonly string[]).includes(providerId)) return null
  if (raw.status !== CACHED_STATUS) return null

  const currency = raw.currency
  if (currency !== null && (typeof currency !== 'string' || !(CURRENCIES as readonly string[]).includes(currency))) {
    return null
  }
  const fetchedAt = finiteOrUndefined(raw.fetchedAt)
  if (fetchedAt === undefined) return null

  const total = finiteOrUndefined(raw.total)
  const used = finiteOrUndefined(raw.used)
  const remaining = finiteOrUndefined(raw.remaining)
  const percentUsed = finiteOrUndefined(raw.percentUsed)
  const resetsAt = finiteOrUndefined(raw.resetsAt)

  let percentByWindow: Partial<Record<WindowDimension, WindowUsage>> | undefined
  if (raw.percentByWindow !== null && typeof raw.percentByWindow === 'object') {
    const source = raw.percentByWindow as Record<string, unknown>
    const windows: Partial<Record<WindowDimension, WindowUsage>> = {}
    for (const dimension of WINDOW_DIMENSIONS) {
      const window = sanitizeWindow(source[dimension])
      if (window !== undefined) windows[dimension] = window
    }
    if (Object.keys(windows).length > 0) percentByWindow = windows
  }

  // 至少一项可用数值，否则不存空壳。放在归一化**之后**：空对象 / NaN 窗口在此已归为 `undefined`，故 `percentByWindow !== undefined` 等价于「非空」。
  const hasUsableValue =
    total !== undefined || remaining !== undefined || percentUsed !== undefined || percentByWindow !== undefined
  if (!hasUsableValue) return null

  return {
    providerId: providerId as PanelProviderId,
    currency: currency as Currency | null,
    status: CACHED_STATUS,
    fetchedAt,
    ...(total === undefined ? {} : { total }),
    ...(used === undefined ? {} : { used }),
    ...(remaining === undefined ? {} : { remaining }),
    ...(percentUsed === undefined ? {} : { percentUsed }),
    ...(resetsAt === undefined ? {} : { resetsAt }),
    ...(percentByWindow === undefined ? {} : { percentByWindow }),
  }
}

/** 同步读缓存（**绝不抛错**）。ENOENT / 权限失败 / 坏 JSON / version 不符 / views 非数组 → `null`（= 无缓存，调用方降级为占位骨架）；单条视图非法只丢该条，其余照常载入。 */
export function loadBalanceCache(path: string): BalanceView[] | null {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return null
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object') return null
  const file = parsed as Record<string, unknown>
  if (file.version !== BALANCE_CACHE_VERSION) return null
  if (!Array.isArray(file.views)) return null

  const views: BalanceView[] = []
  for (const entry of file.views) {
    const view = sanitizeView(entry)
    if (view !== null) views.push(view)
  }
  return views.length > 0 ? views : null
}

/** 原子写缓存（共享 `writeFileAtomicSync`：同目录临时文件 + rename，不跨设备）。无「可缓存视图」= 不写（**失败态不得覆盖历史成功值**）；任何 IO 失败都静默返回 `false`（缓存是加速项，不是正确性依赖）。 */
export function writeBalanceCache(path: string, views: readonly BalanceView[], now?: number): boolean {
  const savable: BalanceView[] = []
  for (const view of views) {
    const sanitized = sanitizeView(view)
    if (sanitized !== null) savable.push(sanitized)
  }
  if (savable.length === 0) return false

  const payload: BalanceCacheFile = {
    version: BALANCE_CACHE_VERSION,
    savedAt: now ?? Date.now(),
    views: savable,
  }
  const body = `${JSON.stringify(payload)}\n`
  // 纵深防御：白名单化后仍不得出现密钥字段名，命中即拒写。
  if (body.includes('apiKey')) return false

  try {
    // 目录 0o700 与文件 0o600 都交给共享原子写（建目录带 `dirMode`）；「任何 IO 失败即 `false`」 的语义不变，临时文件清理由共享实现在失败分支完成。
    writeFileAtomicSync(path, body, { mode: 0o600, dirMode: 0o700 })
    return true
  } catch {
    return false
  }
}

/** 缓存读写缝（调度器只依赖这两个函数，便于测试注入）。 */
export interface BalanceCacheIo {
  load(): BalanceView[] | null
  save(views: readonly BalanceView[]): boolean
}

/** 以数据根建默认缓存缝（同步读 / 原子写）。 */
export function createBalanceCacheIo(getDataDir: () => string, now?: () => number): BalanceCacheIo {
  return {
    load: () => loadBalanceCache(balanceCachePath(getDataDir())),
    save: (views) => writeBalanceCache(balanceCachePath(getDataDir()), views, now?.()),
  }
}
