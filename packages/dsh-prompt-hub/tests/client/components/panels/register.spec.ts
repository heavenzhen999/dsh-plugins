/**
 * register.spec.ts — 槽注册助手：两槽条目元数据与顺序、按会话注入同一绑定实例、
 * 回焦公开输入面优先与触发按钮回退、缺输入面不抛错，并钉住「槽注册调用只在 .ts 注册助手里」。
 */
import type { JSX } from 'react'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import {
  CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
  CONVERSATION_INPUT_LEFT_SLOT,
  CONVERSATION_INPUT_OVERLAY_SLOT,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { createPanelState } from '../../../../src/client/behaviors/panel-state.ts'
import { NS } from '../../../../src/client/i18n/index.ts'
import type { PanelSession, PanelTriggerRef } from '../../../../src/client/index.ts'
import {
  PROMPT_HUB_BUTTON_ID,
  PROMPT_HUB_BUTTON_ORDER,
  PromptHubLauncher,
} from '../../../../src/client/components/panels/prompt-hub-launcher.tsx'
import {
  PromptHubOverlay,
  type PromptHubOverlayInjected,
  type PromptHubOverlayProps,
} from '../../../../src/client/components/panels/prompt-hub-overlay.tsx'
import {
  PROMPT_HUB_OVERLAY_ID,
  PROMPT_HUB_OVERLAY_ORDER,
  registerPromptHubButton,
  registerPromptHubOverlay,
  resolveReturnFocus,
  type PromptHubButtonComponent,
  type PromptHubButtonInjected,
  type PromptHubButtonSlotMeta,
  type PromptHubClipActionComponent,
  type PromptHubClipActionSlotMeta,
  type PromptHubSelectionActionComponent,
  type PromptHubSelectionActionSlotMeta,
  type PromptHubOverlayComponent,
  type PromptHubOverlaySlotMeta,
  type PromptHubRegistrationShares,
  type PromptHubSlotContext,
  type PromptHubSlotRegistry,
} from '../../../../src/client/components/panels/register.ts'
import type { PromptEntry } from '../../../../src/shared/prompt-entry.ts'

const SOURCE = readFileSync(new URL('../../../../src/client/components/panels/register.ts', import.meta.url), 'utf8')
const CLIENT_SRC = fileURLToPath(new URL('../../../../src/client', import.meta.url))

/** 上游两个按钮占 10 / 11：本包条目排在其后，不再与之重叠。 */
const UPSTREAM_ORDERS = [10, 11]

const ENTRY: PromptEntry = {
  id: 'entry-1',
  title: '排错',
  body: '先看日志',
  tags: [],
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

type Recording = {
  readonly meta: PromptHubButtonSlotMeta | PromptHubOverlaySlotMeta
  readonly component: (seat: Record<string, unknown>) => unknown
}

/** 槽服务的替身：`inject` 立即执行回调（真宿主在槽就绪后执行），`register` 记下元数据与组件。 */
function createSlots(): {
  readonly injected: string[]
  readonly recordings: Recording[]
  readonly slots: PromptHubSlotContext['slots']
} {
  const injected: string[] = []
  const recordings: Recording[] = []
  const slots = {
    inject(name: string, body: () => () => void): () => void {
      injected.push(name)
      return body()
    },
    register(
      meta: PromptHubButtonSlotMeta | PromptHubOverlaySlotMeta,
      component: (seat: Record<string, unknown>) => unknown,
    ): () => void {
      recordings.push({ meta, component })
      return () => undefined
    },
  }
  return { injected, recordings, slots: slots as unknown as PromptHubSlotContext['slots'] }
}

/** 一次会话的绑定：状态、触发引用与保存/删除都取真实形状，函数引用供一致性断言。 */
function createBinding(sessionId: string): PanelSession {
  return {
    sessionId,
    state: createPanelState(),
    trigger: { current: null },
    saveEntry: async () => ({ ok: true, entry: ENTRY }),
    deleteEntry: async () => ({ ok: true }),
  }
}

/** 装配面共享面：按 sessionId 惰性给绑定，并记下注册助手实际问过哪个会话。 */
function createShares(bindings: ReadonlyMap<string, PanelSession>): {
  readonly shares: PromptHubRegistrationShares
  readonly asked: string[]
} {
  const asked: string[] = []
  const shares: PromptHubRegistrationShares = {
    t: (key) => key,
    sessionOf: (sessionId) => {
      asked.push(sessionId)
      const binding = bindings.get(sessionId)
      if (binding === undefined) throw new Error(`未登记的会话：${sessionId}`)
      return binding
    },
  }
  return { shares, asked }
}

/** 两个条目都注册到同一对替身槽上；返回可断言的注册记录。 */
function registerBoth(bindings: ReadonlyMap<string, PanelSession>): {
  readonly injected: string[]
  readonly recordings: Recording[]
  readonly asked: string[]
  readonly ctx: PromptHubSlotContext
} {
  const { injected, recordings, slots } = createSlots()
  const { shares, asked } = createShares(bindings)
  const ctx: PromptHubSlotContext = { slots }
  registerPromptHubButton(ctx, shares)
  registerPromptHubOverlay(ctx, shares)
  return { injected, recordings, asked, ctx }
}

function metaOf(recordings: Recording[], index: number): PromptHubButtonSlotMeta | PromptHubOverlaySlotMeta {
  const recording = recordings[index]
  if (recording === undefined) throw new Error(`缺少第 ${index} 个槽条目`)
  return recording.meta
}

describe('槽注册助手 · 条目元数据与顺序', () => {
  it('按钮沿用输入框左侧槽与既有 id / order', () => {
    const { injected, recordings, slots } = createSlots()
    const { shares } = createShares(new Map([['s1', createBinding('s1')]]))
    registerPromptHubButton({ slots }, shares)
    expect(injected).toEqual([CONVERSATION_INPUT_LEFT_SLOT])
    expect(recordings).toHaveLength(1)
    const meta = metaOf(recordings, 0)
    expect(meta.name).toBe(CONVERSATION_INPUT_LEFT_SLOT)
    expect(meta.id).toBe(PROMPT_HUB_BUTTON_ID)
    expect(meta.id).toBe('prompt-hub')
    expect(meta.order).toBe(PROMPT_HUB_BUTTON_ORDER)
    expect(meta.order).toBe(12)
    expect(meta.locale).toBe(NS)
  })

  it('浮层用新共享槽名常量与独立 id / order 注册到输入区浮层槽', () => {
    const { injected, recordings, slots } = createSlots()
    const { shares } = createShares(new Map([['s1', createBinding('s1')]]))
    registerPromptHubOverlay({ slots }, shares)
    expect(injected).toEqual([CONVERSATION_INPUT_OVERLAY_SLOT])
    const meta = metaOf(recordings, 0)
    expect(meta.name).toBe(CONVERSATION_INPUT_OVERLAY_SLOT)
    expect(meta.id).toBe(PROMPT_HUB_OVERLAY_ID)
    expect(meta.id).toBe('prompt-hub-overlay')
    expect(meta.id).not.toBe(PROMPT_HUB_BUTTON_ID)
    expect(meta.order).toBe(PROMPT_HUB_OVERLAY_ORDER)
    expect(meta.order).toBe(12)
    expect(meta.locale).toBe(NS)
  })

  it('keyed 文本交互槽接受共享槽名、key 与 locale 元数据', () => {
    const recorded: PromptHubClipActionSlotMeta[] = []
    const slots: PromptHubSlotRegistry = {
      inject: (_name, body) => body(),
      register: (
        meta:
          | PromptHubButtonSlotMeta
          | PromptHubOverlaySlotMeta
          | PromptHubClipActionSlotMeta
          | PromptHubSelectionActionSlotMeta,
        component:
          | PromptHubButtonComponent
          | PromptHubOverlayComponent
          | PromptHubClipActionComponent
          | PromptHubSelectionActionComponent,
      ): (() => void) => {
        void component
        if ('key' in meta) recorded.push(meta)
        return () => undefined
      },
    }
    const meta: PromptHubClipActionSlotMeta = {
      name: CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
      key: 'prompt-hub-clip',
      locale: NS,
    }
    slots.register(meta, () => null as unknown as JSX.Element)
    expect(recorded).toEqual([meta])
  })

  it('两个条目的 order 都不与上游按钮（10 / 11）重叠', () => {
    for (const order of [PROMPT_HUB_BUTTON_ORDER, PROMPT_HUB_OVERLAY_ORDER]) {
      expect(UPSTREAM_ORDERS).not.toContain(order)
      expect(order).toBeGreaterThan(Math.max(...UPSTREAM_ORDERS))
    }
  })
})

describe('槽注册助手 · 按会话注入同一绑定', () => {
  it('两个条目都从 sessionOf 取同一会话的状态与触发引用，浮层另取保存/删除/回焦', () => {
    const binding = createBinding('s1')
    const { recordings, asked } = registerBoth(new Map([['s1', binding]]))

    const buttonInjected = metaOf(recordings, 0).inject('s1') as PromptHubButtonInjected
    const overlayInjected = metaOf(recordings, 1).inject('s1') as PromptHubOverlayInjected

    expect(asked).toEqual(['s1', 's1'])
    expect(buttonInjected.state).toBe(binding.state)
    expect(buttonInjected.trigger).toBe(binding.trigger)
    expect(overlayInjected.state).toBe(binding.state)
    expect(overlayInjected.trigger).toBe(binding.trigger)
    expect(overlayInjected.saveEntry).toBe(binding.saveEntry)
    expect(overlayInjected.deleteEntry).toBe(binding.deleteEntry)
    expect(typeof overlayInjected.onReturnFocus).toBe('function')
  })

  it('每次会话解析都重新取绑定：同会话多次注入仍是同一实例，跨会话互不串', () => {
    const first = createBinding('s1')
    const second = createBinding('s2')
    const { recordings } = registerBoth(
      new Map([
        ['s1', first],
        ['s2', second],
      ]),
    )
    const overlay = metaOf(recordings, 1)
    const a = overlay.inject('s1') as PromptHubOverlayInjected
    const b = overlay.inject('s1') as PromptHubOverlayInjected
    const other = overlay.inject('s2') as PromptHubOverlayInjected
    expect(a.state).toBe(b.state)
    expect(a.trigger).toBe(b.trigger)
    expect(other.state).toBe(second.state)
    expect(other.state).not.toBe(a.state)
    expect(other.trigger).not.toBe(a.trigger)
  })
})

describe('槽注册助手 · 回焦', () => {
  it('优先调用宿主公开输入面的 focus，并绑定在该面上调用', () => {
    const received: unknown[] = []
    const focus = vi.fn(function (this: unknown): void {
      received.push(this)
    })
    const host = { focus }
    const actx = { sessionId: 's1' }
    const triggerFocus = vi.fn()
    const trigger: PanelTriggerRef = { current: { focus: triggerFocus } as unknown as HTMLElement }
    const { slots } = createSlots()
    const ctx: PromptHubSlotContext = {
      slots,
      sessions: { scope: (id) => (id === 's1' ? actx : undefined) },
      conversation: { input: { for: (scope) => (scope === actx ? host : undefined) } },
    }

    resolveReturnFocus(ctx, 's1', trigger)()

    expect(focus).toHaveBeenCalledTimes(1)
    expect(received).toEqual([host])
    expect(triggerFocus).not.toHaveBeenCalled()
  })

  it('宿主输入面缺失或不含 focus 时回退聚焦当前会话触发按钮', () => {
    const { slots } = createSlots()
    const triggerFocus = vi.fn()
    const trigger: PanelTriggerRef = { current: { focus: triggerFocus } as unknown as HTMLElement }
    const actx = { sessionId: 's1' }

    const withoutInput: PromptHubSlotContext = { slots, sessions: { scope: () => actx } }
    resolveReturnFocus(withoutInput, 's1', trigger)()

    const withoutFocus: PromptHubSlotContext = { slots, conversation: { input: { for: () => ({}) } } }
    resolveReturnFocus(withoutFocus, 's1', trigger)()

    expect(triggerFocus).toHaveBeenCalledTimes(2)
  })

  it('缺输入面、缺会话与触发按钮时安全空操作，不抛错', () => {
    const { slots } = createSlots()
    const trigger: PanelTriggerRef = { current: null }
    expect(() => {
      resolveReturnFocus({ slots }, 's1', trigger)()
    }).not.toThrow()
  })
})

describe('槽注册助手 · 槽条目组件的属性适配', () => {
  it('按钮条目把注入的状态与触发引用接到 PromptHubLauncher', () => {
    const binding = createBinding('s1')
    const { recordings } = registerBoth(new Map([['s1', binding]]))
    const recording = recordings[0]
    if (recording === undefined) throw new Error('缺少按钮槽条目')
    const injected = metaOf(recordings, 0).inject('s1') as PromptHubButtonInjected

    const element = recording.component({ ...injected, t: (key: string) => `平台:${key}` }) as {
      readonly type: unknown
      readonly props: Record<string, unknown>
    }

    expect(element.type).toBe(PromptHubLauncher)
    expect(element.props.state).toBe(binding.state)
    expect(element.props.trigger).toBe(binding.trigger)
    expect(element.props.t).toBeTypeOf('function')
  })

  it('浮层条目把注入面与宿主标准 props 接到 PromptHubOverlay', () => {
    const binding = createBinding('s1')
    const { recordings } = registerBoth(new Map([['s1', binding]]))
    const recording = recordings[1]
    if (recording === undefined) throw new Error('缺少浮层槽条目')
    const injected = metaOf(recordings, 1).inject('s1') as PromptHubOverlayInjected
    const useInput: NonNullable<PromptHubOverlayProps['useInput']> = (selector) => selector({ draft: '草稿' })
    const inputActions = { setDraft: vi.fn() }

    const element = recording.component({ ...injected, useInput, inputActions }) as {
      readonly type: unknown
      readonly props: Record<string, unknown>
    }

    expect(element.type).toBe(PromptHubOverlay)
    expect(element.props.state).toBe(binding.state)
    expect(element.props.trigger).toBe(binding.trigger)
    expect(element.props.saveEntry).toBe(binding.saveEntry)
    expect(element.props.deleteEntry).toBe(binding.deleteEntry)
    expect(element.props.onReturnFocus).toBe(injected.onReturnFocus)
    expect(element.props.useInput).toBe(useInput)
    expect(element.props.inputActions).toBe(inputActions)
  })
})

describe('槽注册助手 · 源码约束', () => {
  it('槽名不写字面量、不查询输入框 DOM', () => {
    expect(SOURCE).not.toContain("'conversation.input.left'")
    expect(SOURCE).not.toContain("'conversation.input.overlay'")
    expect(SOURCE).not.toContain("'conversation.chat.text-interaction'")
    expect(SOURCE).not.toContain('querySelector')
    expect(SOURCE).not.toContain('data-composer-card')
  })

  it('slots 只在助手函数体内访问：顶层语句（列 0）不出现 ctx.slots', () => {
    const slotLines = stripComments(SOURCE)
      .split('\n')
      .filter((line) => line.includes('ctx.slots'))
    expect(slotLines.length).toBeGreaterThan(0)
    for (const line of slotLines) expect(line.startsWith('  ')).toBe(true)
  })

  it('.tsx 里不出现槽注册调用项', () => {
    const files = collectTsx(CLIENT_SRC)
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/slots\.(inject|register)\s*\(/)
    }
  })
})

/** 递归收集客户端源码里的 `.tsx`。 */
function collectTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return collectTsx(path)
    return entry.name.endsWith('.tsx') ? [path] : []
  })
}

/** 去掉块注释与行注释：注释里的 `ctx.slots` 是说明文字，不算访问。 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}
