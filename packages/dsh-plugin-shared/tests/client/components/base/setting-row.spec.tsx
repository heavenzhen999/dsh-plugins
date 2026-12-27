// @vitest-environment jsdom
/** 共享 `SettingRow`（四份本地实现的功能超集）。 */
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingRow } from '../../../../src/client/components/base/setting-row.tsx'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

beforeEach(() => {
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

function textSlot(): HTMLElement {
  const slot = container.querySelector('div > div')
  if (slot === null) throw new Error('text slot not found')
  return slot as HTMLElement
}

describe('SettingRow', () => {
  it('渲染 label 与 children', () => {
    render(
      <SettingRow label="显示复制路径">
        <button type="button">控件</button>
      </SettingRow>,
    )
    expect(container.textContent).toContain('显示复制路径')
    expect(container.textContent).toContain('控件')
    expect(container.querySelectorAll('span')).toHaveLength(1)
  })

  it('desc 缺省不渲染描述节点', () => {
    render(
      <SettingRow label="显示复制路径">
        <button type="button">控件</button>
      </SettingRow>,
    )
    expect(container.querySelectorAll('span')).toHaveLength(1)
    render(
      <SettingRow label="显示复制路径" desc="在面板中显示复制按钮">
        <button type="button">控件</button>
      </SettingRow>,
    )
    expect(container.querySelectorAll('span')).toHaveLength(2)
    expect(container.textContent).toContain('在面板中显示复制按钮')
  })

  it('onClick 可点（点文案槽触发）', () => {
    const onClick = vi.fn()
    render(
      <SettingRow label="启用" onClick={onClick}>
        <button type="button">控件</button>
      </SettingRow>,
    )
    act(() => {
      ;(container.querySelector('span') as HTMLElement).click()
    })
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('无 onClick 时点击文案槽不报错也不回调', () => {
    render(
      <SettingRow label="启用">
        <button type="button">控件</button>
      </SettingRow>,
    )
    const slot = textSlot()
    act(() => {
      slot.click()
    })
    expect(container.textContent).toContain('启用')
  })

  it('传 last 时根节点输出 data-last="true"，且不改变 DOM 节点数量', () => {
    render(
      <SettingRow label="显示复制路径">
        <button type="button">控件</button>
      </SettingRow>,
    )
    expect(container.querySelectorAll('span')).toHaveLength(1)
    render(
      <SettingRow label="显示复制路径" last>
        <button type="button">控件</button>
      </SettingRow>,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.getAttribute('data-last')).toBe('true')
    expect(container.querySelectorAll('span')).toHaveLength(1)
    expect(root.querySelectorAll('div')).toHaveLength(1)
  })

  it('传 first 时根节点输出 data-first="true"', () => {
    render(
      <SettingRow label="显示复制路径" first>
        <button type="button">控件</button>
      </SettingRow>,
    )
    expect((container.firstElementChild as HTMLElement).getAttribute('data-first')).toBe('true')
  })

  it('缺省 / 显式 false 时 data-first 与 data-last 都不输出', () => {
    render(
      <SettingRow label="显示复制路径">
        <button type="button">控件</button>
      </SettingRow>,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.getAttribute('data-first')).toBeNull()
    expect(root.getAttribute('data-last')).toBeNull()
    render(
      <SettingRow label="显示复制路径" first={false} last={false}>
        <button type="button">控件</button>
      </SettingRow>,
    )
    const root2 = container.firstElementChild as HTMLElement
    expect(root2.getAttribute('data-first')).toBeNull()
    expect(root2.getAttribute('data-last')).toBeNull()
  })
})
