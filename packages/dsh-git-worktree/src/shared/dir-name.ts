/**
 * worktree 命名空间目录名缺省值（取自 `CONFIG_DEFAULTS.dirName`）。
 *
 * @module dsh-git-worktree/shared/dir-name
 */
import { CONFIG_DEFAULTS } from './config.ts'

/** worktree 命名空间目录名缺省值（相对仓库根；落盘布局默认值同源）。 */
export const DEFAULT_DIR_NAME = CONFIG_DEFAULTS.dirName
