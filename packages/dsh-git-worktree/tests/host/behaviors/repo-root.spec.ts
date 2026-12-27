/**
 * repoRoot.spec.ts —— classifyRepoLocation 纯分类矩阵（fixture 冻结；零 fs / 零 git）。
 * 边界登记：submodule 根现行 classify 归 worktree-root，repoRoot 指向 <父>/.git/modules。
 */
import { describe, expect, it } from 'vitest'
import { classifyRepoLocation } from '../../../src/host/behaviors/repo-root.ts'

describe('classifyRepoLocation（02 · 恰为 git 根纯分类）', () => {
  it('main-root：cwd 即主 checkout 根（dirname(commonDir) === cwd）', () => {
    const loc = classifyRepoLocation({
      cwd: '/repo',
      commonDir: '/repo/.git',
      toplevel: '/repo',
      isBare: false,
      isWorkTree: true,
    })
    expect(loc).toEqual({ kind: 'main-root', cwd: '/repo', repoRoot: '/repo', worktreeRoot: '/repo' })
  })

  it('worktree-root：linked worktree 根（commonDir ≠ cwd 但 toplevel === cwd）', () => {
    const loc = classifyRepoLocation({
      cwd: '/repo/.dsh/wt-a',
      commonDir: '/repo/.git',
      toplevel: '/repo/.dsh/wt-a',
      isBare: false,
      isWorkTree: true,
    })
    expect(loc).toEqual({
      kind: 'worktree-root',
      cwd: '/repo/.dsh/wt-a',
      repoRoot: '/repo',
      worktreeRoot: '/repo/.dsh/wt-a',
    })
  })

  it('subdir：仓库内但非根（toplevel ≠ cwd）→ repoRoot + worktreeRoot 顺带给出', () => {
    const loc = classifyRepoLocation({
      cwd: '/repo/sub/deep',
      commonDir: '/repo/.git',
      toplevel: '/repo',
      isBare: false,
      isWorkTree: true,
    })
    expect(loc).toEqual({ kind: 'subdir', cwd: '/repo/sub/deep', repoRoot: '/repo', worktreeRoot: '/repo' })
  })

  it('bare：isBare 判定先行，bare 以 .git 结尾不误判', () => {
    const loc = classifyRepoLocation({
      cwd: '/srv/foo.git',
      commonDir: '/srv/foo.git',
      toplevel: null,
      isBare: true,
      isWorkTree: false,
    })
    expect(loc).toEqual({ kind: 'bare', cwd: '/srv/foo.git', repoRoot: '/srv/foo.git', worktreeRoot: null })
  })

  it('git-dir：cwd 在 .git 内部（is-inside-work-tree=false 且非 bare）', () => {
    const loc = classifyRepoLocation({
      cwd: '/repo/.git/objects',
      commonDir: '/repo/.git',
      toplevel: null,
      isBare: false,
      isWorkTree: false,
    })
    expect(loc).toEqual({ kind: 'git-dir', cwd: '/repo/.git/objects', repoRoot: null, worktreeRoot: null })
  })

  it('not-git：commonDir 探测失败 → not-git（其余事实随附忽略）', () => {
    const loc = classifyRepoLocation({
      cwd: '/plain',
      commonDir: null,
      toplevel: null,
      isBare: null,
      isWorkTree: null,
    })
    expect(loc).toEqual({ kind: 'not-git', cwd: '/plain', repoRoot: null, worktreeRoot: null })
  })

  it('保守分支：commonDir 有值但其余事实 unknown（非根位置）→ not-git', () => {
    const loc = classifyRepoLocation({
      cwd: '/repo/sub', // dirname(commonDir)=/repo ≠ cwd → 不进 main-root/worktree-root
      commonDir: '/repo/.git',
      toplevel: null,
      isBare: false,
      isWorkTree: null,
    })
    expect(loc).toEqual({ kind: 'not-git', cwd: '/repo/sub', repoRoot: null, worktreeRoot: null })
  })

  it('bare 判定先行：repoRoot = commonDir 自身而非 dirname（含 .git 结尾名）', () => {
    const loc = classifyRepoLocation({
      cwd: '/srv/repo.git',
      commonDir: '/srv/repo.git',
      toplevel: null,
      isBare: true,
      isWorkTree: false,
    })
    expect(loc.kind).toBe('bare')
    expect(loc.repoRoot).toBe('/srv/repo.git')
    expect(loc.worktreeRoot).toBeNull()
  })

  it('submodule 根：commonDir=<父>/.git/modules/x → worktree-root，repoRoot 指向父仓库 .git/modules（v5 不特判，现状固化）', () => {
    const loc = classifyRepoLocation({
      cwd: '/parent/sub',
      commonDir: '/parent/.git/modules/sub',
      toplevel: '/parent/sub',
      isBare: false,
      isWorkTree: true,
    })
    expect(loc).toEqual({
      kind: 'worktree-root',
      cwd: '/parent/sub',
      repoRoot: '/parent/.git/modules',
      worktreeRoot: '/parent/sub',
    })
  })
})
