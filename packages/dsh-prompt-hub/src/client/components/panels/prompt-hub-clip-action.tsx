/**
 * dsh-prompt-hub — 桌面右键剪藏 surface 的操作项：展示「存为提示词」，点击执行剪藏并处理收尾。
 *
 * @module dsh-prompt-hub/client/components/panels/prompt-hub-clip-action
 */
import type { JSX } from 'react'
import { useRef, useState } from 'react'
import { KEY } from '../../i18n/index.ts'
import css from './prompt-hub-clip-action.module.css'

/** 宿主文本交互 surface 合成给 keyed 槽条目的标准 props 中本包消费的那部分。 */
export interface PromptHubClipSurfaceHostProps {
  readonly trigger: 'selection' | 'contextmenu'
  readonly readText: () => string | null
  readonly dismiss: () => void
  readonly clearSelection: () => void
  readonly t?: (key: string) => string
}

/** 桌面剪藏操作项的 props：宿主 surface 能力与装配面注入的剪藏回调、文案查找。 */
export interface PromptHubClipActionProps extends PromptHubClipSurfaceHostProps {
  readonly onClip: (text: string) => Promise<boolean>
  readonly t: (key: string) => string
}

/** 渲染桌面右键 surface 中的「存为提示词」操作项。 */
export function PromptHubClipAction({
  readText,
  dismiss,
  clearSelection,
  onClip,
  t,
}: PromptHubClipActionProps): JSX.Element {
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  const clip = async (): Promise<void> => {
    if (busyRef.current) return
    const text = readText()
    if (text === null || text.trim() === '') {
      dismiss()
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      const saved = await onClip(text)
      if (saved) {
        clearSelection()
        dismiss()
      }
    } catch {
      // 剪藏失败按未保存处理：surface 与选区保持打开，由既有剪藏提示说明原因。
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={css.action}
      data-testid="prompt-hub-clip-action-desktop"
      disabled={busy}
      aria-busy={busy}
      onPointerDown={(event) => {
        event.preventDefault()
      }}
      onClick={() => {
        void clip()
      }}
    >
      {t(KEY.clipSave)}
    </button>
  )
}
