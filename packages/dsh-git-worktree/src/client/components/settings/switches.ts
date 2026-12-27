/**
 * client 读面（纯 TS 无 JSX）：行为侧与卡内两个出口共用同一套判据 `project`，仅显式 `false` 才关。
 *
 * @module dsh-git-worktree/client/components/settings/switches
 */
import {
  WORKTREE_SWITCH_DEFAULTS,
  WORKTREE_SWITCH_KEYS,
  type WorktreeSwitchKey,
  type WorktreeSwitches,
} from '../../../shared/worktree-switches.ts'

/** 最小读面（真 scope 与轻量测试面都兼容）。 */
export interface SettingsSnapshotRead {
  getSnapshot(): { readonly status: string; readonly value?: unknown }
}

/** 五键值投影的唯一判据：仅显式 `false` 才关，缺键与非布尔值一律算开；键集遍历 `WORKTREE_SWITCH_KEYS`。 */
function project(value: Partial<Record<WorktreeSwitchKey, unknown>> | undefined): WorktreeSwitches {
  const out = {} as Record<WorktreeSwitchKey, boolean>
  for (const key of WORKTREE_SWITCH_KEYS) out[key] = value?.[key] !== false
  return out
}

/** 行为侧读面：`undefined` → 全开，非 ready → 全开，仅显式 `false` 关闭。 */
export function readWorktreeSwitches(scope: SettingsSnapshotRead | undefined): WorktreeSwitches {
  if (scope === undefined) return { ...WORKTREE_SWITCH_DEFAULTS }
  const snapshot = scope.getSnapshot()
  return project(
    snapshot.status === 'ready' ? (snapshot.value as Partial<Record<WorktreeSwitchKey, unknown>>) : undefined,
  )
}

/** 卡内值投影：壳已做好「未就绪回落 `initialDraft`」，此处只做值投影、不碰 `status`。 */
export function switchesOf(value: WorktreeSwitches): WorktreeSwitches {
  return project(value)
}
