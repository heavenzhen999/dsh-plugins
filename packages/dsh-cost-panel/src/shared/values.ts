/**
 * `unknown` 值的判定与归一：同一判定只写一次，两半区都从这里取谓词。
 *
 * @module dsh-cost-panel/shared/values
 */

import { type ChannelId, type PanelProviderId } from './types/index.ts'
import { PANEL_PROVIDERS } from './constants.ts'

/** 普通对象谓词：`null` / 数组 / 原始值一律不认。 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** `unknown` → 普通对象；结构不可用 → `undefined`（调用方丢弃该行）。 */
export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined
}

/** `unknown` → 普通对象；结构不可用 → 空对象（调用方按「没有该键」继续）。 */
export function asObject(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

/** 非空字符串谓词：非 string 与 trim 后为空一律不认。 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

/** 通道标识谓词：任意非空字符串（通道由 DSH 模型配置决定，不限预置五家）。 */
export function isChannelId(value: unknown): value is ChannelId {
  return typeof value === 'string' && value.length > 0
}

/** 读数方案键谓词（未知键的行不可消费，丢弃）。 */
export function isPanelProviderId(value: unknown): value is PanelProviderId {
  return typeof value === 'string' && PANEL_PROVIDERS.includes(value as PanelProviderId)
}

/** 有限数字归一：非数字 / 非有限值 → `0`（求和与覆盖度合并的缺省）。 */
export function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** 时间戳归一：epoch ms 数字或可解析的日期串 → epoch ms；其余 → `undefined`。 */
export function parseEpochMs(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value !== 'string') return undefined
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** 百分比归一：钳到 `[0, 100]`（各家上游给的比例口径不一，出口统一）。 */
export function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}
