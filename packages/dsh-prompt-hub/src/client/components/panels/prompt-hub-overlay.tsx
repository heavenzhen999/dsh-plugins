/**
 * dsh-prompt-hub — 输入区浮层槽条目：渲染测量探针，并把会话绑定与宿主标准输入面接到面板。
 *
 * @module dsh-prompt-hub/client/components/panels/prompt-hub-overlay
 */
import { useRef, useState } from 'react'
import type { JSX } from 'react'
import { createPanelAnchor, type PanelAnchorApi } from '../../behaviors/panel-anchor.ts'
import type { PanelStateApi } from '../../behaviors/panel-state.ts'
import type { EntryDeleteResult, EntrySaveResult, PromptFormDraft } from './entry-form.tsx'
import type { PanelTriggerRef } from '../../index.ts'
import { PromptHubPanel, type PromptDraftActions, type PromptInsertionSpan } from './prompt-hub-panel.tsx'
import type { PromptEntry } from '../../../shared/prompt-entry.ts'
import css from './prompt-hub-overlay.module.css'

/** 装配面按会话注入的绑定：会话状态、触发引用、保存/删除动词与回焦。 */
export interface PromptHubOverlayInjected {
  /** 与入口按钮共用同一实例的会话状态。 */
  readonly state: PanelStateApi
  /** 会话的触发节点引用：面板据此排除「再次点击按钮」。 */
  readonly trigger: PanelTriggerRef
  /** 保存表单：`entry === null` 是新增，否则更新该条。 */
  readonly saveEntry: (draft: PromptFormDraft, entry: PromptEntry | null) => Promise<EntrySaveResult>
  /** 删除一条（已过二次确认）；失败回可读错误键。 */
  readonly deleteEntry: (entry: PromptEntry) => Promise<EntryDeleteResult> | EntryDeleteResult
  /** 关闭浮层后把键盘还给输入框；由装配面按会话解析。 */
  readonly onReturnFocus: () => void
}

/** 浮层槽条目的 props：注入面 + 宿主会话标准 props 里本包消费的那部分。 */
export interface PromptHubOverlayProps extends PromptHubOverlayInjected {
  /** 平台合成的 locale `t`：优先于既有键兜底，语言切换时随平台重渲染。 */
  readonly t?: (key: string) => string
  /** 宿主输入机的快照选择器（`SnapshotSelectorHook<InputState>` 的最小面）；缺省时草稿按空串兜底。 */
  readonly useInput?: (selector: (state: { readonly draft: string }) => string) => string
  /** 宿主的公开输入动作面；缺省动词按「插入被拒、整段写入空操作」补齐后交给面板。 */
  readonly inputActions?: Partial<PromptDraftActions>
}

/** 草稿选择器：模块级常量，宿主 hook 每次拿到同一引用。 */
const DRAFT_SELECTOR = (input: { readonly draft: string }): string => input.draft

/** 没有宿主草稿面时的兜底：面板读到的草稿恒为空串，插入不会平白加前导换行。 */
const noDraft = (): string => ''

/** 插入路径的缺省快照：没有真快照可用时占位，`insertText` 同时拒绝，面板走整段写入。 */
const REFUSED_INSERTION: PromptInsertionSpan = { start: 0, end: 0, draftRev: 0 }

const identityTranslate = (key: string): string => key

/** 把宿主给的动作面补成面板要的完整形态：缺的动词按「做不到」补齐，而不是把面板逼成可选链。 */
function composeDraftActions(partial: Partial<PromptDraftActions> | undefined): PromptDraftActions {
  return {
    captureInsertion: partial?.captureInsertion ?? ((): PromptInsertionSpan => REFUSED_INSERTION),
    insertText: partial?.insertText ?? (() => false),
    setDraft: partial?.setDraft ?? ((): void => {}),
  }
}

/** 渲染浮层槽条目：探针独立于面板（面板自行 portal 到 body）。 */
export function PromptHubOverlay(props: PromptHubOverlayProps): JSX.Element {
  const { state, trigger, saveEntry, deleteEntry, onReturnFocus, t = identityTranslate, useInput, inputActions } = props
  const probeRef = useRef<HTMLDivElement | null>(null)
  // 锚点只读探针节点：宽度来自槽容器，矩形里没有任何宿主私有标记或 CSS 变量。
  const [anchor] = useState<PanelAnchorApi>(() => createPanelAnchor(probeRef))
  // 宿主的 hook 必须每帧无条件调用：缺货时用同一个兜底函数顶替，草稿因此恒为空串。
  const readInput = useInput ?? noDraft
  const draft = readInput(DRAFT_SELECTOR)

  return (
    <>
      <div ref={probeRef} className={css.probe} data-testid="prompt-hub-overlay-probe" />
      <PromptHubPanel
        anchor={anchor}
        state={state}
        trigger={trigger}
        inputActions={composeDraftActions(inputActions)}
        readDraft={() => draft}
        t={t}
        onReturnFocus={onReturnFocus}
        saveEntry={saveEntry}
        deleteEntry={deleteEntry}
      />
    </>
  )
}
