// @vitest-environment jsdom
/**
 * prompt-hub-launcher.spec.tsx — 入口按钮只表达并切换当前会话的开放状态：
 * 按钮语义、点击切换，以及触发节点引用的写入与「仍指向自身才清理」的卸载语义。
 */
import { createElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPanelState, type PanelStateApi } from '../../../../src/client/behaviors/panel-state.ts'
import type { PanelTriggerRef } from '../../../../src/client/index.ts'
import {
  PROMPT_HUB_BUTTON_ID,
  PROMPT_HUB_BUTTON_ORDER,
  PromptHubLauncher,
  type PromptHubLauncherProps,
} from '../../../../src/client/components/panels/prompt-hub-launcher.tsx'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
})

afterEach(() => {
  const mounted = root
  root = undefined
  if (mounted !== undefined) {
    act(() => {
      mounted.unmount()
    })
  }
  container.remove()
})

interface SeatOptions {
  readonly state?: PanelStateApi
  readonly trigger?: PanelTriggerRef
  readonly t?: (key: string) => string
}

interface Mounted {
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
}

function mountLauncher(options: SeatOptions = {}): Mounted {
  const state = options.state ?? createPanelState()
  const trigger: PanelTriggerRef = options.trigger ?? { current: null }
  const props: PromptHubLauncherProps = {
    state,
    trigger,
    ...(options.t === undefined ? {} : { t: options.t }),
  }
  const mounted = createRoot(container)
  root = mounted
  act(() => {
    mounted.render(createElement(PromptHubLauncher, props))
  })
  return { state, trigger }
}

function unmountLauncher(): void {
  const mounted = root
  root = undefined
  expect(mounted).toBeDefined()
  act(() => {
    mounted?.unmount()
  })
}

function launcherEl(): HTMLElement | null {
  return container.querySelector('[data-testid="prompt-hub-launcher"]')
}

function mustLauncher(): HTMLElement {
  const element = launcherEl()
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function clickLauncher(): void {
  const element = mustLauncher()
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

describe('输入框左侧的提示词按钮', () => {
  it('槽位条目常量保持既有 id 与 order', () => {
    expect(PROMPT_HUB_BUTTON_ID).toBe('prompt-hub')
    expect(PROMPT_HUB_BUTTON_ORDER).toBe(12)
  })

  it('只渲染提示词按钮，不渲染面板', () => {
    mountLauncher()

    expect(mustLauncher().tagName).toBe('BUTTON')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.querySelector('[data-prompt-hub-surface]')).toBeNull()

    clickLauncher()
    expect(mustLauncher().getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.querySelector('[data-prompt-hub-surface]')).toBeNull()
  })

  it('保留 aria-haspopup / aria-expanded / aria-label 与既有测试标识、图标与文案', () => {
    mountLauncher({ t: translate })

    const element = mustLauncher()
    expect(element.getAttribute('aria-haspopup')).toBe('dialog')
    expect(element.getAttribute('aria-expanded')).toBe('false')
    expect(element.getAttribute('aria-label')).toBe(zh[KEY.panelLauncherLabel])
    expect(element.getAttribute('data-testid')).toBe('prompt-hub-launcher')
    expect(element.querySelector('svg')).not.toBeNull()
    expect(element.textContent).toBe(zh[KEY.panelLauncherLabel])
  })

  it('框架喂的 locale t 优先于装配面兜底（语言切换即时生效）', () => {
    mountLauncher({ t: (key: string) => `seat:${key}` })

    expect(mustLauncher().getAttribute('aria-label')).toBe(`seat:${KEY.panelLauncherLabel}`)
  })

  it('点击只切换开放状态：写同一份会话状态，aria-expanded 跟随', () => {
    const { state } = mountLauncher()

    expect(state.getSnapshot().open).toBe(false)
    clickLauncher()
    expect(state.getSnapshot().open).toBe(true)
    expect(mustLauncher().getAttribute('aria-expanded')).toBe('true')

    clickLauncher()
    expect(state.getSnapshot().open).toBe(false)
    expect(mustLauncher().getAttribute('aria-expanded')).toBe('false')
  })

  it('按钮展开状态与浮层同源：状态从别处关闭时按钮同步收起', () => {
    const { state } = mountLauncher()

    act(() => {
      state.setOpen(true)
    })
    expect(mustLauncher().getAttribute('aria-expanded')).toBe('true')

    act(() => {
      state.setOpen(false)
    })
    expect(mustLauncher().getAttribute('aria-expanded')).toBe('false')
  })

  it('挂载时把按钮节点写进会话的触发引用', () => {
    const { trigger } = mountLauncher()

    expect(trigger.current).toBe(mustLauncher())
  })

  it('卸载时清空触发引用', () => {
    const { trigger } = mountLauncher()
    expect(trigger.current).not.toBeNull()

    unmountLauncher()
    expect(trigger.current).toBeNull()
  })

  it('卸载时只清理仍指向自身的触发引用', () => {
    const { trigger } = mountLauncher()
    const other = document.createElement('button')
    trigger.current = other

    unmountLauncher()
    expect(trigger.current).toBe(other)
  })
})
