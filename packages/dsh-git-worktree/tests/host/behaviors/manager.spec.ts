/**
 * manager.spec.ts —— 名字矩阵、manifest、生命周期、并发、锁与 bare repo。
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {
  createWorktreeManager,
  WorktreeError,
  MANIFEST_VERSION,
  type WorktreeEntry,
} from '../../../src/host/behaviors/manager.ts'
import { createProcessRunner, type GitRunner } from '../../../src/host/behaviors/git.ts'

async function mkTmpRepo(): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-test-'))
  const git = createProcessRunner()
  await git(['init', '-b', 'main'], dir)
  await git(['config', 'user.email', 'test@test.com'], dir)
  await git(['config', 'user.name', 'Test'], dir)
  // 测试必须自持：宿主 git config 可能设 commit.gpgsign（如 1Password），headless 提交会失败。
  await git(['config', 'commit.gpgsign', 'false'], dir)
  await fs.promises.writeFile(path.join(dir, 'README.md'), 'init\n')
  await git(['add', 'README.md'], dir)
  await git(['commit', '-m', 'init'], dir)
  return dir
}

async function rmTmp(dir: string): Promise<void> {
  await fs.promises.rm(dir, { recursive: true, force: true })
}

type ManifestEntry = Omit<WorktreeEntry, 'createdAt'> & { createdAt?: string }

async function readManifest(dir: string): Promise<{ version: number; worktrees: ManifestEntry[] }> {
  const raw = await fs.promises.readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8')
  return JSON.parse(raw)
}

function makeFakeGit() {
  return async (args: string[], cwd: string) => {
    if (args[0] === 'rev-parse' && args.includes('--git-common-dir')) {
      try {
        const gitDir = path.join(cwd, '.git')
        const stat = await fs.promises.stat(gitDir)
        if (stat.isDirectory()) {
          return { exitCode: 0, signalName: null, stdout: gitDir + '\n', stderr: '' }
        }
      } catch {
        // Not a real repo
      }
      return { exitCode: 128, signalName: null, stdout: '', stderr: 'fatal: not a git repository' }
    }
    if (args[0] === 'rev-parse' && args.includes('--is-bare-repository')) {
      return { exitCode: 0, signalName: null, stdout: 'false\n', stderr: '' }
    }
    return { exitCode: 0, signalName: null, stdout: '', stderr: '' }
  }
}

describe('listBranches（v4, 03）', () => {
  it('main+feature 分支：current 恰 1、checkedOut 含主分支与 checkout 分支、排序字节序', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      await git(['branch', 'feat/add-log-msg'], dir)
      await mgr.create({ name: 'x', cwd: dir, createdBy: null })

      const result = await mgr.listBranches(dir)
      expect(result.repoRoot).toBe(fs.realpathSync(dir))
      const names = result.branches.map((b) => b.name)
      expect(names).toContain('main')
      expect(names).toContain('feat/add-log-msg')
      expect(names).toContain('x')

      const current = result.branches.filter((b) => b.current)
      expect(current).toHaveLength(1)
      expect(current[0]!.name).toBe('main')

      const main = result.branches.find((b) => b.name === 'main')!
      expect(main.checkedOut).toBe(true)
      const checked = result.branches.find((b) => b.name === 'x')!
      expect(checked.checkedOut).toBe(true)
      const feat = result.branches.find((b) => b.name === 'feat/add-log-msg')!
      expect(feat.checkedOut).toBe(false)

      for (const b of result.branches) expect(b.tip).toMatch(/^[0-9a-f]{7,}$/u)
    } finally {
      await rmTmp(dir)
    }
  })

  it('listBranches 在非仓库目录 → reject GIT_FAILED（resolveRepoRoot）', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-nbr-'))
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      await expect(mgr.listBranches(dir)).rejects.toMatchObject({ code: 'GIT_FAILED' })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('name validation (V1-1)', () => {
  const illegalNames = [
    '', // empty
    '/', // leading slash
    'a/', // trailing slash
    '/a', // leading slash
    'a\\b', // backslash
    'a..b', // double dot
    'a b', // whitespace
    'a\tb', // control char
    'a~b', // tilde
    'a^b', // caret
    'a:b', // colon
    'a?b', // question mark
    'a*b', // asterisk
    'a[b', // bracket
    'manifest', // reserved name
    'manifest.json', // reserved name
    'foo.', // tail dot
    'a.', // tail dot
    '.dsh', // leading dot
  ]

  const validNames = ['x', 'feature/login', 'refactor/logging', 'v1.2.3', 'my_branch-2']

  for (const name of illegalNames) {
    it(`rejects illegal name: ${JSON.stringify(name)}`, async () => {
      const dir = await mkTmpRepo()
      try {
        const mgr = createWorktreeManager({ git: makeFakeGit() })
        await expect(mgr.create({ name, cwd: dir, createdBy: null })).rejects.toThrow(WorktreeError)
        await expect(mgr.create({ name, cwd: dir, createdBy: null })).rejects.toMatchObject({ code: 'INVALID_NAME' })
      } finally {
        await rmTmp(dir)
      }
    })
  }

  for (const name of validNames) {
    it(`accepts valid name: ${JSON.stringify(name)}`, async () => {
      const dir = await mkTmpRepo()
      try {
        const git = createProcessRunner()
        const mgr = createWorktreeManager({ git })
        const result = await mgr.create({ name, cwd: dir, createdBy: null })
        expect(result.worktree.name).toBe(name)
        expect(result.worktree.state).toBe('working')
        expect(result.worktree.permanent).toBe(true)
        await mgr.remove({ name, cwd: dir, currentDir: dir, force: true, sessionId: null })
      } finally {
        await rmTmp(dir)
      }
    })
  }
})

describe('reserved names and tail-dot (V1-2, R5)', () => {
  it('create manifest → INVALID_NAME', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(mgr.create({ name: 'manifest', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('create manifest.json → INVALID_NAME', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(mgr.create({ name: 'manifest.json', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('foo. → INVALID_NAME (R5 regression)', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(mgr.create({ name: 'foo.', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('v1.2.3 still valid (R5 non-regression)', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const result = await mgr.create({ name: 'v1.2.3', cwd: dir, createdBy: null })
      expect(result.worktree.name).toBe('v1.2.3')
      await mgr.remove({ name: 'v1.2.3', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('manifest position and .gitignore (V2-1)', () => {
  it('create writes .dsh/worktree/manifest.json with version 1', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'test-wf', cwd: dir, createdBy: null })

      const manifestFile = path.join(dir, '.dsh', 'worktree', 'manifest.json')
      const raw = await fs.promises.readFile(manifestFile, 'utf8')
      const manifest = JSON.parse(raw)
      expect(manifest.version).toBe(MANIFEST_VERSION)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].name).toBe('test-wf')
      expect(manifest.worktrees[0].path).toContain('.dsh/worktree/test-wf')

      const gitignore = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(gitignore).toBe('/.dsh\n')

      await mgr.remove({ name: 'test-wf', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('dirName 配置（落盘目录）', () => {
  it('不同 dirName → manifest / checkout / list.dir / .gitignore 全落在该目录，缺省 .dsh 不落盘', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner(), dirName: '.dsh-alt' })
      const created = await mgr.create({ name: 'alt-wf', cwd: dir, createdBy: null })

      expect(created.worktree.path).toContain(path.join('.dsh-alt', 'worktree', 'alt-wf'))

      const manifest = JSON.parse(
        await fs.promises.readFile(path.join(dir, '.dsh-alt', 'worktree', 'manifest.json'), 'utf8'),
      )
      expect(manifest.version).toBe(MANIFEST_VERSION)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].path).toContain(path.join('.dsh-alt', 'worktree', 'alt-wf'))

      await expect(
        fs.promises.readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8'),
      ).rejects.toMatchObject({ code: 'ENOENT' })

      expect((await mgr.list(dir)).dir.endsWith(path.join('.dsh-alt', 'worktree'))).toBe(true)

      expect(await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')).toBe('/.dsh-alt\n')

      await mgr.remove({ name: 'alt-wf', cwd: dir, currentDir: dir, force: true, sessionId: null })
      await expect(
        fs.promises.readFile(path.join(dir, '.dsh-alt', 'worktree', 'manifest.json'), 'utf8'),
      ).resolves.toBeTruthy()
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('ensureIgnored', () => {
  it('file not exist → content is /.dsh\\n', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't1', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('/.dsh\n')
      await mgr.remove({ name: 't1', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('empty file → content is /.dsh\\n', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), '')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't2', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('/.dsh\n')
      await mgr.remove({ name: 't2', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('already has /.dsh\\n → unchanged', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), '/.dsh\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't3', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('/.dsh\n')
      const count = content.split('\n').filter((l) => l.trim() === '/.dsh').length
      expect(count).toBe(1)
      await mgr.remove({ name: 't3', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('already has .dsh/\\n (legacy) → unchanged', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), '.dsh/\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't4', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('.dsh/\n')
      await mgr.remove({ name: 't4', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('already has comment line with .dsh → unchanged (loose semantics)', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), '# ignore .dsh artifacts\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't5', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('# ignore .dsh artifacts\n')
      await mgr.remove({ name: 't5', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('has node_modules/\\n → appends /.dsh\\n', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'node_modules/\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't6', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('node_modules/\n/.dsh\n')
      await mgr.remove({ name: 't6', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('has node_modules (no trailing newline) → prepends \\n separator, appends /.dsh\\n', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'node_modules')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't7', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('node_modules\n/.dsh\n')
      const lines = content.split('\n')
      for (const line of lines) {
        expect(line).not.toMatch(/node_modules.*\.dsh/)
      }
      await mgr.remove({ name: 't7', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('CRLF file → appends /.dsh\\n, original lines not rewritten', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'node_modules\r\nfoo\r\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't8', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toContain('node_modules\r\n')
      expect(content).toContain('foo\r\n')
      const lines = content.split(/\r?\n/).map((l) => l.trim())
      expect(lines).toContain('/.dsh')
      await mgr.remove({ name: 't8', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('CRLF no trailing newline → guard prepends \\n separator', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'node_modules\r\nfoo')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't9', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toContain('node_modules\r\n')
      expect(content).toContain('foo\n/.dsh\n')
      await mgr.remove({ name: 't9', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('two consecutive creates → /.dsh line exactly 1', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't10a', cwd: dir, createdBy: null })
      await mgr.create({ name: 't10b', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      const count = content.split('\n').filter((l) => l.trim() === '/.dsh').length
      expect(count).toBe(1)
      await mgr.remove({ name: 't10a', cwd: dir, currentDir: dir, force: true, sessionId: null })
      await mgr.remove({ name: 't10b', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('has dist/ + *.log → appends /.dsh\\n', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'dist/\n*.log\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't11', cwd: dir, createdBy: null })
      const content = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content).toBe('dist/\n*.log\n/.dsh\n')
      await mgr.remove({ name: 't11', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('has foo.dsh.bak / .dshrc → unchanged (loose semantics negative)', async () => {
    const dir = await mkTmpRepo()
    try {
      await fs.promises.writeFile(path.join(dir, '.gitignore'), 'foo.dsh.bak\n')
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 't12a', cwd: dir, createdBy: null })
      const content1 = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content1).toBe('foo.dsh.bak\n')

      await mgr.remove({ name: 't12a', cwd: dir, currentDir: dir, force: true, sessionId: null })
      await fs.promises.writeFile(path.join(dir, '.gitignore'), '.dshrc\n')
      await mgr.create({ name: 't12b', cwd: dir, createdBy: null })
      const content2 = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      expect(content2).toBe('.dshrc\n')
      await mgr.remove({ name: 't12b', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('lifecycle (V3-1)', () => {
  it('full lifecycle: create → list → status → finish → bringBack → remove → prune', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })

      const created = await mgr.create({ name: 'feature/test', cwd: dir, createdBy: 'session-1' })
      expect(created.worktree.name).toBe('feature/test')
      expect(created.worktree.state).toBe('working')

      const listed = await mgr.list(dir)
      expect(listed.worktrees).toHaveLength(1) // main 被滤，仅 feature/test
      const managedEntry = listed.worktrees.find((w) => w.name === 'feature/test')
      expect(managedEntry).toBeDefined()
      expect(managedEntry!.managed).toBe(true)
      // 回归：结果中不存在 path == repoRoot 的主 checkout 条目
      expect(listed.worktrees.some((w) => w.path === fs.realpathSync(dir))).toBe(false)

      const statusByName = await mgr.status({ name: 'feature/test', cwd: dir })
      expect(statusByName.worktree).not.toBeNull()
      expect(statusByName.worktree!.name).toBe('feature/test')

      const statusByCwd = await mgr.status({ cwd: created.worktree.path })
      expect(statusByCwd.worktree).not.toBeNull()
      expect(statusByCwd.worktree!.name).toBe('feature/test')

      const checkoutFile = path.join(created.worktree.path, 'feature.txt')
      await fs.promises.writeFile(checkoutFile, 'feature work\n')
      const finished = await mgr.finish({
        name: 'feature/test',
        message: 'feat: test feature',
        cwd: dir,
        sourceSessionId: 'session-1',
      })
      expect(finished.committed).toBe(true)
      expect(finished.name).toBe('feature/test')

      const git2 = createProcessRunner()
      await git2(['add', '.gitignore'], dir)
      await git2(['commit', '-m', 'chore: add .gitignore'], dir)

      const broughtBack = await mgr.bringBack({ name: 'feature/test', cwd: dir })
      expect(broughtBack.name).toBe('feature/test')
      expect(broughtBack.branch).toBe('feature/test')

      const statusAfterBringBack = await mgr.status({ name: 'feature/test', cwd: dir })
      expect(statusAfterBringBack.worktree!.state).toBe('brought-back')

      const removed = await mgr.remove({
        name: 'feature/test',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: 'session-1',
      })
      expect(removed.name).toBe('feature/test')

      const pruned = await mgr.prune({ cwd: dir })
      expect(pruned.pruned).toHaveLength(0)
    } finally {
      await rmTmp(dir)
    }
  })

  it('bringBack rejects when main workspace is dirty (MAIN_DIRTY)', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'dirty-test', cwd: dir, createdBy: null })

      await fs.promises.writeFile(path.join(created.worktree.path, 'file.txt'), 'work\n')
      await mgr.finish({ name: 'dirty-test', message: 'feat: work', cwd: dir, sourceSessionId: null })

      await fs.promises.writeFile(path.join(dir, 'dirty.txt'), 'dirty\n')

      await expect(mgr.bringBack({ name: 'dirty-test', cwd: dir })).rejects.toMatchObject({ code: 'MAIN_DIRTY' })

      await mgr.remove({ name: 'dirty-test', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('remove rejects IN_USE when currentDir is inside the checkout', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'in-use-test', cwd: dir, createdBy: null })

      await expect(
        mgr.remove({
          name: 'in-use-test',
          cwd: dir,
          currentDir: created.worktree.path,
          force: false,
          sessionId: null,
        }),
      ).rejects.toMatchObject({ code: 'IN_USE' })

      await mgr.remove({
        name: 'in-use-test',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: null,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('remove rejects NOT_OWNER when sessionId mismatches and force is false', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'owner-test', cwd: dir, createdBy: 'session-A' })

      await expect(
        mgr.remove({
          name: 'owner-test',
          cwd: dir,
          currentDir: dir,
          force: false,
          sessionId: 'session-B',
        }),
      ).rejects.toMatchObject({ code: 'NOT_OWNER' })

      await mgr.remove({
        name: 'owner-test',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: 'session-B',
      })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('bindExisting reuse 追加（v0.6.1, 03）', () => {
  it('跨会话 reuse → 追加 createdBy=B 记录；同会话重复 reuse 幂等', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'shared', cwd: dir, createdBy: 'session-A' })
      const checkout = created.worktree.path

      const bound = await mgr.bindExisting({
        name: 'shared',
        path: checkout,
        cwd: dir,
        createdBy: 'session-B',
      })
      expect(bound.appended).toBe(true)
      expect(bound.worktree).toMatchObject({
        name: 'shared',
        path: checkout,
        createdBy: 'session-B',
        state: 'working',
        permanent: true,
      })
      expect(bound.worktree.branch).toBe('shared')
      expect(bound.worktree.baseCommit).toBe(created.worktree.baseCommit)

      let manifest = await readManifest(dir)
      expect(manifest.version).toBe(MANIFEST_VERSION)
      expect(manifest.worktrees).toHaveLength(2)
      expect(manifest.worktrees.map((w) => w.createdBy)).toEqual(['session-A', 'session-B'])

      const again = await mgr.bindExisting({
        name: 'shared',
        path: checkout,
        cwd: dir,
        createdBy: 'session-B',
      })
      expect(again.appended).toBe(false)
      manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(2)
    } finally {
      await rmTmp(dir)
    }
  })

  it('主 checkout（主根自身）禁绑 → INVALID_INPUT', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(
        mgr.bindExisting({ name: 'main-bind', path: dir, cwd: dir, createdBy: 'session-B' }),
      ).rejects.toMatchObject({ code: 'INVALID_INPUT' })
      await expect(readManifest(dir)).rejects.toBeDefined()
    } finally {
      await rmTmp(dir)
    }
  })

  it('非受管 path（目录无 .git）→ INVALID_INPUT，不落盘', async () => {
    const dir = await mkTmpRepo()
    const plain = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-plain-'))
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(
        mgr.bindExisting({ name: 'plain', path: plain, cwd: dir, createdBy: 'session-B' }),
      ).rejects.toMatchObject({ code: 'INVALID_INPUT' })
      await expect(readManifest(dir)).rejects.toBeDefined()
    } finally {
      await rmTmp(dir)
      await rmTmp(plain)
    }
  })

  it('非法 name → INVALID_NAME', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'valid', cwd: dir, createdBy: null })
      await expect(
        mgr.bindExisting({
          name: 'bad..name',
          path: created.worktree.path,
          cwd: dir,
          createdBy: 'session-B',
        }),
      ).rejects.toMatchObject({ code: 'INVALID_NAME' })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('remove 记录级解绑（v0.6.1, 03）', () => {
  async function setupTwoRecords(): Promise<{
    dir: string
    checkout: string
    mgr: ReturnType<typeof createWorktreeManager>
    git: ReturnType<typeof createProcessRunner>
  }> {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    const created = await mgr.create({ name: 'multi', cwd: dir, createdBy: 'session-A' })
    await mgr.bindExisting({ name: 'multi', path: created.worktree.path, cwd: dir, createdBy: 'session-B' })
    return { dir, checkout: created.worktree.path, mgr, git }
  }

  it('带 createdBy=A：仅解绑 A（目录/分支/porcelain 仍在），B 再删才物理拆除', async () => {
    const { dir, checkout, mgr, git } = await setupTwoRecords()
    try {
      const removed = await mgr.remove({
        name: 'multi',
        createdBy: 'session-A',
        cwd: dir,
        currentDir: dir,
        force: false,
        sessionId: 'session-A',
      })
      expect(removed).toMatchObject({ name: 'multi', path: checkout })

      let manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].createdBy).toBe('session-B')
      expect(fs.existsSync(path.join(checkout, '.git'))).toBe(true)
      const live = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(live).toContain(checkout)

      await mgr.remove({
        name: 'multi',
        createdBy: 'session-B',
        cwd: dir,
        currentDir: dir,
        force: false,
        sessionId: 'session-B',
      })
      manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(0)
      expect(fs.existsSync(checkout)).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('不带 createdBy（命令面兼容语义）：解绑同 name 下 createdAt 最早一条', async () => {
    const { dir, checkout, mgr } = await setupTwoRecords()
    try {
      await mgr.remove({ name: 'multi', cwd: dir, currentDir: dir, force: false, sessionId: 'session-A' })
      const manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].createdBy).toBe('session-B')
      expect(fs.existsSync(checkout)).toBe(true)

      await mgr.remove({ name: 'multi', cwd: dir, currentDir: dir, force: false, sessionId: 'session-B' })
      expect((await readManifest(dir)).worktrees).toHaveLength(0)
    } finally {
      await rmTmp(dir)
    }
  })

  it('带 createdBy=B 且 sessionId=A 非 force → NOT_OWNER（鉴权语义保留）', async () => {
    const { dir, mgr } = await setupTwoRecords()
    try {
      await expect(
        mgr.remove({
          name: 'multi',
          createdBy: 'session-B',
          cwd: dir,
          currentDir: dir,
          force: false,
          sessionId: 'session-A',
        }),
      ).rejects.toMatchObject({ code: 'NOT_OWNER' })
      expect((await readManifest(dir)).worktrees).toHaveLength(2)
    } finally {
      await rmTmp(dir)
    }
  })

  it('带 createdBy 无匹配记录 → INVALID_NAME（错误码不新增）', async () => {
    const { dir, mgr } = await setupTwoRecords()
    try {
      await expect(
        mgr.remove({
          name: 'multi',
          createdBy: 'session-Z',
          cwd: dir,
          currentDir: dir,
          force: true,
          sessionId: null,
        }),
      ).rejects.toMatchObject({ code: 'INVALID_NAME' })
    } finally {
      await rmTmp(dir)
    }
  })

  it("scope='bindings-of-path'（v0.8.0 01）：忽略 createdBy，同 path 两条记录一次清光 + 物理拆除一次", async () => {
    const { dir, checkout, mgr } = await setupTwoRecords()
    try {
      const removed = await mgr.remove({
        name: 'multi',
        createdBy: 'session-ZZZ', // path 级：不匹配的记录身份也应被忽略
        scope: 'bindings-of-path',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: null,
      })
      expect(removed).toMatchObject({ name: 'multi', path: checkout })
      expect((await readManifest(dir)).worktrees).toHaveLength(0)
      expect(fs.existsSync(checkout)).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it("scope='record'（显式，命令面回归）：同 path 两条记录仍只解绑一条、createdBy 精确匹配", async () => {
    const { dir, checkout, mgr } = await setupTwoRecords()
    try {
      await mgr.remove({
        name: 'multi',
        createdBy: 'session-B',
        scope: 'record',
        cwd: dir,
        currentDir: dir,
        force: false,
        sessionId: 'session-B',
      })
      const manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].createdBy).toBe('session-A')
      expect(fs.existsSync(checkout)).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('多记录 list / listManagement（v0.6.1, 03）', () => {
  it('同 path 两条记录：/worktrees 仍逐条返回（badge 依赖），/manage 去重为 1 行（v0.8.0 01）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'dual', cwd: dir, createdBy: 'session-A' })
      const checkout = created.worktree.path
      await mgr.bindExisting({ name: 'dual', path: checkout, cwd: dir, createdBy: 'session-B' })

      const listed = await mgr.list(dir)
      const rows = listed.worktrees.filter((w) => w.path === checkout)
      expect(rows).toHaveLength(2)
      expect(rows.map((w) => w.createdBy).sort()).toEqual(['session-A', 'session-B'])
      expect(rows.every((w) => w.exists && w.managed && w.name === 'dual')).toBe(true)

      // listManagement：同 path 按 canonical path 去重 → 只出一行 + sessionCount=2
      const manage = await mgr.listManagement(dir)
      expect(manage.kind).toBe('list')
      if (manage.kind !== 'list') throw new Error('expected list result')
      const manageRows = manage.rows.filter((r) => r.path === checkout)
      expect(manageRows).toHaveLength(1)
      expect(manageRows[0]).toMatchObject({
        name: 'dual',
        path: checkout,
        createdBy: 'session-A',
        sessionCount: 2,
        status: null,
        inGitLs: true,
        dirExists: true,
        inManifest: true,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('同 path 两条仅 manifest 记录（无 porcelain）：/worktrees 补两行 exists=false', async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      const mgr = createWorktreeManager({ git })
      const created = await mgr.create({ name: 'ghostly', cwd: dir, createdBy: 'session-A' })
      const checkout = fs.realpathSync(created.worktree.path)
      await mgr.bindExisting({ name: 'ghostly', path: checkout, cwd: dir, createdBy: 'session-B' })
      // 物理移除 + git prune（porcelain 登出）但 manifest 保留两条 → 两条均 exists=false
      await fs.promises.rm(checkout, { recursive: true, force: true })
      await git(['worktree', 'prune'], fs.realpathSync(dir))

      const listed = await mgr.list(dir)
      const rows = listed.worktrees.filter((w) => w.path === checkout)
      expect(rows).toHaveLength(2)
      expect(rows.every((w) => w.exists === false)).toBe(true)
      expect(rows.map((w) => w.createdBy).sort()).toEqual(['session-A', 'session-B'])
    } finally {
      await rmTmp(dir)
    }
  })

  it('clearGhostRecord 带 createdBy 只清一条（同 name 两条 ghost 不整批清）', async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      const mgr = createWorktreeManager({ git })
      const created = await mgr.create({ name: 'g2', cwd: dir, createdBy: 'session-A' })
      const checkout = fs.realpathSync(created.worktree.path)
      await mgr.bindExisting({ name: 'g2', path: checkout, cwd: dir, createdBy: 'session-B' })
      await fs.promises.rm(checkout, { recursive: true, force: true })
      await git(['worktree', 'prune'], fs.realpathSync(dir))

      const cleared = await mgr.clearGhostRecord({
        name: 'g2',
        createdBy: 'session-A',
        cwd: dir,
        force: false,
      })
      expect(cleared).toMatchObject({ name: 'g2', path: created.worktree.path })
      const manifest = await readManifest(dir)
      expect(manifest.worktrees).toHaveLength(1)
      expect(manifest.worktrees[0].createdBy).toBe('session-B')
    } finally {
      await rmTmp(dir)
    }
  })
  it("clearGhostRecord scope='bindings-of-path'（v0.8.0 01）：同 path 两条 ghost 一次清光（忽略 createdBy）", async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      const mgr = createWorktreeManager({ git })
      const created = await mgr.create({ name: 'g3', cwd: dir, createdBy: 'session-A' })
      const checkout = fs.realpathSync(created.worktree.path)
      await mgr.bindExisting({ name: 'g3', path: checkout, cwd: dir, createdBy: 'session-B' })
      await fs.promises.rm(checkout, { recursive: true, force: true })
      await git(['worktree', 'prune'], fs.realpathSync(dir))

      const cleared = await mgr.clearGhostRecord({
        name: 'g3',
        createdBy: 'session-ZZZ', // path 级：不匹配的记录身份也应被忽略
        scope: 'bindings-of-path',
        cwd: dir,
        force: false,
      })
      expect(cleared).toMatchObject({ name: 'g3', path: created.worktree.path })
      expect((await readManifest(dir)).worktrees).toHaveLength(0)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('concurrent create (V7-1)', () => {
  it('two concurrent creates of same name: exactly one succeeds', async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      const mgr = createWorktreeManager({ git })

      const results = await Promise.allSettled([
        mgr.create({ name: 'concurrent-test', cwd: dir, createdBy: 's1' }),
        mgr.create({ name: 'concurrent-test', cwd: dir, createdBy: 's2' }),
      ])

      const succeeded = results.filter((r) => r.status === 'fulfilled')
      const failed = results.filter((r) => r.status === 'rejected')

      expect(succeeded.length).toBe(1)
      if (failed.length > 0) {
        const err = (failed[0] as PromiseRejectedResult).reason
        expect(['ALREADY_EXISTS', 'LOCK_TIMEOUT']).toContain(err.code)
      }

      const listed = await mgr.list(dir)
      const matching = listed.worktrees.filter((w) => w.name === 'concurrent-test')
      expect(matching.length).toBe(1)

      await mgr.remove({
        name: 'concurrent-test',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: null,
      })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('lock timeout (V7-2)', () => {
  it('throws LOCK_TIMEOUT when lock is held', { timeout: 10_000 }, async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      const mgr = createWorktreeManager({ git })

      const lp = path.join(dir, '.dsh', 'worktree', '.worktree.lock')
      await fs.promises.mkdir(lp, { recursive: true })

      try {
        await expect(mgr.create({ name: 'lock-test', cwd: dir, createdBy: null })).rejects.toMatchObject({
          code: 'LOCK_TIMEOUT',
        })
      } finally {
        await fs.promises.rm(lp, { recursive: true, force: true })
      }
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('bare repo', () => {
  it('create rejects INVALID_INPUT on bare repo', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-bare-'))
    try {
      const git = createProcessRunner()
      await git(['init', '--bare'], dir)

      const mgr = createWorktreeManager({ git })
      await expect(mgr.create({ name: 'bare-test', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('listManagement（v5, 02）', () => {
  const nsOf = (dir: string): string => path.join(fs.realpathSync(dir), '.dsh', 'worktree')

  it('main-root：主行(isMain/main) + 受管 healthy + 外部未受管 unmanaged，命名空间/清单标志齐全', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'm', cwd: dir, createdBy: null })
      const ext = path.join(fs.realpathSync(dir), 'wt-ext')
      await git(['worktree', 'add', '-b', 'ext-x', ext], fs.realpathSync(dir))

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      expect(result.state).toBe('main-root')
      expect(result.repoRoot).toBe(fs.realpathSync(dir))
      expect(result.dir).toBe(nsOf(dir))
      expect(result.namespaceDirExists).toBe(true)
      expect(result.manifestFileExists).toBe(true)

      const byPath = new Map(result.rows.map((r) => [r.path, r]))
      const mainRow = byPath.get(fs.realpathSync(dir))!
      expect(mainRow.isMain).toBe(true)
      expect(mainRow.status).toBe('main')
      expect(mainRow.inGitLs).toBe(true)
      expect(mainRow.dirExists).toBe(true)
      expect(mainRow.name).toBe(mainRow.branch) // 主行 name = 分支短名
      const healthy = byPath.get(fs.realpathSync(created.worktree.path))!
      expect(healthy).toMatchObject({
        name: 'm',
        managed: true,
        dirty: false,
        state: 'working',
        status: null,
        inGitLs: true,
        dirExists: true,
        inManifest: true,
        manifestDirExists: true,
      })
      expect(healthy.baseCommit).toBeTruthy()
      expect(healthy.createdAt).toBeTruthy()
      const unmanaged = byPath.get(fs.realpathSync(ext))!
      expect(unmanaged).toMatchObject({
        name: 'ext-x',
        managed: false,
        status: null,
        inGitLs: true,
        dirExists: true,
        inManifest: false,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('worktree-root：linked worktree 根调用 → state worktree-root，rows 与主根调用一致', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'w', cwd: dir, createdBy: null })
      const fromMain = await mgr.listManagement(dir)
      const fromWt = await mgr.listManagement(fs.realpathSync(created.worktree.path))
      expect(fromMain.kind).toBe('list')
      expect(fromWt.kind).toBe('list')
      if (fromMain.kind !== 'list' || fromWt.kind !== 'list') return
      expect(fromWt.state).toBe('worktree-root')
      expect(fromWt.repoRoot).toBe(fromMain.repoRoot)
      expect(fromWt.rows).toEqual(fromMain.rows)
    } finally {
      await rmTmp(dir)
    }
  })

  it('subdir：仓库子目录 → hint subdir（repoRoot/worktreeRoot 顺带附上）', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const sub = path.join(fs.realpathSync(dir), 'sub')
      await fs.promises.mkdir(sub)
      const result = await mgr.listManagement(sub)
      expect(result).toEqual({
        kind: 'hint',
        reason: 'subdir',
        cwd: sub,
        repoRoot: fs.realpathSync(dir),
        worktreeRoot: fs.realpathSync(dir),
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('not-git：非仓库目录 → hint not-git（不抛错）', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-mng-'))
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const result = await mgr.listManagement(dir)
      expect(result).toEqual({ kind: 'hint', reason: 'not-git', cwd: fs.realpathSync(dir) })
    } finally {
      await rmTmp(dir)
    }
  })

  it('not-git：假 runner 全失败 → hint not-git（零子进程路径）', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-mng-'))
    const failRunner = async () => ({
      exitCode: 128,
      signalName: null,
      stdout: '',
      stderr: 'fatal: not a git repository',
    })
    const mgr = createWorktreeManager({ git: failRunner })
    try {
      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('hint')
      if (result.kind === 'hint') expect(result.reason).toBe('not-git')
    } finally {
      await rmTmp(dir)
    }
  })

  it('bare：git init --bare 根 → hint bare（修正 endsWith .git 误判边界）', async () => {
    const base = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-mng-'))
    const git = createProcessRunner()
    const bare = path.join(base, 'repo.git')
    await git(['init', '--bare', bare], base)
    const mgr = createWorktreeManager({ git })
    try {
      const result = await mgr.listManagement(bare)
      expect(result.kind).toBe('hint')
      if (result.kind === 'hint') {
        expect(result.reason).toBe('bare')
        expect(result.repoRoot).toBe(fs.realpathSync(bare))
      }
    } finally {
      await rmTmp(base)
    }
  })

  it('git-dir：cwd 在 .git 内部 → hint git-dir', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const gitDir = path.join(fs.realpathSync(dir), '.git')
      const result = await mgr.listManagement(gitDir)
      expect(result).toEqual({ kind: 'hint', reason: 'git-dir', cwd: gitDir })
    } finally {
      await rmTmp(dir)
    }
  })

  it('ghost：rm -rf checkout + git prune 后 manifest 仍在 → status ghost', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'g', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      await fs.promises.rm(wtPath, { recursive: true, force: true })
      await git(['worktree', 'prune'], fs.realpathSync(dir))

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const ghost = result.rows.find((r) => r.name === 'g')
      expect(ghost).toBeDefined()
      expect(ghost).toMatchObject({
        status: null,
        inGitLs: false,
        dirExists: false,
        inManifest: true,
        manifestDirExists: false,
        managed: true,
        dirty: false,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('stale：rm -rf checkout 未 prune → porcelain 仍列 + prunable 原因透传 → status stale', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const created = await mgr.create({ name: 's', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      await fs.promises.rm(wtPath, { recursive: true, force: true })

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const stale = result.rows.find((r) => r.name === 's')
      expect(stale).toBeDefined()
      expect(stale).toMatchObject({
        status: 'stale',
        inGitLs: true,
        dirExists: false,
        inManifest: true,
        dirty: false,
      })
      expect(stale!.prunable).toContain('non-existent')
    } finally {
      await rmTmp(dir)
    }
  })

  it('residual：目录与 manifest 在、git 管理条目被移除 → status residual', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'r', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      const gitfile = await fs.promises.readFile(path.join(wtPath, '.git'), 'utf8')
      const adminDir = gitfile.replace(/^\s*gitdir:\s*/u, '').trim()
      await fs.promises.rm(adminDir, { recursive: true, force: true })

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const residual = result.rows.find((r) => r.name === 'r')
      expect(residual).toBeDefined()
      expect(residual).toMatchObject({
        status: 'residual',
        inGitLs: false,
        dirExists: true,
        inManifest: true,
        manifestDirExists: true,
        managed: true,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('orphan：命名空间下手造含 gitdir: .git 文件的目录（G=0 M=0 D=1）→ status orphan，relName 为名', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const ns = nsOf(dir)
      const orphanDir = path.join(ns, 'orphan-x')
      await fs.promises.mkdir(orphanDir, { recursive: true })
      await fs.promises.writeFile(path.join(orphanDir, '.git'), 'gitdir: /nonexistent/gitdir\n', 'utf8')
      const nested = path.join(ns, 'refactor', 'logging')
      await fs.promises.mkdir(nested, { recursive: true })
      await fs.promises.writeFile(path.join(nested, '.git'), 'gitdir: /nonexistent/gitdir-2\n', 'utf8')

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const orphans = result.rows.filter((r) => r.status === 'orphan')
      expect(orphans.map((r) => r.name).sort()).toEqual(['orphan-x', 'refactor/logging'])
      expect(orphans[0]).toMatchObject({
        managed: false,
        inGitLs: false,
        dirExists: true,
        inManifest: false,
        dirty: false,
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('扫描排除：点前缀/文件/无标记目录不产出孤儿，git 注册的命名空间 checkout 去重为单行', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const ns = nsOf(dir)
      const root = fs.realpathSync(dir)
      await fs.promises.mkdir(path.join(ns, '.worktree.lock'), { recursive: true })
      await fs.promises.writeFile(path.join(ns, '.carry-7.patch'), 'diff\n', 'utf8')
      await fs.promises.writeFile(path.join(ns, 'manifest.json.tmp-42'), '{}', 'utf8')
      await fs.promises.mkdir(path.join(ns, 'plain-dir', 'deep'), { recursive: true })
      await fs.promises.writeFile(path.join(ns, 'plain-dir', 'deep', 'f.txt'), 'x', 'utf8')
      // 真实 git 注册于命名空间内（porcelain 命中 → 与磁盘扫描去重成单行，prefix-managed）
      await git(['worktree', 'add', '-b', 'reg-b', path.join(ns, 'reg')], root)
      const orphanDir = path.join(ns, 'orphan-y')
      await fs.promises.mkdir(orphanDir, { recursive: true })
      await fs.promises.writeFile(path.join(orphanDir, '.git'), 'gitdir: /nonexistent\n', 'utf8')

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const orphanNames = result.rows.filter((r) => r.status === 'orphan').map((r) => r.name)
      expect(orphanNames).toEqual(['orphan-y'])
      const regRows = result.rows.filter((r) => r.path === path.join(ns, 'reg'))
      expect(regRows).toHaveLength(1)
      expect(regRows[0]).toMatchObject({ managed: true, inManifest: false, status: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('locked：git worktree lock 后 → status locked-overlay + locked true', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'l', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      await git(['worktree', 'lock', wtPath], fs.realpathSync(dir))

      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      const locked = result.rows.find((r) => r.name === 'l')
      expect(locked).toMatchObject({ locked: true, status: 'locked-overlay' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('unborn：git init 未 commit 仓库 → main 行 head null 正常展示', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-mng-'))
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      await git(['init', '-b', 'main'], dir)
      const result = await mgr.listManagement(dir)
      expect(result.kind).toBe('list')
      if (result.kind !== 'list') return
      expect(result.state).toBe('main-root')
      expect(result.rows).toHaveLength(1)
      const main = result.rows[0]!
      expect(main.isMain).toBe(true)
      expect(main.status).toBe('main')
      expect(main.head).toBeNull() // unborn HEAD 全 0 oid 归一
      expect(main.branch).toBeTruthy()
      expect(main.dirExists).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('与 manager.list 交叉一致：healthy 行 name/path/branch 对齐 list 输出', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const created = await mgr.create({ name: 'x', cwd: dir, createdBy: null })
      const listed = await mgr.list(dir)
      const manage = await mgr.listManagement(dir)
      expect(manage.kind).toBe('list')
      if (manage.kind !== 'list') return
      const wtPath = fs.realpathSync(created.worktree.path)
      const listRow = listed.worktrees.find((w) => w.path === wtPath)!
      const manageRow = manage.rows.find((r) => r.path === wtPath)!
      expect(manageRow.name).toBe(listRow.name)
      expect(manageRow.branch).toBe(listRow.branch)
      expect(manageRow.managed).toBe(listRow.managed)
      expect(manageRow.dirty).toBe(listRow.dirty)
      expect(manageRow.state).toBe(listRow.state)
    } finally {
      await rmTmp(dir)
    }
  })
})

const nsDir = (dir: string): string => path.join(fs.realpathSync(dir), '.dsh', 'worktree')

describe('removeExternal（v5, 03：删除未受管外部 git worktree）', () => {
  it('成功：porcelain 登出 + 目录消失 + 分支保留 + manifest 无条目（不删分支不写 manifest）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const root = fs.realpathSync(dir)
      const extPath = path.join(root, 'ext-x')
      await git(['worktree', 'add', '-b', 'ext/x', extPath], root)
      const canonicalExt = fs.realpathSync(extPath)

      const result = await mgr.removeExternal({ path: extPath, cwd: root, currentDir: root, force: false })
      expect(result.path).toBe(canonicalExt)
      // porcelain 登出（git worktree remove 即时生效）
      const porcelain = (await git(['worktree', 'list', '--porcelain'], root)).stdout
      expect(porcelain).not.toContain(extPath)
      await expect(fs.promises.stat(extPath)).rejects.toMatchObject({ code: 'ENOENT' })
      const branch = await git(['for-each-ref', 'refs/heads/ext/x'], root)
      expect(branch.stdout).toContain('refs/heads/ext/x')
    } finally {
      await rmTmp(dir)
    }
  })

  it('dirty 无 force → NEEDS_FORCE；force=true → 删除成功', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const root = fs.realpathSync(dir)
      const extPath = path.join(root, 'ext-dirty')
      await git(['worktree', 'add', '-b', 'ext/dirty', extPath], root)
      await fs.promises.writeFile(path.join(extPath, 'dirty.txt'), 'x\n', 'utf8')
      const canonicalExt = fs.realpathSync(extPath)

      await expect(
        mgr.removeExternal({ path: extPath, cwd: root, currentDir: root, force: false }),
      ).rejects.toMatchObject({ code: 'NEEDS_FORCE' })

      const forced = await mgr.removeExternal({ path: extPath, cwd: root, currentDir: root, force: true })
      expect(forced.path).toBe(canonicalExt)
      await expect(fs.promises.stat(extPath)).rejects.toMatchObject({ code: 'ENOENT' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('path === repoRoot → INVALID_INPUT（主 checkout 禁删，manager 层兜底）', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      await expect(
        mgr.removeExternal({ path: fs.realpathSync(dir), cwd: dir, currentDir: dir, force: true }),
      ).rejects.toMatchObject({ code: 'INVALID_INPUT' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('不在 porcelain（非在线 checkout）→ INVALID_NAME', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      await expect(
        mgr.removeExternal({ path: path.join(dir, 'never-existed'), cwd: dir, currentDir: dir, force: false }),
      ).rejects.toMatchObject({ code: 'INVALID_NAME' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('currentDir 位于该 checkout 内 → IN_USE（force 不可绕过）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const root = fs.realpathSync(dir)
      const extPath = path.join(root, 'ext-inuse')
      await git(['worktree', 'add', '-b', 'ext/inuse', extPath], root)

      await expect(
        mgr.removeExternal({ path: extPath, cwd: root, currentDir: extPath, force: true }),
      ).rejects.toMatchObject({ code: 'IN_USE' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('评审 F3：manifest 有记录的受管路径以 kind=external 发送 → INVALID_INPUT（锁内 manifest 交叉重验，防跨 kind 绕过 managed 语义）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const root = fs.realpathSync(dir)
      const created = await mgr.create({ name: 'mg-x', cwd: dir, createdBy: null })
      const mgrPath = fs.realpathSync(created.worktree.path)
      // porcelain 在 + manifest 有记录：external 类别伪造/误发 → 拒绝，绝不误删受管 checkout
      await expect(
        mgr.removeExternal({ path: mgrPath, cwd: root, currentDir: root, force: true }),
      ).rejects.toMatchObject({ code: 'INVALID_INPUT' })
      expect((await fs.promises.stat(mgrPath)).isDirectory()).toBe(true)
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'mg-x')).toBe(true)
      await mgr.remove({ name: 'mg-x', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('fake：argv 序列断言 —— clean 无 force → [worktree remove p]；force → [worktree remove --force p]', async () => {
    const dir = await mkTmpRepo()
    const root = fs.realpathSync(dir)
    const extPath = path.join(root, 'ext-fake')
    const calls: string[][] = []
    const fake = async (args: string[]) => {
      calls.push(args)
      if (args[0] === 'rev-parse' && args.includes('--git-common-dir')) {
        return { exitCode: 0, signalName: null, stdout: path.join(root, '.git') + '\n', stderr: '' }
      }
      if (args[0] === 'worktree' && args[1] === 'list') {
        return {
          exitCode: 0,
          signalName: null,
          stdout:
            `worktree ${root}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/main\n\n` +
            `worktree ${extPath}\nHEAD ${'b'.repeat(40)}\nbranch refs/heads/ext/x\n\n`,
          stderr: '',
        }
      }
      return { exitCode: 0, signalName: null, stdout: '', stderr: '' }
    }
    const mgr = createWorktreeManager({ git: fake as unknown as GitRunner })
    await mgr.removeExternal({ path: extPath, cwd: dir, currentDir: root, force: false })
    expect(calls).toContainEqual(['worktree', 'remove', extPath])
    calls.length = 0
    await mgr.removeExternal({ path: extPath, cwd: dir, currentDir: root, force: true })
    expect(calls).toContainEqual(['worktree', 'remove', '--force', extPath])
  })
})

describe('purgeOrphanDir（v5, 03：删除 .dsh/worktree/ 下孤儿目录）', () => {
  it('成功：含 gitdir: .git 文件的孤儿目录被递归删除，返回 canonical path', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const ns = nsDir(dir)
      const orphan = path.join(ns, 'orphan-z')
      await fs.promises.mkdir(orphan, { recursive: true })
      await fs.promises.writeFile(path.join(orphan, '.git'), 'gitdir: /nonexistent\n', 'utf8')
      const canonicalOrphan = fs.realpathSync(orphan)

      const result = await mgr.purgeOrphanDir({ path: orphan, cwd: dir })
      expect(result.path).toBe(canonicalOrphan)
      await expect(fs.promises.stat(orphan)).rejects.toMatchObject({ code: 'ENOENT' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('越界路径（命名空间之外）→ INVALID_INPUT，目录未删', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const victim = path.join(dir, 'victim-out')
      await fs.promises.mkdir(victim)
      await fs.promises.writeFile(path.join(victim, 'keep.txt'), 'x\n', 'utf8')
      await expect(mgr.purgeOrphanDir({ path: victim, cwd: dir })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
      expect(await fs.promises.readFile(path.join(victim, 'keep.txt'), 'utf8')).toBe('x\n')
    } finally {
      await rmTmp(dir)
    }
  })

  it('symlink 穿越：ns 内 symlink → 外部目录 → INVALID_INPUT，外部目录未删', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const ns = nsDir(dir)
      await fs.promises.mkdir(ns, { recursive: true })
      const victim = path.join(dir, 'victim-secret')
      await fs.promises.mkdir(victim)
      await fs.promises.writeFile(path.join(victim, 'secret.txt'), 's\n', 'utf8')
      const link = path.join(ns, 'evil-link')
      await fs.promises.symlink(victim, link)

      await expect(mgr.purgeOrphanDir({ path: link, cwd: dir })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
      // canonical 解析到真实目标 → isWithin 拒绝，外部目录完好
      expect(await fs.promises.readFile(path.join(victim, 'secret.txt'), 'utf8')).toBe('s\n')
    } finally {
      await rmTmp(dir)
    }
  })

  it('目标为命名空间内文件（manifest.json）→ INVALID_INPUT，文件保留', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      await mgr.create({ name: 'mk-m', cwd: dir, createdBy: null })
      const manifestFile = path.join(nsDir(dir), 'manifest.json')
      await expect(mgr.purgeOrphanDir({ path: manifestFile, cwd: dir })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
      expect((await fs.promises.stat(manifestFile)).isFile()).toBe(true)
      await mgr.remove({ name: 'mk-m', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('clearGhostRecord（v5, 03：清除仅 manifest 记录 / residual force 删目录）', () => {
  it('ghost：checkout 已 rm + git prune → 仅清记录成功，removedDir=false', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'gh-1', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      await fs.promises.rm(wtPath, { recursive: true, force: true })
      await git(['worktree', 'prune'], fs.realpathSync(dir))

      const result = await mgr.clearGhostRecord({ name: 'gh-1', cwd: dir, force: false })
      expect(result.name).toBe('gh-1')
      expect(result.removedDir).toBe(false)
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'gh-1')).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('residual：目录在、git 不认 → 无 force NEEDS_FORCE（目录与记录都在）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'gh-2', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      const gitfile = await fs.promises.readFile(path.join(wtPath, '.git'), 'utf8')
      const adminDir = gitfile.replace(/^\s*gitdir:\s*/u, '').trim()
      await fs.promises.rm(adminDir, { recursive: true, force: true })

      await expect(mgr.clearGhostRecord({ name: 'gh-2', cwd: dir, force: false })).rejects.toMatchObject({
        code: 'NEEDS_FORCE',
      })
      expect((await fs.promises.stat(wtPath)).isDirectory()).toBe(true)
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'gh-2')).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('residual force → 目录 + 记录双清，removedDir=true', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'gh-3', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      const gitfile = await fs.promises.readFile(path.join(wtPath, '.git'), 'utf8')
      const adminDir = gitfile.replace(/^\s*gitdir:\s*/u, '').trim()
      await fs.promises.rm(adminDir, { recursive: true, force: true })

      const result = await mgr.clearGhostRecord({ name: 'gh-3', cwd: dir, force: true })
      expect(result.removedDir).toBe(true)
      await expect(fs.promises.stat(wtPath)).rejects.toMatchObject({ code: 'ENOENT' })
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'gh-3')).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('不存在名 → INVALID_NAME', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      await expect(mgr.clearGhostRecord({ name: 'no-such', cwd: dir, force: false })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('live（受管在线）→ IN_USE（锁内重验；真实受管删除应走 remove）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'live-1', cwd: dir, createdBy: null })
      await expect(mgr.clearGhostRecord({ name: 'live-1', cwd: dir, force: true })).rejects.toMatchObject({
        code: 'IN_USE',
      })
      expect((await fs.promises.stat(fs.realpathSync(created.worktree.path))).isDirectory()).toBe(true)
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'live-1')).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('评审 F1：manifest 记录指向 ns 外现存目录 + force → INVALID_INPUT（围栏拒绝），外部目录完好', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const ns = nsDir(dir)
      await fs.promises.mkdir(ns, { recursive: true })
      const victim = path.join(dir, 'victim-out')
      await fs.promises.mkdir(victim)
      await fs.promises.writeFile(path.join(victim, 'keep.txt'), 'x\n', 'utf8')
      await fs.promises.writeFile(
        path.join(ns, 'manifest.json'),
        `${JSON.stringify(
          {
            version: MANIFEST_VERSION,
            worktrees: [
              {
                name: 'evil-out',
                path: victim,
                branch: 'evil',
                baseCommit: 'b',
                createdAt: '2026-09-07T00:00:00.000Z',
                createdBy: null,
                state: 'working',
                permanent: true,
              },
            ],
          },
          null,
          2,
        )}\n`,
        'utf8',
      )

      await expect(mgr.clearGhostRecord({ name: 'evil-out', cwd: dir, force: true })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
      expect(await fs.promises.readFile(path.join(victim, 'keep.txt'), 'utf8')).toBe('x\n')
    } finally {
      await rmTmp(dir)
    }
  })

  it('评审 F1：manifest 路径为 ns 内 symlink → 外部目录 → force → INVALID_INPUT（canonical 解析穿越被围栏拒绝），外部完好', async () => {
    const dir = await mkTmpRepo()
    const mgr = createWorktreeManager({ git: createProcessRunner() })
    try {
      const ns = nsDir(dir)
      await fs.promises.mkdir(ns, { recursive: true })
      const victim = path.join(dir, 'victim-secret')
      await fs.promises.mkdir(victim)
      await fs.promises.writeFile(path.join(victim, 'secret.txt'), 's\n', 'utf8')
      const link = path.join(ns, 'evil-link')
      await fs.promises.symlink(victim, link)
      await fs.promises.writeFile(
        path.join(ns, 'manifest.json'),
        `${JSON.stringify(
          {
            version: MANIFEST_VERSION,
            worktrees: [
              {
                name: 'evil-link',
                path: link,
                branch: 'evil',
                baseCommit: 'b',
                createdAt: '2026-09-07T00:00:00.000Z',
                createdBy: null,
                state: 'working',
                permanent: true,
              },
            ],
          },
          null,
          2,
        )}\n`,
        'utf8',
      )

      await expect(mgr.clearGhostRecord({ name: 'evil-link', cwd: dir, force: true })).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      })
      // canonical 解析到真实目标 → isWithin 拒绝，外部目录完好
      expect(await fs.promises.readFile(path.join(victim, 'secret.txt'), 'utf8')).toBe('s\n')
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('prune 修订（v5, 03：先真 git prune 再清 manifest；向后增强）', () => {
  it('stale：checkout 已 rm 未 prune → mgr.prune 真 git prune 登出 + manifest 清 + 幂等', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'stale-1', cwd: dir, createdBy: null })
      const wtPath = fs.realpathSync(created.worktree.path)
      await fs.promises.rm(wtPath, { recursive: true, force: true })
      // porcelain 仍列（stale/prunable 前置态）
      expect((await git(['worktree', 'list', '--porcelain'], fs.realpathSync(dir))).stdout).toContain(wtPath)

      const result = await mgr.prune({ cwd: dir })
      expect(result.pruned).toEqual(['stale-1'])
      expect((await git(['worktree', 'list', '--porcelain'], fs.realpathSync(dir))).stdout).not.toContain(wtPath)
      const manifest = JSON.parse(await fs.promises.readFile(path.join(nsDir(dir), 'manifest.json'), 'utf8'))
      expect(manifest.worktrees.some((e: { name: string }) => e.name === 'stale-1')).toBe(false)
      const again = await mgr.prune({ cwd: dir })
      expect(again.pruned).toEqual([])
    } finally {
      await rmTmp(dir)
    }
  })

  it('真 git worktree prune 被调用（recording runner argv 断言）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const calls: string[][] = []
    const recording = async (args: string[], cwd: string, signal?: AbortSignal) => {
      calls.push(args)
      return git(args, cwd, signal)
    }
    const mgr = createWorktreeManager({ git: recording as unknown as GitRunner })
    try {
      await mgr.prune({ cwd: dir })
      expect(calls.some((a) => a[0] === 'worktree' && a[1] === 'prune')).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('lookup（v0.9.0, 02）', () => {
  it('create 后按 checkout 路径 lookup：精确命中（entry 与 path 均 canonical）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'feature/login', cwd: dir, createdBy: 'session-A' })
      const hit = await mgr.lookup({ cwd: created.worktree.path })
      expect(hit).not.toBeNull()
      expect(hit?.entry.name).toBe('feature/login')
      expect(hit?.path).toBe(fs.realpathSync(created.worktree.path))
      expect(hit?.entry.path).toBe(fs.realpathSync(created.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  // 口径说明：本用例传的是 checkout **根**（= 记录 path），断言 canonical 精确命中。
  it('checkout 根（非子目录）lookup：resolveRepoRoot 求根后仍命中同一记录', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'sub/dir', cwd: dir, createdBy: 'session-A' })
      const hit = await mgr.lookup({ cwd: created.worktree.path })
      expect(hit).not.toBeNull()
      expect(hit?.entry.branch).toBe(created.worktree.branch)
    } finally {
      await rmTmp(dir)
    }
  })

  // lookup 只做 canonical 精确命中，不做 isWithin 子树命中；转红说明匹配口径被改成了子树匹配。
  it('canonical 精确命中：checkout 子目录 → null', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'nested-probe', cwd: dir, createdBy: 'session-A' })
      const nested = path.join(created.worktree.path, 'nested')
      await fs.promises.mkdir(nested)
      await expect(mgr.lookup({ cwd: nested })).resolves.toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('主工作区 lookup：不在 manifest → null', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'only-wt', cwd: dir, createdBy: 'session-A' })
      expect(await mgr.lookup({ cwd: dir })).toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('同 path 双绑定 lookup：取 createdAt 最早的 session-A', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'dual', cwd: dir, createdBy: 'session-A' })
      const checkout = created.worktree.path
      await mgr.bindExisting({ name: 'dual', path: checkout, cwd: dir, createdBy: 'session-B' })
      const hit = await mgr.lookup({ cwd: checkout })
      expect(hit?.entry.createdBy).toBe('session-A')
    } finally {
      await rmTmp(dir)
    }
  })

  it('非 git cwd：manager 抛 GIT_FAILED（兜底归一由 host seam 负责）', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-nongit-'))
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(mgr.lookup({ cwd: dir })).rejects.toMatchObject({ code: 'GIT_FAILED' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('损坏 manifest：lookup 抛 MANIFEST_CORRUPT', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const ns = path.join(fs.realpathSync(dir), '.dsh', 'worktree')
      await fs.promises.mkdir(ns, { recursive: true })
      await fs.promises.writeFile(
        path.join(ns, 'manifest.json'),
        JSON.stringify({ version: MANIFEST_VERSION + 999, worktrees: [] }),
        'utf8',
      )
      await expect(mgr.lookup({ cwd: dir })).rejects.toMatchObject({ code: 'MANIFEST_CORRUPT' })
    } finally {
      await rmTmp(dir)
    }
  })

  it('从未 create 的仓库：lookup 返回 null，且不建 .dsh、不产生写锁', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      expect(await mgr.lookup({ cwd: dir })).toBeNull()
      expect(fs.existsSync(path.join(dir, '.dsh'))).toBe(false)
      expect(fs.existsSync(path.join(dir, '.dsh', 'worktree', '.worktree.lock'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('lookupBySession（v0.10.0, 05）', () => {
  it('create 后按 createdBy 命中唯一记录', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'feature/login', cwd: dir, createdBy: 'session-A' })
      const hit = await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })
      expect(hit).not.toBeNull()
      expect(hit?.entry.createdBy).toBe('session-A')
      expect(hit?.entry.state).toBe('working')
      expect(hit?.path).toBe(fs.realpathSync(created.worktree.path))
      expect(hit?.entry.path).toBe(fs.realpathSync(created.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  it('同会话两个 worktree → 取 createdAt 最晚那条', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const first = await mgr.create({ name: 'early', cwd: dir, createdBy: 'session-A' })
      const second = await mgr.create({ name: 'late', cwd: dir, createdBy: 'session-A' })
      const manifest = await readManifest(dir)
      const early = manifest.worktrees.find((w: { name: string }) => w.name === 'early')
      const late = manifest.worktrees.find((w: { name: string }) => w.name === 'late')
      if (early === undefined || late === undefined) throw new Error('manifest 缺少 early/late 记录')
      early.createdAt = '2026-01-01T00:00:00.000Z'
      late.createdAt = '2026-06-01T00:00:00.000Z'
      await fs.promises.writeFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), JSON.stringify(manifest), 'utf8')

      const hit = await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })
      expect(hit?.entry.name).toBe('late')
      expect(hit?.path).toBe(fs.realpathSync(second.worktree.path))
      expect(hit?.path).not.toBe(fs.realpathSync(first.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  it('state 被改为 brought-back → 不命中（null）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'gone', cwd: dir, createdBy: 'session-A' })
      const manifest = await readManifest(dir)
      manifest.worktrees[0].state = 'brought-back'
      await fs.promises.writeFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), JSON.stringify(manifest), 'utf8')

      expect(await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })).toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('无任何记录（从未 create）→ null，且不建 .dsh、不产生写锁', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      expect(await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })).toBeNull()
      expect(fs.existsSync(path.join(dir, '.dsh'))).toBe(false)
      expect(fs.existsSync(path.join(dir, '.dsh', 'worktree', '.worktree.lock'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('B4b: manifest 存在但全是他人记录 → null', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'mine', cwd: dir, createdBy: 'session-A' })
      expect(await mgr.lookupBySession({ cwd: dir, sessionId: 'session-B' })).toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('createdBy 为 null 的记录（未绑定）→ null', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'unbound', cwd: dir, createdBy: null })
      expect(await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })).toBeNull()
    } finally {
      await rmTmp(dir)
    }
  })

  it('同 (path, session-A) 二次 bindExisting 幂等 → 仍命中该 path', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'dual', cwd: dir, createdBy: 'session-A' })
      const checkout = created.worktree.path
      await mgr.bindExisting({ name: 'dual', path: checkout, cwd: dir, createdBy: 'session-A' })
      await mgr.bindExisting({ name: 'dual', path: checkout, cwd: dir, createdBy: 'session-A' })

      const manifest = await readManifest(dir)
      expect(manifest.worktrees.filter((w: { createdBy: string | null }) => w.createdBy === 'session-A')).toHaveLength(
        1,
      )

      const hit = await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })
      expect(hit?.path).toBe(fs.realpathSync(checkout))
    } finally {
      await rmTmp(dir)
    }
  })

  it('createdAt 缺失视为最晚 → 返回缺 createdAt 那条（compareByCreatedAt 既有口径）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await mgr.create({ name: 'dated', cwd: dir, createdBy: 'session-A' })
      const second = await mgr.create({ name: 'undated', cwd: dir, createdBy: 'session-A' })
      const manifest = await readManifest(dir)
      const dated = manifest.worktrees.find((w: { name: string }) => w.name === 'dated')
      const undated = manifest.worktrees.find((w: { name: string }) => w.name === 'undated')
      if (dated === undefined || undated === undefined) throw new Error('manifest 缺少 dated/undated 记录')
      dated.createdAt = '2026-06-01T00:00:00.000Z'
      delete undated.createdAt
      await fs.promises.writeFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), JSON.stringify(manifest), 'utf8')

      const hit = await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })
      expect(hit?.entry.name).toBe('undated')
      expect(hit?.path).toBe(fs.realpathSync(second.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  it('B7b: createdAt 并列（同值）→ 保留 manifest 原序在前者', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const first = await mgr.create({ name: 'tie-first', cwd: dir, createdBy: 'session-A' })
      await mgr.create({ name: 'tie-second', cwd: dir, createdBy: 'session-A' })
      const manifest = await readManifest(dir)
      for (const w of manifest.worktrees) w.createdAt = '2026-06-01T00:00:00.000Z'
      await fs.promises.writeFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), JSON.stringify(manifest), 'utf8')

      const hit = await mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })
      expect(hit?.entry.name).toBe('tie-first')
      expect(hit?.path).toBe(fs.realpathSync(first.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  it('cwd 为 checkout 内子目录 → 仍命中同一记录（resolveRepoRoot 上溯）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'nested-probe', cwd: dir, createdBy: 'session-A' })
      const nested = path.join(created.worktree.path, 'nested')
      await fs.promises.mkdir(nested)
      const hit = await mgr.lookupBySession({ cwd: nested, sessionId: 'session-A' })
      expect(hit?.path).toBe(fs.realpathSync(created.worktree.path))
    } finally {
      await rmTmp(dir)
    }
  })

  it('cwd 为非 git 目录 → rejects GIT_FAILED（兜底归一由 host seam 负责）', async () => {
    const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-nongit-'))
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      await expect(mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })).rejects.toMatchObject({
        code: 'GIT_FAILED',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('manifest 损坏（version 不匹配）→ rejects MANIFEST_CORRUPT', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const ns = path.join(fs.realpathSync(dir), '.dsh', 'worktree')
      await fs.promises.mkdir(ns, { recursive: true })
      await fs.promises.writeFile(
        path.join(ns, 'manifest.json'),
        JSON.stringify({ version: MANIFEST_VERSION + 999, worktrees: [] }),
        'utf8',
      )
      await expect(mgr.lookupBySession({ cwd: dir, sessionId: 'session-A' })).rejects.toMatchObject({
        code: 'MANIFEST_CORRUPT',
      })
    } finally {
      await rmTmp(dir)
    }
  })

  it('回归——多记录场景下 mgr.lookup 仍取 createdAt 最早（本模块未改既有语义）', async () => {
    const dir = await mkTmpRepo()
    try {
      const mgr = createWorktreeManager({ git: createProcessRunner() })
      const created = await mgr.create({ name: 'dual', cwd: dir, createdBy: 'session-A' })
      const checkout = created.worktree.path
      await mgr.bindExisting({ name: 'dual', path: checkout, cwd: dir, createdBy: 'session-B' })
      const hit = await mgr.lookup({ cwd: checkout })
      expect(hit?.entry.createdBy).toBe('session-A')
    } finally {
      await rmTmp(dir)
    }
  })
})
