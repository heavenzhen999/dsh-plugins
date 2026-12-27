/** 常驻复位文字按钮 `SettingsResetButton`（1.4 只经字段行间接覆盖）·缝 = 「文案 + 禁用态 + 点击回调 → 宿主 ghost 文字按钮」。 */
// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SettingsResetButton,
  type SettingsResetButtonProps,
} from '../../../../src/client/components/settings/settings-reset-button.tsx'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  host.remove()
})

function mount(props: SettingsResetButtonProps): HTMLButtonElement {
  act(() => {
    root.render(createElement(SettingsResetButton, props))
  })
  const button = host.querySelector('button')
  if (button === null) throw new Error('缺少按钮节点：button')
  return button
}

function click(element: HTMLButtonElement): void {
  act(() => {
    element.click()
  })
}

describe('SettingsResetButton · 文案与形态', () => {
  it('文案原样上屏，形态是宿主 ghost 文字按钮（不内建中文）', () => {
    const button = mount({ label: '恢复默认', disabled: false, onClick: () => undefined })

    expect(button.textContent).toBe('恢复默认')
    expect(button.getAttribute('data-host-button')).toBe('ghost')
    expect(button.getAttribute('data-size')).toBe('sm')
    expect(button.getAttribute('type')).toBe('button')
  })

  it('计数标记常驻：默认态与偏离态都带 data-settings-reset', () => {
    const atDefault = mount({ label: '恢复默认', disabled: true, onClick: () => undefined })
    expect(atDefault.hasAttribute('data-settings-reset')).toBe(true)

    const deviated = mount({ label: '恢复默认', disabled: false, onClick: () => undefined })
    expect(deviated.hasAttribute('data-settings-reset')).toBe(true)
  })
})

describe('SettingsResetButton · 启用态与点击', () => {
  it('默认态禁用：disabled 透传到宿主按钮', () => {
    const button = mount({ label: '恢复默认', disabled: true, onClick: () => undefined })

    expect(button.disabled).toBe(true)
  })

  it('偏离态可点：点击把复位意图交回调用方一次', () => {
    const onClick = vi.fn()
    const button = mount({ label: '恢复默认', disabled: false, onClick })

    expect(button.disabled).toBe(false)
    click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('禁用态点击不触发回调（按钮自己不越权复位）', () => {
    const onClick = vi.fn()
    const button = mount({ label: '恢复默认', disabled: true, onClick })

    click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
