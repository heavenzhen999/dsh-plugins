// @vitest-environment jsdom
/**
 * components.spec.tsx —— SearchableSelect + ReuseSelect + BranchSelect 组件单测（定位一律 getByRole / getByTestId / getByText）。
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ReuseSelect } from '../../../../src/client/components/base/reuse-select.tsx'
import { BranchSelect } from '../../../../src/client/components/base/branch-select.tsx'
import { SearchableSelect, type SearchableOption } from '../../../../src/client/components/base/searchable-select.tsx'
import type { WorktreeBranch, WorktreeListItem } from '../../../../src/shared/protocol.ts'

beforeEach(() => {
  cleanup()
})

const makeT = (key: string): string => {
  const map: Record<string, string> = {
    reuse: '复用',
    reusePlaceholder: '选择已有 worktree（留空 = 新建）',
    noReusable: '暂无可用 worktree',
    reuseSearchPlaceholder: '搜索已有 worktree…',
    baseBranchLabel: '基于分支',
    basePlaceholder: '当前分支',
    basePlaceholderWithName: '当前分支 {name}',
    noBranches: '暂无可用分支',
    branchCheckedOut: '已检出',
    baseSearchPlaceholder: '搜索分支名…',
  }
  return map[key] ?? key
}

const MANAGED: WorktreeListItem = {
  name: 'foo',
  path: '/repo/.dsh/worktree/foo',
  branch: 'foo',
  head: null,
  exists: true,
  dirty: false,
  state: 'working',
  managed: true,
  baseCommit: null,
  createdAt: null,
  createdBy: null,
}

const UNMANAGED: WorktreeListItem = {
  name: 'feature/x',
  path: '/repo/wt-x',
  branch: 'feature/x',
  head: null,
  exists: true,
  dirty: false,
  state: 'working',
  managed: false,
  baseCommit: null,
  createdAt: null,
  createdBy: null,
}

function openSelect(testId: string): HTMLElement {
  const trigger = screen.getByTestId(testId)
  fireEvent.focus(trigger)
  const listbox = screen.getByRole('listbox')
  expect(listbox).toBeTruthy()
  return trigger
}

function optionRoles(): HTMLElement[] {
  return screen.getAllByRole('option')
}

function optionTexts(): string[] {
  return optionRoles().map((o) => o.textContent ?? '')
}

describe('SearchableSelect', () => {
  const BASE_OPTIONS: SearchableOption[] = [
    { value: '', label: '选择已有 worktree（留空 = 新建）', pinned: true },
    { value: '/repo/.dsh/worktree/foo', label: 'foo（/repo/.dsh/worktree/foo）' },
    { value: '/repo/wt-feat', label: 'feat/x（/repo/wt-feat）' },
  ]

  function renderSelect(overrides: Partial<Parameters<typeof SearchableSelect>[0]> = {}) {
    const onChange = vi.fn()
    const props: Parameters<typeof SearchableSelect>[0] = {
      options: BASE_OPTIONS,
      value: '',
      placeholder: '选择已有 worktree（留空 = 新建）',
      disabled: false,
      onChange,
      searchPlaceholder: '搜索已有 worktree…',
      noMatchText: '暂无可用 worktree',
      testId: 'reuse-select',
      ariaLabel: '复用',
      ...overrides,
    }
    render(<SearchableSelect {...props} />)
    return { onChange, props }
  }

  it('trigger 是唯一 role=combobox（closed），带 testid 与 opt-in 类', () => {
    renderSelect()
    const combos = screen.getAllByRole('combobox')
    expect(combos).toHaveLength(1)
    expect(screen.getByRole('combobox', { name: '复用' })).toBeTruthy()
    const trigger = screen.getByTestId('reuse-select')
    // 回归红线（pointer-events opt-in）：trigger 根带 css.select 类（哈希化断言非空）
    expect((trigger.getAttribute('class') ?? '').length).toBeGreaterThan(0)
  })

  it('开合零提交：点开 → Escape 关 → onChange 零调用', () => {
    const { onChange } = renderSelect()
    const trigger = openSelect('reuse-select')
    expect(optionTexts()).toContain('foo（/repo/.dsh/worktree/foo）')
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('过滤：大小写不敏感子串；pinned 行恒显示', () => {
    renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'FEAT' } })
    const texts = optionTexts()
    expect(texts).toContain('选择已有 worktree（留空 = 新建）') // pinned 不被过滤
    expect(texts).toContain('feat/x（/repo/wt-feat）')
    expect(texts).not.toContain('foo（/repo/.dsh/worktree/foo）')
  })

  it('path 可搜（value/label 括号内 path 进 haystack）；行内容单行无副行', () => {
    renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: '/repo/wt' } })
    expect(optionTexts()).toEqual(['选择已有 worktree（留空 = 新建）', 'feat/x（/repo/wt-feat）'])
    for (const row of optionRoles()) {
      expect(row.textContent ?? '').toBe(row.firstElementChild?.textContent ?? '')
    }
  })

  it('空 query 复位 → 全量 option（含普通行）', () => {
    renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'feat' } })
    expect(optionTexts()).toHaveLength(2)
    fireEvent.change(trigger, { target: { value: '' } })
    expect(optionTexts()).toHaveLength(3)
  })

  it('行点击提交：onChange 恰一次 + 面板关', () => {
    const { onChange } = renderSelect()
    openSelect('reuse-select')
    fireEvent.click(screen.getByRole('option', { name: 'foo（/repo/.dsh/worktree/foo）' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('/repo/.dsh/worktree/foo')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('键盘：ArrowDown → Enter 提交 active；Escape 不提交', () => {
    const { onChange } = renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('/repo/wt-feat')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('评审 F2：开面板直接 Enter（已有选中值）→ 保持已选（不重发 onChange、不落 pinned 空行），面板关', () => {
    const { onChange } = renderSelect({ value: '/repo/.dsh/worktree/foo' })
    const trigger = openSelect('reuse-select')
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('评审 F2：已选中值下输入过滤词后未动方向键直接 Enter → 提交首个非 pinned 匹配（不落 pinned 空行）', () => {
    const { onChange } = renderSelect({ value: '/repo/.dsh/worktree/foo' })
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'feat' } })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('/repo/wt-feat')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('评审 F2：过滤无匹配（仅剩 pinned 行）→ 无 active → Enter 不动作（不误提交 pinned 空行清空已选）', () => {
    const { onChange } = renderSelect({ value: '/repo/.dsh/worktree/foo' })
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'zzz-no-match' } })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeTruthy() // 面板保留，用户可 Escape/方向键继续
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Escape 关面板不提交（query 复位）', () => {
    const { onChange } = renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'feat' } })
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
    openSelect('reuse-select')
    expect(optionTexts()).toHaveLength(3)
  })

  it('无匹配 → noMatch 文案 + 无普通 option（pinned 仍显示）', () => {
    renderSelect()
    const trigger = openSelect('reuse-select')
    fireEvent.change(trigger, { target: { value: 'zzz-no-match' } })
    expect(screen.getByText('暂无可用 worktree')).toBeTruthy()
    const texts = optionTexts()
    expect(texts).toEqual(['选择已有 worktree（留空 = 新建）'])
  })

  it('disabled：trigger disabled，点开无面板', () => {
    renderSelect({ disabled: true })
    const trigger = screen.getByTestId('reuse-select') as HTMLInputElement
    expect(trigger.disabled).toBe(true)
    fireEvent.focus(trigger)
    fireEvent.click(trigger)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('触发框回显：value 有选中 → display 优先；无选中 → placeholder', () => {
    renderSelect({ value: '/repo/.dsh/worktree/foo' })
    const trigger = screen.getByTestId('reuse-select') as HTMLInputElement
    expect(trigger.value).toBe('foo（/repo/.dsh/worktree/foo）')
  })
})

describe('ReuseSelect', () => {
  it('受管/未托管 option 文案区分；首项 pinned 空行 label = reusePlaceholder', () => {
    const onStage = vi.fn()
    render(<ReuseSelect items={[MANAGED, UNMANAGED]} staged={null} disabled={false} onStage={onStage} t={makeT} />)
    expect(screen.getByTestId('reuse-select')).toBeTruthy()
    openSelect('reuse-select')
    const texts = optionTexts()
    expect(texts[0]).toBe('选择已有 worktree（留空 = 新建）') // pinned 顶置空行
    expect(texts).toContain('foo（/repo/.dsh/worktree/foo）') // 受管
    expect(texts).toContain('feature/x（/repo/wt-x）') // 未托管 <branch>（<path>）
  })

  it('行内容 = v4 单行 label（无 detail 副行重复 path）', () => {
    render(<ReuseSelect items={[MANAGED, UNMANAGED]} staged={null} disabled={false} onStage={vi.fn()} t={makeT} />)
    openSelect('reuse-select')
    expect(optionTexts()).toEqual([
      '选择已有 worktree（留空 = 新建）', // pinned 顶置空行
      'foo（/repo/.dsh/worktree/foo）', // 受管
      'feature/x（/repo/wt-x）', // 未托管
    ])
  })

  it('点普通行 → onStage({path,name})（byPath 解析）', () => {
    const onStage = vi.fn()
    render(<ReuseSelect items={[MANAGED, UNMANAGED]} staged={null} disabled={false} onStage={onStage} t={makeT} />)
    openSelect('reuse-select')
    fireEvent.click(screen.getByRole('option', { name: 'feature/x（/repo/wt-x）' }))
    expect(onStage).toHaveBeenCalledWith({ path: '/repo/wt-x', name: 'feature/x' })
  })

  it('点 pinned 空行（回空）→ onStage(null)（v3 规则 3：回空 = 新建）', () => {
    const onStage = vi.fn()
    render(
      <ReuseSelect
        items={[MANAGED]}
        staged={{ path: '/repo/.dsh/worktree/foo', name: 'foo' }}
        disabled={false}
        onStage={onStage}
        t={makeT}
      />,
    )
    openSelect('reuse-select')
    fireEvent.click(screen.getByRole('option', { name: '选择已有 worktree（留空 = 新建）' }))
    expect(onStage).toHaveBeenCalledWith(null)
  })

  it('staged 有值 → trigger 回显 label；无 staged → 占位（placeholder 文案）', () => {
    const props = (staged: { path: string; name: string } | null) => ({
      items: [MANAGED],
      staged,
      disabled: false,
      onStage: vi.fn(),
      t: makeT,
    })
    const { rerender } = render(<ReuseSelect {...props(null)} />)
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).value).toBe('')
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).placeholder).toBe(
      '选择已有 worktree（留空 = 新建）',
    )
    rerender(<ReuseSelect {...props({ path: '/repo/.dsh/worktree/foo', name: 'foo' })} />)
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).value).toBe('foo（/repo/.dsh/worktree/foo）')
  })

  it('评审 F2（wrapper 锁死）：已 staged 后开面板直接 Enter → onStage 不被重置为 null（不丢复用选择）', () => {
    const onStage = vi.fn()
    render(
      <ReuseSelect
        items={[MANAGED, UNMANAGED]}
        staged={{ path: '/repo/.dsh/worktree/foo', name: 'foo' }}
        disabled={false}
        onStage={onStage}
        t={makeT}
      />,
    )
    const trigger = openSelect('reuse-select')
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onStage).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
    expect((trigger as HTMLInputElement).value).toBe('foo（/repo/.dsh/worktree/foo）')
  })

  it('items 空 → 面板只有 pinned 行 + noReusable 空态文案', () => {
    render(<ReuseSelect items={[]} staged={null} disabled={false} onStage={vi.fn()} t={makeT} />)
    openSelect('reuse-select')
    expect(screen.getByText('暂无可用 worktree')).toBeTruthy()
    expect(optionTexts()).toEqual(['选择已有 worktree（留空 = 新建）'])
  })

  it('disabled=true → trigger disabled（面板不可开）', () => {
    render(<ReuseSelect items={[MANAGED]} staged={null} disabled={true} onStage={vi.fn()} t={makeT} />)
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).disabled).toBe(true)
  })

  /** 同 path 双绑定记录：name/state 不同（wire 顺序 = createdAt 升序 ⇒ 首条即最早记录）。 */
  const DUP_SECOND: WorktreeListItem = { ...MANAGED, name: 'renamed', state: 'brought-back' }

  it('同 path 双记录（name/state 不同）→ 只渲染 1 个选项，label 取首条', () => {
    render(<ReuseSelect items={[MANAGED, DUP_SECOND]} staged={null} disabled={false} onStage={vi.fn()} t={makeT} />)
    openSelect('reuse-select')
    expect(optionTexts()).toEqual([
      '选择已有 worktree（留空 = 新建）', // pinned 顶置空行
      'foo（/repo/.dsh/worktree/foo）', // 首条（DUP_SECOND 被去重丢弃）
    ])
    expect(screen.queryByRole('option', { name: 'renamed（/repo/.dsh/worktree/foo）' })).toBeNull()
  })

  it('同 path 双记录：byPath 解析首条 name（选中唯一行 → onStage 首条）', () => {
    const onStage = vi.fn()
    render(<ReuseSelect items={[MANAGED, DUP_SECOND]} staged={null} disabled={false} onStage={onStage} t={makeT} />)
    openSelect('reuse-select')
    fireEvent.click(screen.getByRole('option', { name: 'foo（/repo/.dsh/worktree/foo）' }))
    expect(onStage).toHaveBeenCalledWith({ path: '/repo/.dsh/worktree/foo', name: 'foo' })
  })

  it('同 path 双记录：staged 回显首条 label 规则；同名不同 path 不合并', () => {
    const otherPath: WorktreeListItem = { ...MANAGED, path: '/repo/.dsh/worktree/foo-2' }
    render(
      <ReuseSelect
        items={[MANAGED, DUP_SECOND, otherPath]}
        staged={{ path: '/repo/.dsh/worktree/foo', name: 'foo' }}
        disabled={false}
        onStage={vi.fn()}
        t={makeT}
      />,
    )
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).value).toBe('foo（/repo/.dsh/worktree/foo）')
    openSelect('reuse-select')
    expect(optionTexts()).toHaveLength(3)
    expect(optionTexts()).toContain('foo（/repo/.dsh/worktree/foo-2）')
  })
})

const MAIN: WorktreeBranch = { name: 'main', tip: 'c6bbd13', current: true, checkedOut: true }
const FEAT: WorktreeBranch = { name: 'feat/add-log-msg', tip: 'abc1234', current: false, checkedOut: false }
const CHECKED: WorktreeBranch = { name: 'feat/checked', tip: 'def5678', current: false, checkedOut: true }

describe('BranchSelect', () => {
  it('首项 pinned「当前分支 <name>」行（有 current）；main/分支为可过滤普通行', () => {
    render(<BranchSelect items={[MAIN, FEAT]} selected={null} disabled={false} onChange={vi.fn()} t={makeT} />)
    const trigger = screen.getByTestId('base-select') as HTMLInputElement
    expect(trigger.getAttribute('aria-label')).toBe('基于分支')
    expect(trigger.value).toBe('当前分支 main')
    openSelect('base-select')
    const texts = optionTexts()
    expect(texts[0]).toBe('当前分支 main') // pinned 顶置
    expect(texts).toContain('main')
    expect(texts).toContain('feat/add-log-msg')
  })

  it('行内容 = v4 单行 label（无 detail 副行重复分支名）', () => {
    render(<BranchSelect items={[MAIN, CHECKED, FEAT]} selected={null} disabled={false} onChange={vi.fn()} t={makeT} />)
    openSelect('base-select')
    expect(optionTexts()).toEqual([
      '当前分支 main', // pinned 顶置
      'main',
      'feat/checked（已检出）',
      'feat/add-log-msg',
    ])
  })

  it('无 current 项（detached HEAD）→ pinned 行 label = 纯「当前分支」', () => {
    render(
      <BranchSelect
        items={[{ ...FEAT, current: false }]}
        selected={null}
        disabled={false}
        onChange={vi.fn()}
        t={makeT}
      />,
    )
    const trigger = screen.getByTestId('base-select') as HTMLInputElement
    expect(trigger.value).toBe('当前分支')
    openSelect('base-select')
    expect(optionTexts()[0]).toBe('当前分支')
  })

  it('checkedOut && !current → option 带「已检出」后缀（仅展示，不拦截）', () => {
    render(
      <BranchSelect
        items={[MAIN, CHECKED, FEAT]}
        selected="feat/checked"
        disabled={false}
        onChange={vi.fn()}
        t={makeT}
      />,
    )
    const trigger = screen.getByTestId('base-select') as HTMLInputElement
    expect(trigger.value).toBe('feat/checked（已检出）') // 受控回显
    openSelect('base-select')
    const texts = optionTexts()
    expect(texts).toContain('feat/checked（已检出）')
    expect(texts).toContain('feat/add-log-msg') // 未检出无后缀
  })

  it('过滤 main 分支（普通行保留；pinned 恒显示）', () => {
    render(<BranchSelect items={[MAIN, FEAT]} selected={null} disabled={false} onChange={vi.fn()} t={makeT} />)
    const trigger = openSelect('base-select')
    fireEvent.change(trigger, { target: { value: 'main' } })
    const texts = optionTexts()
    expect(texts).toContain('main')
    expect(texts).not.toContain('feat/add-log-msg')
  })

  it('点分支 option → onChange(branch 短名)', () => {
    const onChange = vi.fn()
    render(<BranchSelect items={[MAIN, FEAT]} selected={null} disabled={false} onChange={onChange} t={makeT} />)
    openSelect('base-select')
    fireEvent.click(screen.getByRole('option', { name: 'feat/add-log-msg' }))
    expect(onChange).toHaveBeenCalledWith('feat/add-log-msg')
  })

  it('点 pinned 当前分支行（回空）→ onChange(null)', () => {
    const onChange = vi.fn()
    render(
      <BranchSelect items={[MAIN, FEAT]} selected="feat/add-log-msg" disabled={false} onChange={onChange} t={makeT} />,
    )
    openSelect('base-select')
    fireEvent.click(screen.getByRole('option', { name: '当前分支 main' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('评审 F2（wrapper 锁死）：已选 main 后开面板直接 Enter → 不变回当前分支（onChange 不触发、不回空）', () => {
    const onChange = vi.fn()
    render(<BranchSelect items={[MAIN, FEAT]} selected="main" disabled={false} onChange={onChange} t={makeT} />)
    const trigger = screen.getByTestId('base-select') as HTMLInputElement
    expect(trigger.value).toBe('main')
    const panelTrigger = openSelect('base-select')
    fireEvent.keyDown(panelTrigger, { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('items 空 → pinned「当前分支」行 + noBranches 空态文案', () => {
    render(<BranchSelect items={[]} selected={null} disabled={false} onChange={vi.fn()} t={makeT} />)
    openSelect('base-select')
    expect(screen.getByText('暂无可用分支')).toBeTruthy()
    expect(optionTexts()).toEqual(['当前分支'])
  })

  it('disabled=true → trigger disabled', () => {
    render(<BranchSelect items={[MAIN]} selected={null} disabled={true} onChange={vi.fn()} t={makeT} />)
    expect((screen.getByTestId('base-select') as HTMLInputElement).disabled).toBe(true)
  })
})
