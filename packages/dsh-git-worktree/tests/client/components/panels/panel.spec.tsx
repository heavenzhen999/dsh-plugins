// @vitest-environment jsdom
/**
 * panel.spec.tsx —— WorktreePanel v4 主 UI 测试（定位一律 role / testid / text，禁 CSS class）。
 * store 用真实实例驱动；arm/disarm mock 同步写 store 以镜像真实 index.ts 行为。
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { WorktreePanel } from '../../../../src/client/components/panels/worktree-panel.tsx'
import { createWorktreeStore, type WorktreeStore } from '../../../../src/client/behaviors/worktree-store.ts'
import type { WorktreeBranch, WorktreeListItem } from '../../../../src/shared/protocol.ts'

beforeEach(() => {
  cleanup()
})
afterEach(() => {
  vi.useRealTimers()
})

function makeT(key: string): string {
  const map: Record<string, string> = {
    panelTitle: 'Worktree',
    worktreeModeLabel: 'Worktree 模式',
    reuse: '复用',
    createNew: '新建',
    createPlaceholder: '分支名（留空自动生成）',
    reusePlaceholder: '选择已有 worktree（留空 = 新建）',
    noReusable: '暂无可用 worktree',
    baseBranchLabel: '基于分支',
    basePlaceholder: '当前分支',
    basePlaceholderWithName: '当前分支 {name}',
    noBranches: '暂无可用分支',
    branchCheckedOut: '已检出',
    reuseSearchPlaceholder: '搜索已有 worktree…',
    baseSearchPlaceholder: '搜索分支名…',
  }
  return map[key] ?? key
}

const SESSION = 'sess-1'

const ITEM_A: WorktreeListItem = {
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

const ITEM_B: WorktreeListItem = {
  name: 'bar',
  path: '/repo/.dsh/worktree/bar',
  branch: 'bar',
  head: null,
  exists: true,
  dirty: false,
  state: 'working',
  managed: true,
  baseCommit: null,
  createdAt: null,
  createdBy: null,
}

const MAIN_BRANCH: WorktreeBranch = { name: 'main', tip: 'c6bbd13', current: true, checkedOut: true }
const FEAT_BRANCH: WorktreeBranch = { name: 'feat/add-log-msg', tip: 'abc1234', current: false, checkedOut: false }

type PanelProps = Parameters<typeof WorktreePanel>[0]

type PanelTestProps = PanelProps & {
  store: WorktreeStore
  armWorktreeMode: ReturnType<typeof vi.fn>
  armReuseMode: ReturnType<typeof vi.fn>
  disarmWorktreeMode: ReturnType<typeof vi.fn>
  refreshWorktrees: ReturnType<typeof vi.fn>
  refreshBranches: ReturnType<typeof vi.fn>
}

const AUTO_RE = /^worktree\/auto-[0-9a-f]{8}$/u

function makeProps(overrides: Partial<PanelProps> = {}): PanelTestProps {
  const store: WorktreeStore = createWorktreeStore()
  const armWorktreeMode = vi.fn(async (name: string) => {
    store.declare(SESSION, name) // 镜像 index.ts 真实行为（v4：name 恒 string）
  })
  const armReuseMode = vi.fn(async (_path: string, name: string) => {
    store.declare(SESSION, name) // 镜像 index.ts 真实行为（03 armReuseMode 成功 declare）
  })
  const disarmWorktreeMode = vi.fn(async () => {
    store.clear(SESSION) // 镜像 index.ts 真实行为
  })
  const refreshWorktrees = vi.fn().mockResolvedValue([])
  const refreshBranches = vi.fn().mockResolvedValue([])
  const props = {
    store,
    sessionIdOf: () => SESSION,
    currentCwd: () => '/repo',
    currentBlank: () => true,
    armWorktreeMode,
    armReuseMode,
    disarmWorktreeMode,
    refreshWorktrees,
    refreshBranches,
    t: makeT,
    ...overrides,
  }
  return props as PanelTestProps
}

function renderPanel(overrides: Partial<PanelProps> = {}) {
  const props = makeProps(overrides)
  const view = render(<WorktreePanel {...props} />)
  return { ...props, view }
}

function renderCreateArmed(branches: WorktreeBranch[] = [], base: string | null = null) {
  const props = makeProps()
  props.store.setBranch(SESSION, 'create')
  props.store.setBranches({ branches, branchesError: null })
  if (base !== null) props.store.setBase(SESSION, base)
  props.store.declare(SESSION, 'worktree/armed-x') // 武装恒带名（v4）
  render(<WorktreePanel {...props} />)
  return props
}

function renderReuseArmed(list: WorktreeListItem[], stagedPath: string | null = null) {
  const props = makeProps()
  props.store.setBranch(SESSION, 'reuse')
  props.store.setList({ worktreeList: list, listError: null })
  if (stagedPath !== null) {
    const item = list.find((w) => w.path === stagedPath)
    props.store.stageReuse(SESSION, item ? { path: item.path, name: item.name } : null)
  }
  props.store.declare(SESSION, 'worktree/armed-x') // v4：武装恒带名
  render(<WorktreePanel {...props} />)
  return props
}

function openCombobox(testId: string): HTMLElement {
  const trigger = screen.getByTestId(testId)
  fireEvent.focus(trigger)
  expect(screen.getByRole('listbox')).toBeTruthy()
  return trigger
}

function pickOption(testId: string, optionName: string | RegExp): void {
  openCombobox(testId)
  fireEvent.click(screen.getByRole('option', { name: optionName }))
}

async function flushArms(): Promise<void> {
  await act(async () => {})
}

function modeSwitch(): HTMLButtonElement {
  return screen.getByRole('switch', { name: 'Worktree 模式' }) as HTMLButtonElement
}

describe('WorktreePanel v4', () => {
  it('1. OFF 态：仅主 Switch，无 segmented/combobox/input', () => {
    renderPanel()
    expect(modeSwitch()).toBeTruthy()
    expect(screen.getByText('Worktree 模式')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByTestId('create-input')).toBeNull()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('P1. OFF→ON（无输入）：arm 收到确定 auto 名；input 回填同名可见', async () => {
    const { armWorktreeMode } = renderPanel()
    const sw = modeSwitch()
    await act(async () => {
      fireEvent.click(sw)
    })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    const input = screen.getByTestId('create-input') as HTMLInputElement
    expect(input.value).toMatch(AUTO_RE)
    expect(armWorktreeMode).toHaveBeenCalledTimes(1)
    expect(armWorktreeMode).toHaveBeenCalledWith(input.value, undefined)
  })

  it('P2. ON 后输入：防抖 900ms 一次命令；typed 名规范化 worktree/ 前缀', async () => {
    vi.useFakeTimers()
    const { armWorktreeMode } = renderPanel()
    await act(async () => {
      fireEvent.click(modeSwitch())
    })
    const input = screen.getByTestId('create-input')

    fireEvent.change(input, { target: { value: 'add-x-column' } })
    await act(async () => {
      vi.advanceTimersByTime(899)
    })
    expect(armWorktreeMode).toHaveBeenCalledTimes(1) // 仅 ON 时那次

    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(armWorktreeMode).toHaveBeenCalledTimes(2)
    expect(armWorktreeMode).toHaveBeenLastCalledWith('worktree/add-x-column', undefined)

    fireEvent.change(input, { target: { value: 'worktree/add-x-column' } })
    await act(async () => {
      vi.advanceTimersByTime(900)
    })
    expect(armWorktreeMode).toHaveBeenCalledTimes(2)
  })

  it('P3. create 空态 → reuse 空态 → create 空态：auto 名会话级沿用，全程只 arm 一次', async () => {
    const { armWorktreeMode } = renderPanel()
    await act(async () => {
      fireEvent.click(modeSwitch())
    }) // ON：arm auto 1
    const firstAuto = armWorktreeMode.mock.calls[0]![0] as string
    await act(async () => {
      fireEvent.click(screen.getByText('复用'))
    }) // reuse 空 → create auto（同指纹 → 跳过）
    await act(async () => {
      fireEvent.click(screen.getByText('新建'))
    }) // create 空 → 沿用同 auto（跳过）
    expect(armWorktreeMode).toHaveBeenCalledTimes(1)
    expect(armWorktreeMode).toHaveBeenCalledWith(firstAuto, undefined)
  })

  it('P4. ON（auto A）→ typed 改名 → 回空态：auto 名沿用 A（pendingAutoRef 不因 typed 重置）', async () => {
    vi.useFakeTimers()
    const { armWorktreeMode } = renderPanel()
    await act(async () => {
      fireEvent.click(modeSwitch())
    })
    const autoA = armWorktreeMode.mock.calls[0]![0] as string
    expect(autoA).toMatch(AUTO_RE)

    const input = screen.getByTestId('create-input')
    fireEvent.change(input, { target: { value: 'other' } })
    await act(async () => {
      vi.advanceTimersByTime(900)
    })
    expect(armWorktreeMode).toHaveBeenLastCalledWith('worktree/other', undefined)

    fireEvent.change(input, { target: { value: '' } })
    await act(async () => {
      vi.advanceTimersByTime(900)
    })
    expect(armWorktreeMode).toHaveBeenLastCalledWith(autoA, undefined)
    expect((input as HTMLInputElement).value).toBe(autoA) // 回填可见
  })

  it('P5. 复用选中 A 后回空：handleStage(null) arm create auto（规则 3）', async () => {
    const props = renderReuseArmed([ITEM_A], '/repo/.dsh/worktree/foo')
    pickOption('reuse-select', '选择已有 worktree（留空 = 新建）') // pinned 空行 → 回空
    await flushArms()
    expect(props.store.stateOf(SESSION).reuseStaged).toBeNull()
    expect(props.armWorktreeMode).toHaveBeenCalledTimes(1)
    const auto = props.armWorktreeMode.mock.calls[0]![0] as string
    expect(auto).toMatch(AUTO_RE)
    expect(props.armWorktreeMode).toHaveBeenCalledWith(auto, undefined)
  })

  it('6. 复用选中 A：stageReuse 写入 + armReuseMode(A) 恰一次', async () => {
    const props = renderReuseArmed([ITEM_A])
    pickOption('reuse-select', 'foo（/repo/.dsh/worktree/foo）')
    await flushArms()
    expect(props.store.stateOf(SESSION).reuseStaged).toEqual({ path: '/repo/.dsh/worktree/foo', name: 'foo' })
    expect(props.armReuseMode).toHaveBeenCalledTimes(1)
    expect(props.armReuseMode).toHaveBeenCalledWith('/repo/.dsh/worktree/foo', 'foo')
  })

  it('6b. 同 path 双记录：下拉只 1 行可选 → 选中即 arm 首条恰一次 + staged 回显首条', async () => {
    // wire 顺序 = createdAt 升序 ⇒ 首条为「代表记录」（name=foo，与 ITEM_A 同 path）
    const dupRenamed: WorktreeListItem = { ...ITEM_A, name: 'renamed', state: 'brought-back' }
    const props = renderReuseArmed([ITEM_A, dupRenamed])
    openCombobox('reuse-select')
    const opts = screen.getAllByRole('option').map((o) => o.textContent ?? '')
    expect(opts).toEqual(['选择已有 worktree（留空 = 新建）', 'foo（/repo/.dsh/worktree/foo）'])
    fireEvent.click(screen.getByRole('option', { name: 'foo（/repo/.dsh/worktree/foo）' }))
    await flushArms()
    expect(props.store.stateOf(SESSION).reuseStaged).toEqual({ path: '/repo/.dsh/worktree/foo', name: 'foo' })
    expect(props.armReuseMode).toHaveBeenCalledTimes(1)
    expect(props.armReuseMode).toHaveBeenCalledWith('/repo/.dsh/worktree/foo', 'foo')
    expect((screen.getByTestId('reuse-select') as HTMLInputElement).value).toBe('foo（/repo/.dsh/worktree/foo）')
  })

  it('7. 复用改选 B：re-arm armReuseMode(B)（last-wins 串行）', async () => {
    const props = renderReuseArmed([ITEM_A, ITEM_B], '/repo/.dsh/worktree/foo')
    expect(props.armReuseMode).not.toHaveBeenCalled() // 预置 staged 不触发 arm
    pickOption('reuse-select', 'bar（/repo/.dsh/worktree/bar）')
    await flushArms()
    expect(props.store.stateOf(SESSION).reuseStaged).toEqual({ path: '/repo/.dsh/worktree/bar', name: 'bar' })
    expect(props.armReuseMode).toHaveBeenCalledTimes(1)
    expect(props.armReuseMode).toHaveBeenCalledWith('/repo/.dsh/worktree/bar', 'bar')
  })

  it('P6. 新建 segment 显示 base 下拉；默认 current 项 → selected null → arm 无 baseCommit', async () => {
    const props = renderCreateArmed([MAIN_BRANCH, FEAT_BRANCH])
    const trigger = screen.getByTestId('base-select') as HTMLInputElement
    expect(trigger.value).toBe('当前分支 main')
    expect(props.store.stateOf(SESSION).base).toBeNull()
    openCombobox('base-select')
    const pinned = screen.getByRole('option', { name: '当前分支 main' })
    expect(pinned.getAttribute('aria-selected')).toBe('true')
    expect(props.armWorktreeMode).not.toHaveBeenCalled()
  })

  it('P7. base 下拉选 feat/add-log-msg：store.base 写入 + re-arm 带 baseCommit', async () => {
    const props = renderCreateArmed([MAIN_BRANCH, FEAT_BRANCH])
    pickOption('base-select', 'feat/add-log-msg')
    await flushArms()
    expect(props.store.stateOf(SESSION).base).toBe('feat/add-log-msg')
    expect(props.armWorktreeMode).toHaveBeenCalledTimes(1)
    expect(props.armWorktreeMode).toHaveBeenCalledWith('worktree/armed-x', 'feat/add-log-msg')
  })

  it('P8. base 回当前分支（空）：store.base=null + re-arm 无 baseCommit', async () => {
    const props = renderCreateArmed([MAIN_BRANCH, FEAT_BRANCH], 'feat/add-log-msg')
    pickOption('base-select', '当前分支 main') // pinned 钉住行 → null
    await flushArms()
    expect(props.store.stateOf(SESSION).base).toBeNull()
    expect(props.armWorktreeMode).toHaveBeenCalledTimes(1)
    expect(props.armWorktreeMode).toHaveBeenCalledWith('worktree/armed-x', undefined)
  })

  it('P9. 复用 segment 不出现 base 下拉', async () => {
    renderReuseArmed([ITEM_A])
    expect(screen.getByRole('combobox')).toBeTruthy()
    expect(screen.queryByTestId('base-select')).toBeNull()
    expect(screen.queryByText('基于分支')).toBeNull()
  })

  it('P10. 分支数据缺失（未拉取）：base 下拉显示 pinned「当前分支」+ noBranches 空态，不抛', async () => {
    renderCreateArmed([]) // 空分支列表
    openCombobox('base-select')
    expect(screen.getByRole('option', { name: '当前分支' })).toBeTruthy() // detached：纯「当前分支」
    expect(screen.getByText('暂无可用分支')).toBeTruthy()
  })

  it('11. 切 OFF：disarmWorktreeMode + store 清空（reuseStaged/branch/name/base 全清）', async () => {
    const props = renderCreateArmed([MAIN_BRANCH], 'feat/add-log-msg')
    const sw = modeSwitch()
    await act(async () => {
      fireEvent.click(sw)
    })
    expect(props.disarmWorktreeMode).toHaveBeenCalledTimes(1)
    expect(props.store.stateOf(SESSION)).toEqual({
      name: undefined,
      worktree: false,
      reuseStaged: null,
      branch: null,
      base: null,
    })
    expect(sw.getAttribute('aria-checked')).toBe('false')
  })

  it('12. arm 失败：notice 显示 + store 不 declare；指纹复位后可重试', async () => {
    const props = renderReuseArmed([ITEM_A])
    props.armReuseMode.mockRejectedValueOnce(new Error('指令未执行成功'))
    pickOption('reuse-select', 'foo（/repo/.dsh/worktree/foo）')
    await flushArms()
    expect(screen.getByTestId('workflow-panel').getAttribute('title')).toBe('指令未执行成功')
    expect(props.store.stateOf(SESSION).worktree).toBe(true)
    expect(props.store.stateOf(SESSION).name).toBe('worktree/armed-x')

    props.armReuseMode.mockResolvedValueOnce(undefined)
    pickOption('reuse-select', 'foo（/repo/.dsh/worktree/foo）')
    await flushArms()
    expect(props.armReuseMode).toHaveBeenCalledTimes(2)
  })

  it('B12. 无会话新建页（currentBlank 恒 false）：门禁移除后面板照常渲染，不返回 null', () => {
    renderPanel({ sessionIdOf: () => undefined, currentBlank: () => false })
    expect(screen.getByTestId('workflow-panel')).toBeTruthy()
  })

  it('14. 卸载清定时器：fake timers 下 unmount 无泄漏', async () => {
    vi.useFakeTimers()
    const { view } = renderPanel()
    await act(async () => {
      fireEvent.click(modeSwitch())
    })
    fireEvent.change(screen.getByTestId('create-input'), { target: { value: 'login' } })
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('15. 零按钮回归：无任何 role=button 的面板动作按钮（主 Switch/segment 除外）', async () => {
    renderReuseArmed([ITEM_A])
    expect(screen.queryByTestId('open-in-button')).toBeNull()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('16. busy 守卫：arm in-flight 期间所有控件 disabled', async () => {
    const store: WorktreeStore = createWorktreeStore()
    const armWorktreeMode = vi.fn((name: string) => {
      store.declare(SESSION, name)
      return new Promise<void>(() => {})
    })
    render(
      <WorktreePanel
        store={store}
        sessionIdOf={() => SESSION}
        currentCwd={() => '/repo'}
        currentBlank={() => true}
        armWorktreeMode={armWorktreeMode}
        armReuseMode={vi.fn()}
        disarmWorktreeMode={vi.fn()}
        refreshWorktrees={vi.fn().mockResolvedValue([])}
        refreshBranches={vi.fn().mockResolvedValue([])}
        t={makeT}
      />,
    )
    fireEvent.click(modeSwitch())
    await act(async () => {})
    expect((modeSwitch() as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByTestId('create-input') as HTMLInputElement).disabled).toBe(true)
  })

  it('17. 数据预拉回归：挂载 refreshWorktrees；进入复用再 refresh；进入新建 refreshBranches', async () => {
    const props = makeProps()
    props.store.setList({ worktreeList: [ITEM_A], listError: null })
    props.store.setBranches({ branches: [MAIN_BRANCH], branchesError: null })
    render(<WorktreePanel {...props} />)
    expect(props.refreshWorktrees).toHaveBeenCalledTimes(1)
    await act(async () => {
      fireEvent.click(modeSwitch())
    })
    act(() => {
      fireEvent.click(screen.getByText('复用'))
    })
    expect(props.refreshWorktrees).toHaveBeenCalledTimes(2)
    act(() => {
      fireEvent.click(screen.getByText('新建'))
    })
    expect(props.refreshBranches).toHaveBeenCalledTimes(2)
    const select = screen.getByTestId('base-select')
    // 回归红线：`.root` pointer-events:none（继承），无 opt-in 类则点击穿透——select 拉不开。
    expect((select.getAttribute('class') ?? '').length).toBeGreaterThan(0)
  })

  it('P11 关联：ON 后已按 auto 名武装（typed 改名前的首个调用即确定名）', async () => {
    const { armWorktreeMode } = renderPanel()
    await act(async () => {
      fireEvent.click(modeSwitch())
    })
    const first = armWorktreeMode.mock.calls[0] as [string, unknown]
    expect(first[0]).toMatch(AUTO_RE)
  })
})
