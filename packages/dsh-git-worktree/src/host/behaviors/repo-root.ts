/**
 * 管理视图的「恰为 git 根」纯分类；输入路径约定已 canonical。
 *
 * @module dsh-git-worktree/host/behaviors/repo-root
 */
import path from 'node:path'

/** 「恰为 git 根」六类结果。 */
export type RepoLocationKind =
  | 'main-root' // cwd 是主 checkout 根（dirname(commonDir) == cwd；repoRoot 宿主）
  | 'worktree-root' // cwd 是 linked worktree 根（commonDir != cwd 但 show-toplevel == cwd）
  | 'subdir' // cwd 在某仓库内但不是根（toplevel != cwd）
  | 'bare' // cwd 是 bare 仓库根
  | 'git-dir' // cwd 在 .git 内部（is-inside-work-tree=false 且非 bare）
  | 'not-git' // 完全不在 git 仓库

/** classifyRepoLocation 输入：manager 层已探测的 git 事实（未探测/失败 → null）。 */
export interface RepoLocationInput {
  cwd: string
  /** rev-parse --path-format=absolute --git-common-dir stdout；exit≠0 → null。 */
  commonDir: string | null
  /** rev-parse --show-toplevel stdout；exit≠0 / bare / .git 内 → null。 */
  toplevel: string | null
  /** rev-parse --is-bare-repository true|false；探测失败 → null。 */
  isBare: boolean | null
  /** rev-parse --is-inside-work-tree true|false；探测失败 → null。 */
  isWorkTree: boolean | null
}

/** 「恰为 git 根」六类结果。 */
export interface RepoLocation {
  kind: RepoLocationKind
  cwd: string
  /** dirname(commonDir)（普通仓库）；bare 时 = commonDir 自身；无法判定 → null。 */
  repoRoot: string | null
  /** toplevel（linked worktree 顶）；main-root 时 = cwd；其余 → null。 */
  worktreeRoot: string | null
}

/**
 * 纯分类器（调用方保证输入路径 canonical）：
 * 1. commonDir == null → not-git
 * 2. isBare === true → bare（repoRoot = commonDir）——bare 名可能以 .git 结尾，
 * dirname endsWith 误判边界由本步先行修正。
 * 3. dirname(commonDir) === cwd → main-root（repoRoot = cwd）
 * 4. toplevel !== null && toplevel === cwd → worktree-root（repoRoot = dirname(commonDir)）
 * 5. toplevel !== null → subdir（repoRoot = dirname(commonDir)，worktreeRoot = toplevel）
 * 6. 其余：isWorkTree === false → git-dir；unknown → not-git（保守）
 */
export function classifyRepoLocation(input: RepoLocationInput): RepoLocation {
  const { cwd, commonDir } = input
  if (commonDir === null) {
    return { kind: 'not-git', cwd, repoRoot: null, worktreeRoot: null }
  }
  if (input.isBare === true) {
    return { kind: 'bare', cwd, repoRoot: commonDir, worktreeRoot: null }
  }
  if (path.dirname(commonDir) === cwd) {
    return { kind: 'main-root', cwd, repoRoot: cwd, worktreeRoot: cwd }
  }
  if (input.toplevel !== null && input.toplevel === cwd) {
    return { kind: 'worktree-root', cwd, repoRoot: path.dirname(commonDir), worktreeRoot: cwd }
  }
  if (input.toplevel !== null) {
    return { kind: 'subdir', cwd, repoRoot: path.dirname(commonDir), worktreeRoot: input.toplevel }
  }
  if (input.isWorkTree === false) {
    return { kind: 'git-dir', cwd, repoRoot: null, worktreeRoot: null }
  }
  // commonDir 有值但其余事实未知（探测失败）→ 保守 not-git
  return { kind: 'not-git', cwd, repoRoot: null, worktreeRoot: null }
}
