/**
 * dsh-prompt-hub — 半区共用的形状收窄（`unknown` → 普通对象）。
 *
 * @module dsh-prompt-hub/shared/record
 */

/** 把未知值收窄成「非空对象」；数组与 `null` 不算。 */
export function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  return value as Record<string, unknown>
}
