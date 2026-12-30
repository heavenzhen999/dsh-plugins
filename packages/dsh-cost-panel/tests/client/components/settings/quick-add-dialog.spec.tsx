/**
 * 快速添加弹窗的展示与交互：候选行文案、默认全选、取消/重选、空态无提交、未选中与提交中不可提交、失败摘要与失败标记；回调只交回选中项。
 *
 * @module dsh-cost-panel/tests/client/components/settings/quick-add-dialog
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import type { QuickAddSuggestion } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  QuickAddDialog,
  type QuickAddFailure,
  type QuickAddDialogProps,
} from '../../../../src/client/components/settings/quick-add-dialog.tsx'
import { fill } from '../../../../src/client/components/settings/settings-model.ts'

afterEach(() => {
  cleanup()
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

/** 样张口径的五条候选（官方通道四条 + 一条按官方端点命中的自定义通道）。 */
const SUGGESTIONS: readonly QuickAddSuggestion[] = [
  { providerId: 'deepseek-official', label: 'DeepSeek', kind: 'deepseek' },
  { providerId: 'deepseek-account', label: 'DeepSeek 账号', kind: 'deepseek' },
  { providerId: 'opencode-go', label: 'OpenCode Go', kind: 'opencode-go' },
  { providerId: 'openrouter', label: 'OpenRouter', kind: 'openrouter' },
  { providerId: 'team-gateway', label: '团队直连', kind: 'command-code' },
]

interface Rendered {
  onConfirm: ReturnType<typeof vi.fn>
  onCancel: ReturnType<typeof vi.fn>
}

function renderDialog(over: Partial<QuickAddDialogProps> = {}): Rendered {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  render(<QuickAddDialog suggestions={SUGGESTIONS} t={t} onConfirm={onConfirm} onCancel={onCancel} {...over} />)
  return { onConfirm, onCancel }
}

/** 弹窗根节点 = 宿主弹窗的 dialog 面。 */
function dialog(): HTMLElement {
  const node = document.querySelector('[role="dialog"][aria-modal="true"]')
  if (node === null) throw new Error('弹窗未渲染（宿主弹窗节点缺失）')
  return node as HTMLElement
}

function query(selector: string): HTMLElement | null {
  return dialog().querySelector(selector)
}

function must(selector: string): HTMLElement {
  const node = query(selector)
  if (node === null) throw new Error(`未渲染：${selector}`)
  return node
}

function confirmButton(): HTMLButtonElement {
  return must('[data-quick-add-action="confirm"]') as HTMLButtonElement
}

function cancelButton(): HTMLButtonElement {
  return must('[data-quick-add-action="cancel"]') as HTMLButtonElement
}

function checkboxes(): HTMLInputElement[] {
  return [...dialog().querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[]
}

/** 某条候选行的复选框：行钩子带通道 id，按行取而不是按下标取（下标会随渲染顺序漂移）。 */
function checkboxOf(providerId: string): HTMLInputElement {
  const row = must(`[data-quick-add-row="${providerId}"]`)
  const box = row.querySelector('input[type="checkbox"]')
  if (box === null) throw new Error(`候选行缺复选框：${providerId}`)
  return box as HTMLInputElement
}

function toggle(providerId: string): void {
  fireEvent.click(checkboxOf(providerId))
}

function checkedIds(): string[] {
  return checkboxes()
    .filter((box) => box.checked)
    .map((box) => box.closest('[data-quick-add-row]')?.getAttribute('data-quick-add-row') ?? '')
}

describe('快速添加弹窗 · 候选与默认勾选', () => {
  it('J1 标题、引导句与五行候选：每行是「通道名 — 读数方案名」，默认全部勾选', () => {
    renderDialog()

    expect(dialog().textContent).toContain(t(KEY.quickAddTitle))
    expect(must('[data-quick-add-lead]').textContent).toBe(t(KEY.quickAddLead))

    const rowTexts = [...dialog().querySelectorAll('[data-quick-add-row]')].map((row) => row.textContent ?? '')
    expect(rowTexts).toEqual([
      'DeepSeek — DeepSeek',
      'DeepSeek 账号 — DeepSeek',
      'OpenCode Go — OpenCode Go',
      'OpenRouter — OpenRouter',
      '团队直连 — Command Code',
    ])
    expect(checkboxes()).toHaveLength(SUGGESTIONS.length)
    expect(checkboxes().every((box) => box.checked)).toBe(true)
    // 勾选状态不做成只读视图：每个复选框都可交互且默认未被禁用。
    expect(checkboxes().every((box) => !box.disabled)).toBe(true)
    expect(confirmButton().textContent).toBe(t(KEY.quickAddConfirm))
    expect(cancelButton().textContent).toBe(t(KEY.quickAddCancel))
  })
})

describe('快速添加弹窗 · 取消与重新勾选', () => {
  it('J2 取消一条后该行转为未勾选，可再次勾选恢复，其余行不受影响', () => {
    renderDialog()

    toggle('openrouter')
    expect(checkboxOf('openrouter').checked).toBe(false)
    expect(checkedIds()).toEqual(['deepseek-official', 'deepseek-account', 'opencode-go', 'team-gateway'])

    toggle('openrouter')
    expect(checkboxOf('openrouter').checked).toBe(true)
    expect(checkedIds()).toHaveLength(SUGGESTIONS.length)
  })

  it('J8 确认时只交回仍被勾选的项，且顺序等于候选顺序', () => {
    const { onConfirm } = renderDialog()

    toggle('deepseek-account')
    toggle('team-gateway')
    fireEvent.click(confirmButton())

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm.mock.calls[0][0]).toEqual([SUGGESTIONS[0], SUGGESTIONS[2], SUGGESTIONS[3]])
  })
})

describe('快速添加弹窗 · 不可提交的两档', () => {
  it('J3 未勾选任何候选时确认钮禁用，点击不交回任何选择', () => {
    const { onConfirm } = renderDialog()

    for (const suggestion of SUGGESTIONS) toggle(suggestion.providerId)

    expect(checkedIds()).toEqual([])
    expect(confirmButton().disabled).toBe(true)
    fireEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(0)
  })

  it('J5 提交中：复选框、取消与确认全部禁用，确认文案切为「添加中…」，上方给出带数量的处理中提示', () => {
    const { onConfirm, onCancel } = renderDialog({ submitting: true })

    expect(checkboxes().every((box) => box.disabled)).toBe(true)
    expect(cancelButton().disabled).toBe(true)
    expect(confirmButton().disabled).toBe(true)
    expect(confirmButton().textContent).toBe(t(KEY.quickAddSubmitting))
    expect(must('[data-quick-add-notice]').textContent).toBe(
      fill(t(KEY.quickAddCreatingNotice), { count: SUGGESTIONS.length }),
    )

    fireEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(0)
    // 提交期间的关闭请求一律忽略（Esc 与关闭钮都经宿主 `Modal` 的 onClose）。
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(0)
  })

  it('J5b 未提交时不出现处理中提示，取消与关闭可正常退出', () => {
    const { onCancel } = renderDialog()

    expect(query('[data-quick-add-notice]')).toBeNull()
    fireEvent.click(cancelButton())
    expect(onCancel).toHaveBeenCalledTimes(1)

    cleanup()
    const second = renderDialog()
    const close = dialog().querySelector('button[aria-label]')
    if (close === null) throw new Error('宿主弹窗缺关闭钮')
    fireEvent.click(close)
    expect(second.onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('快速添加弹窗 · 空态', () => {
  it('J4 无候选时只显示空态标题与引导（无选前引导句），底部不出现提交按钮，取消仍可退出', () => {
    const { onCancel } = renderDialog({ suggestions: [] })

    const empty = must('[data-quick-add-empty]')
    expect(empty.textContent).toContain(t(KEY.quickAddEmptyTitle))
    expect(empty.textContent).toContain(t(KEY.quickAddEmptyHint))
    // 「只显示空态文案与引导」：选前引导句在空态下缺席，且整窗正文不含它（防止别处再渲染一遍）。
    expect(query('[data-quick-add-lead]')).toBeNull()
    expect(dialog().textContent).not.toContain(t(KEY.quickAddLead))
    expect(query('[data-quick-add-row]')).toBeNull()
    expect(query('[data-quick-add-action="confirm"]')).toBeNull()

    fireEvent.click(cancelButton())
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('快速添加弹窗 · 失败摘要', () => {
  const partial: QuickAddFailure = {
    added: 4,
    failed: [{ providerId: 'openrouter', label: 'OpenRouter', kind: 'openrouter' }],
  }

  it('J6 部分失败：告警位给出成功数、失败数与失败通道名，失败行保留勾选并带「失败」标记，确认仍可重试', () => {
    const { onConfirm } = renderDialog({ failure: partial })

    expect(must('[data-quick-add-failure]').textContent).toBe(
      fill(t(KEY.quickAddPartialFailure), { added: 4, failed: 1, channels: 'OpenRouter' }),
    )
    const failedRow = must('[data-quick-add-row="openrouter"]')
    expect(failedRow.textContent).toContain(t(KEY.quickAddFailedTag))
    expect(checkboxOf('openrouter').checked).toBe(true)
    // 未被点名的行不带标记。
    expect(must('[data-quick-add-row="deepseek-official"]').textContent).not.toContain(t(KEY.quickAddFailedTag))
    expect(confirmButton().disabled).toBe(false)

    fireEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('J7 全部失败：复用同一告警位，文案切为全部失败口径且点名失败通道', () => {
    renderDialog({
      failure: {
        added: 0,
        failed: [
          { providerId: 'deepseek-official', label: 'DeepSeek', kind: 'deepseek' },
          { providerId: 'opencode-go', label: 'OpenCode Go', kind: 'opencode-go' },
        ],
      },
    })

    expect(must('[data-quick-add-failure]').textContent).toBe(
      fill(t(KEY.quickAddAllFailed), { failed: 2, channels: 'DeepSeek · OpenCode Go' }),
    )
    expect(query('[data-quick-add-action="confirm"]')).not.toBeNull()
  })
})
