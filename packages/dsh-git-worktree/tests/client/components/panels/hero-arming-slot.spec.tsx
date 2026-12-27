// @vitest-environment jsdom
/**
 * hero-arming-slot.spec.tsx —— hero 槽适配组件：会话/文案透传、竖线仅装饰、零 DOM 查询与零根挂载副作用。
 *
 * 红线：定位一律 aria / role / testid，禁按 CSS 类名定位；竖线样式契约断模块样式源码。
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { HeroArmingSlot } from '../../../../src/client/components/panels/hero-arming-slot.tsx'
import { createWorktreeStore } from '../../../../src/client/behaviors/worktree-store.ts'
import type { WorktreePanelProps } from '../../../../src/client/components/panels/worktree-panel.tsx'

const TEXT: Record<string, string> = {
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

/** 文案函数：与注册项 `locale: NS` 合成的 `t` 同形。 */
function t(key: string): string {
  return TEXT[key] ?? key
}

const SHEET_SOURCE = readFileSync(
  resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../../../../src/client/components/panels/hero-arming-slot.module.css',
  ),
  'utf8',
)

function panelPropsFor(
  sessionId: string,
  tFn: (key: string) => string,
  store = createWorktreeStore(),
): WorktreePanelProps {
  return {
    currentCwd: () => '/repo',
    currentBlank: () => true,
    armWorktreeMode: vi.fn(async () => {}),
    armReuseMode: vi.fn(async () => {}),
    disarmWorktreeMode: vi.fn(async () => {}),
    refreshWorktrees: vi.fn(async () => []),
    refreshBranches: vi.fn(async () => []),
    store,
    sessionIdOf: () => sessionId,
    t: tFn,
  }
}

function cssBlock(selector: string): string {
  return new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(SHEET_SOURCE)?.[1] ?? ''
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('HeroArmingSlot：槽标准 props 适配', () => {
  it('把传入的 sessionId 与 t 原样交给注入面，并用返回的面板 props 渲染', () => {
    const panelPropsOf = vi.fn((sessionId: string, tFn: (key: string) => string) => panelPropsFor(sessionId, tFn))

    render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)

    expect(panelPropsOf).toHaveBeenCalledTimes(1)
    expect(panelPropsOf).toHaveBeenCalledWith('sess-a', t)
    expect(screen.getByTestId('workflow-panel')).toBeTruthy()
    expect(screen.getByLabelText('Worktree 模式')).toBeTruthy()
  })

  it('同一组件换 sessionId 渲染时按传入会话取面板 props', () => {
    const store = createWorktreeStore()
    store.declare('sess-a', 'feature-alpha')
    store.declare('sess-b', 'feature-beta')
    const panelPropsOf = vi.fn((sessionId: string, tFn: (key: string) => string) =>
      panelPropsFor(sessionId, tFn, store),
    )

    const first = render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)
    expect((screen.getByTestId('create-input') as HTMLInputElement).value).toBe('feature-alpha')
    first.unmount()

    render(<HeroArmingSlot sessionId="sess-b" t={t} panelPropsOf={panelPropsOf} />)
    expect((screen.getByTestId('create-input') as HTMLInputElement).value).toBe('feature-beta')
    expect(panelPropsOf.mock.calls.map((call) => call[0])).toEqual(['sess-a', 'sess-b'])
  })
})

describe('HeroArmingSlot：竖线仅装饰', () => {
  it('竖线是槽根首个子元素的 span，aria-hidden 且无内容、不可聚焦，与面板同级', () => {
    const panelPropsOf = (sessionId: string, tFn: (key: string) => string) => panelPropsFor(sessionId, tFn)
    const { container } = render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)

    const root = container.firstElementChild
    expect(root).not.toBeNull()
    expect(root!.children).toHaveLength(2)
    const divider = root!.children[0]!
    const panel = screen.getByTestId('workflow-panel')

    expect(divider.tagName).toBe('SPAN')
    expect(divider.getAttribute('aria-hidden')).toBe('true')
    expect(divider.getAttribute('role')).toBeNull()
    expect(divider.textContent).toBe('')
    expect(divider.children).toHaveLength(0)
    expect((divider as HTMLElement).tabIndex).toBe(-1)
    expect(divider.nextElementSibling).toBe(panel)
    expect(panel.contains(divider)).toBe(false)
    expect(panel.getAttribute('aria-hidden')).toBeNull()
  })

  it('竖线不写行内静态样式，根容器布局与竖线描边由模块样式承载', () => {
    const panelPropsOf = (sessionId: string, tFn: (key: string) => string) => panelPropsFor(sessionId, tFn)
    const { container } = render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)
    const divider = container.firstElementChild!.children[0]!

    expect(divider.getAttribute('style')).toBeNull()

    const rootBlock = cssBlock('\\.root')
    expect(rootBlock).toContain('display: flex')
    expect(rootBlock).toContain('align-items: center')
    expect(rootBlock).toContain('flex: none')
    expect(rootBlock).toContain('min-width: 0')
    expect(rootBlock).toContain('margin-left: 6px')

    const dividerBlock = cssBlock('\\.divider')
    expect(dividerBlock).toContain('border-left: 1px solid var(--dsw-alias-border-l1')
    expect(dividerBlock).toContain('height: 20px')
  })
})

describe('HeroArmingSlot：零 DOM 查询与零根挂载副作用', () => {
  it('渲染期不查 document、不自建 observer、不向 body 追加额外节点', () => {
    const queryOne = vi.spyOn(document, 'querySelector')
    const queryAll = vi.spyOn(document, 'querySelectorAll')
    const observer = vi.fn()
    vi.stubGlobal('MutationObserver', observer)
    const bodyChildren = document.body.children.length
    const panelPropsOf = (sessionId: string, tFn: (key: string) => string) => panelPropsFor(sessionId, tFn)

    render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)

    const queryCalls = queryOne.mock.calls.length + queryAll.mock.calls.length
    queryOne.mockRestore()
    queryAll.mockRestore()
    vi.unstubAllGlobals()

    expect(queryCalls).toBe(0)
    expect(observer).not.toHaveBeenCalled()
    expect(document.body.children.length).toBe(bodyChildren + 1)
  })

  it('卸载后不留槽根节点', () => {
    const panelPropsOf = (sessionId: string, tFn: (key: string) => string) => panelPropsFor(sessionId, tFn)
    const { container, unmount } = render(<HeroArmingSlot sessionId="sess-a" t={t} panelPropsOf={panelPropsOf} />)
    expect(container.firstElementChild).not.toBeNull()

    unmount()

    expect(container.firstElementChild).toBeNull()
    expect(document.body.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0)
  })
})
