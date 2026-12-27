/**
 * dsh-prompt-hub — 剪藏轻量提示面；成功与截断说明用 `status`，错误用 `alert`。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-action-toast
 */
import type { ReactElement } from 'react'
import type { ClipNotice } from './clip-action-capture.ts'
import css from './clip-action-toast.module.css'

/** 提示层的测试标识（类名经哈希，定位一律用它）。 */
export const CLIP_TOAST_TEST_ID = 'prompt-hub-clip-toast'

/** 一条剪藏提示。 */
export function ClipActionToast({ notice }: { readonly notice: ClipNotice | null }): ReactElement | null {
  if (notice === null) return null
  const tone = notice.tone === 'error' ? `${css.notice} ${css.error}` : css.notice
  return (
    <p className={tone} role={notice.tone === 'error' ? 'alert' : 'status'} data-testid={CLIP_TOAST_TEST_ID}>
      <span className={css.message}>{notice.message}</span>
      {notice.hint === undefined ? null : <span className={css.hint}>{notice.hint}</span>}
    </p>
  )
}
