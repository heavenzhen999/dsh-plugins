// @vitest-environment jsdom
/**
 * prompt-hub-overlay.spec.tsx — 浮层槽条目：面板经 portal 挂到 body 并以探针矩形为锚点、
 * 打开聚焦搜索框、草稿 props 适配与文案回退。
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPanelState, type PanelStateApi } from '../../../../src/client/behaviors/panel-state.ts'
import type { PanelTriggerRef } from '../../../../src/client/index.ts'
import type { PromptDraftActions } from '../../../../src/client/components/panels/prompt-hub-panel.tsx'
import {
  PromptHubOverlay,
  type PromptHubOverlayProps,
} from '../../../../src/client/components/panels/prompt-hub-overlay.tsx'
import { KEY } from '../../../../src/client/i18n/index.ts'
import type { PromptEntry } from '../../../../src/shared/prompt-entry.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

/** 探针的实测矩形：卡片左边缘 40、宽 512、上边缘 500（与 jsdom 的零值区分开）。 */
const PROBE_LEFT = 40
const PROBE_TOP = 500
const PROBE_WIDTH = 512

const ENTRY: PromptEntry = {
  id: 'entry-1',
  title: '排错',
  body: '先看日志',
  tags: [],
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

/** 只让探针量到非零矩形：面板若真以探针为锚点，其余元素仍回零值就画不出来。 */
function probeRect(): DOMRect {
  return {
    x: PROBE_LEFT,
    y: PROBE_TOP,
    left: PROBE_LEFT,
    top: PROBE_TOP,
    width: PROBE_WIDTH,
    height: 0,
    right: PROBE_LEFT + PROBE_WIDTH,
    bottom: PROBE_TOP,
    toJSON: () => ({}),
  }
}

function zeroRect(): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    right: 0,
    bottom: 0,
    toJSON: () => ({}),
  }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.append(container)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.dataset.testid === 'prompt-hub-overlay-probe' ? probeRect() : zeroRect()
  })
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
  vi.restoreAllMocks()
})

interface DraftRecorder {
  readonly actions: Partial<PromptDraftActions>
  setDrafts(): readonly string[]
}

/** 只实现 `setDraft`：其余动作用组件内置缺省值补齐，可同时证明「部分动词也能接面板」。 */
function makeDraftRecorder(): DraftRecorder {
  const drafts: string[] = []
  return {
    actions: {
      setDraft: (text) => {
        drafts.push(text)
      },
    },
    setDrafts: () => drafts,
  }
}

interface MountOptions {
  readonly state?: PanelStateApi
  readonly trigger?: PanelTriggerRef
  readonly t?: (key: string) => string
  readonly useInput?: (selector: (state: { readonly draft: string }) => string) => string
  readonly inputActions?: Partial<PromptDraftActions>
  readonly saveEntry?: PromptHubOverlayProps['saveEntry']
  readonly deleteEntry?: PromptHubOverlayProps['deleteEntry']
}

interface Mounted {
  readonly state: PanelStateApi
}

function mountOverlay(options: MountOptions = {}): Mounted {
  const state = options.state ?? createPanelState()
  const mounted = createRoot(container)
  root = mounted
  const props: PromptHubOverlayProps = {
    state,
    trigger: options.trigger ?? { current: null },
    saveEntry: options.saveEntry ?? (async () => ({ ok: true, entry: ENTRY })),
    deleteEntry: options.deleteEntry ?? (async () => ({ ok: true })),
    onReturnFocus: () => {},
    ...(options.t === undefined ? {} : { t: options.t }),
    ...(options.useInput === undefined ? {} : { useInput: options.useInput }),
    ...(options.inputActions === undefined ? {} : { inputActions: options.inputActions }),
  }
  act(() => {
    mounted.render(<PromptHubOverlay {...props} />)
  })
  return { state }
}

function probeEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[data-testid="prompt-hub-overlay-probe"]')
}

function panelEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[data-testid="prompt-hub-panel"]')
}

function mustPanel(): HTMLElement {
  const element = panelEl()
  expect(element).not.toBeNull()
  return element as HTMLElement
}

describe('浮层槽条目 · 探针', () => {
  it('测量探针挂在槽容器里，未被 hidden 属性或行内样式隐藏', () => {
    mountOverlay()
    const probe = probeEl()
    expect(probe).not.toBeNull()
    // 探针在槽容器内（面板另经 portal 出 body），父级宽度即输入框卡片宽度。
    expect(probe?.parentElement).toBe(container)
    expect(probe?.tagName).toBe('DIV')
    expect(probe?.hidden).toBe(false)
    expect(probe?.getAttribute('style')).toBeNull()
  })
})

describe('浮层槽条目 · 面板挂载与锚点', () => {
  it('未打开时不渲染面板，浮层槽条目只留探针', () => {
    mountOverlay()
    expect(panelEl()).toBeNull()
  })

  it('打开后把面板 portal 到 body，并以探针矩形为锚点', () => {
    const { state } = mountOverlay()
    act(() => {
      state.setOpen(true)
    })

    const panel = mustPanel()
    expect(panel.parentElement).toBe(document.body)
    expect(panel.dataset.panelPlacement).toBe('anchor')
    // 左边缘与宽度直接取自探针矩形；下边缘 = 视口高 −（探针上沿 − 面板间距）。
    expect(panel.style.left).toBe(`${PROBE_LEFT}px`)
    expect(panel.style.width).toBe(`${PROBE_WIDTH}px`)
    expect(panel.style.bottom).toBe(`${window.innerHeight - (PROBE_TOP - 8)}px`)
  })

  it('打开后把键盘焦点落在搜索框', () => {
    const { state } = mountOverlay()
    act(() => {
      state.setOpen(true)
    })
    expect(document.activeElement?.getAttribute('data-testid')).toBe('prompt-hub-search')
  })
})

describe('浮层槽条目 · 草稿面适配', () => {
  it('宿主给实时草稿时，插入按既有换行追加并写入宿主草稿面', () => {
    const recorder = makeDraftRecorder()
    const { state } = mountOverlay({
      useInput: (selector) => selector({ draft: '正在写的草稿' }),
      inputActions: recorder.actions,
    })
    act(() => {
      state.setEntries([ENTRY])
      state.setOpen(true)
    })

    const insert = document.body.querySelector<HTMLElement>('[data-testid="prompt-hub-entry-insert"]')
    expect(insert).not.toBeNull()
    act(() => {
      insert?.click()
    })
    expect(recorder.setDrafts()).toEqual([`正在写的草稿\n${ENTRY.body}`])
  })

  it('宿主不给草稿面时按空串兜底：插入不再加前导换行', () => {
    const recorder = makeDraftRecorder()
    const { state } = mountOverlay({ inputActions: recorder.actions })
    act(() => {
      state.setEntries([ENTRY])
      state.setOpen(true)
    })

    const insert = document.body.querySelector<HTMLElement>('[data-testid="prompt-hub-entry-insert"]')
    act(() => {
      insert?.click()
    })
    expect(recorder.setDrafts()).toEqual([ENTRY.body])
  })
})

describe('浮层槽条目 · 会话面与文案', () => {
  it('把会话的保存面与删除面接到面板', () => {
    const { state } = mountOverlay({ saveEntry: async () => ({ ok: true, entry: ENTRY }) })
    act(() => {
      state.setEntries([ENTRY])
      state.setOpen(true)
    })
    expect(document.body.querySelector('[data-testid="prompt-hub-new"]')).not.toBeNull()
    expect(document.body.querySelector('[data-testid="prompt-hub-entry-delete"]')).not.toBeNull()
  })

  it('宿主给了合成文案时优先使用它', () => {
    const { state } = mountOverlay({ t: (key) => `宿主:${key}` })
    act(() => {
      state.setOpen(true)
    })
    expect(mustPanel().getAttribute('aria-label')).toBe(`宿主:${KEY.panelTitle}`)
  })

  it('宿主没给文案时回退既有键', () => {
    const { state } = mountOverlay()
    act(() => {
      state.setOpen(true)
    })
    expect(mustPanel().getAttribute('aria-label')).toBe(KEY.panelTitle)
  })
})
