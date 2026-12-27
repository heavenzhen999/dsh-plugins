/**
 * dsh-ui-plus — static style-sheet scope switch.
 *
 * @module dsh-ui-plus/client/behaviors/styles
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import css from './ui-plus.module.css'
import type { ConfigValues } from '../../shared/types/index.ts'

/** Activation class name (`<html>` carries it while the sheet is armed). */
export const ARMED_CLASS = css.armed

const EFFECT_LABEL = 'dsh-ui-plus: styles.module.css'

function setArmed(enabled: boolean): void {
  document.documentElement.classList.toggle(ARMED_CLASS, enabled)
}

/** Apply-time decision: arm from the initial `enabled` the caller resolved from the settings snapshot. */
export function installUiPlusStyles(ctx: ClientContext, opts: ConfigValues): void {
  // Non-browser environment (SSR, node half of the workspace, unit tests without jsdom).
  if (typeof document === 'undefined') return

  ctx.effect(() => {
    setArmed(opts.enabled)
    return () => {
      setArmed(false)
    }
  }, EFFECT_LABEL)
}

/** Imperative switch: the settings card calls it on value change. */
export function setUiPlusStylesEnabled(enabled: boolean): void {
  if (typeof document === 'undefined') return
  setArmed(enabled)
}
