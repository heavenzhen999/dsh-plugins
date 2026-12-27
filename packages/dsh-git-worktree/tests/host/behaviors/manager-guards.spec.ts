/**
 * manager-guards.spec.ts —— create 的守卫与锁降级路径（只补真空，不改既有断言）。
 * 覆盖：路径超长、目录已存在、分支已存在、`git worktree add` 非零退出、陈旧锁接管。
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createWorktreeManager } from '../../../src/host/behaviors/manager.ts'
import { createProcessRunner, type GitRunner } from '../../../src/host/behaviors/git.ts'

async function mkTmpRepo(): Promise<string> {
  return initRepo(await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-guard-')))
}

async function initRepo(dir: string): Promise<string> {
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

describe('create 入参守卫', () => {
  it('名字产生的 checkout 路径超 240 字符 → INVALID_NAME，且不落 checkout / manifest', async () => {
    const dir = await mkTmpRepo()
    try {
      const name = `a${'b'.repeat(98)}z`
      let repo = dir
      while (path.join(repo, '.dsh', 'worktree', name).length <= 240) {
        repo = path.join(repo, 'n'.repeat(60))
        await fs.promises.mkdir(repo)
      }
      const deep = await initRepo(repo)
      const mgr = createWorktreeManager({ git: createProcessRunner() })

      await expect(mgr.create({ name, cwd: deep, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
        message: expect.stringContaining('exceeding 240 characters'),
      })
      expect(fs.existsSync(path.join(deep, '.dsh', 'worktree', name))).toBe(false)
      expect(fs.existsSync(path.join(deep, '.dsh', 'worktree', 'manifest.json'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('目标 checkout 目录已存在 → ALREADY_EXISTS（目录冲突先于 manifest 检查）', async () => {
    const dir = await mkTmpRepo()
    try {
      const name = 'occupied-dir'
      await fs.promises.mkdir(path.join(dir, '.dsh', 'worktree', name), { recursive: true })
      const mgr = createWorktreeManager({ git: createProcessRunner() })

      await expect(mgr.create({ name, cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'ALREADY_EXISTS',
        message: expect.stringContaining('a directory already exists at'),
      })
      expect(fs.existsSync(path.join(dir, '.dsh', 'worktree', 'manifest.json'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('create 上游失败', () => {
  it('同名分支已存在 → GIT_FAILED（worktree add 失败，不落 manifest）', async () => {
    const dir = await mkTmpRepo()
    try {
      const git = createProcessRunner()
      await git(['branch', 'taken-branch'], dir)
      const mgr = createWorktreeManager({ git })

      await expect(mgr.create({ name: 'taken-branch', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'GIT_FAILED',
      })
      expect(fs.existsSync(path.join(dir, '.dsh', 'worktree', 'manifest.json'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('git 子进程非零退出（worktree add）→ GIT_FAILED，锁已释放', async () => {
    const dir = await mkTmpRepo()
    try {
      const real = createProcessRunner()
      const failing: GitRunner = async (args, cwd, signal) =>
        args[0] === 'worktree' && args[1] === 'add'
          ? { exitCode: 128, signalName: null, stdout: '', stderr: 'fatal: could not create work tree dir' }
          : real(args, cwd, signal)
      const mgr = createWorktreeManager({ git: failing })

      await expect(mgr.create({ name: 'add-fails', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'GIT_FAILED',
      })
      expect(fs.existsSync(path.join(dir, '.dsh', 'worktree', '.worktree.lock'))).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('锁降级：陈旧锁接管', () => {
  it('锁目录 mtime 超过孤儿时限 → 接管并完成创建，锁目录清除', async () => {
    const dir = await mkTmpRepo()
    try {
      const lockDir = path.join(dir, '.dsh', 'worktree', '.worktree.lock')
      await fs.promises.mkdir(lockDir, { recursive: true })
      const stale = new Date(Date.now() - 5 * 60_000)
      await fs.promises.utimes(lockDir, stale, stale)
      const mgr = createWorktreeManager({ git: createProcessRunner() })

      const result = await mgr.create({ name: 'stale-lock', cwd: dir, createdBy: null })

      expect(result.worktree.name).toBe('stale-lock')
      expect(fs.existsSync(lockDir)).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })
})
