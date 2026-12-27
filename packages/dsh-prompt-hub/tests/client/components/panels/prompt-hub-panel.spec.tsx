// @vitest-environment jsdom
/** prompt-hub-panel.spec.tsx — 浮层外壳的 portal 出口、几何、对话框语义与焦点/关闭语义。 */
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PanelAnchorApi, PanelAnchorRect } from '../../../../src/client/behaviors/panel-anchor.ts'
import { createPanelState, type PanelStateApi } from '../../../../src/client/behaviors/panel-state.ts'
import {
  PANEL_GAP,
  PANEL_MIN_HEIGHT,
  VIEWPORT_EDGE,
  PromptHubPanel,
  type PromptDraftActions,
  type PromptHubPanelProps,
  type PromptInsertionSpan,
} from '../../../../src/client/components/panels/prompt-hub-panel.tsx'
import type { PromptFormDraft } from '../../../../src/client/components/panels/entry-form.tsx'
import type { PromptEntry } from '../../../../src/shared/prompt-entry.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import type { PromptHubDegrade } from '../../../../src/client/behaviors/api.ts'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

/** 实测态锚点：卡片左边缘 120、宽 640、上边缘 300（与 jsdom 的零值区分开）。 */
const ANCHOR: PanelAnchorRect = { left: 120, width: 640, top: 300 }

// 几何常量与生产同源（由 `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx` 导出）：用例不复制数值，实现改口径后
// 期望值不会悄悄漂移。

interface AnchorHandle {
  readonly api: PanelAnchorApi
  push(rect: PanelAnchorRect | null): void
  listenerCount(): number
}

function makeAnchor(initial: PanelAnchorRect | null): AnchorHandle {
  let current = initial
  const listeners = new Set<(rect: PanelAnchorRect | null) => void>()
  return {
    api: {
      measure: () => current,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    push(rect) {
      current = rect
      for (const listener of [...listeners]) listener(rect)
    },
    listenerCount: () => listeners.size,
  }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmount()
  container.remove()
  vi.restoreAllMocks()
})

function mount(element: ReactElement): void {
  const mounted = createRoot(container)
  root = mounted
  act(() => {
    mounted.render(element)
  })
}

/** 卸载并清掉句柄，避免下一个用例拿到已卸载的根。 */
function unmount(): void {
  const mounted = root
  root = undefined
  if (mounted === undefined) return
  act(() => {
    mounted.unmount()
  })
}

interface FakeComposer {
  readonly actions: PromptDraftActions & { submit(): void }
  draft(): string
  caret(): number
  /** `captureInsertion` 被调次数：重取 span 的路径靠它证明。 */
  captures(): number
  inserts(): readonly { readonly text: string; readonly span: PromptInsertionSpan }[]
  drafts(): readonly string[]
  /** `submit` 被调次数；面板不得发送消息，恒为 0。 */
  submits(): number
}

/** 修订漂移策略：`once` = 首次写入落空后重取可成；`always` = 每次都落空。 */
type ConflictMode = 'none' | 'once' | 'always'

function makeComposer(initial = '', conflict: ConflictMode = 'none'): FakeComposer {
  let text = initial
  let caretAt = initial.length
  let rev = 1
  let captureCount = 0
  let conflictsLeft = conflict === 'always' ? Number.POSITIVE_INFINITY : conflict === 'once' ? 1 : 0
  const insertLog: { text: string; span: PromptInsertionSpan }[] = []
  const draftLog: string[] = []
  let submitCount = 0

  const actions: PromptDraftActions & { submit(): void } = {
    captureInsertion: () => {
      captureCount += 1
      return { start: caretAt, end: caretAt, draftRev: rev }
    },
    insertText: (payload, span) => {
      insertLog.push({ text: payload, span })
      if (conflictsLeft > 0) {
        conflictsLeft -= 1
        rev += 1
        return false
      }
      if (span.draftRev !== rev) return false
      text = text.slice(0, span.start) + payload + text.slice(span.end)
      caretAt = span.start + payload.length
      rev += 1
      return true
    },
    setDraft: (next) => {
      draftLog.push(next)
      text = next
      caretAt = next.length
      rev += 1
    },
    submit: () => {
      submitCount += 1
    },
  }

  return {
    actions,
    draft: () => text,
    caret: () => caretAt,
    captures: () => captureCount,
    inserts: () => insertLog,
    drafts: () => draftLog,
    submits: () => submitCount,
  }
}

function makeEntry(id: string, title: string, body: string, tags: readonly string[] = []): PromptEntry {
  return { id, title, body, tags, createdAt: '2026-11-14T00:00:00.000Z', updatedAt: '2026-11-14T00:00:00.000Z' }
}

function mountPanelWith(
  options: {
    readonly anchor?: AnchorHandle
    readonly state?: PanelStateApi
    readonly entries?: readonly PromptEntry[]
    readonly composer?: FakeComposer
    readonly t?: (key: string) => string
    readonly onReturnFocus?: () => void
    readonly degraded?: PromptHubDegrade | null
    readonly saveEntry?: PromptHubPanelProps['saveEntry']
    readonly deleteEntry?: PromptHubPanelProps['deleteEntry']
  } = {},
): {
  state: PanelStateApi
  composer: FakeComposer
  rerenderEntries: (entries: readonly PromptEntry[]) => void
} {
  const anchor = options.anchor ?? makeAnchor(ANCHOR)
  const state = options.state ?? createPanelState()
  const composer = options.composer ?? makeComposer()
  state.setOpen(true)
  const renderPanel = (entries: readonly PromptEntry[]): ReactElement => (
    <PromptHubPanel
      anchor={anchor.api}
      state={state}
      entries={entries}
      degraded={options.degraded ?? null}
      inputActions={composer.actions}
      readDraft={composer.draft}
      t={options.t}
      onReturnFocus={options.onReturnFocus ?? (() => {})}
      {...(options.saveEntry === undefined ? {} : { saveEntry: options.saveEntry })}
      {...(options.deleteEntry === undefined ? {} : { deleteEntry: options.deleteEntry })}
    />
  )
  mount(renderPanel(options.entries ?? []))
  return {
    state,
    composer,
    rerenderEntries: (entries: readonly PromptEntry[]): void => {
      act(() => {
        root?.render(renderPanel(entries))
      })
    },
  }
}

function mountPanel(anchor: AnchorHandle, open = true): PanelStateApi {
  const state = createPanelState()
  if (open) state.setOpen(true)
  const composer = makeComposer()
  mount(
    <PromptHubPanel
      anchor={anchor.api}
      state={state}
      entries={[]}
      inputActions={composer.actions}
      readDraft={composer.draft}
      onReturnFocus={() => {}}
    />,
  )
  return state
}

/** 挂载一份实测态面板（每个用例的默认起点）。 */
function mountAnchored(rect: PanelAnchorRect | null = ANCHOR): AnchorHandle {
  const anchor = makeAnchor(rect)
  mountPanel(anchor)
  return anchor
}

function dialogEl(): HTMLElement | null {
  return document.body.querySelector('[role="dialog"]')
}

function mustDialog(): HTMLElement {
  const element = dialogEl()
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function px(value: string): number {
  return Number.parseFloat(value)
}

/** 往受控输入框里打一段文本：先走原型 setter 再派发 `input` 事件。 */
function typeInto(input: HTMLInputElement, value: string): void {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  act(() => {
    setValue?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

describe('portal 出口与对话框语义', () => {
  it('portal 到 body：浮层是 body 的直接子节点，挂载容器里没有它', () => {
    mountAnchored()

    const dialog = mustDialog()
    expect(dialog.parentElement).toBe(document.body)
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(dialog.dataset.testid).toBe('prompt-hub-panel')
  })

  it('标记为对话框语义：role="dialog"、aria-modal="false"，可读名取字典的面板标题', () => {
    mountAnchored()

    const dialog = mustDialog()
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('false')
    expect(dialog.getAttribute('aria-label')).toBe(KEY.panelTitle)
  })

  it('可读名跟随传入的 t，而不是写死文案', () => {
    const anchor = makeAnchor(ANCHOR)
    const state = createPanelState()
    state.setOpen(true)
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={anchor.api}
        state={state}
        entries={[]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        t={(key) => `translated:${key}`}
        onReturnFocus={() => {}}
      />,
    )

    expect(mustDialog().getAttribute('aria-label')).toBe(`translated:${KEY.panelTitle}`)
  })
})

describe('开合', () => {
  it('关闭态不渲染浮层，开启后出现、再关闭即消失', () => {
    const state = mountPanel(makeAnchor(ANCHOR), false)
    expect(dialogEl()).toBeNull()

    act(() => {
      state.setOpen(true)
    })
    expect(dialogEl()).not.toBeNull()

    act(() => {
      state.setOpen(false)
    })
    expect(dialogEl()).toBeNull()
  })
})

describe('几何：贴卡片上边缘、同宽、水平对齐', () => {
  it('下边缘贴在卡片上边缘上方 8px，不遮挡输入框', () => {
    mountAnchored()

    const dialog = mustDialog()
    expect(dialog.dataset.panelPlacement).toBe('anchor')
    const bottomEdge = window.innerHeight - px(dialog.style.bottom)
    expect(bottomEdge).toBe(ANCHOR.top - PANEL_GAP)
  })

  it('高度上限收在视口内：内容超高走内部滚动，外壳不越出视口顶部', () => {
    mountAnchored()

    const dialog = mustDialog()
    const maxHeight = px(dialog.style.maxHeight)
    const bottomEdge = window.innerHeight - px(dialog.style.bottom)
    expect(maxHeight).toBe(ANCHOR.top - PANEL_GAP - PANEL_GAP)
    expect(maxHeight + px(dialog.style.bottom) + PANEL_GAP).toBeLessThanOrEqual(window.innerHeight)
    expect(bottomEdge - maxHeight).toBeGreaterThan(0)
    expect(dialog.querySelector('[data-testid="prompt-hub-panel-content"]')).not.toBeNull()
  })

  it('宽度取自锚定实测宽度（误差 ≤2px），左边缘与锚点水平对齐', () => {
    mountAnchored()

    const dialog = mustDialog()
    expect(Math.abs(px(dialog.style.width) - ANCHOR.width)).toBeLessThanOrEqual(2)
    expect(px(dialog.style.left)).toBe(ANCHOR.left)
    expect(dialog.style.top).toBe('')
  })

  it('锚点推来新矩形后宽度与位置跟随，卸载时退订', () => {
    const anchor = mountAnchored()

    act(() => {
      anchor.push({ left: 40, width: 512, top: 420 })
    })

    const dialog = mustDialog()
    expect(Math.abs(px(dialog.style.width) - 512)).toBeLessThanOrEqual(2)
    expect(px(dialog.style.left)).toBe(40)
    expect(window.innerHeight - px(dialog.style.bottom)).toBe(420 - PANEL_GAP)
    expect(anchor.listenerCount()).toBe(1)

    unmount()
    expect(anchor.listenerCount()).toBe(0)
  })
})

describe('几何：无有效几何不渲染、极端矩形收口', () => {
  it('锚点返回 null 时不渲染浮层，也不抛错', () => {
    const anchor = mountAnchored(null)

    expect(dialogEl()).toBeNull()
    expect(document.body.querySelector('[data-panel-placement]')).toBeNull()
    // 订阅照旧：几何一旦恢复就靠它重绘，不是「没几何就退订」。
    expect(anchor.listenerCount()).toBe(1)
  })

  it('先无几何、后有有效矩形：取得几何后按锚点位置渲染并落焦搜索框', () => {
    const anchor = makeAnchor(null)
    mountPanel(anchor)
    expect(dialogEl()).toBeNull()

    act(() => {
      anchor.push(ANCHOR)
    })

    const dialog = mustDialog()
    expect(dialog.dataset.panelPlacement).toBe('anchor')
    expect(Math.abs(px(dialog.style.width) - ANCHOR.width)).toBeLessThanOrEqual(2)
    expect(px(dialog.style.left)).toBe(ANCHOR.left)
    expect(window.innerHeight - px(dialog.style.bottom)).toBe(ANCHOR.top - PANEL_GAP)
    expect(document.activeElement?.getAttribute('data-testid')).toBe('prompt-hub-search')
  })

  it('卡片实测矩形滚出视口时仍走锚定形态：left 与 width 可用', () => {
    // 卡片滚到视口下方：`top` 大于视口高，几何仍然有效。
    mountAnchored({ left: 96, width: 520, top: window.innerHeight + 200 })

    const dialog = mustDialog()
    expect(dialog.dataset.panelPlacement).toBe('anchor')
    expect(px(dialog.style.width)).toBe(520)
    expect(px(dialog.style.left)).toBe(96)
  })

  it('实测宽度超过可用宽度时先收宽度，不越出视口左右边缘', () => {
    mountAnchored({ left: 0, width: window.innerWidth + 600, top: 300 })

    const dialog = mustDialog()
    expect(px(dialog.style.width)).toBe(window.innerWidth - VIEWPORT_EDGE * 2)
  })

  it('卡片左缘超出可用区时把 left 夹回视口内，右缘不越界', () => {
    mountAnchored({ left: window.innerWidth - 100, width: 640, top: 300 })

    const dialog = mustDialog()
    const width = px(dialog.style.width)
    const left = px(dialog.style.left)
    expect(width).toBe(640)
    expect(left).toBe(window.innerWidth - width - VIEWPORT_EDGE)
    expect(left + width + VIEWPORT_EDGE).toBeLessThanOrEqual(window.innerWidth)
  })

  it('卡片上边缘贴近视口顶时仍给可见高度下限，maxHeight 不被压成零', () => {
    mountAnchored({ left: 120, width: 640, top: VIEWPORT_EDGE * 2 })

    const dialog = mustDialog()
    expect(px(dialog.style.maxHeight)).toBe(PANEL_MIN_HEIGHT)
    expect(px(dialog.style.maxHeight)).toBeGreaterThan(0)
  })
})

describe('筛选接线：搜索框与筛选状态同源', () => {
  function searchEl(): HTMLInputElement {
    return document.body.querySelector<HTMLInputElement>('[data-testid="prompt-hub-search"]') as HTMLInputElement
  }

  it('搜索框受控：输入写入筛选条件，清空筛选后输入框跟随清空', () => {
    const state = mountPanel(makeAnchor(ANCHOR))
    const search = searchEl()

    typeInto(search, 'hello')
    expect(state.getSnapshot().filter.query).toBe('hello')
    expect(search.value).toBe('hello')

    act(() => {
      state.clearFilter()
    })
    expect(state.getSnapshot().filter.query).toBe('')
    expect(search.value).toBe('')
  })

  it('搜索框初值取当前筛选条件：重开面板后仍显示上次的关键词', () => {
    const anchor = makeAnchor(ANCHOR)
    const state = createPanelState()
    state.setOpen(true)
    state.setQuery('索引')
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={anchor.api}
        state={state}
        entries={[]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
      />,
    )

    expect(searchEl().value).toBe('索引')
  })
})

describe('焦点与关闭语义', () => {
  let composer: HTMLDivElement
  let draft: HTMLTextAreaElement
  let trigger: HTMLButtonElement
  let focusCalls: number
  let triggerClicks: number

  beforeEach(() => {
    composer = document.createElement('div')
    document.body.appendChild(composer)

    draft = document.createElement('textarea')
    draft.value = '写了一半的草稿'
    composer.appendChild(draft)

    trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.textContent = '提示词'
    composer.appendChild(trigger)

    focusCalls = 0
    triggerClicks = 0
  })

  afterEach(() => {
    composer.remove()
  })

  function mountFocusable(options: { trigger?: HTMLElement } = {}): PanelStateApi {
    const state = createPanelState()
    state.setOpen(true)
    trigger.addEventListener('click', () => {
      triggerClicks += 1
    })
    const composer = makeComposer(draft.value)
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        entries={[]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {
          focusCalls += 1
        }}
        {...(options.trigger === undefined ? {} : { trigger: { current: options.trigger } })}
      />,
    )
    return state
  }

  function searchEl(): HTMLInputElement | null {
    return document.body.querySelector<HTMLInputElement>('[data-testid="prompt-hub-search"]')
  }

  function mustSearch(): HTMLInputElement {
    const element = searchEl()
    expect(element).not.toBeNull()
    return element as HTMLInputElement
  }

  function pressKey(target: HTMLElement, key: string, shiftKey = false): boolean {
    let uncanceled = true
    act(() => {
      uncanceled = target.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
      )
    })
    return uncanceled
  }

  function clickOn(target: EventTarget): void {
    act(() => {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
  }

  it('打开后焦点落在搜索框，占位文案取字典', () => {
    mountFocusable()

    const search = mustSearch()
    expect(search.tagName).toBe('INPUT')
    expect(document.activeElement).toBe(search)
    expect(search.getAttribute('placeholder')).toBe(KEY.panelSearchPlaceholder)
  })

  it('Tab 从最后一个可聚焦元素回到第一个，Shift+Tab 反向循环', () => {
    mountFocusable()
    const search = mustSearch()
    const dialog = mustDialog()
    const later = document.createElement('button')
    later.type = 'button'
    later.textContent = '后续票的控件'
    dialog.querySelector('[data-testid="prompt-hub-panel-content"]')?.appendChild(later)

    later.focus()
    expect(document.activeElement).toBe(later)
    expect(pressKey(later, 'Tab')).toBe(false)
    expect(document.activeElement).toBe(search)

    search.focus()
    expect(pressKey(search, 'Tab', true)).toBe(false)
    expect(document.activeElement).toBe(later)
  })

  it('Esc 关闭浮层并把键盘还给输入框，草稿快照前后一致', () => {
    const state = mountFocusable()
    const search = mustSearch()
    search.focus()
    const draftBefore = draft.value
    const filterBefore = state.getSnapshot().filter

    expect(pressKey(search, 'Escape')).toBe(false)

    expect(dialogEl()).toBeNull()
    expect(state.getSnapshot().open).toBe(false)
    expect(draft.value).toBe(draftBefore)
    expect(focusCalls).toBe(1)
    expect(state.getSnapshot().filter).toBe(filterBefore)
  })

  it('浮层外点击关闭，草稿快照前后一致', () => {
    const state = mountFocusable()
    const draftBefore = draft.value
    const filterBefore = state.getSnapshot().filter

    clickOn(draft)

    expect(dialogEl()).toBeNull()
    expect(state.getSnapshot().open).toBe(false)
    expect(draft.value).toBe(draftBefore)
    expect(focusCalls).toBe(0)
    expect(state.getSnapshot().filter).toBe(filterBefore)
  })

  it('再次点击触发按钮关闭，草稿快照前后一致', () => {
    const state = mountFocusable()
    const draftBefore = draft.value
    const filterBefore = state.getSnapshot().filter

    clickOn(trigger)

    expect(triggerClicks).toBe(1)
    expect(dialogEl()).toBeNull()
    expect(state.getSnapshot().open).toBe(false)
    expect(draft.value).toBe(draftBefore)
    expect(focusCalls).toBe(0)
    expect(state.getSnapshot().filter).toBe(filterBefore)
  })

  it('触发按钮交进来时浮层不自己关：同一个 click 不许先开后关', () => {
    // 真实指针点击里，按钮 onClick 的开合让 React 同步冲刷被动 effect，外点监听就在同一个
    // click 仍在冒泡时装好，随后被这个 click 自己命中——面板开了又立刻关，用户看到「点了没
    // 反应」（合成 element.click 抓不到，只有真鼠标能复现，靠浏览器实测定位）。
    // 因此路径里含触发按钮时，浮层必须让开：开合归按钮。
    const state = mountFocusable({ trigger })

    clickOn(trigger)

    expect(triggerClicks).toBe(1)
    expect(state.getSnapshot().open).toBe(true)
    expect(dialogEl()).not.toBeNull()
  })

  it('隐藏控件不进循环：hidden、display:none、visibility:hidden 都被跳过', () => {
    mountFocusable()
    const search = mustSearch()
    const content = mustDialog().querySelector('[data-testid="prompt-hub-panel-content"]') as HTMLElement

    const visible = document.createElement('button')
    visible.type = 'button'
    visible.textContent = '可见控件'
    content.appendChild(visible)

    const hiddenAttr = document.createElement('button')
    hiddenAttr.type = 'button'
    hiddenAttr.hidden = true
    content.appendChild(hiddenAttr)

    const displayNoneBox = document.createElement('div')
    displayNoneBox.style.display = 'none'
    const displayNone = document.createElement('button')
    displayNone.type = 'button'
    displayNoneBox.appendChild(displayNone)
    content.appendChild(displayNoneBox)

    const visibilityHidden = document.createElement('button')
    visibilityHidden.type = 'button'
    visibilityHidden.style.visibility = 'hidden'
    content.appendChild(visibilityHidden)

    // 末位是隐藏控件：反向循环必须落到最后一个**可见**控件，而不是它。
    search.focus()
    expect(pressKey(search, 'Tab', true)).toBe(false)
    expect(document.activeElement).toBe(visible)
  })

  it('浮层内点击即卸载的控件不算外点：路径判定不靠残留的 target', () => {
    mountFocusable()
    const content = mustDialog().querySelector('[data-testid="prompt-hub-panel-content"]') as HTMLElement

    const selfRemoving = document.createElement('button')
    selfRemoving.type = 'button'
    selfRemoving.textContent = '清除筛选'
    selfRemoving.addEventListener('click', () => {
      selfRemoving.remove()
    })
    content.appendChild(selfRemoving)

    clickOn(selfRemoving)

    expect(selfRemoving.isConnected).toBe(false)
    expect(dialogEl()).not.toBeNull()
  })
})

function byTestId(testId: string): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
}

function mustByTestId(testId: string): HTMLElement {
  const element = byTestId(testId)
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function entryRows(): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>('[data-testid="prompt-hub-entry"]')]
}

function clickElement(target: HTMLElement): void {
  act(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

describe('条目插入与覆盖', () => {
  let focusCalls = 0

  beforeEach(() => {
    focusCalls = 0
  })

  function clickEntryAction(action: 'insert' | 'overwrite', index = 0): void {
    const rows = entryRows()
    expect(rows.length).toBeGreaterThan(index)
    const button = (rows[index] as HTMLElement).querySelector<HTMLElement>(`[data-testid="prompt-hub-entry-${action}"]`)
    expect(button).not.toBeNull()
    clickElement(button as HTMLElement)
  }

  it('追加：条目正文以换行接在草稿末尾，光标落末尾、浮层关闭并回焦输入框，不发送消息', () => {
    const composer = makeComposer('已有的一句话')
    mountPanelWith({
      entries: [makeEntry('e1', '开场白', '请用中文回答', ['中文'])],
      composer,
      onReturnFocus: () => {
        focusCalls += 1
      },
    })
    expect(entryRows()).toHaveLength(1)

    clickEntryAction('insert')

    expect(composer.drafts()).toHaveLength(0)
    expect(composer.inserts()).toHaveLength(1)
    expect(composer.draft()).toBe('已有的一句话\n请用中文回答')
    expect(composer.caret()).toBe(composer.draft().length)
    expect(dialogEl()).toBeNull()
    expect(focusCalls).toBe(1)
    expect(composer.submits()).toBe(0)
  })

  it('插入被修订守卫拒掉时重取一次 span 再试：二次成功即不回落', () => {
    const composer = makeComposer('草稿', 'once')
    mountPanelWith({ entries: [makeEntry('e1', '标题', '正文')], composer })

    clickEntryAction('insert')

    // 首次捕获 + 重取一次；两次 insertText 拿到的是不同修订号。
    expect(composer.captures()).toBe(2)
    expect(composer.inserts()).toHaveLength(2)
    expect(composer.inserts()[1]?.span.draftRev).not.toBe(composer.inserts()[0]?.span.draftRev)
    expect(composer.drafts()).toHaveLength(0)
    expect(composer.draft()).toBe('草稿\n正文')
    expect(composer.caret()).toBe(composer.draft().length)
    expect(dialogEl()).toBeNull()
  })

  it('重取仍失败时回落整段写入并给出提示，草稿与光标仍落在末尾', () => {
    const composer = makeComposer('草稿', 'always')
    mountPanelWith({ entries: [makeEntry('e1', '标题', '正文')], composer })

    clickEntryAction('insert')

    expect(composer.captures()).toBe(2)
    expect(composer.inserts()).toHaveLength(2)
    expect(composer.drafts()).toEqual(['草稿\n正文'])
    expect(composer.draft()).toBe('草稿\n正文')
    expect(composer.caret()).toBe(composer.draft().length)
    expect(byTestId('prompt-hub-notice')?.textContent).toBe(KEY.panelInsertFallback)
    expect(dialogEl()).not.toBeNull()
    expect(focusCalls).toBe(0)
    expect(composer.submits()).toBe(0)
  })

  it('关一次再开：上一次的回落提示与已展开的覆盖确认都不残留', () => {
    const composer = makeComposer('草稿', 'always')
    const { state } = mountPanelWith({ entries: [makeEntry('e1', '标题', '正文')], composer })

    clickEntryAction('insert')
    expect(byTestId('prompt-hub-notice')).not.toBeNull()
    clickEntryAction('overwrite')
    expect(byTestId('prompt-hub-overwrite-confirm')).not.toBeNull()

    act(() => {
      state.setOpen(false)
    })
    expect(dialogEl()).toBeNull()
    act(() => {
      state.setOpen(true)
    })

    expect(byTestId('prompt-hub-notice')).toBeNull()
    expect(byTestId('prompt-hub-overwrite-confirm')).toBeNull()
    expect(state.getSnapshot().filter.query).toBe('')
  })

  it('覆盖：草稿为空时不弹确认，整段替换后关浮层、回焦、光标落末尾', () => {
    const composer = makeComposer('')
    mountPanelWith({
      entries: [makeEntry('e1', '标题', '新的一段')],
      composer,
      onReturnFocus: () => {
        focusCalls += 1
      },
    })

    clickEntryAction('overwrite')

    expect(byTestId('prompt-hub-overwrite-confirm')).toBeNull()
    expect(composer.drafts()).toEqual(['新的一段'])
    expect(composer.draft()).toBe('新的一段')
    expect(composer.caret()).toBe(composer.draft().length)
    expect(dialogEl()).toBeNull()
    expect(focusCalls).toBe(1)
    expect(composer.submits()).toBe(0)
  })

  it('覆盖：草稿非空先二次确认，确认后才整段替换', () => {
    const composer = makeComposer('写了一半')
    mountPanelWith({
      entries: [makeEntry('e1', '标题', '整条正文')],
      composer,
      onReturnFocus: () => {
        focusCalls += 1
      },
    })

    clickEntryAction('overwrite')

    expect(composer.drafts()).toHaveLength(0)
    expect(composer.draft()).toBe('写了一半')
    const confirm = mustByTestId('prompt-hub-overwrite-confirm')
    expect(confirm.textContent).toBe(KEY.panelOverwrite)
    expect(byTestId('prompt-hub-overwrite-cancel')).not.toBeNull()

    clickElement(confirm)

    expect(composer.drafts()).toEqual(['整条正文'])
    expect(composer.draft()).toBe('整条正文')
    expect(composer.caret()).toBe(composer.draft().length)
    expect(dialogEl()).toBeNull()
    expect(focusCalls).toBe(1)
    expect(composer.submits()).toBe(0)
  })

  it('覆盖确认里取消：草稿逐字不变、仍停在浮层里、不写草稿', () => {
    const composer = makeComposer('写了一半')
    mountPanelWith({
      entries: [makeEntry('e1', '标题', '整条正文')],
      composer,
      onReturnFocus: () => {
        focusCalls += 1
      },
    })

    clickEntryAction('overwrite')
    clickElement(mustByTestId('prompt-hub-overwrite-cancel'))

    expect(composer.drafts()).toHaveLength(0)
    expect(composer.inserts()).toHaveLength(0)
    expect(composer.draft()).toBe('写了一半')
    expect(composer.caret()).toBe('写了一半'.length)
    expect(byTestId('prompt-hub-overwrite-confirm')).toBeNull()
    expect(entryRows()).toHaveLength(1)
    expect(dialogEl()).not.toBeNull()
    expect(focusCalls).toBe(0)
    expect(composer.submits()).toBe(0)
  })
})

describe('两种空态', () => {
  it('有条目但筛后零命中：空态 + 清除筛选，点它后筛选清空且列表恢复', () => {
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答', ['中文'])]
    const state = createPanelState()
    state.setQuery('definitely-no-match')
    mountPanelWith({ state, entries, composer: makeComposer() })

    expect(entryRows()).toHaveLength(0)
    expect(byTestId('prompt-hub-empty-no-match')).not.toBeNull()
    expect(byTestId('prompt-hub-empty-no-match')?.querySelector('p')?.textContent).toBe(KEY.emptyNoMatch)
    expect(byTestId('prompt-hub-empty-no-entries')).toBeNull()

    clickElement(mustByTestId('prompt-hub-clear-filter'))

    expect(state.getSnapshot().filter.query).toBe('')
    expect(state.getSnapshot().filter.tags).toHaveLength(0)
    expect(entryRows()).toHaveLength(1)
    expect(byTestId('prompt-hub-empty-no-match')).toBeNull()
    expect(dialogEl()).not.toBeNull()
  })

  it('本来零条：给引导态而不是清除筛选，两态互斥', () => {
    mountPanelWith({ entries: [], composer: makeComposer() })

    expect(byTestId('prompt-hub-empty-no-entries')).not.toBeNull()
    expect(byTestId('prompt-hub-empty-no-entries')?.textContent).toBe(KEY.emptyNoEntries)
    expect(byTestId('prompt-hub-empty-no-match')).toBeNull()
    expect(byTestId('prompt-hub-clear-filter')).toBeNull()
    expect(entryRows()).toHaveLength(0)
  })
})

/** 条目动作行与零条入口：动作行顺序、删除二次确认，以及零条时「新建」只属于空态块。 */
describe('条目动作行与零条入口', () => {
  const saveOk: PromptHubPanelProps['saveEntry'] = async (draft, entry) => ({
    ok: true,
    entry: makeEntry(entry?.id ?? 'saved', draft.title, draft.body),
  })

  /** 冲刷一次微任务：删除的后续提示在 Promise 兑现之后才落地。 */
  async function settle(): Promise<void> {
    await act(async () => {
      await Promise.resolve()
    })
  }

  it('词库零条：「新建」站在空态里，且只出现一次', () => {
    mountPanelWith({ entries: [], composer: makeComposer(), saveEntry: saveOk })

    const buttons = [...document.body.querySelectorAll<HTMLElement>('[data-testid="prompt-hub-new"]')]
    expect(buttons).toHaveLength(1)
    expect(byTestId('prompt-hub-empty-no-entries')?.contains(buttons[0] as HTMLElement)).toBe(true)
  })

  it('缺文件降级 + 零条：「新建」落在降级块里，不缩在工具栏', () => {
    mountPanelWith({
      entries: [],
      composer: makeComposer(),
      t: translate,
      degraded: {
        kind: 'degraded',
        reason: 'missing',
        path: '/home/u/.dsh/prompt-hub/prompts.json',
        key: KEY.emptyMissing,
      },
      saveEntry: saveOk,
    })

    const buttons = [...document.body.querySelectorAll<HTMLElement>('[data-testid="prompt-hub-new"]')]
    expect(buttons).toHaveLength(1)
    expect(byTestId('prompt-hub-degraded')?.contains(buttons[0] as HTMLElement)).toBe(true)
  })

  it('有条目：删除排在动作行末位，「新建」回到工具栏', () => {
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答', ['中文'])]
    mountPanelWith({ entries, composer: makeComposer(), saveEntry: saveOk, deleteEntry: () => ({ ok: true }) })

    const row = entryRows()[0] as HTMLElement
    const ids = [...row.querySelectorAll<HTMLElement>('button[data-testid^="prompt-hub-entry-"]')]
      .map((button) => button.getAttribute('data-testid'))
      .filter((id) => id !== 'prompt-hub-entry-tag')
    expect(ids).toEqual([
      'prompt-hub-entry-insert',
      'prompt-hub-entry-overwrite',
      'prompt-hub-entry-edit',
      'prompt-hub-entry-delete',
    ])
    expect(byTestId('prompt-hub-empty-no-entries')).toBeNull()
    expect(row.contains(mustByTestId('prompt-hub-new'))).toBe(false)
  })

  it('点「删除」先展开确认，不直接删；取消后条目还在、焦点回删除按钮', () => {
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答')]
    const deleted: PromptEntry[] = []
    mountPanelWith({
      entries,
      composer: makeComposer(),
      t: translate,
      saveEntry: saveOk,
      deleteEntry: (entry) => {
        deleted.push(entry)
        return { ok: true }
      },
    })

    const trigger = mustByTestId('prompt-hub-entry-delete')
    clickElement(trigger)

    expect(byTestId('prompt-hub-delete-confirm-text')?.textContent).toBe(translate(KEY.formDeleteConfirm))
    expect(deleted).toHaveLength(0)

    clickElement(mustByTestId('prompt-hub-delete-cancel'))
    expect(byTestId('prompt-hub-delete-confirm-text')).toBeNull()
    expect(deleted).toHaveLength(0)
    expect(entryRows()).toHaveLength(1)
    expect(document.activeElement).toBe(trigger)
  })

  /** 宿主 Modal 的模态对话框：面板根自报 `aria-modal="false"`，模态层是 `true` 的那个。 */
  function modalDialog(): HTMLElement | null {
    return (
      [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')].find(
        (dialog) => dialog.getAttribute('aria-modal') === 'true',
      ) ?? null
    )
  }

  function mustModalDialog(): HTMLElement {
    const dialog = modalDialog()
    expect(dialog).not.toBeNull()
    return dialog as HTMLElement
  }

  /** 宿主 Modal 的遮罩：面板不再渲染自绘遮罩，页面上 `aria-hidden` 的顶层节点只有它。 */
  function maskEl(): HTMLElement {
    const mask = document.body.querySelector<HTMLElement>('[aria-hidden="true"]')
    expect(mask).not.toBeNull()
    return mask as HTMLElement
  }

  /** 冲刷一个宏任务：外点抑制标记在 `setTimeout(0)` 里复位。 */
  async function nextMacrotask(): Promise<void> {
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 0)
      })
    })
  }

  function mountDeleteConfirm(options: { readonly draft?: string } = {}): {
    readonly state: PanelStateApi
    readonly deleted: PromptEntry[]
    readonly trigger: HTMLElement
  } {
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答')]
    const deleted: PromptEntry[] = []
    const { state } = mountPanelWith({
      entries,
      composer: makeComposer(options.draft ?? ''),
      t: translate,
      saveEntry: saveOk,
      deleteEntry: (entry) => {
        deleted.push(entry)
        return { ok: true }
      },
    })
    const trigger = mustByTestId('prompt-hub-entry-delete')
    clickElement(trigger)
    return { state, deleted, trigger }
  }

  function keyOn(target: HTMLElement, key: string, shiftKey = false): boolean {
    let uncanceled = true
    act(() => {
      uncanceled = target.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
      )
    })
    return uncanceled
  }

  it('删除确认由宿主 Modal 承载：role/ARIA/可读名、按钮顺序与文案不变，面板不再自绘遮罩', () => {
    mountDeleteConfirm()

    const dialog = mustModalDialog()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe(translate(KEY.panelDelete))
    expect(dialog.contains(mustByTestId('prompt-hub-delete-confirm-text'))).toBe(true)

    const buttons = [...dialog.querySelectorAll('button')]
    expect(buttons.map((button) => button.getAttribute('data-testid'))).toEqual([
      'prompt-hub-delete-confirm',
      'prompt-hub-delete-cancel',
    ])
    expect(buttons.map((button) => button.textContent)).toEqual([translate(KEY.panelDelete), translate(KEY.formCancel)])

    // 遮罩由宿主 Modal 提供：面板侧没有自绘遮罩标识，遮罩既不落在面板根里，也不落在条目行里。
    expect(byTestId('prompt-hub-delete-modal')).toBeNull()
    const mask = maskEl()
    expect(mask.hasAttribute('data-testid')).toBe(false)
    expect(mustDialog().contains(mask)).toBe(false)
    expect((entryRows()[0] as HTMLElement).contains(dialog)).toBe(false)
  })

  it('弹窗打开即默认落焦「取消」，而不是排在前面的「删除」', () => {
    mountDeleteConfirm()

    expect(document.activeElement).toBe(byTestId('prompt-hub-delete-cancel'))
    expect(document.activeElement).not.toBe(byTestId('prompt-hub-delete-confirm'))
  })

  it('Tab 循环归宿主 Modal：末项 Tab 回首项、首项 Shift+Tab 回末项，焦点不逃回面板', () => {
    mountDeleteConfirm()

    const cancel = mustByTestId('prompt-hub-delete-cancel')
    const confirm = mustByTestId('prompt-hub-delete-confirm')
    const search = mustByTestId('prompt-hub-search')
    expect(document.activeElement).toBe(cancel)

    expect(keyOn(cancel, 'Tab')).toBe(false)
    expect(document.activeElement).toBe(confirm)
    expect(document.activeElement).not.toBe(search)

    expect(keyOn(confirm, 'Tab', true)).toBe(false)
    expect(document.activeElement).toBe(cancel)
    expect(document.activeElement).not.toBe(search)
  })

  it('Esc 只收弹窗：面板与条目不动、焦点回删除按钮，第二次 Esc 才关面板并回焦输入框', () => {
    const returnFocus = vi.fn()
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答')]
    const deleted: PromptEntry[] = []
    const { state } = mountPanelWith({
      entries,
      composer: makeComposer(),
      t: translate,
      onReturnFocus: returnFocus,
      saveEntry: saveOk,
      deleteEntry: (entry) => {
        deleted.push(entry)
        return { ok: true }
      },
    })
    const trigger = mustByTestId('prompt-hub-entry-delete')
    clickElement(trigger)

    // 宿主弹窗接住 Esc：吃掉默认行为，只关弹窗。
    expect(keyOn(mustByTestId('prompt-hub-delete-cancel'), 'Escape')).toBe(false)
    expect(modalDialog()).toBeNull()
    expect(state.getSnapshot().open).toBe(true)
    expect(entryRows()).toHaveLength(1)
    expect(deleted).toHaveLength(0)
    expect(document.activeElement).toBe(trigger)

    // 第二次 Esc：弹窗已收起，Esc 归面板，关浮层并回焦输入框。
    expect(keyOn(trigger, 'Escape')).toBe(false)
    expect(state.getSnapshot().open).toBe(false)
    expect(returnFocus).toHaveBeenCalledTimes(1)
  })

  it('点遮罩等同取消：不删除、不关面板、焦点回删除按钮', () => {
    const { state, deleted, trigger } = mountDeleteConfirm()

    clickElement(maskEl())

    expect(modalDialog()).toBeNull()
    expect(state.getSnapshot().open).toBe(true)
    expect(deleted).toHaveLength(0)
    expect(entryRows()).toHaveLength(1)
    expect(document.activeElement).toBe(trigger)
  })

  it('弹窗内点击不算外点：点弹窗正文既不关弹窗也不关面板', () => {
    const { state } = mountDeleteConfirm()

    clickElement(mustByTestId('prompt-hub-delete-confirm-text'))

    expect(mustModalDialog()).toBeDefined()
    expect(state.getSnapshot().open).toBe(true)
  })

  it('弹窗关闭后的下一次外点恢复关闭浮层的能力', async () => {
    const { state } = mountDeleteConfirm()

    clickElement(maskEl())
    await nextMacrotask()
    clickElement(document.body)

    expect(state.getSnapshot().open).toBe(false)
  })

  it('确认后才交给装配面删；失败把可读原因放进提示位，焦点回删除按钮', async () => {
    const entries = [makeEntry('e1', '中文开场白', '请用中文回答')]
    const deleted: PromptEntry[] = []
    mountPanelWith({
      entries,
      composer: makeComposer(),
      t: translate,
      saveEntry: saveOk,
      deleteEntry: (entry) => {
        deleted.push(entry)
        return { ok: false, error: { key: KEY.errorNetwork } }
      },
    })
    const trigger = mustByTestId('prompt-hub-entry-delete')
    clickElement(trigger)
    clickElement(mustByTestId('prompt-hub-delete-confirm'))
    await settle()

    expect(deleted).toHaveLength(1)
    expect(deleted[0]?.id).toBe('e1')
    expect(modalDialog()).toBeNull()
    expect(byTestId('prompt-hub-notice')?.textContent).toBe((zh as Record<string, string>)[KEY.errorNetwork])
    expect(document.activeElement).toBe(trigger)
  })

  it('确认删除成功后条目行被刷掉：焦点移到相邻条目的删除按钮，不停在 body', async () => {
    const entries = [makeEntry('e1', '第一条', '正文一'), makeEntry('e2', '第二条', '正文二')]
    const { rerenderEntries } = mountPanelWith({
      entries,
      composer: makeComposer(),
      t: translate,
      saveEntry: saveOk,
      deleteEntry: () => ({ ok: true }),
    })
    const firstDelete = entryRows()[0]?.querySelector('[data-testid="prompt-hub-entry-delete"]') as HTMLElement
    clickElement(firstDelete)
    clickElement(mustByTestId('prompt-hub-delete-confirm'))
    await settle()
    rerenderEntries([entries[1] as PromptEntry])
    await settle()

    expect(entryRows()).toHaveLength(1)
    expect(document.activeElement).toBe(mustByTestId('prompt-hub-entry-delete'))
  })

  it('确认删除最后一条后列表为空：焦点落在浮层搜索框，不留在页面根上', async () => {
    const entries = [makeEntry('e1', '唯一的条目', '正文')]
    const { rerenderEntries } = mountPanelWith({
      entries,
      composer: makeComposer(),
      t: translate,
      saveEntry: saveOk,
      deleteEntry: () => ({ ok: true }),
    })
    clickElement(mustByTestId('prompt-hub-entry-delete'))
    clickElement(mustByTestId('prompt-hub-delete-confirm'))
    await settle()
    rerenderEntries([])
    await settle()

    expect(entryRows()).toHaveLength(0)
    expect(document.activeElement).toBe(mustByTestId('prompt-hub-search'))
  })

  it('覆盖确认与删除确认互斥：开删除弹窗即收起覆盖确认条', () => {
    mountDeleteConfirm({ draft: '已经写好的草稿' })

    clickElement(mustByTestId('prompt-hub-entry-overwrite'))
    expect(byTestId('prompt-hub-overwrite-confirm')).not.toBeNull()

    clickElement(mustByTestId('prompt-hub-entry-delete'))
    expect(mustModalDialog()).toBeDefined()
    expect(byTestId('prompt-hub-overwrite-confirm')).toBeNull()
  })
})

function tagChips(): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>('[data-testid="prompt-hub-entry-tag"]')]
}

describe('标签 chip', () => {
  it('每个标签一个 chip；点击切标签筛选、再点取消，条目数据保持原样', () => {
    const entries = [makeEntry('e1', '标题', '正文', ['中文', '写作'])]
    const { state } = mountPanelWith({ entries, composer: makeComposer() })

    expect(tagChips().map((chip) => chip.textContent)).toEqual(['中文', '写作'])
    expect(tagChips()[0]?.getAttribute('aria-pressed')).toBe('false')

    clickElement(tagChips()[0] as HTMLElement)
    expect(state.getSnapshot().filter.tags).toEqual(['中文'])
    expect(tagChips()[0]?.getAttribute('aria-pressed')).toBe('true')

    clickElement(tagChips()[0] as HTMLElement)
    expect(state.getSnapshot().filter.tags).toEqual([])
    expect(tagChips()[0]?.getAttribute('aria-pressed')).toBe('false')
    expect(entries).toEqual([makeEntry('e1', '标题', '正文', ['中文', '写作'])])
  })

  it('点 chip 后列表按标签过滤：不带该标签的行离开，再点恢复', () => {
    const entries = [makeEntry('e1', '甲标题', '正文甲', ['打磨']), makeEntry('e2', '乙标题', '正文乙', ['写作'])]
    mountPanelWith({ entries, composer: makeComposer() })

    expect(entryRows()).toHaveLength(2)

    clickElement(tagChips()[0] as HTMLElement)
    expect(entryRows()).toHaveLength(1)
    expect(entryRows()[0]?.textContent).toContain('甲标题')

    clickElement(tagChips()[0] as HTMLElement)
    expect(entryRows()).toHaveLength(2)
  })
})

describe('数据面降级提示', () => {
  const path = '/home/u/.dsh/prompt-hub/prompts.json'

  it('损坏：只读提示就地插入文件路径，不叠空态', () => {
    mountPanelWith({
      entries: [],
      composer: makeComposer(),
      t: translate,
      degraded: { kind: 'degraded', reason: 'corrupt', path, key: KEY.emptyCorrupt },
    })

    expect(mustByTestId('prompt-hub-degraded').textContent).toContain(
      translate(KEY.emptyCorrupt).replace('{path}', path),
    )
    expect(byTestId('prompt-hub-empty-no-entries')).toBeNull()
    expect(byTestId('prompt-hub-empty-no-match')).toBeNull()
  })

  it('缺文件：引导态 + 单独一行文件路径', () => {
    mountPanelWith({
      entries: [],
      composer: makeComposer(),
      t: translate,
      degraded: { kind: 'degraded', reason: 'missing', path, key: KEY.emptyMissing },
    })

    expect(mustByTestId('prompt-hub-degraded').textContent).toContain(translate(KEY.emptyMissing))
    expect(mustByTestId('prompt-hub-degraded-path').textContent).toBe(path)
  })

  it('没有降级时不渲染降级区，零条仍给引导态', () => {
    mountPanelWith({ entries: [], composer: makeComposer() })

    expect(byTestId('prompt-hub-degraded')).toBeNull()
    expect(byTestId('prompt-hub-empty-no-entries')).not.toBeNull()
  })
})

describe('条目维护表单：面板内的新增 / 编辑入口（9.1 的挂载点）', () => {
  /** 冲刷一次微任务：异步保存的后续状态在 Promise 兑现之后才落地。 */
  async function settle(): Promise<void> {
    await act(async () => {
      await Promise.resolve()
    })
  }

  /** 往受控字段里打一段文本：输入框与多行输入各取自己的原型 setter。 */
  function typeField(element: HTMLElement, value: string): void {
    const target = element as HTMLInputElement | HTMLTextAreaElement
    const prototype = target instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    const setValue = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    act(() => {
      setValue?.call(target, value)
      target.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  function editButtonOf(index = 0): HTMLElement {
    const rows = entryRows()
    expect(rows.length).toBeGreaterThan(index)
    const button = (rows[index] as HTMLElement).querySelector<HTMLElement>('[data-testid="prompt-hub-entry-edit"]')
    expect(button).not.toBeNull()
    return button as HTMLElement
  }

  it('点「新建」在面板内打开空表单，保存成功后回到列表', async () => {
    const saved: Array<{ draft: PromptFormDraft; entry: PromptEntry | null }> = []
    const state = createPanelState()
    state.setOpen(true)
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
        saveEntry={async (draft, entry) => {
          saved.push({ draft, entry })
          return { ok: true, entry: makeEntry(entry?.id ?? 'new-1', draft.title, draft.body) }
        }}
      />,
    )

    expect(byTestId('entry-form')).toBeNull()
    clickElement(mustByTestId('prompt-hub-new'))

    expect(state.getSnapshot().form).toEqual({ entry: null })
    expect(byTestId('entry-form')).not.toBeNull()

    typeField(mustByTestId('entry-form-title'), '新标题')
    typeField(mustByTestId('entry-form-body'), '新正文')
    clickElement(mustByTestId('entry-form-save'))
    await settle()

    expect(saved).toHaveLength(1)
    expect(saved[0]?.entry).toBeNull()
    expect(saved[0]?.draft.title).toBe('新标题')
    expect(state.getSnapshot().form).toBeNull()
  })

  it('点某行「编辑」把该条目交给表单；同一次挂载内切到另一条时不残留上一条的输入', async () => {
    const state = createPanelState()
    state.setOpen(true)
    const entries = [makeEntry('a', 'A 标题', 'A 正文'), makeEntry('b', 'B 标题', 'B 正文')]
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        entries={entries}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
        saveEntry={async (draft, entry) => ({ ok: true, entry: makeEntry(entry?.id ?? 'x', draft.title, draft.body) })}
        deleteEntry={async () => ({ ok: true })}
      />,
    )

    clickElement(editButtonOf(0))
    expect(state.getSnapshot().form).toEqual({ entry: entries[0] })
    expect((mustByTestId('entry-form-title') as HTMLInputElement).value).toBe('A 标题')

    // 改一个字但不保存，然后在**同一次挂载**内把表单目标换成第二条（不经 cancel 卸载）：
    // `key={entry?.id ?? 'new'}` 是这里唯一的隔离手段，删掉它本用例必须变红（9.1 评审 I3）。
    typeField(mustByTestId('entry-form-title'), 'A 改过')
    act(() => {
      state.setForm({ entry: entries[1] })
    })
    expect(state.getSnapshot().form).toEqual({ entry: entries[1] })
    expect((mustByTestId('entry-form-title') as HTMLInputElement).value).toBe('B 标题')
  })

  it('删除成功后表单收起：不再停在已删条目上（9.1 评审 I1）', async () => {
    const state = createPanelState()
    state.setOpen(true)
    const entry = makeEntry('a', 'A 标题', 'A 正文')
    const deleteEntry = vi.fn(async () => ({ ok: true as const }))
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        entries={[entry]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
        saveEntry={async (draft, target) => ({
          ok: true,
          entry: makeEntry(target?.id ?? 'x', draft.title, draft.body),
        })}
        deleteEntry={deleteEntry}
      />,
    )

    clickElement(editButtonOf(0))
    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-accept'))
    await settle()

    expect(deleteEntry).toHaveBeenCalledTimes(1)
    expect(state.getSnapshot().form).toBeNull()
    expect(byTestId('entry-form')).toBeNull()
  })

  it('删除被拒：表单停在原地并渲染可读错误，不静默失败（9.1 评审 I1）', async () => {
    const state = createPanelState()
    state.setOpen(true)
    const entry = makeEntry('a', 'A 标题', 'A 正文')
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        entries={[entry]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
        saveEntry={async (draft, target) => ({
          ok: true,
          entry: makeEntry(target?.id ?? 'x', draft.title, draft.body),
        })}
        deleteEntry={async () => ({ ok: false, error: { key: KEY.errorNetwork } })}
        t={translate}
      />,
    )

    clickElement(editButtonOf(0))
    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-accept'))
    await settle()

    expect(mustByTestId('entry-form-save-error').textContent).toBe(translate(KEY.errorNetwork))
    expect(state.getSnapshot().form).toEqual({ entry })
  })

  it('没有保存面时不出现点不动的入口', () => {
    const state = createPanelState()
    state.setOpen(true)
    const composer = makeComposer()
    mount(
      <PromptHubPanel
        anchor={makeAnchor(ANCHOR).api}
        state={state}
        entries={[makeEntry('a', 'A', 'A 正文')]}
        inputActions={composer.actions}
        readDraft={composer.draft}
        onReturnFocus={() => {}}
      />,
    )

    expect(byTestId('prompt-hub-new')).toBeNull()
    expect(document.body.querySelector('[data-testid="prompt-hub-entry-edit"]')).toBeNull()
  })
})
