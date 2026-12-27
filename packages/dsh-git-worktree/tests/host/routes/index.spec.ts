/**
 * index.spec.ts —— host 端点 handler 全分支（内存 seam）+ 真实 git fixture（list 与 porcelain 交叉一致 + dirty 翻转）。
 * 七条动作共享同一套 req/res 装配与 git fixture，故整份下沉为单文件。
 *
 * @module dsh-git-worktree/tests/host/routes/index.spec
 */
import { describe, expect, it, vi } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { isDirectoryPath } from '@heavenzhen999/dsh-plugin-shared'
import { makeRoutes, type WorktreeRoutesDeps } from '../../../src/host/routes/index.ts'
import {
  GIT_WORKTREE_API,
  type ManageResult,
  type WorktreeActivateRequest,
  type WorktreeAdminRemoveRequest,
  type WorktreeManageItem,
  type WorktreeListItem,
  type WorktreeBranch,
} from '../../../src/shared/protocol.ts'
import { WorktreeError, createWorktreeManager } from '../../../src/host/behaviors/manager.ts'
import { createProcessRunner } from '../../../src/host/behaviors/git.ts'

type FakeManager = WorktreeRoutesDeps['manager'] & {
  list: ReturnType<typeof vi.fn>
  listBranches: ReturnType<typeof vi.fn>
  listManagement: ReturnType<typeof vi.fn>
  remove: ReturnType<typeof vi.fn>
  removeExternal: ReturnType<typeof vi.fn>
  purgeOrphanDir: ReturnType<typeof vi.fn>
  clearGhostRecord: ReturnType<typeof vi.fn>
  prune: ReturnType<typeof vi.fn>
  bindExisting: ReturnType<typeof vi.fn>
}

function makeFakeManager(overrides: Record<string, unknown> = {}): FakeManager {
  const list = vi.fn()
  const listBranches = vi.fn()
  const listManagement = vi.fn()
  const remove = vi.fn()
  const removeExternal = vi.fn()
  const purgeOrphanDir = vi.fn()
  const clearGhostRecord = vi.fn()
  const prune = vi.fn()
  const bindExisting = vi.fn()
  return {
    list,
    listBranches,
    listManagement,
    remove,
    removeExternal,
    purgeOrphanDir,
    clearGhostRecord,
    prune,
    bindExisting,
    ...overrides,
  } as unknown as FakeManager
}

function makeRequest(
  body: unknown,
  host = 'localhost:3080',
  headers: Record<string, string | undefined> = {},
): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1' })
  req.headers = { host, ...headers }
  if (body !== null) req.push(JSON.stringify(body))
  req.push(null)
  return req
}

function makeResponse() {
  const writeHead = vi.fn()
  const end = vi.fn()
  return { writeHead, end } as unknown as ServerResponse & {
    writeHead: ReturnType<typeof vi.fn>
    end: ReturnType<typeof vi.fn>
  }
}

type InvokeResult = { status: number; payload: Record<string, unknown> }

async function invokeOnPath(
  path: string,
  body: unknown,
  deps: WorktreeRoutesDeps,
  host = 'localhost:3080',
): Promise<InvokeResult> {
  const routes = makeRoutes(deps).routes
  const route = routes.find((r) => r.path === path)
  if (route === undefined) throw new Error(`no route for ${path}`)
  const res = makeResponse()
  await route.handler(makeRequest(body, host), res)
  const status = res.writeHead.mock.calls[0]![0] as number
  const payload = JSON.parse(res.end.mock.calls[0]![0] as string) as Record<string, unknown>
  return { status, payload }
}

async function invoke(body: unknown, deps: WorktreeRoutesDeps, host = 'localhost:3080'): Promise<InvokeResult> {
  return invokeOnPath(GIT_WORKTREE_API.worktrees, body, deps, host)
}

const DEFAULT_DIR_EXISTS = (p: string): boolean => p === '/repo'

const NO_LOOKUP_HIT = async (): Promise<string | null> => null

const DEFAULT_ACTIVATE_DEPS = {
  sessionExists: (): boolean => true,
  armMode: (): void => {},
  notifyFailure: (): void => {},
}

const ITEM: WorktreeListItem = {
  name: 'foo',
  path: '/repo/.dsh/worktree/foo',
  branch: 'foo',
  head: 'abc123',
  exists: true,
  dirty: true,
  state: 'working',
  managed: true,
  baseCommit: 'base',
  createdAt: '2026-09-01T00:00:00.000Z',
  createdBy: 'sess-1',
}

describe('· POST worktrees 端点', () => {
  it('围栏 403 — Host 非本端地址 → loopback-denied', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
      'rebind.attacker.example:3080',
    )
    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(manager.list).not.toHaveBeenCalled()
  })

  it('body 400 — 空 body / 非法 JSON → body-invalid', async () => {
    const manager = makeFakeManager()
    const req = new IncomingMessage(new net.Socket())
    Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1' })
    req.headers = { host: 'localhost:3080' }
    req.push('not-json')
    req.push(null)
    const res = makeResponse()
    await makeRoutes({
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    }).routes[0]!.handler(req, res)
    const payload = JSON.parse(res.end.mock.calls[0]![0] as string) as Record<string, unknown>
    expect(res.writeHead.mock.calls[0]![0]).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
  })

  it('字段 400 — 缺 cwd / cwd 空串 → missing-fields', async () => {
    const manager = makeFakeManager()
    for (const body of [{}, { cwd: '' }, { cwd: 42 }]) {
      const { status, payload } = await invoke(body, {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
      })
      expect(status).toBe(400)
      expect(payload).toEqual({ error: { code: 'missing-fields' } })
    }
    expect(manager.list).not.toHaveBeenCalled()
  })

  it('目录 400 — cwd 不存在 → dir-missing detail {cwd}', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invoke(
      { cwd: '/nope' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } })
    expect(manager.list).not.toHaveBeenCalled()
  })

  it('非仓库 400 — manager.list 抛 GIT_FAILED 含 not a git repository → not-a-git-repo', async () => {
    const manager = makeFakeManager()
    manager.list.mockRejectedValueOnce(
      new WorktreeError('GIT_FAILED', 'fatal: not a git repository (or any of the parent directories): .git (/repo)'),
    )
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'not-a-git-repo', detail: { cwd: '/repo' } } })
  })

  it('其余 500 — MANIFEST_CORRUPT → git-failed detail {code}', async () => {
    const manager = makeFakeManager()
    manager.list.mockRejectedValueOnce(new WorktreeError('MANIFEST_CORRUPT', 'manifest unreadable: boom'))
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'MANIFEST_CORRUPT', stderr: 'manifest unreadable: boom' } },
    })
  })

  it('成功 200 — dirty=true + 未托管条目 → result 信封逐项断言', async () => {
    const unmanaged: WorktreeListItem = {
      name: 'feature/x',
      path: '/repo/wt-x',
      branch: 'feature/x',
      head: 'def456',
      exists: true,
      dirty: false,
      state: 'working',
      managed: false,
      baseCommit: null,
      createdAt: null,
      createdBy: null,
    }
    const manager = makeFakeManager()
    manager.list.mockResolvedValueOnce({
      repoRoot: '/repo',
      dir: '/repo/.dsh/worktree',
      worktrees: [ITEM, unmanaged],
    })
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [ITEM, unmanaged] },
    })
    expect(manager.list).toHaveBeenCalledTimes(1)
    expect(manager.list).toHaveBeenCalledWith('/repo')
  })

  it('成功 200 — 空列表', async () => {
    const manager = makeFakeManager()
    manager.list.mockResolvedValueOnce({ repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] })
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] } })
  })

  it('路由注册契约 — 恰好 7 条 exact 路由（worktrees + branches + manage + adminRemove + adminPrune + lookup + activate）', () => {
    const manager = makeFakeManager()
    const { routes } = makeRoutes({
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    })
    expect(routes).toHaveLength(7)
    const paths = routes.map((r) => r.path)
    expect(paths).toEqual([
      GIT_WORKTREE_API.worktrees,
      GIT_WORKTREE_API.branches,
      GIT_WORKTREE_API.manage,
      GIT_WORKTREE_API.adminRemove,
      GIT_WORKTREE_API.adminPrune,
      GIT_WORKTREE_API.lookup,
      GIT_WORKTREE_API.activate,
    ])
    for (const route of routes) {
      expect(route.kind).toBe('exact')
      expect(typeof route.handler).toBe('function')
    }
  })

  it('非 WorktreeError → 500 git-failed 兜底', async () => {
    const manager = makeFakeManager()
    manager.list.mockRejectedValueOnce(new Error('boom'))
    const { status, payload } = await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({ error: { code: 'git-failed', detail: { code: 'UNKNOWN', stderr: 'Error: boom' } } })
  })
})

describe('· POST branches 端点（v4）', () => {
  const BRANCH: WorktreeBranch = {
    name: 'main',
    tip: 'c6bbd13',
    current: true,
    checkedOut: true,
  }

  it('成功 200 — manager.listBranches 结果信封', async () => {
    const manager = makeFakeManager()
    manager.listBranches.mockResolvedValueOnce({
      repoRoot: '/repo',
      branches: [BRANCH, { name: 'feat/x', tip: 'def4567', current: false, checkedOut: false }],
    })
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: {
        repoRoot: '/repo',
        branches: [BRANCH, { name: 'feat/x', tip: 'def4567', current: false, checkedOut: false }],
      },
    })
    expect(manager.listBranches).toHaveBeenCalledTimes(1)
    expect(manager.listBranches).toHaveBeenCalledWith('/repo')
    expect(manager.list).not.toHaveBeenCalled()
  })

  it('围栏/body/字段/目录守卫与 worktrees 共用（同一流水线）', async () => {
    const manager = makeFakeManager()
    const denied = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
      'rebind.attacker.example:3080',
    )
    expect(denied.status).toBe(403)
    expect(denied.payload).toEqual({ error: { code: 'loopback-denied' } })
    const missing = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      {},
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(missing.status).toBe(400)
    expect(missing.payload).toEqual({ error: { code: 'missing-fields' } })
    const dirMissing = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/nope' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(dirMissing.status).toBe(400)
    expect(dirMissing.payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } })
    expect(manager.listBranches).not.toHaveBeenCalled()
  })

  it('非仓库 400 — listBranches 抛 GIT_FAILED 含 not a git repository → not-a-git-repo', async () => {
    const manager = makeFakeManager()
    manager.listBranches.mockRejectedValueOnce(
      new WorktreeError('GIT_FAILED', 'fatal: not a git repository (or any of the parent directories): .git (/repo)'),
    )
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'not-a-git-repo', detail: { cwd: '/repo' } } })
  })

  it('其余 500 — 任意 WorktreeError → git-failed detail {code}', async () => {
    const manager = makeFakeManager()
    manager.listBranches.mockRejectedValueOnce(new WorktreeError('MANIFEST_CORRUPT', 'boom'))
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'MANIFEST_CORRUPT', stderr: 'boom' } },
    })
  })

  it('成功 200 — 空分支列表', async () => {
    const manager = makeFakeManager()
    manager.listBranches.mockResolvedValueOnce({ repoRoot: '/repo', branches: [] })
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { repoRoot: '/repo', branches: [] } })
  })
})

describe('· POST manage 端点（v5 管理数据面，只读）', () => {
  const MANAGE_ITEM: WorktreeManageItem = {
    name: 'a',
    path: '/repo/.dsh/worktree/a',
    branch: 'a',
    head: 'abc1234',
    isMain: false,
    managed: true,
    dirty: false,
    state: 'working',
    inGitLs: true,
    dirExists: true,
    inManifest: true,
    manifestDirExists: true,
    locked: false,
    prunable: null,
    status: null,
    baseCommit: 'base1',
    createdAt: '2026-09-01T00:00:00.000Z',
    createdBy: 'sess-1',
    sessionCount: 0,
  }

  const LIST_RESULT: ManageResult = {
    kind: 'list',
    state: 'main-root',
    repoRoot: '/repo',
    dir: '/repo/.dsh/worktree',
    namespaceDirExists: true,
    manifestFileExists: true,
    rows: [MANAGE_ITEM],
  }

  it('围栏 403 — Host 非本端地址 → listManagement 未调用', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
      'rebind.attacker.example:3080',
    )
    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(manager.listManagement).not.toHaveBeenCalled()
  })

  it('body 400 — 非法 JSON → body-invalid', async () => {
    const manager = makeFakeManager()
    const req = new IncomingMessage(new net.Socket())
    Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1' })
    req.headers = { host: 'localhost:3080' }
    req.push('not-json')
    req.push(null)
    const res = makeResponse()
    const route = makeRoutes({
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    }).routes.find((r) => r.path === GIT_WORKTREE_API.manage)!
    await route.handler(req, res)
    const payload = JSON.parse(res.end.mock.calls[0]![0] as string) as Record<string, unknown>
    expect(res.writeHead.mock.calls[0]![0]).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(manager.listManagement).not.toHaveBeenCalled()
  })

  it('字段 400 — 缺 cwd / cwd 空串 → missing-fields', async () => {
    const manager = makeFakeManager()
    for (const body of [{}, { cwd: '' }, { cwd: 42 }]) {
      const { status, payload } = await invokeOnPath(GIT_WORKTREE_API.manage, body, {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
      })
      expect(status).toBe(400)
      expect(payload).toEqual({ error: { code: 'missing-fields' } })
    }
    expect(manager.listManagement).not.toHaveBeenCalled()
  })

  it('目录 400 — cwd 不存在 → dir-missing detail {cwd}，业务未调用', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/nope' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } })
    expect(manager.listManagement).not.toHaveBeenCalled()
  })

  it('成功 200 — kind:list 信封逐项透传（manager.listManagement 结果原样）', async () => {
    const manager = makeFakeManager()
    manager.listManagement.mockResolvedValueOnce(LIST_RESULT)
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: LIST_RESULT })
    expect(manager.listManagement).toHaveBeenCalledTimes(1)
    expect(manager.listManagement).toHaveBeenCalledWith('/repo')
    expect(manager.list).not.toHaveBeenCalled()
    expect(manager.listBranches).not.toHaveBeenCalled()
  })

  it('成功 200 — kind:hint 信封（非 git/子目录属成功态，不进 500/not-a-git-repo）', async () => {
    const manager = makeFakeManager()
    manager.listManagement.mockResolvedValueOnce({ kind: 'hint', reason: 'not-git', cwd: '/repo' })
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { kind: 'hint', reason: 'not-git', cwd: '/repo' } })
  })

  it('hint 带可选 repoRoot/worktreeRoot（subdir 场景）', async () => {
    const manager = makeFakeManager()
    manager.listManagement.mockResolvedValueOnce({
      kind: 'hint',
      reason: 'subdir',
      cwd: '/repo/sub',
      repoRoot: '/repo',
      worktreeRoot: '/repo',
    })
    const dirExists = (p: string): boolean => p === '/repo' || p === '/repo/sub'
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo/sub' },
      { manager, dirExists, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: { kind: 'hint', reason: 'subdir', cwd: '/repo/sub', repoRoot: '/repo', worktreeRoot: '/repo' },
    })
  })

  it('其余 500 — listManagement 抛 MANIFEST_CORRUPT → git-failed detail {code}', async () => {
    const manager = makeFakeManager()
    manager.listManagement.mockRejectedValueOnce(new WorktreeError('MANIFEST_CORRUPT', 'manifest unreadable: boom'))
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'MANIFEST_CORRUPT', stderr: 'manifest unreadable: boom' } },
    })
  })

  it('worktrees/branches 调用不触 listManagement（同源只扩不破）', async () => {
    const manager = makeFakeManager()
    manager.list.mockResolvedValueOnce({ repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] })
    manager.listBranches.mockResolvedValueOnce({ repoRoot: '/repo', branches: [] })
    await invoke(
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    await invokeOnPath(
      GIT_WORKTREE_API.branches,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(manager.listManagement).not.toHaveBeenCalled()
  })

  it('sessionCount 直接取 manager 行（core 合成值），注入的 countSessions 不再被消费', async () => {
    const manager = makeFakeManager()
    const first: WorktreeManageItem = { ...MANAGE_ITEM, sessionCount: 2 }
    const second: WorktreeManageItem = { ...MANAGE_ITEM, name: 'b', path: '/repo/.dsh/worktree/b', sessionCount: 0 }
    manager.listManagement.mockResolvedValueOnce({ ...LIST_RESULT, rows: [first, second] })
    const countSessions = vi.fn(async () => 7)
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS, countSessions },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { ...LIST_RESULT, rows: [first, second] } })
    const rows = (payload as { result: { rows: WorktreeManageItem[] } }).result.rows
    expect(rows.map((r) => r.sessionCount)).toEqual([2, 0])
    expect(countSessions).not.toHaveBeenCalled()
  })

  it('kind:hint 原样透传且不消费 countSessions', async () => {
    const manager = makeFakeManager()
    manager.listManagement.mockResolvedValueOnce({ kind: 'hint', reason: 'not-git', cwd: '/repo' })
    const countSessions = vi.fn(async () => 7)
    const hinted = await invokeOnPath(
      GIT_WORKTREE_API.manage,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS, countSessions },
    )
    expect(hinted.status).toBe(200)
    expect(hinted.payload).toEqual({ result: { kind: 'hint', reason: 'not-git', cwd: '/repo' } })
    expect(countSessions).not.toHaveBeenCalled()
  })
})

describe('· POST admin/remove 端点（v5 写，分层删除/清理）', () => {
  function expectNoWriteCalled(manager: FakeManager): void {
    expect(manager.remove).not.toHaveBeenCalled()
    expect(manager.removeExternal).not.toHaveBeenCalled()
    expect(manager.purgeOrphanDir).not.toHaveBeenCalled()
    expect(manager.clearGhostRecord).not.toHaveBeenCalled()
  }

  it('AR1: 围栏 403 — Host 非本端地址 → loopback-denied，写方法未调用', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
      'rebind.attacker.example:3080',
    )
    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expectNoWriteCalled(manager)
  })

  it('AR2: body 400 — 非法 JSON → body-invalid，写方法未调用', async () => {
    const manager = makeFakeManager()
    const req = new IncomingMessage(new net.Socket())
    Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1' })
    req.headers = { host: 'localhost:3080' }
    req.push('not-json')
    req.push(null)
    const res = makeResponse()
    const route = makeRoutes({
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    }).routes.find((r) => r.path === GIT_WORKTREE_API.adminRemove)!
    await route.handler(req, res)
    const payload = JSON.parse(res.end.mock.calls[0]![0] as string) as Record<string, unknown>
    expect(res.writeHead.mock.calls[0]![0]).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expectNoWriteCalled(manager)
  })

  it('AR3: 字段 400 — kind 缺失/非法（含 main）/按 kind 缺 name 或 path → missing-fields', async () => {
    const manager = makeFakeManager()
    const badBodies = [
      { cwd: '/repo' }, // 缺 kind
      { cwd: '/repo', kind: 'main' }, // main 不在白名单（守卫层禁删）
      { cwd: '/repo', kind: 'other' }, // 非法 kind
      { cwd: '/repo', kind: 'managed' }, // managed 缺 name
      { cwd: '/repo', kind: 'ghost', name: '' }, // ghost name 空串
      { cwd: '/repo', kind: 'external' }, // external 缺 path
      { cwd: '/repo', kind: 'orphan', path: 42 }, // orphan path 非 string
      { cwd: '', kind: 'managed', name: 'a' }, // cwd 空串
    ]
    for (const body of badBodies) {
      const { status, payload } = await invokeOnPath(GIT_WORKTREE_API.adminRemove, body, {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
      })
      expect(status).toBe(400)
      expect(payload).toEqual({ error: { code: 'missing-fields' } })
    }
    expectNoWriteCalled(manager)
  })

  it('AR4: 目录 400 — cwd 不存在 → dir-missing detail {cwd}，写方法未调用', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/nope', kind: 'managed', name: 'a' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } })
    expectNoWriteCalled(manager)
  })

  it('AR5: kind=managed 成功 — manager.remove 实参 {name,cwd,currentDir:cwd,force,sessionId:null} + 200 信封回 kind+name', async () => {
    const manager = makeFakeManager()
    manager.remove.mockResolvedValueOnce({ name: 'a', branch: 'a', path: '/repo/.dsh/worktree/a' })
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: { removed: { kind: 'managed', name: 'a', path: '/repo/.dsh/worktree/a' } },
    })
    expect(manager.remove).toHaveBeenCalledTimes(1)
    expect(manager.remove).toHaveBeenCalledWith({
      name: 'a',
      cwd: '/repo',
      currentDir: '/repo',
      force: false,
      sessionId: null,
      scope: 'bindings-of-path',
    })
    expect(manager.removeExternal).not.toHaveBeenCalled()
    expect(manager.purgeOrphanDir).not.toHaveBeenCalled()
    expect(manager.clearGhostRecord).not.toHaveBeenCalled()
    expect(manager.prune).not.toHaveBeenCalled()
  })

  it('AR6: kind=managed force=true 透传 + NOT_OWNER → 403 git-failed detail.code', async () => {
    const manager = makeFakeManager()
    manager.remove.mockResolvedValueOnce({ name: 'a', branch: 'a', path: '/repo/.dsh/worktree/a' })
    const ok = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a', force: true },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(ok.status).toBe(200)
    expect(manager.remove).toHaveBeenCalledWith({
      name: 'a',
      cwd: '/repo',
      currentDir: '/repo',
      force: true,
      sessionId: null,
      scope: 'bindings-of-path',
    })

    manager.remove.mockRejectedValueOnce(new WorktreeError('NOT_OWNER', 'created by another session'))
    const denied = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(denied.status).toBe(403)
    expect(denied.payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'NOT_OWNER', stderr: 'created by another session' } },
    })
  })

  it('AR7: kind=external — dirty 无 force → 409 NEEDS_FORCE；带 force → 200 + removeExternal 实参', async () => {
    const manager = makeFakeManager()
    manager.removeExternal.mockRejectedValueOnce(
      new WorktreeError('NEEDS_FORCE', 'worktree has uncommitted changes; pass force'),
    )
    const conflict = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'external', path: '/repo/ext' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(conflict.status).toBe(409)
    expect(conflict.payload).toEqual({
      error: {
        code: 'git-failed',
        detail: { code: 'NEEDS_FORCE', stderr: 'worktree has uncommitted changes; pass force' },
      },
    })
    expect(manager.removeExternal).toHaveBeenCalledWith({
      path: '/repo/ext',
      cwd: '/repo',
      currentDir: '/repo',
      force: false,
    })

    manager.removeExternal.mockResolvedValueOnce({ path: '/repo/ext' })
    const ok = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'external', path: '/repo/ext', force: true },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(ok.status).toBe(200)
    expect(ok.payload).toEqual({ result: { removed: { kind: 'external', path: '/repo/ext' } } })
    expect(manager.removeExternal).toHaveBeenLastCalledWith({
      path: '/repo/ext',
      cwd: '/repo',
      currentDir: '/repo',
      force: true,
    })
    expect(manager.remove).not.toHaveBeenCalled()
  })

  it('AR8: kind=orphan — 越界路径 → manager INVALID_INPUT → 400；合法孤儿 → 200 + path', async () => {
    const manager = makeFakeManager()
    manager.purgeOrphanDir.mockRejectedValueOnce(
      new WorktreeError('INVALID_INPUT', 'not an orphan directory inside /repo/.dsh/worktree: /etc'),
    )
    const invalid = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'orphan', path: '/etc' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(invalid.status).toBe(400)
    expect(invalid.payload).toEqual({
      error: {
        code: 'git-failed',
        detail: { code: 'INVALID_INPUT', stderr: 'not an orphan directory inside /repo/.dsh/worktree: /etc' },
      },
    })

    manager.purgeOrphanDir.mockResolvedValueOnce({ path: '/repo/.dsh/worktree/orphan-x' })
    const ok = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'orphan', path: '/repo/.dsh/worktree/orphan-x' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(ok.status).toBe(200)
    expect(ok.payload).toEqual({
      result: { removed: { kind: 'orphan', path: '/repo/.dsh/worktree/orphan-x' } },
    })
    expect(manager.purgeOrphanDir).toHaveBeenCalledWith({ path: '/repo/.dsh/worktree/orphan-x', cwd: '/repo' })
  })

  it('AR9: kind=ghost — 清记录成功 → 200；residual 无 force → 409 NEEDS_FORCE', async () => {
    const manager = makeFakeManager()
    manager.clearGhostRecord.mockResolvedValueOnce({ name: 'g', path: '/repo/.dsh/worktree/g', removedDir: false })
    const ok = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'ghost', name: 'g' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(ok.status).toBe(200)
    expect(ok.payload).toEqual({
      result: { removed: { kind: 'ghost', name: 'g', path: '/repo/.dsh/worktree/g' } },
    })
    expect(manager.clearGhostRecord).toHaveBeenCalledWith({
      name: 'g',
      cwd: '/repo',
      force: false,
      scope: 'bindings-of-path',
    })

    manager.clearGhostRecord.mockRejectedValueOnce(
      new WorktreeError('NEEDS_FORCE', 'residual directory exists; pass force to delete it too'),
    )
    const conflict = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'ghost', name: 'g' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(conflict.status).toBe(409)
    expect((conflict.payload as { error: { detail: { code: string } } }).error.detail.code).toBe('NEEDS_FORCE')
  })

  it('AR10: 未知异常兜底 — 非 WorktreeError → 500 git-failed detail.code UNKNOWN', async () => {
    const manager = makeFakeManager()
    manager.remove.mockRejectedValueOnce(new Error('boom'))
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({ error: { code: 'git-failed', detail: { code: 'UNKNOWN', stderr: 'Error: boom' } } })
  })

  it('AR11: GUI 通道忽略遗留 createdBy，managed 一律下发 path 级清光（不下发 createdBy 键）', async () => {
    const manager = makeFakeManager()
    manager.remove.mockResolvedValueOnce({ name: 'a', branch: 'a', path: '/repo/.dsh/worktree/a' })
    const legacyBody: WorktreeAdminRemoveRequest = {
      cwd: '/repo',
      kind: 'managed',
      name: 'a',
      createdBy: 'sess-A',
    }
    const ok = await invokeOnPath(GIT_WORKTREE_API.adminRemove, legacyBody, {
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    })
    expect(ok.status).toBe(200)
    expect(ok.payload).toEqual({
      result: { removed: { kind: 'managed', name: 'a', path: '/repo/.dsh/worktree/a' } },
    })
    expect(manager.remove).toHaveBeenLastCalledWith({
      name: 'a',
      cwd: '/repo',
      currentDir: '/repo',
      force: false,
      sessionId: null,
      scope: 'bindings-of-path',
    })

    const plainBody: WorktreeAdminRemoveRequest = { cwd: '/repo', kind: 'managed', name: 'a' }
    manager.remove.mockResolvedValueOnce({ name: 'a', branch: 'a', path: '/repo/.dsh/worktree/a' })
    await invokeOnPath(GIT_WORKTREE_API.adminRemove, plainBody, {
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    })
    expect(manager.remove).toHaveBeenLastCalledWith({
      name: 'a',
      cwd: '/repo',
      currentDir: '/repo',
      force: false,
      sessionId: null,
      scope: 'bindings-of-path',
    })
  })

  it('AR12: kind=ghost 同样 path 级清光（遗留 createdBy 被忽略，不下发）', async () => {
    const manager = makeFakeManager()
    manager.clearGhostRecord.mockResolvedValueOnce({
      name: 'g',
      path: '/repo/.dsh/worktree/g',
      removedDir: false,
    })
    const legacyBody: WorktreeAdminRemoveRequest = {
      cwd: '/repo',
      kind: 'ghost',
      name: 'g',
      createdBy: 'sess-B',
    }
    const ok = await invokeOnPath(GIT_WORKTREE_API.adminRemove, legacyBody, {
      manager,
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    })
    expect(ok.status).toBe(200)
    expect(ok.payload).toEqual({
      result: { removed: { kind: 'ghost', name: 'g', path: '/repo/.dsh/worktree/g' } },
    })
    expect(manager.clearGhostRecord).toHaveBeenCalledWith({
      name: 'g',
      cwd: '/repo',
      force: false,
      scope: 'bindings-of-path',
    })
  })

  it('AR13: 删除成功 → archiveSessions(removed.path) 先于 unregister，响应形状不变', async () => {
    const manager = makeFakeManager()
    manager.remove.mockResolvedValueOnce({ name: 'a', branch: 'a', path: '/repo/.dsh/worktree/a' })
    const archiveSessions = vi.fn().mockResolvedValue(undefined)
    const unregister = vi.fn().mockResolvedValue(undefined)
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'managed', name: 'a' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions,
        unregister,
      },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: { removed: { kind: 'managed', name: 'a', path: '/repo/.dsh/worktree/a' } },
    })
    expect(archiveSessions).toHaveBeenCalledOnce()
    expect(archiveSessions).toHaveBeenCalledWith('/repo/.dsh/worktree/a')
    expect(unregister).toHaveBeenCalledWith('/repo/.dsh/worktree/a')
    expect(archiveSessions.mock.invocationCallOrder[0]!).toBeLessThan(unregister.mock.invocationCallOrder[0]!)
  })

  it('AR14: archiveSessions / unregister 抛错 → 仍 200（best-effort 不阻断删除响应）', async () => {
    const manager = makeFakeManager()
    manager.clearGhostRecord.mockResolvedValueOnce({ name: 'g', path: '/repo/.dsh/worktree/g' })
    const archiveSessions = vi.fn().mockRejectedValue(new Error('archive boom'))
    const unregister = vi.fn().mockRejectedValue(new Error('unregister boom'))
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'ghost', name: 'g' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions,
        unregister,
      },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({
      result: { removed: { kind: 'ghost', name: 'g', path: '/repo/.dsh/worktree/g' } },
    })
    expect(unregister).toHaveBeenCalledWith('/repo/.dsh/worktree/g')
  })

  it('AR15: 守卫失败路径（403/400）不触归档/unregister', async () => {
    const manager = makeFakeManager()
    const archiveSessions = vi.fn().mockResolvedValue(undefined)
    const unregister = vi.fn().mockResolvedValue(undefined)
    await invokeOnPath(
      GIT_WORKTREE_API.adminRemove,
      { cwd: '/repo', kind: 'main' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions,
        unregister,
      },
    )
    expect(archiveSessions).not.toHaveBeenCalled()
    expect(unregister).not.toHaveBeenCalled()
  })
})

describe('· POST admin/prune 端点（v5 写，整仓失效清理）', () => {
  it('AP1: 围栏 403 — Host 非本端地址 → prune 未调用', async () => {
    const manager = makeFakeManager()
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
      'rebind.attacker.example:3080',
    )
    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(manager.prune).not.toHaveBeenCalled()
  })

  it('AP2: 字段/目录守卫 — 缺 cwd → missing-fields；cwd 不存在 → dir-missing', async () => {
    const manager = makeFakeManager()
    const missing = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      {},
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(missing.status).toBe(400)
    expect(missing.payload).toEqual({ error: { code: 'missing-fields' } })
    const dirMissing = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/nope' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(dirMissing.status).toBe(400)
    expect(dirMissing.payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } })
    expect(manager.prune).not.toHaveBeenCalled()
  })

  it('AP3: 成功 200 — wire 只回 pruned 名单（manager.prune 实参 {cwd}）', async () => {
    const manager = makeFakeManager()
    manager.prune.mockResolvedValueOnce({
      pruned: ['stale-a', 'stale-b'],
      removedEntries: [{ name: 'stale-a' }],
    })
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { pruned: ['stale-a', 'stale-b'] } })
    expect(manager.prune).toHaveBeenCalledTimes(1)
    expect(manager.prune).toHaveBeenCalledWith({ cwd: '/repo' })
  })

  it('AP4: prune 抛 GIT_FAILED → 500 git-failed detail.code GIT_FAILED', async () => {
    const manager = makeFakeManager()
    manager.prune.mockRejectedValueOnce(new WorktreeError('GIT_FAILED', 'git worktree prune failed: boom'))
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      { manager, dirExists: DEFAULT_DIR_EXISTS, lookupSession: NO_LOOKUP_HIT, ...DEFAULT_ACTIVATE_DEPS },
    )
    expect(status).toBe(500)
    expect(payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'GIT_FAILED', stderr: 'git worktree prune failed: boom' } },
    })
  })

  it('AP5: 对 removedEntries[].path 逐条归档，响应仍恰为 {result:{pruned}}', async () => {
    const manager = makeFakeManager()
    manager.prune.mockResolvedValueOnce({
      pruned: ['stale-a', 'stale-b'],
      removedEntries: [
        { name: 'stale-a', path: '/repo/.dsh/worktree/stale-a' },
        { name: 'stale-b', path: '/repo/.dsh/worktree/stale-b' },
      ],
    })
    const archiveSessions = vi.fn().mockResolvedValue(undefined)
    const { status, payload } = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions,
      },
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: { pruned: ['stale-a', 'stale-b'] } })
    expect(archiveSessions).toHaveBeenCalledTimes(2)
    expect(archiveSessions).toHaveBeenCalledWith('/repo/.dsh/worktree/stale-a')
    expect(archiveSessions).toHaveBeenCalledWith('/repo/.dsh/worktree/stale-b')
  })

  it('AP6: removedEntries 为空/null 或归档抛错 → 响应不变', async () => {
    const manager = makeFakeManager()
    manager.prune.mockResolvedValueOnce({ pruned: [], removedEntries: null })
    const noEntries = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions: vi.fn(),
      },
    )
    expect(noEntries.status).toBe(200)
    expect(noEntries.payload).toEqual({ result: { pruned: [] } })

    manager.prune.mockResolvedValueOnce({
      pruned: ['bad'],
      removedEntries: [{ name: 'bad', path: '/repo/.dsh/worktree/bad' }],
    })
    const failing = await invokeOnPath(
      GIT_WORKTREE_API.adminPrune,
      { cwd: '/repo' },
      {
        manager,
        dirExists: DEFAULT_DIR_EXISTS,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
        archiveSessions: vi.fn().mockRejectedValue(new Error('boom')),
      },
    )
    expect(failing.status).toBe(200)
    expect(failing.payload).toEqual({ result: { pruned: ['bad'] } })
  })
})

async function mkTmpRepo(): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-rts-'))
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

describe('· 真实 git fixture', () => {
  it('manager.list 与 porcelain 交叉一致，dirty 随改动翻转，未托管并入', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'v2-cross', cwd: dir, createdBy: null })
      await git(['worktree', 'add', '-b', 'plain/x', 'plain-x'], dir)

      const listed = await mgr.list(dir)
      const managed = listed.worktrees.find((w) => w.path === fs.realpathSync(created.worktree.path))
      const unmanaged = listed.worktrees.find((w) => w.path.endsWith('plain-x'))

      // 交叉一致：porcelain 原始输出包含受管条目 path 与 branch ref
      const porcelain = (await git(['worktree', 'list', '--porcelain'], dir)).stdout.trim()
      expect(porcelain).toContain(created.worktree.path)
      expect(porcelain).toContain('branch refs/heads/v2-cross')
      // dirty 字段必由 manager 补齐（porcelain 无 dirty 概念）
      expect(managed).toBeDefined()
      expect(managed!.dirty).toBe(false)
      expect(managed!.managed).toBe(true)
      expect(managed!.branch).toBe('v2-cross')
      expect(unmanaged).toBeDefined()
      expect(unmanaged!.managed).toBe(false)
      expect(unmanaged!.state).toBe('working')
      expect(unmanaged!.name).toBe('plain/x')
      expect(unmanaged!.createdBy).toBeNull()

      await fs.promises.writeFile(path.join(fs.realpathSync(created.worktree.path), 'dirty.txt'), 'x\n')
      const relisted = await mgr.list(dir)
      expect(relisted.worktrees.find((w) => w.path === fs.realpathSync(created.worktree.path))!.dirty).toBe(true)
    } finally {
      await fs.promises.rm(dir, { recursive: true, force: true })
    }
  })

  it('/admin/remove（body 无 createdBy）+ 同 path 两条绑定记录 → 该 path 记录清零、checkout 拆除一次', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    const mgr = createWorktreeManager({ git })
    try {
      const created = await mgr.create({ name: 'dup', cwd: dir, createdBy: 'sess-A' })
      const checkout = created.worktree.path
      await mgr.bindExisting({ name: 'dup', path: checkout, cwd: dir, createdBy: 'sess-B' })
      // 回归：/worktrees 列表对同 path 多记录仍逐条返回（badge 依赖未被破坏）
      expect((await mgr.list(dir)).worktrees.filter((w) => w.path === checkout)).toHaveLength(2)

      const removeBody: WorktreeAdminRemoveRequest = { cwd: dir, kind: 'managed', name: 'dup', force: true }
      const { status, payload } = await invokeOnPath(GIT_WORKTREE_API.adminRemove, removeBody, {
        manager: mgr,
        dirExists: isDirectoryPath,
        lookupSession: NO_LOOKUP_HIT,
        ...DEFAULT_ACTIVATE_DEPS,
      })
      expect(status).toBe(200)
      expect(payload).toEqual({
        result: { removed: { kind: 'managed', name: 'dup', path: checkout } },
      })
      expect((await mgr.list(dir)).worktrees.filter((w) => w.path === checkout)).toHaveLength(0)
      expect(fs.existsSync(checkout)).toBe(false)
    } finally {
      await fs.promises.rm(dir, { recursive: true, force: true })
    }
  })
})

describe('· POST lookup 端点（v0.10.0 模块 05）', () => {
  const EMPTY_PAYLOAD = { result: { isWorktree: false, path: null } }

  async function invokeLookup(
    body: unknown,
    lookupSession: (id: string) => Promise<string | null>,
    opts: { host?: string; headers?: Record<string, string | undefined>; rawBody?: string } = {},
  ): Promise<InvokeResult> {
    const deps: WorktreeRoutesDeps = {
      manager: makeFakeManager(),
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession,
      ...DEFAULT_ACTIVATE_DEPS,
    }
    const route = makeRoutes(deps).routes.find((r) => r.path === GIT_WORKTREE_API.lookup)
    if (route === undefined) throw new Error('no route for lookup')
    const req = new IncomingMessage(new net.Socket())
    Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1' })
    req.headers = { host: opts.host ?? 'localhost:3080', ...opts.headers }
    if (opts.rawBody !== undefined) req.push(opts.rawBody)
    else if (body !== null) req.push(JSON.stringify(body))
    req.push(null)
    const res = makeResponse()
    await route.handler(req, res)
    return {
      status: res.writeHead.mock.calls[0]![0] as number,
      payload: JSON.parse(res.end.mock.calls[0]![0] as string) as Record<string, unknown>,
    }
  }

  it('路由表含 lookup（kind exact + handler 函数）', () => {
    const { routes } = makeRoutes({
      manager: makeFakeManager(),
      dirExists: DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      ...DEFAULT_ACTIVATE_DEPS,
    })
    const route = routes.find((r) => r.path === GIT_WORKTREE_API.lookup)
    expect(route).toBeDefined()
    expect(route!.kind).toBe('exact')
    expect(typeof route!.handler).toBe('function')
  })

  it('命中 → 200 {isWorktree:true, path}，lookupSession 恰 1 次且入参为 sessionId', async () => {
    const lookupSession = vi.fn(async () => '/repo/.dsh/worktree/auto-1')
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession)

    expect(status).toBe(200)
    expect(payload).toEqual({ result: { isWorktree: true, path: '/repo/.dsh/worktree/auto-1' } })
    expect(lookupSession).toHaveBeenCalledTimes(1)
    expect(lookupSession).toHaveBeenCalledWith('s1')
  })

  it('未命中（null）→ 200 空态', async () => {
    const lookupSession = vi.fn(async () => null)
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession)

    expect(status).toBe(200)
    expect(payload).toEqual(EMPTY_PAYLOAD)
    expect(lookupSession).toHaveBeenCalledTimes(1)
  })

  it('缺 sessionId / 空串 / 非 string / 非对象 → 各 200 空态，且不触 lookupSession', async () => {
    const cases: unknown[] = [{}, { sessionId: '' }, { sessionId: 42 }, null, [], 'x']
    for (const body of cases) {
      const lookupSession = vi.fn(async () => '/should-not-be-used')
      const { status, payload } = await invokeLookup(body, lookupSession)
      expect(status).toBe(200)
      expect(payload).toEqual(EMPTY_PAYLOAD)
      expect(lookupSession).not.toHaveBeenCalled()
    }
  })

  it('非法 JSON → 200 空态，且不触 lookupSession', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup(null, lookupSession, { rawBody: 'not-json' })

    expect(status).toBe(200)
    expect(payload).toEqual(EMPTY_PAYLOAD)
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('空 body（无 chunk）→ 200 空态', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup(null, lookupSession)

    expect(status).toBe(200)
    expect(payload).toEqual(EMPTY_PAYLOAD)
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('Host 指向非本端地址 → 403 loopback-denied，且不触 lookupSession', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession, {
      host: 'rebind.attacker.example:3080',
    })

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('headers.host 非 loopback 名 → 403', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession, {
      headers: { host: 'evil.example.com' },
    })

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('sec-fetch-site: cross-site → 403', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession, {
      headers: { 'sec-fetch-site': 'cross-site' },
    })

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('非 loopback origin → 403', async () => {
    const lookupSession = vi.fn(async () => '/should-not-be-used')
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession, {
      headers: { origin: 'https://evil.example.com' },
    })

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(lookupSession).not.toHaveBeenCalled()
  })

  it('lookupSession 抛 WorktreeError(GIT_FAILED) → 200 空态（不 500、不抛）', async () => {
    const lookupSession = async (): Promise<string | null> => {
      throw new WorktreeError('GIT_FAILED', 'x')
    }
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession)

    expect(status).toBe(200)
    expect(payload).toEqual(EMPTY_PAYLOAD)
  })

  it('lookupSession 抛裸 Error → 200 空态', async () => {
    const lookupSession = async (): Promise<string | null> => {
      throw new Error('boom')
    }
    const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession)

    expect(status).toBe(200)
    expect(payload).toEqual(EMPTY_PAYLOAD)
  })

  it('lookupSession 形状漂移（返回 undefined / 空串 / 非 string）→ 200 空态', async () => {
    for (const value of [undefined, '', 42 as unknown as string, {} as unknown as string]) {
      const lookupSession = (async () => value) as unknown as (id: string) => Promise<string | null>
      const { status, payload } = await invokeLookup({ sessionId: 's1' }, lookupSession)
      expect(status).toBe(200)
      expect(payload).toEqual(EMPTY_PAYLOAD)
    }
  })

  it('注入面漂移（lookupSession 缺失）→ 200 空态，不抛', async () => {
    const deps = { manager: makeFakeManager(), dirExists: DEFAULT_DIR_EXISTS } as unknown as WorktreeRoutesDeps
    const route = makeRoutes(deps).routes.find((r) => r.path === GIT_WORKTREE_API.lookup)!
    const res = makeResponse()
    await route.handler(makeRequest({ sessionId: 's1' }), res)
    expect(res.writeHead.mock.calls[0]![0]).toBe(200)
    expect(JSON.parse(res.end.mock.calls[0]![0] as string)).toEqual(EMPTY_PAYLOAD)
  })
})

describe('· POST activate 端点（v0.11.0 模块 03）', () => {
  const OK_BODY: WorktreeActivateRequest = {
    sessionId: 's1',
    cwd: '/repo',
    name: 'wt-1',
    path: '/repo/.dsh/worktree/wt-1',
  }
  const BOUND = {
    repoRoot: '/repo',
    worktree: { name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' },
    appended: true,
  }
  const OK_RESULT = {
    result: { sessionId: 's1', name: 'wt-1', path: '/repo/.dsh/worktree/wt-1', appended: true },
  }

  async function invokeActivate(
    body: unknown,
    opts: {
      sessionExists?: (id: string) => boolean
      dirExists?: (p: string) => boolean
      bound?: unknown
      failure?: Error
      host?: string
    } = {},
  ) {
    const manager = makeFakeManager()
    if (opts.failure !== undefined) manager.bindExisting.mockRejectedValue(opts.failure)
    else manager.bindExisting.mockResolvedValue(opts.bound ?? BOUND)
    const armMode = vi.fn()
    const notifyFailure = vi.fn()
    const deps: WorktreeRoutesDeps = {
      manager,
      dirExists: opts.dirExists ?? DEFAULT_DIR_EXISTS,
      lookupSession: NO_LOOKUP_HIT,
      sessionExists: opts.sessionExists ?? ((): boolean => true),
      armMode,
      notifyFailure,
    }
    const { status, payload } = await invokeOnPath(GIT_WORKTREE_API.activate, body, deps, opts.host)
    return { status, payload, manager, armMode, notifyFailure }
  }

  it('成功 — bindExisting 落盘一次 + 武装 reuse 一次 + 载荷透出 appended', async () => {
    const { status, payload, manager, armMode, notifyFailure } = await invokeActivate(OK_BODY)

    expect(status).toBe(200)
    expect(payload).toEqual(OK_RESULT)
    expect(manager.bindExisting).toHaveBeenCalledTimes(1)
    expect(manager.bindExisting).toHaveBeenCalledWith({
      name: 'wt-1',
      path: '/repo/.dsh/worktree/wt-1',
      cwd: '/repo',
      createdBy: 's1',
    })
    expect(armMode).toHaveBeenCalledTimes(1)
    expect(armMode).toHaveBeenCalledWith('s1', { kind: 'reuse', name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' })
    expect(notifyFailure).not.toHaveBeenCalled()
  })

  it('幂等复调（appended:false）→ 200 且仍武装一次', async () => {
    const { status, payload, armMode } = await invokeActivate(OK_BODY, {
      bound: { ...BOUND, appended: false },
    })

    expect(status).toBe(200)
    expect(payload).toEqual({ result: { ...OK_RESULT.result, appended: false } })
    expect(armMode).toHaveBeenCalledTimes(1)
  })

  it('sessionId / name / path 缺失或非空 string → 400 missing-fields，零绑定零武装', async () => {
    for (const body of [
      { cwd: '/repo', name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' },
      { ...OK_BODY, sessionId: '' },
      { ...OK_BODY, sessionId: 42 as unknown as string },
      { ...OK_BODY, name: '' },
      { ...OK_BODY, name: 42 as unknown as string },
      { ...OK_BODY, path: '' },
      { ...OK_BODY, path: 42 as unknown as string },
    ]) {
      const { status, payload, manager, armMode } = await invokeActivate(body)
      expect(status).toBe(400)
      expect(payload).toEqual({ error: { code: 'missing-fields' } })
      expect(manager.bindExisting).not.toHaveBeenCalled()
      expect(armMode).not.toHaveBeenCalled()
    }
  })

  it('sessionId 不存在（sessionExists→false）→ 400 missing-fields，零绑定', async () => {
    const { status, payload, manager, armMode } = await invokeActivate(OK_BODY, { sessionExists: () => false })

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'missing-fields', detail: { cwd: '/repo' } } })
    expect(manager.bindExisting).not.toHaveBeenCalled()
    expect(armMode).not.toHaveBeenCalled()
  })

  it('cwd 目录不存在 → 400 dir-missing + detail.cwd，零绑定', async () => {
    const { status, payload, manager } = await invokeActivate(OK_BODY, { dirExists: () => false })

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'dir-missing', detail: { cwd: '/repo' } } })
    expect(manager.bindExisting).not.toHaveBeenCalled()
  })

  it('bindExisting 抛 INVALID_NAME → 400 git-failed + 零武装 + 恰一次 notifyFailure', async () => {
    const { status, payload, armMode, notifyFailure } = await invokeActivate(OK_BODY, {
      failure: new WorktreeError('INVALID_NAME', 'bad name'),
    })

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'git-failed', detail: { code: 'INVALID_NAME', stderr: 'bad name' } } })
    // 顺序铁律（commands.ts:267-282）：bindExisting 抛错 → 绝不 arm。
    expect(armMode).not.toHaveBeenCalled()
    expect(notifyFailure).toHaveBeenCalledTimes(1)
    const [sessionId, message] = notifyFailure.mock.calls[0] as [string, string]
    expect(sessionId).toBe('s1')
    expect(message).toContain('git-worktree')
  })

  it('bindExisting 抛 INVALID_INPUT（主 checkout / 非受管）→ 400 git-failed + 零武装', async () => {
    const { status, payload, armMode } = await invokeActivate(OK_BODY, {
      failure: new WorktreeError('INVALID_INPUT', 'not a managed checkout'),
    })

    expect(status).toBe(400)
    expect(payload).toEqual({
      error: { code: 'git-failed', detail: { code: 'INVALID_INPUT', stderr: 'not a managed checkout' } },
    })
    expect(armMode).not.toHaveBeenCalled()
  })

  it('bindExisting 抛未知错误 → 500 git-failed + detail.code UNKNOWN + 零武装', async () => {
    const { status, payload, armMode } = await invokeActivate(OK_BODY, { failure: new Error('boom') })

    expect(status).toBe(500)
    expect(payload).toMatchObject({ error: { code: 'git-failed', detail: { code: 'UNKNOWN' } } })
    expect(armMode).not.toHaveBeenCalled()
  })

  it('Host 非本端地址 → 403 loopback-denied，零绑定', async () => {
    const { status, payload, manager } = await invokeActivate(OK_BODY, { host: 'rebind.attacker.example:3080' })

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(manager.bindExisting).not.toHaveBeenCalled()
  })
})
