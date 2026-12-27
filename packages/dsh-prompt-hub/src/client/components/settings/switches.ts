/**
 * dsh-prompt-hub — client switch read face (plain TS, no JSX).
 *
 * @module dsh-prompt-hub/client/components/settings/switches
 */
import type { SettingsScopeFace } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import type { ConfigValues } from '../../../shared/types/index.ts'

/** The switch field this module projects. */
export type PromptHubButtonKey = 'promptButtonEnabled'

/** Projected switch value: `true` = the button keeps its slot registered. */
export type PromptHubButtonSwitches = Readonly<Record<PromptHubButtonKey, boolean>>

/** 只读面：从共享设置面里取「读快照」这一项。 */
export type SettingsSnapshotRead = Pick<SettingsScopeFace<ConfigValues>, 'getSnapshot'>

/** Defaults taken from the single source of truth (never re-typed here). */
const DEFAULTS: PromptHubButtonSwitches = {
  promptButtonEnabled: CONFIG_DEFAULTS.promptButtonEnabled,
}

/** Read one switch out of a raw settings value. */
function flagOf(value: unknown, key: PromptHubButtonKey): boolean {
  if (typeof value !== 'object' || value === null) return DEFAULTS[key]
  const raw = (value as Record<string, unknown>)[key]
  return typeof raw === 'boolean' ? raw : DEFAULTS[key]
}

/** Read the switch. */
export function readButtonSwitches(scope: SettingsSnapshotRead | undefined): PromptHubButtonSwitches {
  if (scope === undefined) return DEFAULTS
  let snapshot: { readonly status: string; readonly value?: unknown }
  try {
    snapshot = scope.getSnapshot()
  } catch {
    // A throwing snapshot read must not take the composer down with it.
    return DEFAULTS
  }
  const value = snapshot.status === 'ready' ? snapshot.value : undefined
  return { promptButtonEnabled: flagOf(value, 'promptButtonEnabled') }
}
