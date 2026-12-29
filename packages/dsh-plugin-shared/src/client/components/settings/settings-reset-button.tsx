/**
 * 常驻复位文字按钮 `SettingsResetButton`，形态固定为宿主 `Button`（`variant: 'ghost'`、`size: 'sm'`）。
 *
 * @module dsh-plugin-shared/client/components/settings/settings-reset-button
 */

import { createElement } from 'react'
import type { JSX } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'

/** 复位按钮的 props：文案、禁用态与点击回调全部由调用方给。 */
export interface SettingsResetButtonProps {
  /** 按钮文案（宿主词典的「恢复默认」）。 */
  label: string
  disabled: boolean
  onClick(): void
}

const RESET_MARK = { 'data-settings-reset': '' } as const

/** 一枚常驻复位文字按钮。 */
export function SettingsResetButton({ label, disabled, onClick }: SettingsResetButtonProps): JSX.Element {
  return createElement(
    Button,
    { variant: 'ghost', size: 'sm', type: 'button', disabled, onClick, ...RESET_MARK },
    label,
  )
}
