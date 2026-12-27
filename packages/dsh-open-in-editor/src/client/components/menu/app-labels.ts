/**
 * dsh-open-in-editor — 名册的 client 侧读面（**不含任何 zh/en 文案**）。
 *
 * @module dsh-open-in-editor/client/components/menu/app-labels
 */

import { EDITOR_ORDER } from '../../../shared/editor-catalog.ts'

const APP_LABEL_PREFIX = 'app.'

/** 名册全量键表（冻结）：键集与顺序 ≡ {@link EDITOR_ORDER}，值 = `app.<id>`。 */
const LABEL_KEY_TABLE: Record<string, string> = Object.create(null)
for (const id of EDITOR_ORDER) LABEL_KEY_TABLE[id] = `${APP_LABEL_PREFIX}${id}`

/** app id 到标签键的只读映射，表体冻结。 */
export const APP_LABEL_KEY: Readonly<Record<string, string>> = Object.freeze(LABEL_KEY_TABLE)

/** app id → locale 键；不在名册内 → `null`（= 官方「可命名」过滤语义，调用方据此跳过该项）。 */
export function appLabelKeyOf(appId: string): string | null {
  return APP_LABEL_KEY[appId] ?? null
}
