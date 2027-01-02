/**
 * dsh-prompt-hub — client switch read face (plain TS, no JSX).
 *
 * @module dsh-prompt-hub/client/components/settings/switches
 */
import type { SettingsScopeFace } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import type { ConfigValues } from '../../../shared/types/index.ts'

/** 只读面：从共享设置面里取「读快照」这一项。 */
export type SettingsSnapshotRead = Pick<SettingsScopeFace<ConfigValues>, 'getSnapshot'>

/** Read one boolean member out of a raw settings value. */
function flagOf(value: Record<string, unknown>, key: 'promptButtonEnabled' | 'clipButtonEnabled'): boolean {
  const raw = value[key]
  return typeof raw === 'boolean' ? raw : CONFIG_DEFAULTS[key]
}

/** Read the two config flags, falling back to defaults for anything unreadable or invalid; legacy keys are ignored. */
export function readPromptHubConfig(scope: SettingsSnapshotRead | undefined): ConfigValues {
  if (scope === undefined) return { ...CONFIG_DEFAULTS }
  let snapshot: { readonly status: string; readonly value?: unknown }
  try {
    snapshot = scope.getSnapshot()
  } catch {
    // A throwing snapshot read must not take the composer down with it.
    return { ...CONFIG_DEFAULTS }
  }
  const raw = snapshot.status === 'ready' ? snapshot.value : undefined
  if (typeof raw !== 'object' || raw === null) return { ...CONFIG_DEFAULTS }
  const value = raw as Record<string, unknown>
  return {
    promptButtonEnabled: flagOf(value, 'promptButtonEnabled'),
    clipButtonEnabled: flagOf(value, 'clipButtonEnabled'),
  }
}
