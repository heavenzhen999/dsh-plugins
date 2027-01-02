/**
 * clip-selection-action.spec.ts — 网页引用胶囊动作注册：槽名取共享常量、注册元数据（id / order / locale）、
 * 宿主 owner props 与注入面的透传、槽未挂载时的静默、disposer 幂等与「不读运行时判定」的源码约束。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, NS } from '../../../../src/client/i18n/index.ts'
import { PromptHubClipAction } from '../../../../src/client/components/panels/prompt-hub-clip-action.tsx'
import {
  mountSelectionClipAction,
  type SelectionClipActionShares,
} from '../../../../src/client/components/panels/clip-selection-action.ts'
import type {
  PromptHubSelectionActionComponent,
  PromptHubSelectionActionSeat,
  PromptHubSelectionActionSlotMeta,
  PromptHubSlotRegistry,
} from '../../../../src/client/components/panels/register.ts'

const SOURCE = readFileSync(
  new URL('../../../../src/client/components/panels/clip-selection-action.ts', import.meta.url),
  'utf8',
)

interface Recording {
  readonly meta: PromptHubSelectionActionSlotMeta
  readonly component: PromptHubSelectionActionComponent
}

/**
 * 槽服务替身：`inject` 只收下回调并立刻返回释放口（真宿主在槽就绪后才执行回调）——
 * 用例据 `mountSlot()` 决定「槽挂载」与「槽未挂载」两种形态。
 */
function createSlots(): {
  readonly slots: PromptHubSlotRegistry
  readonly injected: string[]
  readonly recordings: Recording[]
  readonly slotOff: ReturnType<typeof vi.fn>
  readonly entryOff: ReturnType<typeof vi.fn>
  readonly mountSlot: () => void
} {
  const injected: string[] = []
  const recordings: Recording[] = []
  const entryOff = vi.fn()
  let pending: (() => () => void) | undefined
  let releaseEntry: (() => void) | undefined
  // 真宿主的 `inject` 释放口会一并摘掉回调里注册的条目：替身照此转发，幂等性才落在这条链上。
  const slotOff = vi.fn((): void => {
    releaseEntry?.()
  })
  const slots = {
    inject(name: string, body: () => () => void): () => void {
      injected.push(name)
      pending = body
      return slotOff
    },
    register(meta: PromptHubSelectionActionSlotMeta, component: PromptHubSelectionActionComponent): () => void {
      recordings.push({ meta, component })
      return entryOff
    },
  } as unknown as PromptHubSlotRegistry
  return {
    slots,
    injected,
    recordings,
    slotOff,
    entryOff,
    mountSlot: (): void => {
      releaseEntry = pending?.()
    },
  }
}

/** 装配面注入面：保存回调与文案兜底（兜底 t 带前缀，便于区分来源）。 */
function createShares(): SelectionClipActionShares & { readonly saveClipText: ReturnType<typeof vi.fn> } {
  return {
    t: (key) => `装配面:${key}`,
    saveClipText: vi.fn(async () => true),
  }
}

/** 宿主 owner props 的替身：三个回调各一份，供透传一致性断言。 */
function createSeat(): PromptHubSelectionActionSeat {
  return {
    readText: () => '选中的文字',
    clearSelection: vi.fn(),
    dismiss: vi.fn(),
  }
}

describe('网页引用胶囊动作注册 · 槽与元数据', () => {
  it('向共享常量槽注册 id / order / locale，且槽未挂载前不注册条目', () => {
    const harness = createSlots()
    mountSelectionClipAction({ slots: harness.slots }, createShares())

    expect(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT).toBe('conversation.chat.selection-actions')
    expect(harness.injected).toEqual([CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT])
    expect(harness.recordings).toHaveLength(0)

    harness.mountSlot()

    expect(harness.recordings).toHaveLength(1)
    const meta = harness.recordings[0]?.meta
    expect(meta?.name).toBe(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT)
    expect(meta?.id).toBe('prompt-hub-clip')
    expect(meta?.order).toBe(200)
    expect(meta?.locale).toBe(NS)
  })

  it('注册元数据取共享常量、源码不含槽名字面量', () => {
    expect(SOURCE).not.toContain('conversation.chat.selection-actions')
    expect(SOURCE).toContain('CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT')
  })
})

describe('网页引用胶囊动作注册 · props 透传', () => {
  it('把宿主 owner props、注入的保存回调与固定 selection 变体接到 PromptHubClipAction', () => {
    const harness = createSlots()
    const shares = createShares()
    mountSelectionClipAction({ slots: harness.slots }, shares)
    harness.mountSlot()

    const component = harness.recordings[0]?.component
    if (component === undefined) throw new Error('缺少引用胶囊动作条目')
    const seat = createSeat()
    const element = component(seat) as { readonly type: unknown; readonly props: Record<string, unknown> }

    expect(element.type).toBe(PromptHubClipAction)
    expect(element.props.trigger).toBe('selection')
    expect(element.props.surface).toBe('selection')
    expect(element.props.readText).toBe(seat.readText)
    expect(element.props.clearSelection).toBe(seat.clearSelection)
    expect(element.props.dismiss).toBe(seat.dismiss)
    expect(element.props.onClip).toBe(shares.saveClipText)
    expect(element.props.t).toBeTypeOf('function')
    expect((element.props.t as (key: string) => string)(KEY.clipSave)).toBe(`装配面:${KEY.clipSave}`)
  })

  it('宿主喂了标准 t 时以宿主文案为准，不用装配面兜底', () => {
    const harness = createSlots()
    mountSelectionClipAction({ slots: harness.slots }, createShares())
    harness.mountSlot()

    const component = harness.recordings[0]?.component
    if (component === undefined) throw new Error('缺少引用胶囊动作条目')
    const hostT = vi.fn((key: string) => `宿主:${key}`)
    const element = component({ ...createSeat(), t: hostT }) as { readonly props: Record<string, unknown> }

    expect(element.props.t).toBe(hostT)
  })
})

describe('网页引用胶囊动作注册 · fail-open 与释放', () => {
  it('槽未挂载时不注册、不抛错，disposer 可安全调用', () => {
    const harness = createSlots()
    const dispose = mountSelectionClipAction({ slots: harness.slots }, createShares())

    expect(() => {
      dispose()
    }).not.toThrow()
    expect(harness.recordings).toHaveLength(0)
    expect(harness.slotOff).toHaveBeenCalledTimes(1)
  })

  it('disposer 幂等：重复调用只释放槽与条目各一次', () => {
    const harness = createSlots()
    const dispose = mountSelectionClipAction({ slots: harness.slots }, createShares())
    harness.mountSlot()

    dispose()
    dispose()

    expect(harness.slotOff).toHaveBeenCalledTimes(1)
    expect(harness.entryOff).toHaveBeenCalledTimes(1)
    expect(harness.recordings).toHaveLength(1)
  })

  it('不读运行时判定与宿主 DOM，环境分工交给组合根', () => {
    expect(SOURCE).not.toContain('isDesktopRuntime')
    expect(SOURCE).not.toContain('querySelector')
    expect(SOURCE).not.toContain('addEventListener')
    expect(SOURCE).not.toContain('document')
  })
})
