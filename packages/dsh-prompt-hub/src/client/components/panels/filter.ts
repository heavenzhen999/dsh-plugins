/**
 * dsh-prompt-hub — 列表过滤与空态判定。
 *
 * @module dsh-prompt-hub/client/components/panels/filter
 */

import type { PromptEntry } from '../../../shared/prompt-entry.ts'
import type { PanelFilterState } from '../../behaviors/panel-state.ts'

/** 列表为什么空。 */
export type PromptListEmpty = 'none' | 'no-match' | 'no-entries'

/** 一次列表求值的结果：命中条目 + 空态判定（渲染侧按 `empty` 分支）。 */
export interface PromptListState {
  /** 按入参顺序排好的命中条目；`empty !== 'none'` 时为空数组。 */
  readonly entries: readonly PromptEntry[]
  readonly empty: PromptListEmpty
}
function normalizeQuery(query: string): string {
  return query.trim().toLowerCase()
}

/** 关键词是否命中：标题或正文任一处含该子串即算；`needle` 必须是**已归一**的关键词（去首尾空白 + 转小写）：归一化由调用方做一次，不随条目数重复。 */
function matchesQuery(entry: PromptEntry, needle: string): boolean {
  if (needle === '') return true
  return entry.title.toLowerCase().includes(needle) || entry.body.toLowerCase().includes(needle)
}

/** 标签是否全部具备：空标签集表示不按标签过滤；标签名精确匹配。 */
function matchesTags(entry: PromptEntry, tags: readonly string[]): boolean {
  return tags.every((tag) => entry.tags.includes(tag))
}

/** 按关键词与标签挑出命中条目（纯函数，不修改入参、不排序）；签名按设计契约取三参：关键词与标签各自独立传入，调用方不必先拼一个筛选对象。 */
export function filterEntries(
  entries: readonly PromptEntry[],
  query: string,
  tags: readonly string[],
): readonly PromptEntry[] {
  const needle = normalizeQuery(query)
  return entries.filter((entry) => matchesQuery(entry, needle) && matchesTags(entry, tags))
}

/** 求一次列表状态：命中条目 + 两种空的判定。 */
export function resolveListState(entries: readonly PromptEntry[], filter: PanelFilterState): PromptListState {
  if (entries.length === 0) return { entries: [], empty: 'no-entries' }
  const matched = filterEntries(entries, filter.query, filter.tags)
  return { entries: matched, empty: matched.length === 0 ? 'no-match' : 'none' }
}
