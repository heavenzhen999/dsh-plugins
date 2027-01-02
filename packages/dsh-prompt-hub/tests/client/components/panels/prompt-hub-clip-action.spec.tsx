// @vitest-environment jsdom
/**
 * prompt-hub-clip-action.spec.tsx — 剪藏操作项两变体（桌面右键 / 网页引用胶囊）：testid 与样式类、
 * 文案取词、指针按下保住选区、点击建档、成功收尾关闭、失败与拒绝保留并复位 busy、空文本关闭与源码约束。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import {
  PromptHubClipAction,
  type PromptHubClipActionProps,
} from '../../../../src/client/components/panels/prompt-hub-clip-action.tsx'
import css from '../../../../src/client/components/panels/prompt-hub-clip-action.module.css'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const SOURCE = readFileSync(resolve(process.cwd(), 'src/client/components/panels/prompt-hub-clip-action.tsx'), 'utf8')

const translateWith =
  (dictionary: Record<string, string>) =>
  (key: string): string =>
    dictionary[key] ?? key
const zhT = translateWith(zh)
const enT = translateWith(en)

type Surface = 'contextmenu' | 'selection'

interface Variant {
  readonly label: string
  readonly surface: Surface
  readonly testId: string
  readonly className: string
}

/** 两个变体：默认值（不传 surface）走桌面右键，显式 selection 走网页引用胶囊。 */
const VARIANTS: readonly Variant[] = [
  { label: '桌面右键', surface: 'contextmenu', testId: 'prompt-hub-clip-action-desktop', className: css.action },
  { label: '网页胶囊', surface: 'selection', testId: 'prompt-hub-selection-clip-action', className: css.pillAction },
]

let container: HTMLDivElement
let root: Root | undefined
let currentTestId: string = VARIANTS[0]?.testId ?? ''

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

interface MountOptions {
  readonly surface?: Surface
  readonly text?: string | null
  readonly onClip?: (text: string) => Promise<boolean>
  readonly t?: (key: string) => string
}

interface MountedAction {
  readonly readText: ReturnType<typeof vi.fn>
  readonly dismiss: ReturnType<typeof vi.fn>
  readonly clearSelection: ReturnType<typeof vi.fn>
  readonly onClip: ReturnType<typeof vi.fn>
}

function mountAction(options: MountOptions = {}): MountedAction {
  const variant = VARIANTS.find((entry) => entry.surface === (options.surface ?? 'contextmenu'))
  if (variant === undefined) throw new Error('缺少变体定义')
  currentTestId = variant.testId
  const readText = vi.fn((): string | null => (options.text === undefined ? '选中的文字' : options.text))
  const dismiss = vi.fn()
  const clearSelection = vi.fn()
  const onClip = vi.fn(options.onClip ?? (async () => true))
  const props: PromptHubClipActionProps = {
    trigger: variant.surface,
    surface: options.surface,
    readText,
    dismiss,
    clearSelection,
    onClip,
    t: options.t ?? zhT,
  }
  const mounted = createRoot(container)
  root = mounted
  act(() => {
    mounted.render(createElement(PromptHubClipAction, props))
  })
  return { readText, dismiss, clearSelection, onClip }
}

function actionEl(): HTMLButtonElement {
  const element = container.querySelector<HTMLButtonElement>(`[data-testid="${currentTestId}"]`)
  if (element === null) throw new Error(`缺少剪藏操作项：${currentTestId}`)
  return element
}

function dispatchClick(): void {
  act(() => {
    actionEl().dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

/** 等一次微任务：异步 save 的后续状态在 Promise 兑现之后才落地。 */
async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
  })
}

/** 变体 × 字典：文案按语言切换、testid 只由变体决定。 */
const COPY_CASES = VARIANTS.flatMap((variant) =>
  (
    [
      { locale: '中文', t: zhT, expected: '存为提示词' },
      { locale: '英文', t: enT, expected: 'Save as prompt' },
    ] as const
  ).map((copy) => ({ ...copy, variant })),
)

describe('剪藏操作项 · 变体渲染与取词', () => {
  it.each(COPY_CASES)('$variant.label / $locale：文案按字典取「存为提示词」并带 $variant.testId', (testCase) => {
    const tSpy = vi.fn(testCase.t)
    mountAction({ surface: testCase.variant.surface, t: tSpy })

    const button = actionEl()
    expect(button.dataset.testid).toBe(testCase.variant.testId)
    expect(button.type).toBe('button')
    expect(button.textContent).toBe(testCase.expected)
    expect(tSpy).toHaveBeenCalledWith(KEY.clipSave)
  })

  it.each(VARIANTS)('$label：按钮只带本变体的样式类', (variant) => {
    mountAction({ surface: variant.surface })

    expect(actionEl().className).toBe(variant.className)
  })

  it.each(VARIANTS)('$label：指针按下时阻止默认，保住当前选区', (variant) => {
    mountAction({ surface: variant.surface })

    const event = new MouseEvent('pointerdown', { bubbles: true, cancelable: true })
    act(() => {
      actionEl().dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(true)
  })

  it('不传 surface 时保持桌面右键变体（默认值不变）', () => {
    mountAction()

    expect(actionEl().dataset.testid).toBe('prompt-hub-clip-action-desktop')
    expect(actionEl().className).toBe(css.action)
  })
})

describe('剪藏操作项 · 点击流程', () => {
  it.each(VARIANTS)('$label：点击时以选区文本调用 onClip，成功后先清选区再关闭入口', async (variant) => {
    const mounted = mountAction({ surface: variant.surface })

    dispatchClick()
    await settle()

    expect(mounted.onClip).toHaveBeenCalledTimes(1)
    expect(mounted.onClip).toHaveBeenCalledWith('选中的文字')
    expect(mounted.clearSelection).toHaveBeenCalledTimes(1)
    expect(mounted.dismiss).toHaveBeenCalledTimes(1)
    expect(mounted.clearSelection.mock.invocationCallOrder[0]).toBeLessThan(
      mounted.dismiss.mock.invocationCallOrder[0] as number,
    )
  })

  it.each(VARIANTS)('$label：onClip 返回 false 时保持入口打开并复位 busy，可再次点击', async (variant) => {
    const mounted = mountAction({ surface: variant.surface, onClip: async () => false })

    dispatchClick()
    await settle()

    expect(mounted.onClip).toHaveBeenCalledTimes(1)
    expect(mounted.clearSelection).not.toHaveBeenCalled()
    expect(mounted.dismiss).not.toHaveBeenCalled()
    expect(actionEl().disabled).toBe(false)

    dispatchClick()
    await settle()
    expect(mounted.onClip).toHaveBeenCalledTimes(2)
  })

  it.each(VARIANTS)('$label：onClip 拒绝时按失败处理，不清理不关闭且不抛到渲染层', async (variant) => {
    const mounted = mountAction({
      surface: variant.surface,
      onClip: async () => {
        throw new Error('save failed')
      },
    })

    dispatchClick()
    await settle()

    expect(mounted.onClip).toHaveBeenCalledTimes(1)
    expect(mounted.clearSelection).not.toHaveBeenCalled()
    expect(mounted.dismiss).not.toHaveBeenCalled()
    expect(actionEl().disabled).toBe(false)

    dispatchClick()
    await settle()
    expect(mounted.onClip).toHaveBeenCalledTimes(2)
  })

  it.each(VARIANTS)('$label：文本为 null / 空 / 空白时直接关闭入口且不调用 onClip', async (variant) => {
    for (const text of [null, '', '  \n\t  ']) {
      const mounted = mountAction({ surface: variant.surface, text })

      dispatchClick()
      await settle()

      expect(mounted.readText).toHaveBeenCalledTimes(1)
      expect(mounted.onClip).not.toHaveBeenCalled()
      expect(mounted.clearSelection).not.toHaveBeenCalled()
      expect(mounted.dismiss).toHaveBeenCalledTimes(1)
    }
  })

  it.each(VARIANTS)('$label：保存挂起期间再次点击不重复提交（busy 守卫）', async (variant) => {
    let resolveSave: ((saved: boolean) => void) | undefined
    const pending = new Promise<boolean>((resolve) => {
      resolveSave = resolve
    })
    const mounted = mountAction({ surface: variant.surface, onClip: () => pending })

    dispatchClick()
    expect(mounted.onClip).toHaveBeenCalledTimes(1)
    expect(actionEl().disabled).toBe(true)

    dispatchClick()
    expect(mounted.onClip).toHaveBeenCalledTimes(1)

    resolveSave?.(true)
    await settle()

    expect(mounted.onClip).toHaveBeenCalledTimes(1)
    expect(mounted.clearSelection).toHaveBeenCalledTimes(1)
    expect(mounted.dismiss).toHaveBeenCalledTimes(1)
  })
})

describe('剪藏操作项 · 源码约束', () => {
  it('组件不读取全局与 ctx，也不自行注册 document 级关闭监听', () => {
    expect(SOURCE).not.toMatch(/\bctx\b/)
    expect(SOURCE).not.toContain('globalThis')
    expect(SOURCE).not.toContain('window')
    expect(SOURCE).not.toContain('addEventListener')
    expect(SOURCE).not.toContain('document')
  })
})
