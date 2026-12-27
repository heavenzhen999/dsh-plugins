/**
 * 共用面 Config 值面：零 IO、零 schema 依赖，schema 面反向引用本文件的默认值。
 *
 * @module dsh-git-worktree/shared/config
 */
import type { ConfigValues } from './types/config.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-git-worktree'

/** 值面默认值唯一真源：schema 的 `.default(...)` 逐键引用本常量。 */
export const CONFIG_DEFAULTS = {
  showSessionBadge: true,
  showForkEntries: true,
  forkInherit: true,
  showArmingPanel: true,
  showWorkspaceMenuRow: true,
  dirName: '.dsh',
} satisfies ConfigValues
