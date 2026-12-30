/**
 * clip-interaction.spec.ts — 桌面端文本交互注册：固定 id 与 keyed 槽 key 一致、
 * 仅右键且非空选区打开、三类缺服务 fail-open 不注册槽、disposer 逆序且幂等。
 */
import { describe, expect, it, vi } from 'vitest'
import { CONVERSATION_CHAT_TEXT_INTERACTION_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../../../src/client/i18n/index.ts'
import {
  CLIP_INTERACTION_ID,
  mountDesktopClipInteraction,
  type DesktopClipInteractionShares,
  type HostTextInteractionDefinition,
  type HostTextInteractionRequest,
  type HostUiConversation,
} from '../../../../src/client/components/panels/clip-interaction.ts'
import { PromptHubClipAction } from '../../../../src/client/components/panels/prompt-hub-clip-action.tsx'
import type { PromptHubSlotRegistry } from '../../../../src/client/components/panels/register.ts'

interface RecordedRegistration {
  readonly meta: Record<string, unknown>
  readonly component: (seat: Record<string, unknown>) => unknown
}

interface FakeSlots {
  readonly slots: PromptHubSlotRegistry
  readonly injected: string[]
  readonly registrations: RecordedRegistration[]
  readonly disposeSlot: ReturnType<typeof vi.fn>
}

function createFakeSlots(calls: string[]): FakeSlots {
  const injected: string[] = []
  const registrations: RecordedRegistration[] = []
  const disposeSlot = vi.fn((): void => {
    calls.push('slot:dispose')
  })
  const slots = {
    inject(name: string, body: () => () => void): () => void {
      calls.push(`slot:inject:${name}`)
      injected.push(name)
      return body()
    },
    register(meta: unknown, component: unknown): () => void {
      calls.push('slot:register')
      registrations.push({
        meta: meta as Record<string, unknown>,
        component: component as (seat: Record<string, unknown>) => unknown,
      })
      return disposeSlot
    },
  }
  return {
    slots: slots as unknown as PromptHubSlotRegistry,
    injected,
    registrations,
    disposeSlot,
  }
}

interface FakeConversation {
  readonly uiConversation: HostUiConversation
  readonly definitions: HostTextInteractionDefinition[]
  readonly disposeInteraction: ReturnType<typeof vi.fn>
}

function createFakeConversation(calls: string[]): FakeConversation {
  const definitions: HostTextInteractionDefinition[] = []
  const disposeInteraction = vi.fn((): void => {
    calls.push('interaction:dispose')
  })
  const uiConversation: HostUiConversation = {
    interactions: {
      register(definition: HostTextInteractionDefinition): () => void {
        calls.push(`interaction:register:${definition.id}`)
        definitions.push(definition)
        return disposeInteraction
      },
    },
  }
  return { uiConversation, definitions, disposeInteraction }
}

function createShares(
  t: (key: string) => string = (key) => `t:${key}`,
  saveClipText: (text: string) => Promise<boolean> = async () => true,
): DesktopClipInteractionShares {
  return { t, saveClipText }
}

interface ProbeRequest {
  readonly request: HostTextInteractionRequest
  readonly preventDefault: ReturnType<typeof vi.fn>
  readonly open: ReturnType<typeof vi.fn>
  readonly calls: string[]
}

function createRequest(overrides: Partial<HostTextInteractionRequest> = {}): ProbeRequest {
  const calls: string[] = []
  const preventDefault = vi.fn((): void => {
    calls.push('preventDefault')
  })
  const open = vi.fn((): void => {
    calls.push('open')
  })
  const request: HostTextInteractionRequest = {
    trigger: 'contextmenu',
    readText: () => '选中的文字',
    preventDefault,
    open,
    ...overrides,
  }
  return { request, preventDefault, open, calls }
}

describe('桌面端文本交互注册 · 固定 id 与 keyed 槽', () => {
  it('先注册固定 id 消费者，再用共享槽常量与同一 key 注册 surface', () => {
    const calls: string[] = []
    const { slots, injected, registrations } = createFakeSlots(calls)
    const { uiConversation, definitions } = createFakeConversation(calls)

    mountDesktopClipInteraction({ slots, uiConversation }, createShares())

    expect(CLIP_INTERACTION_ID).toBe('prompt-hub-clip')
    expect(definitions).toHaveLength(1)
    expect(definitions[0]?.id).toBe(CLIP_INTERACTION_ID)
    expect(injected).toEqual([CONVERSATION_CHAT_TEXT_INTERACTION_SLOT])
    expect(registrations).toHaveLength(1)
    const meta = registrations[0]?.meta
    expect(meta?.name).toBe(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)
    expect(meta?.key).toBe(definitions[0]?.id)
    expect(meta?.key).toBe(CLIP_INTERACTION_ID)
    expect(meta?.locale).toBe(NS)
    expect(calls).toEqual([
      'interaction:register:prompt-hub-clip',
      `slot:inject:${CONVERSATION_CHAT_TEXT_INTERACTION_SLOT}`,
      'slot:register',
    ])
  })

  it('槽组件透传宿主 surface 能力，并注入剪藏回调与文案兜底', () => {
    const calls: string[] = []
    const { slots, registrations } = createFakeSlots(calls)
    const { uiConversation } = createFakeConversation(calls)
    const saveClipText = vi.fn(async () => true)
    const shares = createShares((key) => `fallback:${key}`, saveClipText)
    const readText = vi.fn(() => '选中的文字')
    const dismiss = vi.fn()
    const clearSelection = vi.fn()
    const surface = { trigger: 'contextmenu' as const, readText, dismiss, clearSelection }

    mountDesktopClipInteraction({ slots, uiConversation }, shares)

    const component = registrations[0]?.component
    expect(component).toBeDefined()
    const element = component?.(surface) as { readonly type: unknown; readonly props: Record<string, unknown> }
    expect(element.type).toBe(PromptHubClipAction)
    expect(element.props.trigger).toBe('contextmenu')
    expect(element.props.readText).toBe(readText)
    expect(element.props.dismiss).toBe(dismiss)
    expect(element.props.clearSelection).toBe(clearSelection)
    expect(element.props.onClip).toBe(saveClipText)
    const fallbackT = element.props.t as (key: string) => string
    expect(fallbackT('clip.save')).toBe('fallback:clip.save')
    expect(saveClipText).not.toHaveBeenCalled()

    const hostT = (key: string): string => `host:${key}`
    const withHostT = component?.({ ...surface, t: hostT }) as { readonly props: Record<string, unknown> }
    expect((withHostT.props.t as (key: string) => string)('clip.save')).toBe('host:clip.save')
  })
})

describe('桌面端文本交互注册 · 触发与选区守卫', () => {
  it('右键且选区非空时先阻止默认再打开入口', () => {
    const calls: string[] = []
    const { slots } = createFakeSlots(calls)
    const { uiConversation, definitions } = createFakeConversation(calls)
    mountDesktopClipInteraction({ slots, uiConversation }, createShares())
    const probe = createRequest({ readText: () => '选中的文字' })

    definitions[0]?.onInteraction(probe.request)

    expect(probe.calls).toEqual(['preventDefault', 'open'])
    expect(probe.preventDefault).toHaveBeenCalledTimes(1)
    expect(probe.open).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['null（无选区或跨来源）', null],
    ['空字符串', ''],
    ['空白文本', '  \n\t  '],
  ])('右键选区为 %s 时直接返回', (_label, text) => {
    const calls: string[] = []
    const { slots } = createFakeSlots(calls)
    const { uiConversation, definitions } = createFakeConversation(calls)
    mountDesktopClipInteraction({ slots, uiConversation }, createShares())
    const readText = vi.fn(() => text)
    const probe = createRequest({ readText })

    definitions[0]?.onInteraction(probe.request)

    expect(readText).toHaveBeenCalledTimes(1)
    expect(probe.preventDefault).not.toHaveBeenCalled()
    expect(probe.open).not.toHaveBeenCalled()
  })

  it('非右键触发（selection）即使有选区也不打开', () => {
    const calls: string[] = []
    const { slots } = createFakeSlots(calls)
    const { uiConversation, definitions } = createFakeConversation(calls)
    mountDesktopClipInteraction({ slots, uiConversation }, createShares())
    const readText = vi.fn(() => '选中的文字')
    const probe = createRequest({ trigger: 'selection', readText })

    definitions[0]?.onInteraction(probe.request)

    expect(readText).not.toHaveBeenCalled()
    expect(probe.preventDefault).not.toHaveBeenCalled()
    expect(probe.open).not.toHaveBeenCalled()
  })
})

describe('桌面端文本交互注册 · fail-open 与 disposer', () => {
  it.each([
    ['uiConversation 缺失', undefined],
    ['interactions 缺失', {}],
    ['interactions.register 非函数', { interactions: { register: 'not-a-function' } }],
  ] as Array<[string, HostUiConversation | undefined]>)(
    '%s 时返回 noop、不抛错且不注册槽',
    (_label, uiConversation) => {
      const calls: string[] = []
      const { slots, injected, registrations } = createFakeSlots(calls)
      const saveClipText = vi.fn(async () => true)
      const register = (): (() => void) =>
        mountDesktopClipInteraction(
          { slots, uiConversation },
          createShares((key) => key, saveClipText),
        )

      let dispose: (() => void) | undefined
      expect(() => {
        dispose = register()
      }).not.toThrow()
      expect(injected).toEqual([])
      expect(registrations).toEqual([])
      expect(calls).toEqual([])
      expect(saveClipText).not.toHaveBeenCalled()
      expect(dispose).toBeTypeOf('function')
      expect(() => {
        dispose?.()
        dispose?.()
      }).not.toThrow()
    },
  )

  it('disposer 先注销 surface 再注销交互定义，且重复调用只生效一次', () => {
    const calls: string[] = []
    const { slots, disposeSlot } = createFakeSlots(calls)
    const { uiConversation, disposeInteraction } = createFakeConversation(calls)
    const dispose = mountDesktopClipInteraction({ slots, uiConversation }, createShares())

    dispose()
    dispose()

    expect(disposeSlot).toHaveBeenCalledTimes(1)
    expect(disposeInteraction).toHaveBeenCalledTimes(1)
    expect(calls).toEqual([
      'interaction:register:prompt-hub-clip',
      `slot:inject:${CONVERSATION_CHAT_TEXT_INTERACTION_SLOT}`,
      'slot:register',
      'slot:dispose',
      'interaction:dispose',
    ])
  })
})
