// @vitest-environment jsdom
/** 共享 `Select`（官方 Menu 封装的受控下拉）· 场景 #1/#2/#3。 */
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Select } from '../../../../src/client/components/base/select.tsx'
import { menuRenderLog, resetMenuRenderLog } from '../../../stubs/ui-primitives.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const OPTIONS = [
  { value: '', label: '空' },
  { value: '15000', label: '15 秒' },
  { value: '60000', label: '60 秒' },
] as const

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  resetMenuRenderLog()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
})

function render(node: ReactElement): void {
  act(() => {
    root.render(node)
  })
}

function trigger(): HTMLButtonElement {
  const button = container.querySelector('button')
  if (button === null) throw new Error('trigger not found')
  return button
}

function items(): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
}

function menuList(): Element | null {
  return container.querySelector('[role="menu"]')
}

describe('Select', () => {
  it('#1 空值不命中空行：显示 placeholder，selectedId 为 undefined', () => {
    render(<Select value="" options={OPTIONS} onChange={() => {}} label="刷新频率" placeholder="—" />)
    expect(trigger().textContent).toContain('—')
    expect(trigger().textContent).not.toContain('空')
    expect(menuRenderLog.at(-1)?.selectedId).toBeUndefined()
  })

  it('有值时 trigger 显示选中项 label，selectedId = value', () => {
    render(<Select value="15000" options={OPTIONS} onChange={() => {}} label="刷新频率" placeholder="—" />)
    expect(trigger().textContent).toContain('15 秒')
    expect(menuRenderLog.at(-1)?.selectedId).toBe('15000')
  })

  it('#2 点菜单项 → onChange 一次并关闭菜单', () => {
    const onChange = vi.fn()
    render(<Select value="" options={OPTIONS} onChange={onChange} label="刷新频率" placeholder="—" />)
    expect(menuList()).toBeNull()
    act(() => {
      trigger().click()
    })
    expect(menuList()).not.toBeNull()
    expect(items()).toHaveLength(OPTIONS.length)
    const target = items().find((item) => item.textContent === '15 秒')
    expect(target).toBeDefined()
    act(() => {
      target?.click()
    })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('15000')
    expect(menuList()).toBeNull()
  })

  it('#3 disabled：trigger 禁点、不展开、不回调', () => {
    const onChange = vi.fn()
    render(<Select value="" options={OPTIONS} onChange={onChange} label="刷新频率" disabled />)
    expect(trigger().disabled).toBe(true)
    act(() => {
      trigger().click()
    })
    expect(menuList()).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('无障碍名与 testId 落在 trigger 上', () => {
    render(<Select value="" options={OPTIONS} onChange={() => {}} label="币种" testId="currency-select" />)
    expect(trigger().getAttribute('aria-label')).toBe('币种')
    expect(trigger().getAttribute('data-testid')).toBe('currency-select')
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu')
  })

  it('缺省形态 = 官方设置行选择器口径：align=end + portal + 非 dense 行距', () => {
    render(<Select value="" options={OPTIONS} onChange={() => {}} label="刷新频率" />)
    const passed = menuRenderLog.at(-1)!
    expect(passed.align).toBe('end')
    expect(passed.portal).toBe(true)
    expect(passed.dense).toBeUndefined()
  })

  it('三个缺省都可被调用点覆盖（align / portal / dense 逐项透传）', () => {
    render(
      <Select value="" options={OPTIONS} onChange={() => {}} label="刷新频率" align="start" portal={false} dense />,
    )
    const passed = menuRenderLog.at(-1)!
    expect(passed.align).toBe('start')
    expect(passed.portal).toBe(false)
    expect(passed.dense).toBe(true)
  })

  it('trigger 带官方选择器的控件外貌（36px 胶囊，不是浏览器默认按钮）', () => {
    render(<Select value="15000" options={OPTIONS} onChange={() => {}} label="刷新频率" />)
    const button = trigger()
    const style = button.style
    expect(style.display).toBe('inline-flex')
    expect(style.height).toBe('36px')
    expect(style.padding).toBe('0px 14px')
    expect(style.borderRadius).toBe('18px')
    // 底色走官方 token（原始 style 串断言：jsdom 的 CSSStyleDeclaration 不解析 var）
    expect(button.getAttribute('style')).toContain('--dsw-alias-bg-module-platform')
    // 反面：不得再退回 UA 默认按钮（2px outset 灰底）
    expect(style.borderWidth === '' || style.borderWidth === '0px').toBe(true)
  })

  it('统一最小宽度 112px：同一张卡的多个下拉等宽（按中文四字标签标定）', () => {
    render(<Select value="" options={OPTIONS} onChange={() => {}} label="刷新频率" placeholder="叮咚" />)
    expect(trigger().style.minWidth).toBe('112px')
    expect(trigger().style.width).toBe('')
  })

  it('chevron 恒贴右缘：文案槽吸收 minWidth 余量，箭头不吊在文字后面', () => {
    render(<Select value="15000" options={OPTIONS} onChange={() => {}} label="刷新频率" />)
    const slots = trigger().querySelectorAll('span')
    const label = slots[0]!
    const chevron = slots[1]!
    expect(label.style.flex).toBe('1 1 auto')
    expect(['0', '0px']).toContain(label.style.minWidth)
    expect(label.style.overflow).toBe('hidden')
    // chevron 槽不伸缩，恒占右端（jsdom 把 `flex: none` 规范化成 `0 0 auto`）
    expect(['none', '0 0 auto']).toContain(chevron.style.flex)
  })
})
