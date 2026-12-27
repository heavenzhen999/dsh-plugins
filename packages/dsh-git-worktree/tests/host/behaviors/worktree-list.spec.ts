/**
 * worktreeList.spec.ts —— porcelain 解析纯函数单测（fixture 冻结）+ 真实 git 场景（照 smoke.spec.ts 模板）。
 * 临时目录前缀 dsh-wtl-。
 */
import { describe, expect, expectTypeOf, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createProcessRunner } from '../../../src/host/behaviors/git.ts'
import {
  branchShortName,
  decoratePorcelainEntries,
  parseWorktreeListPorcelain,
  type PorcelainEntry,
} from '../../../src/host/behaviors/worktree-list.ts'

const FIXTURE_MAIN_ONLY = [
  'worktree /private/tmp/wtl-gFxzwb',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/main',
].join('\n')

const FIXTURE_MAIN_PLUS_LINKED = [
  'worktree /private/tmp/wtl-gFxzwb',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/main',
  '',
  'worktree /private/tmp/wtl-gFxzwb/wt-foo',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/feature/foo',
].join('\n')

const FIXTURE_DETACHED = [
  'worktree /private/tmp/wtl-gFxzwb',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/main',
  '',
  'worktree /private/tmp/wtl-gFxzwb/wt-det',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'detached',
].join('\n')

const FIXTURE_LOCKED_REASON = [
  'worktree /private/tmp/wtl-gFxzwb',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/main',
  '',
  'worktree /private/tmp/wtl-gFxzwb/wt-foo',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'branch refs/heads/feature/foo',
  'locked "locked because \\"rainy\\" day"',
].join('\n')

const FIXTURE_LOCKED_NO_REASON = [
  'worktree /private/tmp/wtl-gFxzwb/wt-det',
  'HEAD 3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
  'detached',
  'locked',
].join('\n')

const FIXTURE_PRUNABLE = [
  'worktree /private/tmp/wtlp-2e29QA',
  'HEAD a9121a4f509040b5ff43d365782f9b50a8e537e4',
  'branch refs/heads/main',
  '',
  'worktree /private/tmp/wtlp-2e29QA/wt with space',
  'HEAD a9121a4f509040b5ff43d365782f9b50a8e537e4',
  'branch refs/heads/feature/x',
  'prunable gitdir file points to non-existent location',
].join('\n')

const FIXTURE_BARE = ['worktree /private/tmp/wtlb-2l7IIj/g.git', 'bare'].join('\n')

const FIXTURE_UNBORN = [
  'worktree /private/tmp/wtle-FRgb8C',
  'HEAD 0000000000000000000000000000000000000000',
  'branch refs/heads/main',
].join('\n')

const FIXTURE_EMPTY = ''

const FIXTURE_RAW_TRAILING_BLANK = `${FIXTURE_MAIN_ONLY}\n`

const FIXTURE_UNKNOWN_LINES = 'fatal: not a git repository\nsome garbage line\n'

describe('· parseWorktreeListPorcelain（P 组 fixture 单测）', () => {
  it('main-only — 1 条记录全字段精确断言', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_MAIN_ONLY)
    expect(entries).toEqual([
      {
        path: '/private/tmp/wtl-gFxzwb',
        head: '3df452bb231fe1b1835a58c7dc48c0d2e710ae44',
        branch: 'refs/heads/main',
        detached: false,
        locked: false,
        prunable: null,
      },
    ])
  })

  it('main+linked — 顺序保持，branch 完整 ref 不缩写', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_MAIN_PLUS_LINKED)
    expect(entries).toHaveLength(2)
    expect(entries[0]!.path).toBe('/private/tmp/wtl-gFxzwb')
    expect(entries[1]!.branch).toBe('refs/heads/feature/foo')
  })

  it('detached — detached=true、branch=null、head 仍存在', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_DETACHED)
    expect(entries[1]).toMatchObject({ detached: true, branch: null })
    expect(entries[1]!.head).toBe('3df452bb231fe1b1835a58c7dc48c0d2e710ae44')
  })

  it('locked 带 C 引号转义 reason — locked=true，转义不产生幻影记录', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_LOCKED_REASON)
    expect(entries).toHaveLength(2)
    expect(entries[1]!.locked).toBe(true)
    expect(entries[1]!.branch).toBe('refs/heads/feature/foo')
  })

  it('locked 无 reason — locked=true', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_LOCKED_NO_REASON)
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ locked: true, detached: true })
  })

  it('prunable + 空格路径 — path 原样不引号、prunable 精确文案', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_PRUNABLE)
    expect(entries[1]!.path).toBe('/private/tmp/wtlp-2e29QA/wt with space')
    expect(entries[1]!.prunable).toBe('gitdir file points to non-existent location')
  })

  it('bare — 1 条，head/branch null、detached false（bare 行被忽略）', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_BARE)
    expect(entries).toEqual([
      {
        path: '/private/tmp/wtlb-2l7IIj/g.git',
        head: null,
        branch: null,
        detached: false,
        locked: false,
        prunable: null,
      },
    ])
  })

  it('unborn — head 为全 0 40 位（非 null）', () => {
    const entries = parseWorktreeListPorcelain(FIXTURE_UNBORN)
    expect(entries[0]!.head).toBe('0000000000000000000000000000000000000000')
    expect(entries[0]!.branch).toBe('refs/heads/main')
  })

  it('空串 → []', () => {
    expect(parseWorktreeListPorcelain(FIXTURE_EMPTY)).toEqual([])
  })

  it('raw 尾随空行 — 与 trim 形态结果一致（健壮性）', () => {
    expect(parseWorktreeListPorcelain(FIXTURE_RAW_TRAILING_BLANK)).toEqual(
      parseWorktreeListPorcelain(FIXTURE_MAIN_ONLY),
    )
  })

  it('未知行 / git 报错文本 → []（不 throw）', () => {
    expect(parseWorktreeListPorcelain(FIXTURE_UNKNOWN_LINES)).toEqual([])
  })
})

describe('· branchShortName', () => {
  it('strip refs/heads/ 前缀；多段保留；null/空/无前缀语义', () => {
    expect(branchShortName('refs/heads/feature/x')).toBe('feature/x')
    expect(branchShortName('refs/heads/main')).toBe('main')
    expect(branchShortName(null)).toBeNull()
    expect(branchShortName('refs/heads/')).toBeNull()
    expect(branchShortName('foo')).toBe('foo')
  })
})

describe('· decoratePorcelainEntries（P13 矩阵）', () => {
  const repoRoot = '/repo'
  const managed = new Map<string, string>([
    ['/repo/.dsh/worktree/foo', 'foo'],
    ['/repo/.dsh/worktree/deep/nested', 'deep/nested'],
  ])
  const base = (over: Partial<PorcelainEntry>): PorcelainEntry => ({
    path: '/x',
    head: null,
    branch: null,
    detached: false,
    locked: false,
    prunable: null,
    ...over,
  })

  it('P13a: manifest 交叉命中 → managed=true，name=manifest 值', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/.dsh/worktree/foo', branch: 'refs/heads/foo' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(true)
    expect(out[0]!.name).toBe('foo')
  })

  it('P13b: .dsh/worktree/ 前缀命中（manifest 无此 path）→ managed=true，name 回退分支短名', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/.dsh/worktree/bar', branch: 'refs/heads/bar' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(true)
    expect(out[0]!.name).toBe('bar')
  })

  it('P13c: 未托管有分支 → managed=false，name=分支短名', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/wt-x', branch: 'refs/heads/feature/x' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(false)
    expect(out[0]!.name).toBe('feature/x')
  })

  it('P13d: 未托管 detached（branch null）→ name=basename(path)', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/wt-det', detached: true })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(false)
    expect(out[0]!.name).toBe('wt-det')
  })

  it('P13e: branch=refs/heads/（短名为空）→ name=basename(path)', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/wt-empty', branch: 'refs/heads/' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.name).toBe('wt-empty')
  })

  it('P13f: 负例 — worktree/ 分支前缀不判受管（红线）', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/wt-x', branch: 'worktree/foo' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(false)
    expect(out[0]!.name).toBe('worktree/foo')
  })

  it('P13g: 负例 — .dsh/worktree-other/ 兄弟前缀不误判（尾随 sep 生效）', () => {
    const out = decoratePorcelainEntries([base({ path: '/repo/.dsh/worktree-other/foo', branch: 'refs/heads/foo' })], {
      repoRoot,
      manifest: managed,
    })
    expect(out[0]!.managed).toBe(false)
  })

  it('P13h: 类型面 — DecoratedWorktreeEntry 扩展字段闭合', () => {
    expectTypeOf<PorcelainEntry['path']>().toEqualTypeOf<string>()
    expectTypeOf<PorcelainEntry['branch']>().toEqualTypeOf<string | null>()
  })
})

async function mkTmpRepo(): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-wtl-'))
  const git = createProcessRunner()
  await git(['init', '-b', 'main'], dir)
  await git(['config', 'user.email', 'test@test.com'], dir)
  await git(['config', 'user.name', 'Test'], dir)
  await git(['config', 'commit.gpgsign', 'false'], dir)
  await fs.promises.writeFile(path.join(dir, 'README.md'), 'init\n')
  await git(['add', 'README.md'], dir)
  await git(['commit', '-m', 'init'], dir)
  return dir
}

async function rmTmp(dir: string): Promise<void> {
  await fs.promises.rm(dir, { recursive: true, force: true })
}

describe('· 真实 git 场景（S 组）', () => {
  it('新建分支 — 主 worktree 第一，第二条 branch 完整 ref', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '-b', 'feature/x', 'wt-x'], dir)
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      expect(entries).toHaveLength(2)
      expect(entries[0]!.path).toBe(fs.realpathSync(dir))
      expect(entries[1]!.branch).toBe('refs/heads/feature/x')
    } finally {
      await rmTmp(dir)
    }
  })

  it('detached — detached=true、branch=null', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '--detach', 'wt-det'], dir)
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      const det = entries.find((e) => e.path.endsWith('wt-det'))
      expect(det).toBeDefined()
      expect(det!.detached).toBe(true)
      expect(det!.branch).toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('locked 带 reason — locked=true（宽容：不校验 reason 内容）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '-b', 'feature/x', 'wt-x'], dir)
      await git(['worktree', 'lock', '--reason', 'locked because "rainy" day', 'wt-x'], dir)
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      const locked = entries.find((e) => e.path.endsWith('wt-x'))
      expect(locked).toBeDefined()
      expect(locked!.locked).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('locked 无 reason — locked=true', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '--detach', 'wt-det'], dir)
      await git(['worktree', 'lock', 'wt-det'], dir)
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      const locked = entries.find((e) => e.path.endsWith('wt-det'))
      expect(locked).toBeDefined()
      expect(locked!.locked).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('prunable — 删 checkout 目录后条目 prunable 匹配（宽容断言）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '-b', 'feature/x', 'wt-x'], dir)
      await fs.promises.rm(path.join(dir, 'wt-x'), { recursive: true, force: true })
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      const pruned = entries.find((e) => e.path.endsWith('wt-x'))
      expect(pruned).toBeDefined()
      expect(pruned!.prunable).toMatch(/gitdir file points to non-existent location/u)
    } finally {
      await rmTmp(dir)
    }
  })

  it('顺序 — linked worktree 内执行，主 worktree 仍第一', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['worktree', 'add', '-b', 'feature/x', 'wt-x'], dir)
      const linkedPath = path.join(dir, 'wt-x')
      const stdout = (await git(['worktree', 'list', '--porcelain'], linkedPath)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      expect(entries[0]!.path).toBe(fs.realpathSync(dir))
    } finally {
      await rmTmp(dir)
    }
  })

  it('decorate 真实输出 — 受管前缀命中 managed=true，普通 linked managed=false', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      const root = fs.realpathSync(dir)
      await git(['worktree', 'add', '-b', 'feature/foo', path.join(root, '.dsh', 'worktree', 'foo')], dir)
      await git(['worktree', 'add', '-b', 'x', 'wt-x'], dir)
      const stdout = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      const entries = parseWorktreeListPorcelain(stdout)
      const decorated = decoratePorcelainEntries(entries, { repoRoot: root, manifest: new Map() })
      const managedWt = decorated.find((e) => e.path.endsWith(path.join('.dsh', 'worktree', 'foo')))
      const plainWt = decorated.find((e) => e.path.endsWith('wt-x'))
      expect(managedWt!.managed).toBe(true)
      expect(managedWt!.name).toBe('feature/foo') // map 缺失回退短名
      expect(plainWt!.managed).toBe(false)
      expect(plainWt!.name).toBe('x')
    } finally {
      await rmTmp(dir)
    }
  })
})
