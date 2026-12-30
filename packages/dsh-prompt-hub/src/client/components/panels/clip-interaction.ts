/**
 * dsh-prompt-hub — 桌面端宿主文本交互注册：固定 id 的右键消费者与匹配 key 的 keyed surface。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-interaction
 */
import { createElement } from 'react'
import { CONVERSATION_CHAT_TEXT_INTERACTION_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS } from '../../i18n/index.ts'
import { PromptHubClipAction } from './prompt-hub-clip-action.tsx'
import type { PromptHubClipActionComponent, PromptHubClipActionSlotMeta, PromptHubSlotRegistry } from './register.ts'

/** 桌面剪藏文本交互的固定 id：同时作为 keyed surface 的 key。 */
export const CLIP_INTERACTION_ID = 'prompt-hub-clip' as const

/** 宿主文本交互请求的窄结构面。 */
export interface HostTextInteractionRequest {
  readonly trigger: 'selection' | 'contextmenu'
  readText(): string | null
  preventDefault(): void
  open(): void
}

/** 宿主文本交互消费者定义的窄结构面。 */
export interface HostTextInteractionDefinition {
  readonly id: string
  onInteraction(request: HostTextInteractionRequest): void
}

/** 宿主对话服务中文本交互注册面的窄结构面。 */
export interface HostUiConversation {
  readonly interactions?: {
    register(definition: HostTextInteractionDefinition): () => void
  }
}

/** 装配面交给桌面注册模块的共享能力：剪藏保存与文案兜底。 */
export interface DesktopClipInteractionShares {
  readonly t: (key: string) => string
  readonly saveClipText: (text: string) => Promise<boolean>
}

/** 在桌面端注册固定 id 的右键消费者与匹配 key 的剪藏 surface；缺服务时返回 noop。 */
export function mountDesktopClipInteraction(
  context: { slots: PromptHubSlotRegistry; uiConversation: HostUiConversation | undefined },
  shares: DesktopClipInteractionShares,
): () => void {
  const interactions = context.uiConversation?.interactions ?? null
  if (interactions === null || typeof interactions.register !== 'function') {
    return (): void => undefined
  }

  const definition: HostTextInteractionDefinition = {
    id: CLIP_INTERACTION_ID,
    onInteraction(request) {
      if (request.trigger !== 'contextmenu') return
      const text = request.readText()
      if (text === null || text.trim() === '') return
      request.preventDefault()
      request.open()
    },
  }
  const offInteraction = interactions.register(definition)

  const fallbackT = (key: string): string => shares.t(key)
  const component: PromptHubClipActionComponent = (seat) =>
    createElement(PromptHubClipAction, {
      trigger: seat.trigger,
      readText: seat.readText,
      dismiss: seat.dismiss,
      clearSelection: seat.clearSelection,
      onClip: shares.saveClipText,
      t: seat.t ?? fallbackT,
    })
  const meta: PromptHubClipActionSlotMeta = {
    name: CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
    key: CLIP_INTERACTION_ID,
    locale: NS,
  }
  const offSlot = context.slots.inject(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT, () =>
    context.slots.register(meta, component),
  )

  let disposed = false
  return (): void => {
    if (disposed) return
    disposed = true
    offSlot()
    offInteraction()
  }
}
