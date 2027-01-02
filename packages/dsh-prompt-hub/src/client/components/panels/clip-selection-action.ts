/**
 * dsh-prompt-hub — 网页端剪藏入口：向宿主引用选区胶囊的次级动作列表槽注册「存为提示词」。
 *
 * 槽名取共享常量；动作只消费宿主 owner props（选中文本、清选区、关胶囊），
 * 传宿主未呈现胶囊或未挂载该槽时静默缺席。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-selection-action
 */
import { createElement } from 'react'
import { CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS, type PromptHubKey } from '../../i18n/index.ts'
import { PromptHubClipAction } from './prompt-hub-clip-action.tsx'
import type {
  PromptHubSelectionActionComponent,
  PromptHubSelectionActionSlotMeta,
  PromptHubSlotRegistry,
} from './register.ts'

/** 装配面交给网页注册模块的共享能力：剪藏保存与文案兜底。 */
export interface SelectionClipActionShares {
  readonly t: (key: PromptHubKey) => string
  readonly saveClipText: (text: string) => Promise<boolean>
}

/** 在网页端把「存为提示词」注册进引用选区胶囊的次级动作槽；槽未挂载时静默，disposer 幂等。 */
export function mountSelectionClipAction(
  context: { slots: PromptHubSlotRegistry },
  shares: SelectionClipActionShares,
): () => void {
  const fallbackT = (key: string): string => shares.t(key as PromptHubKey)
  const component: PromptHubSelectionActionComponent = (seat) =>
    createElement(PromptHubClipAction, {
      trigger: 'selection',
      surface: 'selection',
      readText: seat.readText,
      dismiss: seat.dismiss,
      clearSelection: seat.clearSelection,
      onClip: shares.saveClipText,
      t: seat.t ?? fallbackT,
    })
  const meta: PromptHubSelectionActionSlotMeta = {
    name: CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT,
    id: 'prompt-hub-clip',
    order: 200,
    locale: NS,
  }
  const offSlot = context.slots.inject(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT, () =>
    context.slots.register(meta, component),
  )

  let disposed = false
  return (): void => {
    if (disposed) return
    disposed = true
    offSlot()
  }
}
