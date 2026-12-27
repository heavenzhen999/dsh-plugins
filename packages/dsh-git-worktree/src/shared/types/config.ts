/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-git-worktree/shared/types/config
 */
import type { Volatile } from '@deepseek-ai/cordis'

/** Host 侧 Config 值面：五开关与 `dirName` 的普通值形状。 */
export interface ConfigValues {
  showSessionBadge: boolean
  showForkEntries: boolean
  forkInherit: boolean
  showArmingPanel: boolean
  showWorkspaceMenuRow: boolean
  dirName: string
}

/** Host 侧 Config 形状：开关是 `Volatile` 引用，`dirName` 是普通值。 */
export interface Config {
  showSessionBadge: Volatile<boolean>
  showForkEntries: Volatile<boolean>
  forkInherit: Volatile<boolean>
  showArmingPanel: Volatile<boolean>
  showWorkspaceMenuRow: Volatile<boolean>
  dirName: string
}
