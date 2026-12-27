import { describe, it, expect, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createWorktreeManager } from '../../../src/host/behaviors/manager.ts'
import { createProcessRunner } from '../../../src/host/behaviors/git.ts'
import { GIT_WORKTREE_API } from '../../../src/shared/protocol.ts'

async function mkTmpRepo(): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-smoke-'))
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

describe('V3-2 full lifecycle smoke', () => {
  it('create → list → status → finish → bringBack (MAIN_DIRTY reject → success) → carry → remove (IN_USE / NOT_OWNER / --force) → prune', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      const created = await mgr.create({ name: 'feature/login', cwd: dir, createdBy: 'smoke-session' })
      expect(created.repoRoot).toBe(fs.realpathSync(dir))
      expect(created.worktree.name).toBe('feature/login')
      expect(created.worktree.branch).toBe('feature/login')
      expect(created.worktree.state).toBe('working')
      expect(created.worktree.permanent).toBe(true)
      await expect(fs.promises.stat(created.worktree.path)).resolves.toBeTruthy()

      const listed = await mgr.list(dir)
      expect(listed.worktrees.length).toBeGreaterThanOrEqual(1)
      const found = listed.worktrees.find((w) => w.name === 'feature/login')
      expect(found).toBeDefined()
      expect(found!.exists).toBe(true)

      const statusByName = await mgr.status({ name: 'feature/login', cwd: dir })
      expect(statusByName.worktree).not.toBeNull()
      expect(statusByName.worktree!.name).toBe('feature/login')

      const statusByCwd = await mgr.status({ cwd: created.worktree.path })
      expect(statusByCwd.worktree).not.toBeNull()
      expect(statusByCwd.worktree!.name).toBe('feature/login')

      const checkoutFile = path.join(created.worktree.path, 'login.ts')
      await fs.promises.writeFile(checkoutFile, 'export function login() {}\n')
      const finished = await mgr.finish({
        name: 'feature/login',
        message: 'feat: login feature',
        cwd: dir,
        sourceSessionId: 'smoke-session',
      })
      expect(finished.committed).toBe(true)
      expect(finished.name).toBe('feature/login')
      expect(finished.commitOid).toBeTruthy()

      await fs.promises.writeFile(path.join(dir, 'main-dirty.txt'), 'dirty\n')
      await expect(mgr.bringBack({ name: 'feature/login', cwd: dir })).rejects.toMatchObject({ code: 'MAIN_DIRTY' })

      const git2 = createProcessRunner()
      await git2(['add', 'main-dirty.txt', '.gitignore'], dir)
      await git2(['commit', '-m', 'chore: dirty in main'], dir)
      const broughtBack = await mgr.bringBack({ name: 'feature/login', cwd: dir })
      expect(broughtBack.name).toBe('feature/login')
      expect(broughtBack.branch).toBe('feature/login')
      expect(broughtBack.mainHead).toBeTruthy()
      const statusAfter = await mgr.status({ name: 'feature/login', cwd: dir })
      expect(statusAfter.worktree!.state).toBe('brought-back')

      await fs.promises.writeFile(path.join(dir, 'README.md'), 'updated init\n')
      await fs.promises.writeFile(path.join(dir, 'untracked.txt'), 'new file\n')
      const carried = await mgr.create({
        name: 'carry-test',
        cwd: dir,
        createdBy: null,
        includeUncommitted: true,
      })
      const carriedFile = path.join(carried.worktree.path, 'untracked.txt')
      await expect(fs.promises.readFile(carriedFile, 'utf8')).resolves.toBe('new file\n')
      const carriedReadme = path.join(carried.worktree.path, 'README.md')
      await expect(fs.promises.readFile(carriedReadme, 'utf8')).resolves.toBe('updated init\n')
      await mgr.remove({ name: 'carry-test', cwd: dir, currentDir: dir, force: true, sessionId: null })

      await expect(
        mgr.remove({
          name: 'feature/login',
          cwd: dir,
          currentDir: created.worktree.path,
          force: false,
          sessionId: 'smoke-session',
        }),
      ).rejects.toMatchObject({ code: 'IN_USE' })

      await expect(
        mgr.remove({
          name: 'feature/login',
          cwd: dir,
          currentDir: dir,
          force: false,
          sessionId: 'other-session',
        }),
      ).rejects.toMatchObject({ code: 'NOT_OWNER' })

      const removed = await mgr.remove({
        name: 'feature/login',
        cwd: dir,
        currentDir: dir,
        force: true,
        sessionId: 'other-session',
      })
      expect(removed.name).toBe('feature/login')
      await expect(fs.promises.stat(created.worktree.path)).rejects.toThrow()

      const pruned = await mgr.prune({ cwd: dir })
      expect(pruned.pruned).toHaveLength(0)
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('reserved names rejected in smoke context', () => {
  it('create "manifest" → INVALID_NAME (no checkout or manifest side effects)', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await expect(mgr.create({ name: 'manifest', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })

      await expect(fs.promises.stat(path.join(dir, '.dsh', 'worktree', 'manifest'))).rejects.toThrow()

      await expect(fs.promises.stat(path.join(dir, '.dsh', 'worktree', 'manifest.json'))).rejects.toThrow()
    } finally {
      await rmTmp(dir)
    }
  })

  it('create "manifest.json" → INVALID_NAME (no side effects)', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await expect(mgr.create({ name: 'manifest.json', cwd: dir, createdBy: null })).rejects.toMatchObject({
        code: 'INVALID_NAME',
      })

      const worktreeDir = path.join(dir, '.dsh', 'worktree')
      await expect(fs.promises.stat(worktreeDir)).rejects.toThrow()
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('V2-2 path assertion and .gitignore idempotency', () => {
  it('checkout path is under .dsh/worktree/', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      const created = await mgr.create({ name: 'path-test', cwd: dir, createdBy: null })
      expect(created.worktree.path).toContain(path.join('.dsh', 'worktree', 'path-test'))

      const result = await git(['worktree', 'list'], dir)
      expect(result.stdout).toContain('.dsh/worktree/path-test')

      await mgr.remove({ name: 'path-test', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })

  it('.gitignore is idempotent (second create does not duplicate /.dsh)', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await mgr.create({ name: 'idem-1', cwd: dir, createdBy: null })
      await mgr.create({ name: 'idem-2', cwd: dir, createdBy: null })

      const gitignore = await fs.promises.readFile(path.join(dir, '.gitignore'), 'utf8')
      const lines = gitignore.split('\n').filter((l) => l.trim() === '/.dsh')
      expect(lines.length).toBe(1)

      await mgr.remove({ name: 'idem-1', cwd: dir, currentDir: dir, force: true, sessionId: null })
      await mgr.remove({ name: 'idem-2', cwd: dir, currentDir: dir, force: true, sessionId: null })
    } finally {
      await rmTmp(dir)
    }
  })
})

describe('V2 worktrees endpoint e2e', () => {
  it('list 与 git worktree list --porcelain 交叉一致，dirty 随改动翻转', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      const created = await mgr.create({ name: 'v2-cross', cwd: dir, createdBy: null })
      await git(['worktree', 'add', '-b', 'plain/x', 'plain-x'], dir)
      const createdPath = fs.realpathSync(created.worktree.path)

      const listed = await mgr.list(dir)
      const managed = listed.worktrees.find((w) => w.path === createdPath)
      expect(managed).toBeDefined()
      expect(listed.worktrees.find((w) => w.path.endsWith('plain-x'))).toBeDefined()

      // 3. 交叉一致（核心）：porcelain 原始输出包含 path 与 branch ref
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      expect(porcelain).toContain(createdPath)
      expect(porcelain).toContain('branch refs/heads/v2-cross')
      // dirty 必由 manager 补齐（porcelain 无 dirty 概念）
      for (const w of listed.worktrees) {
        expect(typeof w.dirty).toBe('boolean')
      }

      expect(managed!.dirty).toBe(false)
      await fs.promises.writeFile(path.join(createdPath, 'dirty.txt'), 'x\n')
      const relisted = await mgr.list(dir)
      expect(relisted.worktrees.find((w) => w.path === createdPath)!.dirty).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })

  it('POST worktrees handler 直调：返回 WorktreeListResult，与 mgr.list 一致', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await mgr.create({ name: 'http-cross', cwd: dir, createdBy: null })

      const { makeRoutes } = await import('../../../src/host/routes/index.ts')
      const routes = makeRoutes({
        manager: mgr,
        dirExists: () => true,
        lookupSession: async () => null,
        sessionExists: () => true,
        armMode: () => {},
        notifyFailure: () => {},
      }).routes
      const { IncomingMessage, ServerResponse } = await import('node:http')
      const net = await import('node:net')
      const req = new IncomingMessage(new net.Socket())
      Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1' })
      req.headers = { host: 'localhost:3080' }
      req.push(JSON.stringify({ cwd: dir }))
      req.push(null)
      const res = new ServerResponse(req)
      const end = vi.spyOn(res, 'end')
      await routes[0]!.handler(req, res)
      const payload = JSON.parse(String(end.mock.calls.at(-1)?.[0])) as {
        result: { repoRoot: string; dir: string; worktrees: Array<{ path: string; name: string; dirty: boolean }> }
      }

      expect(payload.result.repoRoot).toBe(fs.realpathSync(dir))
      const direct = await mgr.list(dir)
      expect(payload.result.worktrees).toEqual(direct.worktrees)
      const cross = payload.result.worktrees.find((w) => w.name === 'http-cross')
      expect(cross).toBeDefined()
      expect(cross!.dirty).toBe(false)
    } finally {
      await rmTmp(dir)
    }
  })

  it('POST branches handler 直调：返回分支列表，current/checkedOut 与 git 交叉一致', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await mgr.create({ name: 'http-cross', cwd: dir, createdBy: null })
      await git(['branch', 'feat/add-log-msg'], dir)

      const { makeRoutes } = await import('../../../src/host/routes/index.ts')
      const routes = makeRoutes({
        manager: mgr,
        dirExists: () => true,
        lookupSession: async () => null,
        sessionExists: () => true,
        armMode: () => {},
        notifyFailure: () => {},
      }).routes
      const branchesRoute = routes.find((r) => r.path === GIT_WORKTREE_API.branches)
      expect(branchesRoute).toBeDefined()
      const { IncomingMessage, ServerResponse } = await import('node:http')
      const net = await import('node:net')
      const req = new IncomingMessage(new net.Socket())
      Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1' })
      req.headers = { host: 'localhost:3080' }
      req.push(JSON.stringify({ cwd: dir }))
      req.push(null)
      const res = new ServerResponse(req)
      const end = vi.spyOn(res, 'end')
      await branchesRoute!.handler(req, res)
      const payload = JSON.parse(String(end.mock.calls.at(-1)?.[0])) as {
        result: { repoRoot: string; branches: Array<{ name: string; current: boolean; checkedOut: boolean }> }
      }

      expect(payload.result.repoRoot).toBe(fs.realpathSync(dir))
      const names = payload.result.branches.map((b) => b.name)
      expect(names).toContain('main')
      expect(names).toContain('feat/add-log-msg')
      expect(names).toContain('http-cross')
      const main = payload.result.branches.find((b) => b.name === 'main')!
      expect(main.current).toBe(true)
      expect(main.checkedOut).toBe(true)
      const feat = payload.result.branches.find((b) => b.name === 'feat/add-log-msg')!
      expect(feat.current).toBe(false)
      expect(feat.checkedOut).toBe(false)
      const crossBr = payload.result.branches.find((b) => b.name === 'http-cross')!
      expect(crossBr.checkedOut).toBe(true)
    } finally {
      await rmTmp(dir)
    }
  })
})

type ManageRow = {
  name: string
  path: string
  isMain: boolean
  managed: boolean
  inGitLs: boolean
  dirExists: boolean
  inManifest: boolean
  locked: boolean
  prunable: string | null
  status: string
}

describe('V5-08 manage + admin endpoints e2e (handler direct call)', () => {
  async function invokeApi(
    mgr: ReturnType<typeof createWorktreeManager>,
    apiPath: string,
    body: unknown,
  ): Promise<{ status: number; payload: unknown }> {
    const { makeRoutes } = await import('../../../src/host/routes/index.ts')
    const routes = makeRoutes({
      manager: mgr,
      dirExists: () => true,
      lookupSession: async () => null,
      sessionExists: () => true,
      armMode: () => {},
      notifyFailure: () => {},
    }).routes
    const route = routes.find((r) => r.path === apiPath)
    expect(route).toBeDefined()
    const { IncomingMessage, ServerResponse } = await import('node:http')
    const net = await import('node:net')
    const req = new IncomingMessage(new net.Socket())
    Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1' })
    req.headers = { host: 'localhost:3080' }
    req.push(JSON.stringify(body))
    req.push(null)
    const res = new ServerResponse(req)
    const end = vi.spyOn(res, 'end')
    await route!.handler(req, res)
    return { status: res.statusCode, payload: JSON.parse(String(end.mock.calls.at(-1)?.[0])) }
  }

  it('/manage 分类一致：main/healthy/unmanaged/stale/orphan rows 与 porcelain/mgr.list 交叉一致', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    const realDir = fs.realpathSync(dir)

    try {
      const managed = await mgr.create({ name: 'mgmt-a', cwd: dir, createdBy: null })
      await git(['worktree', 'add', '-b', 'plain/x', 'plain-x'], dir)
      // 2. stale：受管 checkout 目录被手工删除（porcelain 仍在 → prunable）
      const stale = await mgr.create({ name: 'mgmt-stale', cwd: dir, createdBy: null })
      await fs.promises.rm(stale.worktree.path, { recursive: true, force: true })
      // 3. orphan：命名空间内 fs 直造含 gitdir: 文件的目录（不在 porcelain/manifest）
      const orphanDir = path.join(realDir, '.dsh', 'worktree', 'orphan-x')
      await fs.promises.mkdir(orphanDir, { recursive: true })
      await fs.promises.writeFile(path.join(orphanDir, '.git'), 'gitdir: /nonexistent/worktrees/orphan-x\n', 'utf8')

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.manage, { cwd: dir })
      expect(status).toBe(200)
      const result = payload as { result: { kind: string; state: string; repoRoot: string; rows: ManageRow[] } }
      expect(result.result.kind).toBe('list')
      expect(result.result.state).toBe('main-root')
      expect(result.result.repoRoot).toBe(realDir)
      const rows = result.result.rows

      // 交叉一致：非 main 且 inGitLs 的 row path 集合 === porcelain 路径集合（去掉主 checkout）
      const porcelain = await git(['worktree', 'list', '--porcelain'], dir)
      const porcelainPaths = porcelain.stdout
        .split('\n')
        .filter((l) => l.startsWith('worktree '))
        .map((l) => {
          // stale 条目目录已删 → realpathSync 失败；manager canonical 同款回退 path.resolve
          const raw = l.slice('worktree '.length)
          try {
            return fs.realpathSync(raw)
          } catch {
            return path.resolve(raw)
          }
        })
      const mainPath = fs.realpathSync(dir)
      const expectedPaths = porcelainPaths.filter((p) => p !== mainPath)
      const rowPaths = rows
        .filter((r) => r.inGitLs && !r.isMain)
        .map((r) => r.path)
        .sort()
      expect(rowPaths).toEqual([...expectedPaths].sort())
      // 分类：main + 4 异常态（残留/失效/孤儿/锁定）；三类常态行 status = null
      const main = rows.find((r) => r.isMain)!
      expect(main.status).toBe('main')
      expect(main.path).toBe(mainPath)
      const healthy = rows.find((r) => r.name === 'mgmt-a')!
      expect(healthy.status).toBeNull()
      expect(healthy.managed).toBe(true)
      const unmanaged = rows.find((r) => r.path === fs.realpathSync(path.join(dir, 'plain-x')))!
      expect(unmanaged.status).toBeNull()
      expect(unmanaged.managed).toBe(false)
      const staleRow = rows.find((r) => r.name === 'mgmt-stale')!
      expect(staleRow.status).toBe('stale')
      expect(staleRow.dirExists).toBe(false)
      expect(staleRow.inGitLs).toBe(true)
      const orphan = rows.find((r) => r.path === orphanDir)!
      expect(orphan.status).toBe('orphan')
      expect(orphan.managed).toBe(false)
      expect(orphan.inManifest).toBe(false)
      // managed row 与 mgr.create 结果一致（create 返回 path 已 canonical）
      expect(healthy.path).toBe(fs.realpathSync(managed.worktree.path))
      expect(staleRow.path).toBe(stale.worktree.path)
    } finally {
      await rmTmp(dir)
    }
  })

  it('/admin/remove 真实删除（managed）：checkout 目录消失 + manifest 清 + porcelain 无残留', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      const created = await mgr.create({ name: 'admin-rm', cwd: dir, createdBy: null })
      const checkoutPath = fs.realpathSync(created.worktree.path)

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.adminRemove, {
        cwd: dir,
        kind: 'managed',
        name: 'admin-rm',
        force: true,
      })
      expect(status).toBe(200)
      const result = payload as { result: { removed: { kind: string; name: string; path: string } } }
      expect(result.result.removed).toEqual({ kind: 'managed', name: 'admin-rm', path: checkoutPath })

      await expect(fs.promises.stat(checkoutPath)).rejects.toThrow()
      // 2. porcelain 无残留
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(porcelain).not.toContain(checkoutPath)
      const manifest = JSON.parse(
        await fs.promises.readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8'),
      )
      expect((manifest as { worktrees: Array<{ name: string }> }).worktrees.some((w) => w.name === 'admin-rm')).toBe(
        false,
      )
    } finally {
      await rmTmp(dir)
    }
  })

  it('/admin/remove 主 checkout 禁删负例：kind=main → 400 missing-fields，仓库零副作用', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await mgr.create({ name: 'side-effect-guard', cwd: dir, createdBy: null })
      const porcelainBefore = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      const manifestBefore = await fs.promises
        .readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8')
        .catch(() => null)

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.adminRemove, {
        cwd: dir,
        kind: 'main',
        name: 'main',
        path: fs.realpathSync(dir),
      })
      expect(status).toBe(400)
      expect(payload).toEqual({ error: { code: 'missing-fields' } })

      // 零副作用：主 checkout 目录在、porcelain/manifest 一字未动
      await expect(fs.promises.stat(fs.realpathSync(dir))).resolves.toBeTruthy()
      const porcelainAfter = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(porcelainAfter).toBe(porcelainBefore)
      if (manifestBefore !== null) {
        const manifestAfter = await fs.promises.readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8')
        expect(manifestAfter).toBe(manifestBefore)
      }
    } finally {
      await rmTmp(dir)
    }
  })

  it('/admin/prune 整仓清理：stale+ghost → prune → porcelain 无 prunable + manifest 幽灵清 + 二次调用幂等（0 动作）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      const ghost = await mgr.create({ name: 'ghost-a', cwd: dir, createdBy: null })
      await fs.promises.rm(ghost.worktree.path, { recursive: true, force: true })
      await git(['worktree', 'prune'], dir)
      const stale = await mgr.create({ name: 'stale-a', cwd: dir, createdBy: null })
      await fs.promises.rm(stale.worktree.path, { recursive: true, force: true })

      const before = await invokeApi(mgr, GIT_WORKTREE_API.manage, { cwd: dir })
      const rows = (before.payload as { result: { rows: ManageRow[] } }).result.rows
      const ghostRow = rows.find((r) => r.name === 'ghost-a')!
      expect(ghostRow.status).toBeNull()
      expect(ghostRow.inGitLs).toBe(false)
      const staleRow = rows.find((r) => r.name === 'stale-a')!
      expect(staleRow.status).toBe('stale')
      expect(staleRow.inGitLs).toBe(true)

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.adminPrune, { cwd: dir })
      expect(status).toBe(200)
      const pruned = (payload as { result: { pruned: string[] } }).result.pruned
      expect([...pruned].sort()).toEqual(['ghost-a', 'stale-a'])

      // porcelain 无 prunable；manifest 幽灵清
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(porcelain).not.toContain('prunable')
      const manifest = JSON.parse(
        await fs.promises.readFile(path.join(dir, '.dsh', 'worktree', 'manifest.json'), 'utf8'),
      )
      expect(
        (manifest as { worktrees: Array<{ name: string }> }).worktrees.some((w) =>
          ['ghost-a', 'stale-a'].includes(w.name),
        ),
      ).toBe(false)

      const again = await invokeApi(mgr, GIT_WORKTREE_API.adminPrune, { cwd: dir })
      expect(again.status).toBe(200)
      expect((again.payload as { result: { pruned: string[] } }).result.pruned).toEqual([])
    } finally {
      await rmTmp(dir)
    }
  })

  it('/admin/remove kind=external：删除外部未受管 worktree（目录 + porcelain 无残留）', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })

    try {
      await git(['worktree', 'add', '-b', 'ext/x', 'ext-x'], dir)
      const extPath = fs.realpathSync(path.join(dir, 'ext-x'))
      await expect(fs.promises.stat(extPath)).resolves.toBeTruthy()

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.adminRemove, {
        cwd: dir,
        kind: 'external',
        path: extPath,
        force: true,
      })
      expect(status).toBe(200)
      expect(payload).toEqual({ result: { removed: { kind: 'external', path: extPath } } })

      // 该 worktree 消失：目录没了 + porcelain 无 ext-x
      await expect(fs.promises.stat(extPath)).rejects.toThrow()
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(porcelain).not.toContain(extPath)
      const branches = (await git(['branch'], dir)).stdout
      expect(branches).toContain('ext/x')
    } finally {
      await rmTmp(dir)
    }
  })

  it('/admin/remove kind=orphan：删除命名空间内磁盘孤儿目录', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    const realDir = fs.realpathSync(dir)

    try {
      await mgr.create({ name: 'ns-seed', cwd: dir, createdBy: null })
      const orphanDir = path.join(realDir, '.dsh', 'worktree', 'orphan-d')
      await fs.promises.mkdir(orphanDir, { recursive: true })
      await fs.promises.writeFile(path.join(orphanDir, '.git'), 'gitdir: /nonexistent/worktrees/orphan-d\n', 'utf8')

      const { status, payload } = await invokeApi(mgr, GIT_WORKTREE_API.adminRemove, {
        cwd: dir,
        kind: 'orphan',
        path: orphanDir,
      })
      expect(status).toBe(200)
      expect(payload).toEqual({ result: { removed: { kind: 'orphan', path: orphanDir } } })

      // 孤儿目录消失；porcelain/manifest 不受影响（孤儿本无记录）
      await expect(fs.promises.stat(orphanDir)).rejects.toThrow()
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout
      expect(porcelain).not.toContain('orphan-d')
      const manifest = JSON.parse(
        await fs.promises.readFile(path.join(realDir, '.dsh', 'worktree', 'manifest.json'), 'utf8'),
      )
      expect((manifest as { worktrees: Array<{ name: string }> }).worktrees.some((w) => w.name === 'ns-seed')).toBe(
        true,
      )
    } finally {
      await rmTmp(dir)
    }
  })
})
