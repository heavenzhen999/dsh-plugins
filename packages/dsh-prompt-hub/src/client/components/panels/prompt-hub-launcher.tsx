/**
 * dsh-prompt-hub — 输入框左侧的「提示词」入口按钮：只表达并切换当前会话的开放状态。
 *
 * @module dsh-prompt-hub/client/components/panels/prompt-hub-launcher
 */
import { useCallback, useRef, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import type { PanelTriggerRef } from '../../index.ts'
import type { PanelStateApi } from '../../behaviors/panel-state.ts'
import { KEY, type PromptHubKey } from '../../i18n/index.ts'
import css from './prompt-hub-launcher.module.css'

/** 槽位条目 id：与上游两个按钮并列时不重名。 */
export const PROMPT_HUB_BUTTON_ID = 'prompt-hub' as const

/** 槽位条目排序：上游占 10 / 11，本包取 12 并为其后插件留位。 */
export const PROMPT_HUB_BUTTON_ORDER = 12 as const

/** 按钮组件 props：会话状态、触发引用与文案，其余能力随面板迁走。 */
export interface PromptHubLauncherProps {
  /** 与浮层共用同一实例的会话状态。 */
  readonly state: PanelStateApi
  /** 会话的触发节点引用：挂载时写入本按钮，卸载时按归属清理。 */
  readonly trigger: PanelTriggerRef
  /** 平台合成的 locale `t`：语言切换时随平台重渲染；缺省时原样回键。 */
  readonly t?: (key: PromptHubKey) => string
}

const identityTranslate = (key: PromptHubKey): string => key

/** 渲染「提示词」入口按钮。 */
export function PromptHubLauncher({ state, trigger, t = identityTranslate }: PromptHubLauncherProps): JSX.Element {
  const snapshot = useSyncExternalStore(state.subscribe, state.getSnapshot)
  const label = t(KEY.panelLauncherLabel)
  // 卸载回调只收到 `null`：靠这份记录才知道引用原本指向哪个节点、是否仍属于自己。
  const written = useRef<HTMLButtonElement | null>(null)

  const attachTrigger = useCallback(
    (node: HTMLButtonElement | null): void => {
      if (node !== null) {
        written.current = node
        trigger.current = node
        return
      }
      const previous = written.current
      written.current = null
      // 引用已被别的节点接管时不越权清空。
      if (previous !== null && trigger.current === previous) trigger.current = null
    },
    [trigger],
  )

  return (
    <button
      ref={attachTrigger}
      type="button"
      className={css.launcher}
      aria-haspopup="dialog"
      aria-expanded={snapshot.open}
      aria-label={label}
      data-testid="prompt-hub-launcher"
      onClick={() => {
        state.setOpen(!snapshot.open)
      }}
    >
      <svg
        className={css.icon}
        viewBox="0 0 20 20"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 4.5h10a1 1 0 0 1 1 1v11l-6-3.5-6 3.5v-11a1 1 0 0 1 1-1Z" />
      </svg>
      <span className={css.label}>{label}</span>
    </button>
  )
}
