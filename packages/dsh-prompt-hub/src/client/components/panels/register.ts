/**
 * dsh-prompt-hub — 槽条目的注册助手与元数据窄类型：只拼注册元数据、按会话注入绑定，不做顶层副作用。
 *
 * @module dsh-prompt-hub/client/components/panels/register
 */
import { createElement } from 'react'
import type { JSX } from 'react'
import {
  CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT,
  CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
  CONVERSATION_INPUT_LEFT_SLOT,
  CONVERSATION_INPUT_OVERLAY_SLOT,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { PanelSession, PanelTriggerRef } from '../../index.ts'
import type { PanelStateApi } from '../../behaviors/panel-state.ts'
import { NS, type PromptHubKey } from '../../i18n/index.ts'
import type { PromptHubClipSurfaceHostProps } from './prompt-hub-clip-action.tsx'
import { PROMPT_HUB_BUTTON_ID, PROMPT_HUB_BUTTON_ORDER, PromptHubLauncher } from './prompt-hub-launcher.tsx'
import { PromptHubOverlay, type PromptHubOverlayInjected, type PromptHubOverlayProps } from './prompt-hub-overlay.tsx'

/** 浮层槽条目的 id：与按钮各占一个槽，id 相互独立、同槽内不重名。 */
export const PROMPT_HUB_OVERLAY_ID = 'prompt-hub-overlay' as const

/** 浮层槽条目的 order：输入区浮层槽的唯一占用者，取与按钮相同的 12。 */
export const PROMPT_HUB_OVERLAY_ORDER = 12 as const

/** 会话输入面解析器（`ctx.conversation.input` 的最小可用子集）。 */
export interface PromptHubInputFacade {
  /** 按会话作用域解析该会话的输入面；宿主没有该会话时返回 `undefined`。 */
  for?(actx: unknown): unknown
}

/** 会话作用域解析器（`ctx.sessions` 的最小可用子集）。 */
export interface PromptHubSessionScope {
  /** 取一个会话的作用域上下文；会话未知时返回 `undefined`。 */
  scope?(id: string): unknown
}

/** 宿主输入面上的可选回焦动词：契约未声明它是必备项，因此只探测、不当已有方法调。 */
interface FocusProbe {
  readonly focus?: unknown
}

/** 装配面交给注册助手的共享面：按 sessionId 惰性给会话绑定。 */
export interface PromptHubRegistrationShares {
  /** 装配面的文案查找（收窄到本包键）；平台喂了标准 `t` 时以后者为准。 */
  readonly t: (key: PromptHubKey) => string
  sessionOf(sessionId: string): PanelSession
}

/** 平台合成给按钮条目的标准 props 里本包消费的那部分。 */
export interface PromptHubButtonSeat {
  /** 平台合成的 locale `t`：优先于装配面兜底，语言切换时随平台重渲染。 */
  readonly t?: (key: PromptHubKey) => string
}

/** 平台合成给浮层条目的标准 props 里本包消费的那部分。 */
export interface PromptHubOverlaySeat {
  /** 平台合成的 locale `t`（宽签名的文案面）：优先于装配面兜底。 */
  readonly t?: (key: string) => string
  /** 宿主输入机的快照选择器（`SnapshotSelectorHook<InputState>` 的最小面）：浮层据此读实时草稿。 */
  readonly useInput?: PromptHubOverlayProps['useInput']
  /** 宿主的公开输入动作面：浮层里的插入与覆盖走它。 */
  readonly inputActions?: PromptHubOverlayProps['inputActions']
}

/** 平台合成给引用选区胶囊动作条目的标准 props 里本包消费的那部分（宿主 owner props + 可选宿主文案）。 */
export interface PromptHubSelectionActionSeat {
  /** 宿主给出的当前有效选中文本；选区已失效时返回 `null`。 */
  readonly readText: () => string | null
  /** 宿主能力：清除当前选区。 */
  readonly clearSelection: () => void
  /** 宿主能力：关闭引用选区胶囊。 */
  readonly dismiss: () => void
  /** 平台合成的 locale `t`（宽签名的文案面）：优先于装配面兜底。 */
  readonly t?: (key: string) => string
}

/** 按钮槽条目的注入面：会话状态与触发引用。 */
export interface PromptHubButtonInjected {
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
}

/** 按钮槽条目的注册元数据：槽名取自共享常量，id / order 与既有按钮一致。 */
export interface PromptHubButtonSlotMeta {
  readonly name: typeof CONVERSATION_INPUT_LEFT_SLOT
  readonly id: typeof PROMPT_HUB_BUTTON_ID
  readonly order: typeof PROMPT_HUB_BUTTON_ORDER
  readonly locale: typeof NS
  readonly inject: (sessionId: string) => PromptHubButtonInjected
}

/** 浮层槽条目的注册元数据：槽名取共享常量，id / order 独立于按钮。 */
export interface PromptHubOverlaySlotMeta {
  readonly name: typeof CONVERSATION_INPUT_OVERLAY_SLOT
  readonly id: typeof PROMPT_HUB_OVERLAY_ID
  readonly order: typeof PROMPT_HUB_OVERLAY_ORDER
  readonly locale: typeof NS
  readonly inject: (sessionId: string) => PromptHubOverlayInjected
}

/** 桌面文本交互 keyed 槽条目的注册元数据：槽名取共享常量，key 与文本交互定义 id 相同。 */
export interface PromptHubClipActionSlotMeta {
  readonly name: typeof CONVERSATION_CHAT_TEXT_INTERACTION_SLOT
  readonly key: string
  readonly locale: typeof NS
}

/** 引用选区胶囊列表槽条目的注册元数据：槽名取共享常量，id 与桌面入口共用、order 排在其它次级动作之后。 */
export interface PromptHubSelectionActionSlotMeta {
  readonly name: typeof CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT
  readonly id: 'prompt-hub-clip'
  readonly order: 200
  readonly locale: typeof NS
}

/** 平台把一个槽条目渲染成一次组件调用的形态。 */
export type PromptHubButtonComponent = (seat: PromptHubButtonInjected & PromptHubButtonSeat) => JSX.Element

/** 同上的浮层条目：注入面之外还接收宿主标准 props。 */
export type PromptHubOverlayComponent = (seat: PromptHubOverlayInjected & PromptHubOverlaySeat) => JSX.Element

/** 桌面文本交互 surface 条目：只吃宿主 surface props（含可选宿主 `t`）。 */
export type PromptHubClipActionComponent = (seat: PromptHubClipSurfaceHostProps) => JSX.Element

/** 引用选区胶囊动作条目：只吃宿主 owner props（含可选宿主 `t`）。 */
export type PromptHubSelectionActionComponent = (seat: PromptHubSelectionActionSeat) => JSX.Element

/** 槽注册面（`ctx.slots` 的最小可用子集）：各种元数据各按自己的组件签名注册。 */
export interface PromptHubSlotRegistry {
  inject(name: string, body: () => () => void): () => void
  register(meta: PromptHubButtonSlotMeta, component: PromptHubButtonComponent): () => void
  register(meta: PromptHubOverlaySlotMeta, component: PromptHubOverlayComponent): () => void
  register(meta: PromptHubClipActionSlotMeta, component: PromptHubClipActionComponent): () => void
  register(meta: PromptHubSelectionActionSlotMeta, component: PromptHubSelectionActionComponent): () => void
}

/** 本模块消费的宿主 ctx 面（服务可缺：缺面时降级而不是阻断页面）。 */
export interface PromptHubSlotContext {
  readonly slots: PromptHubSlotRegistry
  /** 会话服务（回焦作用域的来源）。 */
  readonly sessions?: PromptHubSessionScope
  /** 对话服务（输入面）。 */
  readonly conversation?: { readonly input?: PromptHubInputFacade }
}

/** 构造「关闭浮层后回焦」动词：先走宿主公开输入面的 `focus`，缺失时聚焦该会话的触发按钮。 */
export function resolveReturnFocus(ctx: PromptHubSlotContext, sessionId: string, trigger: PanelTriggerRef): () => void {
  return (): void => {
    const actx = ctx.sessions?.scope?.(sessionId)
    const host = actx === undefined || actx === null ? undefined : ctx.conversation?.input?.for?.(actx)
    const focus = (host as FocusProbe | null | undefined)?.focus
    if (typeof focus === 'function') {
      // 绑定到宿主对象上调用：宿主实现可能是方法（读 `this`）而不是裸函数。
      ;(focus as () => void).call(host)
      return
    }
    trigger.current?.focus()
  }
}

/** 把按钮注册进 `conversation.input.left`；注入面按会话生成，组件不需要在渲染层解析 ctx。 */
export function registerPromptHubButton(ctx: PromptHubSlotContext, shares: PromptHubRegistrationShares): () => void {
  const meta: PromptHubButtonSlotMeta = {
    name: CONVERSATION_INPUT_LEFT_SLOT,
    id: PROMPT_HUB_BUTTON_ID,
    order: PROMPT_HUB_BUTTON_ORDER,
    locale: NS,
    inject: (sessionId) => {
      const binding = shares.sessionOf(sessionId)
      return { state: binding.state, trigger: binding.trigger }
    },
  }
  const component: PromptHubButtonComponent = (seat) =>
    createElement(PromptHubLauncher, {
      state: seat.state,
      trigger: seat.trigger,
      t: seat.t ?? shares.t,
    })
  return ctx.slots.inject(CONVERSATION_INPUT_LEFT_SLOT, () => ctx.slots.register(meta, component))
}

/** 把浮层注册进 `conversation.input.overlay`；同一会话绑定裁成浮层需要的注入面。 */
export function registerPromptHubOverlay(ctx: PromptHubSlotContext, shares: PromptHubRegistrationShares): () => void {
  const meta: PromptHubOverlaySlotMeta = {
    name: CONVERSATION_INPUT_OVERLAY_SLOT,
    id: PROMPT_HUB_OVERLAY_ID,
    order: PROMPT_HUB_OVERLAY_ORDER,
    locale: NS,
    inject: (sessionId) => {
      const binding = shares.sessionOf(sessionId)
      return {
        state: binding.state,
        trigger: binding.trigger,
        saveEntry: binding.saveEntry,
        deleteEntry: binding.deleteEntry,
        onReturnFocus: resolveReturnFocus(ctx, sessionId, binding.trigger),
      }
    },
  }
  // 浮层收到的 `t` 是宽签名（面板按键查文案）；装配面的 `t` 收窄到本包键，这里做同一份查找的类型适配。
  const wideTranslate = (key: string): string => shares.t(key as PromptHubKey)
  const component: PromptHubOverlayComponent = (seat) =>
    createElement(PromptHubOverlay, {
      state: seat.state,
      trigger: seat.trigger,
      saveEntry: seat.saveEntry,
      deleteEntry: seat.deleteEntry,
      onReturnFocus: seat.onReturnFocus,
      t: seat.t ?? wideTranslate,
      ...(seat.useInput === undefined ? {} : { useInput: seat.useInput }),
      ...(seat.inputActions === undefined ? {} : { inputActions: seat.inputActions }),
    })
  return ctx.slots.inject(CONVERSATION_INPUT_OVERLAY_SLOT, () => ctx.slots.register(meta, component))
}

/**
 * 一次挂上两个槽条目（按钮 + 浮层）：返回一个卸载口，后挂的先摘。
 *
 * 装配面只认「一组 composer 槽」：开关门控持这一个 disposer，两个条目不会一挂一漏。
 */
export function registerPromptHubSlots(ctx: PromptHubSlotContext, shares: PromptHubRegistrationShares): () => void {
  const offButton = registerPromptHubButton(ctx, shares)
  const offOverlay = registerPromptHubOverlay(ctx, shares)
  return (): void => {
    offOverlay()
    offButton()
  }
}
