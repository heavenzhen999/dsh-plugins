/**
 * 「基于分支」下拉：钉住「当前分支」空行（→ `onChange(null)` 即不传 baseCommit），`main` 仍作普通行可过滤。
 *
 * @module dsh-git-worktree/client/components/base/branch-select
 */
import type { JSX } from 'react'
import type { WorktreeBranch } from '../../../shared/protocol.ts'
import { fmt } from '../../i18n/index.ts'
import { SearchableSelect, type SearchableOption } from './searchable-select.tsx'

/** 分支选择器的入参：候选项、当前值与文案函数。 */
export interface BranchSelectProps {
  items: WorktreeBranch[]
  selected: string | null
  disabled: boolean
  /** 变更回调：选分支短名或回空（null = 当前分支/不传）。 */
  onChange(branch: string | null): void
  t(key: string): string
}

/** 行主文案：分支短名 + checkedOut 后缀（current 行不加——已作为钉住行顶置）。 */
function branchRowLabel(b: WorktreeBranch, checkedOutText: string): string {
  return b.checkedOut && !b.current ? `${b.name}（${checkedOutText}）` : b.name
}

/** 分支下拉：钉出当前分支并回传所选值。 */
export function BranchSelect(props: BranchSelectProps): JSX.Element {
  const { items, selected, disabled, onChange, t } = props
  const current = items.find((b) => b.current)
  const currentLabel =
    current !== undefined ? fmt(t('basePlaceholderWithName'), { name: current.name }) : t('basePlaceholder')

  const options: SearchableOption[] = [
    { value: '', label: currentLabel, pinned: true },
    ...items.map((b) => ({
      value: b.name,
      label: branchRowLabel(b, t('branchCheckedOut')),
    })),
  ]
  const selectedItem = selected !== null ? items.find((b) => b.name === selected) : undefined
  const display = selectedItem !== undefined ? branchRowLabel(selectedItem, t('branchCheckedOut')) : currentLabel

  return (
    <SearchableSelect
      options={options}
      value={selected ?? ''}
      placeholder={t('basePlaceholder')}
      display={display}
      disabled={disabled}
      onChange={(v) => onChange(v === '' ? null : v)}
      searchPlaceholder={t('baseSearchPlaceholder')}
      noMatchText={t('noBranches')}
      testId="base-select"
      ariaLabel={t('baseBranchLabel')}
    />
  )
}
