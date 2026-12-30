// @vitest-environment jsdom
/**
 * prompt-hub-clip-action.spec.tsx — 桌面右键剪藏操作项：文案取词、指针按下保住选区、
 * 点击建档、成功收尾关闭、失败保留并复位 busy、空文本关闭与源码约束。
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

const TEST_ID = 'prompt-hub-clip-action-desktop'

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

interface MountOptions {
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
  const readText = vi.fn((): string | null => (options.text === undefined ? '选中的文字' : options.text))
  const dismiss = vi.fn()
  const clearSelection = vi.fn()
  const onClip = vi.fn(options.onClip ?? (async () => true))
  const props: PromptHubClipActionProps = {
    trigger: 'contextmenu',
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
  const element = container.querySelector<HTMLButtonElement>(`[data-testid="${TEST_ID}"]`)
  if (element === null) throw new Error('缺少桌面剪藏操作项')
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

describe('桌面剪藏操作项 · 渲染与取词', () => {
  it.each([
    ['中文', zhT, '存为提示词'],
    ['英文', enT, 'Save as prompt'],
  ] as Array<[string, (key: string) => string, string]>)('用 %s 字典取「存为提示词」文案', (_label, t, expected) => {
    const tSpy = vi.fn(t)
    mountAction({ t: tSpy })

    const button = actionEl()
    expect(button.type).toBe('button')
    expect(button.textContent).toBe(expected)
    expect(tSpy).toHaveBeenCalledWith(KEY.clipSave)
  })

  it('指针按下时阻止默认，保住当前选区', () => {
    mountAction()

    const event = new MouseEvent('pointerdown', { bubbles: true, cancelable: true })
    act(() => {
      actionEl().dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(true)
  })
})

describe('桌面剪藏操作项 · 点击流程', () => {
  it('点击时以选区文本调用 onClip，成功后先清选区再关闭 surface', async () => {
    const mounted = mountAction()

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

  it('onClip 返回 false 时保持 surface 打开并复位 busy，可再次点击', async () => {
    const mounted = mountAction({ onClip: async () => false })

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

  it('onClip 拒绝时按失败处理：不清理不关闭、不抛到渲染层并复位 busy', async () => {
    const mounted = mountAction({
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

  it.each([
    ['null', null],
    ['空字符串', ''],
    ['空白文本', '  \n\t  '],
  ] as Array<[string, string | null]>)('点击时文本为 %s 直接关闭 surface 且不调用 onClip', async (_label, text) => {
    const mounted = mountAction({ text })

    dispatchClick()
    await settle()

    expect(mounted.readText).toHaveBeenCalledTimes(1)
    expect(mounted.onClip).not.toHaveBeenCalled()
    expect(mounted.clearSelection).not.toHaveBeenCalled()
    expect(mounted.dismiss).toHaveBeenCalledTimes(1)
  })

  it('保存挂起期间再次点击不重复提交（busy 守卫）', async () => {
    let resolveSave: ((saved: boolean) => void) | undefined
    const pending = new Promise<boolean>((resolve) => {
      resolveSave = resolve
    })
    const mounted = mountAction({ onClip: () => pending })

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

describe('桌面剪藏操作项 · 源码约束', () => {
  it('组件不读取全局与 ctx，也不自行注册 document 级关闭监听', () => {
    expect(SOURCE).not.toMatch(/\bctx\b/)
    expect(SOURCE).not.toContain('globalThis')
    expect(SOURCE).not.toContain('window')
    expect(SOURCE).not.toContain('addEventListener')
    expect(SOURCE).not.toContain('document')
  })
})
