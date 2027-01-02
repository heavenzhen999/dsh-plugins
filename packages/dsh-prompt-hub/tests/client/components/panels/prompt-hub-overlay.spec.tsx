// @vitest-environment jsdom
/**
 * prompt-hub-overlay.spec.tsx — 浮层槽条目：面板直接在槽内渲染（无探针、无 portal）、
 * 打开聚焦搜索框、草稿 props 适配与文案回退。
 */
import { act, useSyncExternalStore } from 'react'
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
import { anchoredMaxHeightCallsSnapshot, resetAnchoredMaxHeight } from '../../../stubs/ui-primitives.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const ENTRY: PromptEntry = {
  id: 'entry-1',
  title: '排错',
  body: '先看日志',
  tags: [],
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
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
  readonly useInput?: PromptHubOverlayProps['useInput']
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

function panelEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[data-testid="prompt-hub-panel"]')
}

function mustPanel(): HTMLElement {
  const element = panelEl()
  expect(element).not.toBeNull()
  return element as HTMLElement
}

describe('浮层槽条目 · 无探针', () => {
  it('槽条目只渲染面板：没有测量探针、也没有任何占位节点', () => {
    mountOverlay()
    expect(document.body.querySelector('[data-testid="prompt-hub-overlay-probe"]')).toBeNull()
    expect(container.childElementCount).toBe(0)
  })
})

describe('浮层槽条目 · 面板挂载', () => {
  it('未打开时不渲染面板', () => {
    mountOverlay()
    expect(panelEl()).toBeNull()
  })

  it('打开后把面板直接渲染在槽容器内，不经 portal 到 body', () => {
    const { state } = mountOverlay()
    act(() => {
      state.setOpen(true)
    })

    const panel = mustPanel()
    expect(panel.parentElement).toBe(container)
    expect(document.body.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(panel.getAttribute('data-panel-placement')).toBeNull()
    expect(panel.getAttribute('data-prompt-hub-surface')).toBeNull()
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

describe('浮层槽条目 · 高度重算信号', () => {
  it('宿主输入快照的草稿与附件变化都会给高度 hook 新的重算信号，关闭时回到 false', () => {
    resetAnchoredMaxHeight()
    let snapshot: { readonly draft: string; readonly attachmentIds?: readonly string[] } = { draft: '第一行' }
    const listeners = new Set<() => void>()
    const subscribe = (onChange: () => void): (() => void) => {
      listeners.add(onChange)
      return () => {
        listeners.delete(onChange)
      }
    }
    const reactiveInput: NonNullable<PromptHubOverlayProps['useInput']> = (selector) =>
      useSyncExternalStore(subscribe, () => selector(snapshot))
    const { state } = mountOverlay({ useInput: reactiveInput })
    act(() => {
      state.setOpen(true)
    })
    const firstSignal = anchoredMaxHeightCallsSnapshot().at(-1)?.signal

    snapshot = { ...snapshot, draft: '第一行\n第二行' }
    act(() => {
      for (const listener of [...listeners]) listener()
    })
    const draftSignal = anchoredMaxHeightCallsSnapshot().at(-1)?.signal
    expect(draftSignal).not.toBe(firstSignal)

    snapshot = { ...snapshot, attachmentIds: ['attachment-1'] }
    act(() => {
      for (const listener of [...listeners]) listener()
    })
    const attachmentSignal = anchoredMaxHeightCallsSnapshot().at(-1)?.signal
    expect(attachmentSignal).not.toBe(draftSignal)

    act(() => {
      state.setOpen(false)
    })
    expect(anchoredMaxHeightCallsSnapshot().at(-1)?.signal).toBe(false)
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
