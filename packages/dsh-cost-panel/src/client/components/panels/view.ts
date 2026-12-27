/**
 * 额度条与详情共用的纯展示派生（无 React、无状态）：时间统一 `HH:mm`，百分比不取整。
 *
 * @module dsh-cost-panel/client/components/panels/view
 */

/** 轮播间隔：多家余额时每 5s 切换一条（额度条唯一调参点）。 */
export const CAROUSEL_MS = 5000

/** epoch ms → 本地 `HH:mm`。 */
export function formatClock(epochMs: number): string {
  const date = new Date(epochMs)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

/** 维度百分比文案（`5%` / `37.5%`）。 */
export { formatPercent } from '../../behaviors/instance-quota.ts'
