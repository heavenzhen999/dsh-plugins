/**
 * 闲忙判档。
 *
 * @module dsh-cost-panel/host/behaviors/pricing
 */

import type { IdleBusyConfig, IdleBusyWindow, PriceTierName, ProviderPricingPreset } from '../../shared/types/index.ts'

/** 非法/缺失时区时的回退时区（回退且不抛错）。 */
export const TIER_FALLBACK_TIMEZONE = 'Asia/Shanghai'

/** 缺省闲忙配置（原文保留，值不得改动）。`idleBusy` 不是用户配置，故本常量只作判档缺省回落；`windows: []` = 无自有窗口，`mode:'auto'` 下由预设公示窗口决定。 */
export const DEFAULT_IDLE_BUSY: IdleBusyConfig = {
  mode: 'auto',
  timezone: TIER_FALLBACK_TIMEZONE,
  windows: [],
}

// 预设匹配（保留：模型身份 → 预设行，判档需要其家的 offPeak 窗口）

/** ISO 星期（1=周一 … 7=周日）。 */
const WEEKDAY_BY_NAME: Readonly<Record<string, number>> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
}

interface LocalClock {
  day: number
  minutes: number
}

function localClock(atMs: number, timeZone: string): LocalClock {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat('en-US', { ...options, timeZone })
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', { ...options, timeZone: TIER_FALLBACK_TIMEZONE })
  }
  const parts = formatter.formatToParts(new Date(atMs))
  const name = parts.find((p) => p.type === 'weekday')?.value ?? ''
  // hourCycle h24 可能给出 '24'（午夜）→ 取模归一到 0。
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')
  return { day: WEEKDAY_BY_NAME[name] ?? 1, minutes: hour * 60 + minute }
}

function toMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? ''))
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (minute > 59) return null
  if (hour === 24) return minute === 0 ? 1440 : null
  if (hour > 23) return null
  return hour * 60 + minute
}

/** 半开区间 `[from, to)`；`from > to` = 跨零点双段。 */
function withinWindow(clock: LocalClock, window: IdleBusyWindow): boolean {
  if (!Array.isArray(window?.days) || !window.days.includes(clock.day)) return false
  const from = toMinutes(window.from)
  const to = toMinutes(window.to)
  if (from === null || to === null) return false
  if (from <= to) return clock.minutes >= from && clock.minutes < to
  // 跨零点：`[from, 24:00)` ∪ `[00:00, to)`。
  return clock.minutes >= from || clock.minutes < to
}

/** 判定某时刻属于忙时还是闲时。 */
export function tierAt(
  atMs: number,
  idleBusy: IdleBusyConfig,
  presetOffPeak: ProviderPricingPreset['offPeak'],
): PriceTierName {
  if (!Number.isFinite(atMs)) return 'peak'

  const config = idleBusy ?? DEFAULT_IDLE_BUSY
  const mode = config.mode ?? 'auto'
  if (mode === 'off') return 'peak'

  let windows: readonly IdleBusyWindow[]
  if (mode === 'custom') {
    windows = config.windows ?? []
  } else {
    if (!presetOffPeak) return 'peak'
    windows = presetOffPeak.windows ?? []
  }
  if (windows.length === 0) return 'peak'

  const clock = localClock(atMs, config.timezone ?? TIER_FALLBACK_TIMEZONE)
  return windows.some((window) => withinWindow(clock, window)) ? 'offPeak' : 'peak'
}
