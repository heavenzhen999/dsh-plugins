/**
 * dsh-prompt-hub — 删除确认：以宿主 `Modal` 的 headless 形态承载既有正文、按钮与卡片版式。
 *
 * @module dsh-prompt-hub/client/components/panels/delete-confirm-modal
 */
import type { JSX } from 'react'
import { Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import css from './delete-confirm-modal.module.css'

/** 删除确认弹窗的 props：标题、正文与按钮文案由面板从既有字典键取好后传入。 */
export interface DeleteConfirmModalProps {
  readonly open: boolean
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

/** 宿主 `Modal` 的 headless 删除确认：标题作可读名，「删除」在前、「取消」带初始焦点标记。 */
export function DeleteConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps): JSX.Element {
  return (
    <Modal open={open} onClose={onCancel} title={title} headless className={css.dialog}>
      <p className={css.text} data-testid="prompt-hub-delete-confirm-text">
        {message}
      </p>
      <div className={css.actions}>
        <button
          type="button"
          className={`${css.action} ${css.danger}`}
          data-testid="prompt-hub-delete-confirm"
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          className={css.action}
          data-testid="prompt-hub-delete-cancel"
          data-modal-autofocus
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
      </div>
    </Modal>
  )
}
