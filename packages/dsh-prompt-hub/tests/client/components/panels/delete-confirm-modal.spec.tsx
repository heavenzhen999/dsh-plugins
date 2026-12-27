// @vitest-environment jsdom
/**
 * delete-confirm-modal.spec.tsx — 删除确认的宿主 `Modal` 形态：对话框语义与可读名、取消默认焦点、
 * 按钮顺序与文案、遮罩取消不确认删除，以及替身对 Esc、初始焦点标记与关闭后焦点还原的覆盖。
 */
import { act, createElement, type ReactElement, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  DeleteConfirmModal,
  type DeleteConfirmModalProps,
} from '../../../../src/client/components/panels/delete-confirm-modal.tsx'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

/** 三处文案都取既有字典键：标题与确认按钮同源，正文取不可恢复提示。 */
const TITLE = translate(KEY.panelDelete)
const MESSAGE = translate(KEY.formDeleteConfirm)
const CONFIRM = translate(KEY.panelDelete)
const CANCEL = translate(KEY.formCancel)

let container: HTMLDivElement
const roots: Root[] = []

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.append(container)
})

afterEach(() => {
  for (const root of roots.splice(0)) {
    act(() => {
      root.unmount()
    })
  }
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mount(element: ReactElement): Root {
  const root = createRoot(container)
  roots.push(root)
  act(() => {
    root.render(element)
  })
  return root
}

function byTestId(testId: string): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
}

function dialogs(): readonly HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')]
}

function mustDialog(): HTMLElement {
  const [dialog] = dialogs()
  expect(dialog).toBeDefined()
  return dialog as HTMLElement
}

function mask(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[aria-hidden="true"]')
}

function deleteConfirmProps(overrides: Partial<DeleteConfirmModalProps> = {}): DeleteConfirmModalProps {
  return {
    open: true,
    title: TITLE,
    message: MESSAGE,
    confirmLabel: CONFIRM,
    cancelLabel: CANCEL,
    onCancel: () => {},
    onConfirm: () => {},
    ...overrides,
  }
}

function attachTrigger(text: string): HTMLButtonElement {
  const trigger = document.createElement('button')
  trigger.type = 'button'
  trigger.textContent = text
  document.body.append(trigger)
  trigger.focus()
  return trigger
}

function dispatchKeyOnDocument(init: KeyboardEventInit): boolean {
  return document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))
}

describe('DeleteConfirmModal：宿主 Modal 承载删除确认', () => {
  it('打开后是带可读名的模态对话框：role=dialog、aria-modal=true、标题作 aria-label', () => {
    mount(createElement(DeleteConfirmModal, deleteConfirmProps()))

    const dialog = mustDialog()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe(TITLE)
    expect(dialog.contains(byTestId('prompt-hub-delete-confirm-text'))).toBe(true)
  })

  it('默认焦点落在「取消」上，而不是排在前面的「删除」', () => {
    mount(createElement(DeleteConfirmModal, deleteConfirmProps()))

    expect(document.activeElement).toBe(byTestId('prompt-hub-delete-cancel'))
    expect(document.activeElement).not.toBe(byTestId('prompt-hub-delete-confirm'))
  })

  it('按钮顺序保持「删除」在前、「取消」在后，文案与测试标识沿用', () => {
    mount(createElement(DeleteConfirmModal, deleteConfirmProps()))

    const buttons = [...mustDialog().querySelectorAll('button')]
    expect(buttons.map((button) => button.getAttribute('data-testid'))).toEqual([
      'prompt-hub-delete-confirm',
      'prompt-hub-delete-cancel',
    ])
    expect(buttons.map((button) => button.textContent)).toEqual([CONFIRM, CANCEL])
    expect(byTestId('prompt-hub-delete-confirm-text')?.textContent).toBe(MESSAGE)
    expect(byTestId('prompt-hub-delete-cancel')?.hasAttribute('data-modal-autofocus')).toBe(true)
    expect(byTestId('prompt-hub-delete-confirm')?.hasAttribute('data-modal-autofocus')).toBe(false)
  })

  it('点击宿主遮罩等同取消：只调 onCancel，不调 onConfirm', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    mount(createElement(DeleteConfirmModal, deleteConfirmProps({ onCancel, onConfirm })))

    const backdrop = mask()
    expect(backdrop).not.toBeNull()
    act(() => {
      backdrop?.click()
    })

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('遮罩节点由宿主 Modal 提供，不再渲染自绘遮罩与旧遮罩标识', () => {
    mount(createElement(DeleteConfirmModal, deleteConfirmProps()))

    const dialog = mustDialog()
    const backdrop = mask()
    expect(backdrop).not.toBeNull()
    expect(backdrop?.hasAttribute('data-testid')).toBe(false)
    expect(backdrop?.contains(dialog)).toBe(false)
    expect(byTestId('prompt-hub-delete-modal')).toBeNull()
  })

  it('Esc 由宿主弹窗接住：调用 onCancel 并吃掉默认行为，不调用 onConfirm', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    mount(createElement(DeleteConfirmModal, deleteConfirmProps({ onCancel, onConfirm })))

    let uncanceled = true
    act(() => {
      uncanceled = dispatchKeyOnDocument({ key: 'Escape' })
    })

    expect(uncanceled).toBe(false)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('关闭后焦点回到触发删除的按钮，不留在页面根上', () => {
    const trigger = attachTrigger('删除条目')
    const root = mount(createElement(DeleteConfirmModal, deleteConfirmProps()))
    expect(document.activeElement).toBe(byTestId('prompt-hub-delete-cancel'))

    act(() => {
      root.render(createElement(DeleteConfirmModal, deleteConfirmProps({ open: false })))
    })

    expect(dialogs()).toHaveLength(0)
    expect(document.activeElement).toBe(trigger)
  })

  it('open 为假时不渲染对话框与确认正文', () => {
    mount(createElement(DeleteConfirmModal, deleteConfirmProps({ open: false })))

    expect(dialogs()).toHaveLength(0)
    expect(byTestId('prompt-hub-delete-confirm-text')).toBeNull()
  })
})

interface StubModalSeat {
  open?: boolean
  onClose?: () => void
  children?: ReactNode
}

/** 替身只消费 headless 形态：一个可选初始焦点标记与两个普通按钮。 */
function stubBody(): ReactNode {
  return [
    createElement('button', { type: 'button', 'data-testid': 'stub-first', key: 'first' }, 'first'),
    createElement(
      'button',
      { type: 'button', 'data-testid': 'stub-last', 'data-modal-autofocus': true, key: 'last' },
      'last',
    ),
  ]
}

function stubModal(seat: StubModalSeat = {}): ReactElement {
  return createElement(Modal, {
    open: seat.open ?? true,
    onClose: seat.onClose ?? (() => {}),
    title: TITLE,
    headless: true,
    children: seat.children ?? stubBody(),
  })
}

describe('宿主 Modal 替身：对话框语义、遮罩、Esc 与焦点生命周期', () => {
  it('打开时经 portal 渲染到 body 的 aria-modal 对话框，关闭后移除', () => {
    const root = mount(stubModal())

    const dialog = mustDialog()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe(TITLE)
    expect(dialog.parentElement?.getAttribute('role')).toBe('presentation')

    act(() => {
      root.render(stubModal({ open: false }))
    })

    expect(dialogs()).toHaveLength(0)
  })

  it('遮罩点击走 onClose', () => {
    const onClose = vi.fn()
    mount(stubModal({ onClose }))

    act(() => {
      mask()?.click()
    })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Esc 走 onClose 且吃掉默认行为，长按重复事件不重复关闭', () => {
    const onClose = vi.fn()
    mount(stubModal({ onClose }))

    let uncanceled = true
    act(() => {
      uncanceled = dispatchKeyOnDocument({ key: 'Escape' })
    })
    expect(uncanceled).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)

    act(() => {
      dispatchKeyOnDocument({ key: 'Escape', repeat: true })
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('初始焦点优先取 data-modal-autofocus，关闭后还原原焦点', () => {
    const trigger = attachTrigger('打开前的按钮')
    const root = mount(stubModal())
    expect(document.activeElement).toBe(byTestId('stub-last'))

    act(() => {
      root.render(stubModal({ open: false }))
    })

    expect(document.activeElement).toBe(trigger)
  })

  it('Tab 循环留在弹窗内：末项 Tab 回首项，首项 Shift+Tab 回末项', () => {
    mount(stubModal())
    const first = byTestId('stub-first') as HTMLElement
    const last = byTestId('stub-last') as HTMLElement

    act(() => {
      first.focus()
    })
    act(() => {
      dispatchKeyOnDocument({ key: 'Tab', shiftKey: true })
    })
    expect(document.activeElement).toBe(last)

    act(() => {
      dispatchKeyOnDocument({ key: 'Tab' })
    })
    expect(document.activeElement).toBe(first)
  })
})
