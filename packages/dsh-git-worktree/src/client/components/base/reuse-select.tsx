/**
 * 复用选择（受控组件，底层 SearchableSelect）；「回空 = 新建 auto」＝显式钉住空选择行，不绑输入清空。
 *
 * @module dsh-git-worktree/client/components/base/reuse-select
 */
import type { JSX } from 'react'
import type { WorktreeListItem } from '../../../shared/protocol.ts'
import { SearchableSelect, type SearchableOption } from './searchable-select.tsx'

/** 复用选择器的入参：候选路径、当前值与文案函数。 */
export interface ReuseSelectProps {
  items: WorktreeListItem[]
  staged: { path: string; name: string } | null
  disabled: boolean
  /** change → 面板 handleStage（选中即武装；空 = 新建 auto）。 */
  onStage(item: { path: string; name: string } | null): void
  t(key: string): string
}

/** 行主文案：受管 <name>（<path>），未托管 <branch|name>（<path>）。 */
export function reuseRowLabel(w: WorktreeListItem): string {
  return w.managed ? `${w.name}（${w.path}）` : `${w.branch ?? w.name}（${w.path}）`
}

/** 复用选择器：从既有 worktree 里挑一条复用的路径。 */
export function ReuseSelect(props: ReuseSelectProps): JSX.Element {
  const { items, staged, disabled, onStage, t } = props
  // 同一 checkout path 的多条绑定记录只保留首条（wire 顺序 = createdAt 升序）；去重键用 wire 的 path 原样，client 不归一。
  // 下方 byPath / options.map / stagedItem 三处统一消费这一份去重数组，不得回退到 items。
  const uniqueItems = items.filter((w, i) => items.findIndex((o) => o.path === w.path) === i)
  const byPath = (value: string): { path: string; name: string } | null => {
    const found = uniqueItems.find((w) => w.path === value)
    return found !== undefined ? { path: found.path, name: found.name } : null
  }

  const options: SearchableOption[] = [
    { value: '', label: t('reusePlaceholder'), pinned: true },
    ...uniqueItems.map((w) => ({
      value: w.path,
      label: reuseRowLabel(w),
    })),
  ]
  // 触发框回显：staged 条目仍在去重后列表 → 按其 label 规则显示；刷新消失 → 回落空占位（原生行为保留）。
  const stagedItem = staged !== null ? uniqueItems.find((w) => w.path === staged.path) : undefined
  const display = stagedItem !== undefined ? reuseRowLabel(stagedItem) : ''

  return (
    <SearchableSelect
      options={options}
      value={staged?.path ?? ''}
      placeholder={t('reusePlaceholder')}
      display={display}
      disabled={disabled}
      onChange={(v) => onStage(v === '' ? null : byPath(v))}
      searchPlaceholder={t('reuseSearchPlaceholder')}
      noMatchText={t('noReusable')}
      testId="reuse-select"
      ariaLabel={t('reuse')}
    />
  )
}
