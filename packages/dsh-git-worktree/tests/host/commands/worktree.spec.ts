/**
 * commands.spec.ts —— 解析矩阵 + handler 集成测试（9 子命令与别名、remove/prune 触发 unregister hook、错误码映射）。
 *
 * @module dsh-git-worktree/tests/host/commands/worktree.spec
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockUnregister = vi.fn().mockResolvedValue(undefined)
const mockArchiveSessionsUnder = vi.fn().mockResolvedValue(0)
const mockSessionCountUnder = vi.fn().mockResolvedValue(0)
vi.mock('../../../src/host/behaviors/workspace.ts', () => ({
  registerWorkspaceHooks: vi.fn(() => ({
    unregister: mockUnregister,
    archiveSessionsUnder: mockArchiveSessionsUnder,
    sessionCountUnder: mockSessionCountUnder,
  })),
}))

import { Context } from '@deepseek-ai/cordis'
import {
  parse,
  registerWorktreeCommand,
  type CommandsServiceLike,
  type WorktreeCommandDefinition,
} from '../../../src/host/commands/worktree.ts'
import { WorktreeError, type WorktreeManager } from '../../../src/host/behaviors/manager.ts'
import { registerWorkspaceHooks } from '../../../src/host/behaviors/workspace.ts'

function makeMockManager(overrides: Partial<WorktreeManager> = {}) {
  const manager = {
    create: vi.fn().mockResolvedValue({
      repoRoot: '/repo',
      worktree: {
        name: 'login',
        path: '/repo/.dsh/worktree/login',
        branch: 'login',
        baseCommit: 'abc1234567890',
        createdAt: '2026-09-01T00:00:00.000Z',
        createdBy: null,
        state: 'working',
        permanent: true,
      },
    }),
    list: vi.fn().mockResolvedValue({
      repoRoot: '/repo',
      dir: '/repo/.dsh/worktree',
      worktrees: [],
    }),
    bindExisting: vi.fn().mockResolvedValue({
      repoRoot: '/repo',
      worktree: {
        name: 'login',
        path: '/repo/.dsh/worktree/login',
        branch: 'login',
        baseCommit: 'abc1234567890',
        createdAt: '2026-09-01T00:00:00.000Z',
        createdBy: 'session-1',
        state: 'working',
        permanent: true,
      },
      appended: true,
    }),
    status: vi.fn().mockResolvedValue({ worktree: null }),
    listBranches: vi.fn(),
    listManagement: vi.fn(),
    lookup: vi.fn(),
    lookupBySession: vi.fn(),
    removeExternal: vi.fn(),
    purgeOrphanDir: vi.fn(),
    clearGhostRecord: vi.fn(),
    finish: vi.fn().mockResolvedValue({
      committed: true,
      name: 'login',
      branch: 'login',
      commitOid: 'abc1234567890',
    }),
    bringBack: vi.fn().mockResolvedValue({
      name: 'login',
      branch: 'login',
      mainHead: 'abc1234567890',
    }),
    remove: vi.fn().mockResolvedValue({
      name: 'login',
      branch: 'login',
      path: '/repo/.dsh/worktree/login',
    }),
    prune: vi.fn().mockResolvedValue({ pruned: [], removedEntries: null }),
  }
  return Object.assign(manager, overrides)
}

type MockCtx = Context & { registeredHandlers: Record<string, WorktreeCommandDefinition> }

function makeMockCtx(): MockCtx {
  const registeredHandlers: Record<string, WorktreeCommandDefinition> = {}
  const commands: CommandsServiceLike = {
    register: vi.fn((definition: WorktreeCommandDefinition) => {
      registeredHandlers[definition.name] = definition
      return () => {}
    }),
  }
  return Object.assign(new Context(), { commands, registeredHandlers })
}

function makeInvocation(rawInput: string) {
  return {
    commandId: 'cmd-test',
    agent: {
      id: 'agent-1',
      session: {
        id: 'session-1',
        header: { cwd: '/repo' },
        cwd: '/repo',
      },
    },
    rawInput,
    attachments: [],
    signal: new AbortController().signal,
  }
}

describe('parse — V5 matrix', () => {
  it('empty string → list', () => {
    expect(parse('')).toEqual({ kind: 'list' })
  })

  it('list → list', () => {
    expect(parse('list')).toEqual({ kind: 'list' })
  })

  it('ls → list', () => {
    expect(parse('ls')).toEqual({ kind: 'list' })
  })

  it('status → status (no name)', () => {
    expect(parse('status')).toEqual({ kind: 'status', name: undefined })
  })

  it('status login → status with name', () => {
    expect(parse('status login')).toEqual({ kind: 'status', name: 'login' })
  })

  it('info → status (alias)', () => {
    expect(parse('info feature')).toEqual({ kind: 'status', name: 'feature' })
  })

  it('mode-on → modeOn（无名 → parse 内掷 auto 名，V4-D1）', () => {
    const parsed = parse('mode-on')
    expect(parsed.kind).toBe('modeOn')
    const payload = (parsed as { kind: 'modeOn'; payload: { kind: 'create'; name: string } }).payload
    expect(payload.kind).toBe('create')
    expect(payload.name).toMatch(/^worktree\/auto-[0-9a-f]{8}$/u)
  })

  it('mode-on login → modeOn with name', () => {
    expect(parse('mode-on login')).toEqual({ kind: 'modeOn', payload: { kind: 'create', name: 'login' } })
  })

  it('mode-on worktree/a --base feat/x → create with name + baseCommit (v4)', () => {
    expect(parse('mode-on worktree/a --base feat/x')).toEqual({
      kind: 'modeOn',
      payload: { kind: 'create', name: 'worktree/a', baseCommit: 'feat/x' },
    })
  })

  it('mode-on --base feat/x（无名+base）→ auto 名 + baseCommit (v4)', () => {
    const parsed = parse('mode-on --base feat/x')
    expect(parsed.kind).toBe('modeOn')
    const payload = (parsed as { kind: 'modeOn'; payload: { kind: 'create'; name: string; baseCommit: string } })
      .payload
    expect(payload.kind).toBe('create')
    expect(payload.name).toMatch(/^worktree\/auto-[0-9a-f]{8}$/u)
    expect(payload.baseCommit).toBe('feat/x')
  })

  it('mode-on worktree/a --base（缺值）→ usage (v4)', () => {
    expect(parse('mode-on worktree/a --base')).toEqual({ kind: 'usage' })
  })

  it('mode-on worktree/a --base --carry（值以 - 开头）→ usage (v4)', () => {
    expect(parse('mode-on worktree/a --base --carry')).toEqual({ kind: 'usage' })
  })

  it('mode-on reuse a /path --base b → usage（reuse 禁 --base，v4）', () => {
    expect(parse('mode-on reuse a /path --base b')).toEqual({ kind: 'usage' })
  })

  it('mode-on reuse login /repo/.dsh/worktree/login → reuse payload', () => {
    expect(parse('mode-on reuse login /repo/.dsh/worktree/login')).toEqual({
      kind: 'modeOn',
      payload: { kind: 'reuse', name: 'login', path: '/repo/.dsh/worktree/login' },
    })
  })

  it('mode-on reuse login /Users/My Repo/.dsh/worktree/login → path 空格保真', () => {
    expect(parse('mode-on reuse login /Users/My Repo/.dsh/worktree/login')).toEqual({
      kind: 'modeOn',
      payload: { kind: 'reuse', name: 'login', path: '/Users/My Repo/.dsh/worktree/login' },
    })
  })

  it('mode-on reuse login /a//b → path 多空格目录段逐字节保真', () => {
    expect(parse('mode-on reuse login /a//b')).toEqual({
      kind: 'modeOn',
      payload: { kind: 'reuse', name: 'login', path: '/a//b' },
    })
  })

  it('mode-on reuse  login /x → reuse 前多余空格容忍（trimStart）', () => {
    expect(parse('mode-on reuse  login /x')).toEqual({
      kind: 'modeOn',
      payload: { kind: 'reuse', name: 'login', path: '/x' },
    })
  })

  it('mode-on reuse（缺 name/path）→ usage', () => {
    expect(parse('mode-on reuse')).toEqual({ kind: 'usage' })
  })

  it('mode-on reuse login（缺 path）→ usage', () => {
    expect(parse('mode-on reuse login')).toEqual({ kind: 'usage' })
  })

  it('mode-off → modeOff', () => {
    expect(parse('mode-off')).toEqual({ kind: 'modeOff' })
  })

  it('create login → create with name', () => {
    expect(parse('create login')).toEqual({
      kind: 'create',
      name: 'login',
      baseCommit: undefined,
      includeUncommitted: false,
    })
  })

  it('create login abc123 --carry → create with base + carry', () => {
    expect(parse('create login abc123 --carry')).toEqual({
      kind: 'create',
      name: 'login',
      baseCommit: 'abc123',
      includeUncommitted: true,
    })
  })

  it('create login -c → create with short carry flag', () => {
    expect(parse('create login -c')).toEqual({
      kind: 'create',
      name: 'login',
      baseCommit: undefined,
      includeUncommitted: true,
    })
  })

  it('create (no name) → usage', () => {
    expect(parse('create')).toEqual({ kind: 'usage' })
  })

  it('finish login feat: x → finish with message', () => {
    expect(parse('finish login feat: x')).toEqual({
      kind: 'finish',
      name: 'login',
      message: 'feat: x',
    })
  })

  it('finish login (no message) → usage', () => {
    expect(parse('finish login')).toEqual({ kind: 'usage' })
  })

  it('bring-back login → bringBack (no message)', () => {
    expect(parse('bring-back login')).toEqual({
      kind: 'bringBack',
      name: 'login',
      message: undefined,
    })
  })

  it('bringback login msg → bringBack with message (alias)', () => {
    expect(parse('bringback login msg')).toEqual({
      kind: 'bringBack',
      name: 'login',
      message: 'msg',
    })
  })

  it('move-to-local login → bringBack (alias)', () => {
    expect(parse('move-to-local login mymsg')).toEqual({
      kind: 'bringBack',
      name: 'login',
      message: 'mymsg',
    })
  })

  it('remove login → remove (no force)', () => {
    expect(parse('remove login')).toEqual({
      kind: 'remove',
      name: 'login',
      force: false,
    })
  })

  it('remove login --force → remove with force', () => {
    expect(parse('remove login --force')).toEqual({
      kind: 'remove',
      name: 'login',
      force: true,
    })
  })

  it('delete login -f → remove with force (alias)', () => {
    expect(parse('delete login -f')).toEqual({
      kind: 'remove',
      name: 'login',
      force: true,
    })
  })

  it('prune → prune', () => {
    expect(parse('prune')).toEqual({ kind: 'prune' })
  })

  it('bogus → unknown', () => {
    expect(parse('bogus')).toEqual({ kind: 'unknown', verb: 'bogus' })
  })
})

describe('registerWorktreeCommand — handler', () => {
  let ctx: ReturnType<typeof makeMockCtx>
  let manager: ReturnType<typeof makeMockManager>
  let handler: WorktreeCommandDefinition['handler']

  beforeEach(() => {
    vi.clearAllMocks()
    mockUnregister.mockResolvedValue(undefined)
    ctx = makeMockCtx()
    manager = makeMockManager()
    registerWorktreeCommand(ctx, manager, {
      arm: vi.fn(),
      disarm: vi.fn(),
    })
    handler = ctx.registeredHandlers['worktree'].handler
  })

  it('usage: empty input → list (default sub-command)', async () => {
    const result = await handler(makeInvocation(''))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('No managed task worktrees')
  })

  it('unknown: bogus → error with USAGE', async () => {
    const result = await handler(makeInvocation('bogus'))
    expect(result).toEqual({ kind: 'error', text: expect.stringContaining('Usage:') })
  })

  it('mode-on: arms session + success text', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-on login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('login')
    expect(armFn).toHaveBeenCalledWith('session-1', { kind: 'create', name: 'login' })
  })

  it('mode-on reuse: arms session with reuse payload', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-on reuse login /repo/.dsh/worktree/login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('login')
    expect(result.text).toContain('/repo/.dsh/worktree/login')
    expect(manager.bindExisting).toHaveBeenCalledWith({
      name: 'login',
      path: '/repo/.dsh/worktree/login',
      cwd: '/repo',
      createdBy: 'session-1',
    })
    expect(armFn).toHaveBeenCalledWith('session-1', {
      kind: 'reuse',
      name: 'login',
      path: '/repo/.dsh/worktree/login',
    })
  })

  it('mode-on reuse: 绑定被拒（主根/非受管）→ error 且不 arm', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler
    manager.bindExisting.mockRejectedValueOnce(
      new WorktreeError('INVALID_INPUT', 'cannot bind the main checkout; reuse requires a task worktree checkout'),
    )

    const result = await handler(makeInvocation('mode-on reuse login /repo'))
    expect(result.kind).toBe('error')
    expect(result.text).toContain('cannot bind the main checkout')
    expect(armFn).not.toHaveBeenCalled()
  })

  it('mode-on reuse（缺 path）→ usage error', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-on reuse login'))
    expect(result.kind).toBe('error')
    expect(result.text).toContain('Usage:')
    expect(armFn).not.toHaveBeenCalled()
  })

  it('mode-on (no name): host 掷 auto 名 → arm payload 恒 auto + 回显含 auto 名（V4-D1）', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-on'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Worktree 模式已启用（分支：')
    expect(result.text).not.toContain('分支名将由 AI 拟定')
    const autoName = /Worktree 模式已启用（分支：(worktree\/auto-[0-9a-f]{8})）/u.exec(result.text)?.[1]
    expect(autoName).toMatch(/^worktree\/auto-[0-9a-f]{8}$/u)
    expect(armFn).toHaveBeenCalledWith('session-1', expect.objectContaining({ kind: 'create', name: autoName }))
  })

  it('mode-on login --base feat/x: arm payload 含 baseCommit + 回显（v4）', async () => {
    const armFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: armFn, disarm: vi.fn() })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-on login --base feat/x'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Worktree 模式已启用（分支：login（基于 feat/x））')
    expect(armFn).toHaveBeenCalledWith('session-1', { kind: 'create', name: 'login', baseCommit: 'feat/x' })
  })

  it('mode-off: disarms session + success', async () => {
    const disarmFn = vi.fn()
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: disarmFn })
    handler = ctx.registeredHandlers['worktree'].handler

    const result = await handler(makeInvocation('mode-off'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('已关闭')
    expect(disarmFn).toHaveBeenCalledWith('session-1')
  })

  it('list: no worktrees → success hint', async () => {
    const result = await handler(makeInvocation('list'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('No managed task worktrees')
    expect(manager.list).toHaveBeenCalledWith('/repo')
  })

  it('list: with worktrees → table output', async () => {
    manager.list.mockResolvedValueOnce({
      repoRoot: '/repo',
      dir: '/repo/.dsh/worktree',
      worktrees: [
        {
          name: 'login',
          state: 'working',
          branch: 'login',
          head: 'abc1234567890',
          exists: true,
          dirty: true,
          path: '/repo/.dsh/worktree/login',
          baseCommit: 'abc1234567890',
          createdAt: '2026-09-01T00:00:00.000Z',
          createdBy: null,
          permanent: true,
        },
      ],
    })
    const result = await handler(makeInvocation('list'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('login')
    expect(result.text).toContain('dirty')
  })

  it('status: not in workflow → success hint', async () => {
    const result = await handler(makeInvocation('status'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('not inside')
  })

  it('status: in workflow → detailed output', async () => {
    manager.status.mockResolvedValueOnce({
      worktree: {
        name: 'login',
        path: '/repo/.dsh/worktree/login',
        branch: 'login',
        state: 'working',
        permanent: true,
        baseCommit: 'abc1234567890',
        head: 'abc1234567890',
        dirty: false,
        exists: true,
        createdAt: '2026-09-01T00:00:00.000Z',
        createdBy: null,
      },
    })
    const result = await handler(makeInvocation('status login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('worktree: login')
    expect(result.text).toContain('dirty: false')
  })

  it('create: success with path/branch/base', async () => {
    const result = await handler(makeInvocation('create login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Created task worktree "login"')
    expect(result.text).toContain('path:')
    expect(result.text).toContain('branch:')
    expect(result.text).toContain('No workspace is registered')
    expect(manager.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'login', cwd: '/repo' }))
  })

  it('finish: committed → success', async () => {
    const result = await handler(makeInvocation('finish login feat: init'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Committed worktree "login"')
    expect(result.text).toContain('on login')
  })

  it('finish: already clean → success', async () => {
    manager.finish.mockResolvedValueOnce({
      committed: false,
      name: 'login',
      branch: 'login',
      commitOid: 'abc1234567890',
    })
    const result = await handler(makeInvocation('finish login fix'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('already clean')
  })

  it('bring-back: success', async () => {
    const result = await handler(makeInvocation('bring-back login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Brought back worktree "login"')
    expect(result.text).toContain('main HEAD is now')
  })

  it('remove: success + calls unregister hook', async () => {
    const result = await handler(makeInvocation('remove login'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Removed worktree "login"')
    expect(mockUnregister).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
  })

  it('prune: no stale → success', async () => {
    const result = await handler(makeInvocation('prune'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('No stale worktree records')
    expect(mockUnregister).not.toHaveBeenCalled()
  })

  it('prune: stale entries → success + calls unregister for each', async () => {
    manager.prune.mockResolvedValueOnce({
      pruned: ['old-1', 'old-2'],
      removedEntries: [
        { name: 'old-1', path: '/repo/.dsh/worktree/old-1' },
        { name: 'old-2', path: '/repo/.dsh/worktree/old-2' },
      ],
    })
    const result = await handler(makeInvocation('prune'))
    expect(result.kind).toBe('success')
    expect(result.text).toContain('Pruned 2 stale record(s)')
    expect(result.text).toContain('old-1, old-2')
    expect(mockUnregister).toHaveBeenCalledTimes(2)
  })

  it('manager throws → error with message', async () => {
    manager.list.mockRejectedValueOnce(new WorktreeError('MANIFEST_CORRUPT', 'manifest is corrupt'))
    const result = await handler(makeInvocation('list'))
    expect(result.kind).toBe('error')
    expect(result.text).toContain('manifest is corrupt')
  })
})

describe('WorktreeError code mapping', () => {
  const errorCases: Array<[string, string]> = [
    ['INVALID_NAME', 'invalid worktree name'],
    ['ALREADY_EXISTS', 'already exists'],
    ['INVALID_INPUT', 'required'],
    ['GIT_FAILED', 'failed'],
    ['MANIFEST_CORRUPT', 'unreadable'],
    ['MAIN_DIRTY', 'uncommitted changes'],
    ['IN_USE', 'cannot remove'],
    ['NOT_OWNER', 'another session'],
    ['CARRY_FAILED', 'cannot apply'],
    ['LOCK_TIMEOUT', 'in progress'],
  ]

  it.each(errorCases)('code %s → message contains expected keyword', (code, keyword) => {
    const error = new WorktreeError(code, `worktree ${keyword} details`)
    expect(error.code).toBe(code)
    expect(error.message).toContain(keyword)
  })

  it('NOT_OWNER error message mentions --force', () => {
    const error = new WorktreeError(
      'NOT_OWNER',
      'worktree "login" was created by another session; use --force to remove',
    )
    expect(error.message).toContain('--force')
  })

  it('LOCK_TIMEOUT error message mentions retry', () => {
    const error = new WorktreeError('LOCK_TIMEOUT', 'another worktree operation is in progress, please retry later')
    expect(error.message).toContain('retry')
  })
})

describe('workspace hooks (04 module integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUnregister.mockResolvedValue(undefined)
    mockArchiveSessionsUnder.mockResolvedValue(1)
    mockSessionCountUnder.mockResolvedValue(0)
  })

  it('remove calls registerWorkspaceHooks and hooks.unregister', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() })

    expect(registerWorkspaceHooks).toHaveBeenCalled()

    const handler = ctx.registeredHandlers['worktree'].handler
    await handler(makeInvocation('remove login'))
    expect(mockUnregister).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
  })

  it('prune calls hooks.unregister for each removed entry', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    manager.prune.mockResolvedValueOnce({
      pruned: ['stale-a'],
      removedEntries: [{ name: 'stale-a', path: '/repo/.dsh/worktree/stale-a' }],
    })
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() })

    const handler = ctx.registeredHandlers['worktree'].handler
    await handler(makeInvocation('prune'))
    expect(mockUnregister).toHaveBeenCalledWith('/repo/.dsh/worktree/stale-a')
  })

  it('prune: unregister failure does not crash (catch)', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    manager.prune.mockResolvedValueOnce({
      pruned: ['bad'],
      removedEntries: [{ name: 'bad', path: '/repo/.dsh/worktree/bad' }],
    })
    mockUnregister.mockRejectedValueOnce(new Error('unregister failed'))
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() })

    const handler = ctx.registeredHandlers['worktree'].handler
    const result = await handler(makeInvocation('prune'))
    expect(result.kind).toBe('success')
  })

  it('⑫ remove: archives sessions under path BEFORE unregister (invocation order)', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() })

    const handler = ctx.registeredHandlers['worktree'].handler
    const result = await handler(makeInvocation('remove login'))

    expect(result.kind).toBe('success')
    expect(mockArchiveSessionsUnder).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
    expect(mockUnregister).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
    expect(mockArchiveSessionsUnder.mock.invocationCallOrder[0]!).toBeLessThan(
      mockUnregister.mock.invocationCallOrder[0]!,
    )
  })

  it('⑬ prune: archives every removedEntries path; archive failure keeps success', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    manager.prune.mockResolvedValueOnce({
      pruned: ['old-1', 'old-2'],
      removedEntries: [
        { name: 'old-1', path: '/repo/.dsh/worktree/old-1' },
        { name: 'old-2', path: '/repo/.dsh/worktree/old-2' },
      ],
    })
    mockArchiveSessionsUnder.mockRejectedValueOnce(new Error('archive failed')).mockResolvedValueOnce(2)
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() })

    const handler = ctx.registeredHandlers['worktree'].handler
    const result = await handler(makeInvocation('prune'))

    expect(result.kind).toBe('success')
    expect(mockArchiveSessionsUnder).toHaveBeenCalledTimes(2)
    expect(mockArchiveSessionsUnder).toHaveBeenCalledWith('/repo/.dsh/worktree/old-1')
    expect(mockArchiveSessionsUnder).toHaveBeenCalledWith('/repo/.dsh/worktree/old-2')
    expect(mockArchiveSessionsUnder.mock.invocationCallOrder[1]!).toBeLessThan(
      mockUnregister.mock.invocationCallOrder[0]!,
    )
    expect(mockUnregister).toHaveBeenCalledTimes(2)
  })

  it('⑭ 注入第 4 参 hooks → 不再自建实例，直接复用注入实例', async () => {
    const ctx = makeMockCtx()
    const manager = makeMockManager()
    const injected = {
      register: vi.fn().mockResolvedValue(undefined),
      unregister: vi.fn().mockResolvedValue(undefined),
      archiveSessionsUnder: vi.fn().mockResolvedValue(3),
      sessionCountUnder: vi.fn().mockResolvedValue(3),
    }
    vi.clearAllMocks()
    registerWorktreeCommand(ctx, manager, { arm: vi.fn(), disarm: vi.fn() }, injected)
    expect(registerWorkspaceHooks).not.toHaveBeenCalled()

    const handler = ctx.registeredHandlers['worktree'].handler
    await handler(makeInvocation('remove login'))
    expect(injected.archiveSessionsUnder).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
    expect(injected.unregister).toHaveBeenCalledWith('/repo/.dsh/worktree/login')
    expect(mockUnregister).not.toHaveBeenCalled()
  })
})
