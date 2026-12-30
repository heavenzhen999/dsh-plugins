/**
 * workspace.spec.ts —— workspace 注册 hooks：register/unregister 五场景与 best-effort 吞没。
 *
 * @module dsh-git-worktree/tests/host/behaviors/workspace.spec
 */
import { describe, it, expect, vi } from 'vitest'
import { registerWorkspaceHooks } from '../../../src/host/behaviors/workspace.ts'
import type { WorktreeEntry } from '../../../src/host/behaviors/manager.ts'

function makeEntry(overrides?: Partial<WorktreeEntry>): WorktreeEntry {
  return {
    name: 'feature/login',
    path: '/repo/.dsh/worktree/feature/login',
    branch: 'feature/login',
    baseCommit: 'abc123',
    createdAt: '2026-09-01T00:00:00.000Z',
    createdBy: null,
    state: 'working',
    permanent: true,
    ...overrides,
  }
}

interface EnvironmentsStub {
  mainDirectory(id: string): string
}

function makeRegistry(overrides?: {
  create?: ReturnType<typeof vi.fn>
  resolveByPath?: ReturnType<typeof vi.fn>
  delete?: ReturnType<typeof vi.fn>
  list?: ReturnType<typeof vi.fn>
  archiveSession?: ReturnType<typeof vi.fn>
  environments?: EnvironmentsStub
}): {
  create: ReturnType<typeof vi.fn>
  resolveByPath: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
  environments: EnvironmentsStub
  list?: ReturnType<typeof vi.fn>
  archiveSession?: ReturnType<typeof vi.fn>
} {
  const reg: {
    create: ReturnType<typeof vi.fn>
    resolveByPath: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    environments: EnvironmentsStub
    list?: ReturnType<typeof vi.fn>
    archiveSession?: ReturnType<typeof vi.fn>
  } = {
    create: overrides?.create ?? vi.fn().mockResolvedValue({ id: 'ws-1' }),
    resolveByPath: overrides?.resolveByPath ?? vi.fn().mockResolvedValue(undefined),
    delete: overrides?.delete ?? vi.fn().mockResolvedValue(true),
    environments: overrides?.environments ?? { mainDirectory: () => '' },
  }
  if (overrides?.list !== undefined) reg.list = overrides.list
  if (overrides?.archiveSession !== undefined) reg.archiveSession = overrides.archiveSession
  return reg
}

describe('registerWorkspaceHooks', () => {
  it('register calls create with correct path and title', async () => {
    const reg = makeRegistry()
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    const entry = makeEntry()
    await hooks.register(entry)

    expect(reg.create).toHaveBeenCalledOnce()
    expect(reg.create).toHaveBeenCalledWith('/repo/.dsh/worktree/feature/login', '[worktree] feature/login')
  })

  it('unregister resolves and deletes when workspace exists', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockResolvedValue({ id: 'ws-42', path: '/repo/.dsh/worktree/feature/login' }),
    })
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.unregister('/repo/.dsh/worktree/feature/login')

    expect(reg.resolveByPath).toHaveBeenCalledOnce()
    expect(reg.resolveByPath).toHaveBeenCalledWith('/repo/.dsh/worktree/feature/login')
    expect(reg.delete).toHaveBeenCalledOnce()
    expect(reg.delete).toHaveBeenCalledWith('ws-42')
  })

  it('unregister does not call delete when resolveByPath returns undefined', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockResolvedValue(undefined),
    })
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.unregister('/nonexistent/path')

    expect(reg.resolveByPath).toHaveBeenCalledOnce()
    expect(reg.delete).not.toHaveBeenCalled()
  })

  // degrade: git-worktree-workspace-registry
  it('register and unregister silently return when ctx.get returns undefined', async () => {
    const ctx = { get: () => undefined }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.register(makeEntry())
    await hooks.unregister('/any/path')
  })

  it('register swallows create errors (best-effort)', async () => {
    const reg = makeRegistry({
      create: vi.fn().mockRejectedValue(new Error('create failed')),
    })
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.register(makeEntry())
  })

  it('unregister swallows resolveByPath errors (best-effort)', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockRejectedValue(new Error('resolve failed')),
    })
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.unregister('/repo/.dsh/worktree/feature/login')
    expect(reg.delete).not.toHaveBeenCalled()
  })

  it('unregister swallows delete errors (best-effort)', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockResolvedValue({ id: 'ws-99' }),
      delete: vi.fn().mockRejectedValue(new Error('delete failed')),
    })
    const ctx = { get: () => reg }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.unregister('/repo/.dsh/worktree/feature/login')
  })

  it('register and unregister silently return for non-registry shape', async () => {
    const brokenRegistry = {
      create: vi.fn(),
      resolveByPath: vi.fn(),
    }
    const ctx = { get: () => brokenRegistry }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.register(makeEntry())
    await hooks.unregister('/any/path')

    expect(brokenRegistry.create).not.toHaveBeenCalled()
    expect(brokenRegistry.resolveByPath).not.toHaveBeenCalled()
  })

  it('silently returns when ctx.get is undefined', async () => {
    const ctx = {} as { get: () => undefined }
    const hooks = registerWorkspaceHooks(ctx)

    await hooks.register(makeEntry())
    await hooks.unregister('/any/path')
    await hooks.archiveSessionsUnder('/any/path')
    await hooks.sessionCountUnder('/any/path')
  })
})

describe('archiveSessionsUnder / sessionCountUnder（v0.7.0 模块 04）', () => {
  const PATH = '/repo/.dsh/worktree/feature/login'

  it('① list() 命中该 path → 逐条 archiveSession，返回 2；计数同源', async () => {
    const reg = makeRegistry({
      list: vi.fn(() => [{ id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['s1', 's2'] }]),
      environments: { mainDirectory: () => PATH },
      archiveSession: vi.fn().mockResolvedValue(undefined),
    })
    const hooks = registerWorkspaceHooks({ get: () => reg })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(2)
    expect(reg.archiveSession).toHaveBeenCalledTimes(2)
    expect(reg.archiveSession).toHaveBeenNthCalledWith(1, 's1')
    expect(reg.archiveSession).toHaveBeenNthCalledWith(2, 's2')
    expect(reg.resolveByPath).not.toHaveBeenCalled()
    await expect(hooks.sessionCountUnder(PATH)).resolves.toBe(2)
  })

  it('② 无 list → resolveByPath 命中；归档早退（resolve）不抛', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockResolvedValue({ id: 'ws-2', path: PATH, sessionIds: ['s1'] }),
      archiveSession: vi.fn().mockResolvedValue(undefined),
    })
    const hooks = registerWorkspaceHooks({ get: () => reg })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(1)
    expect(reg.archiveSession).toHaveBeenCalledWith('s1')
    await expect(hooks.sessionCountUnder(PATH)).resolves.toBe(1)
  })

  it('③ WorkspaceUnknownSessionError → 静默（不 warn），其余 session 仍归档', async () => {
    const unknown = Object.assign(new Error('unknown session'), {
      name: 'WorkspaceUnknownSessionError',
    })
    const archiveSession = vi.fn().mockRejectedValueOnce(unknown).mockResolvedValueOnce(undefined)
    const logger = { warn: vi.fn() }
    const reg = makeRegistry({
      list: vi.fn(() => [{ id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['gone', 's2'] }]),
      environments: { mainDirectory: () => PATH },
      archiveSession,
    })
    const hooks = registerWorkspaceHooks({ get: () => reg, logger })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(2)
    expect(archiveSession).toHaveBeenCalledTimes(2)
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('④ 普通 Error → 不抛且 logger.warn 被调', async () => {
    const logger = { warn: vi.fn() }
    const reg = makeRegistry({
      list: vi.fn(() => [{ id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['s1'] }]),
      environments: { mainDirectory: () => PATH },
      archiveSession: vi.fn().mockRejectedValue(new Error('storage down')),
    })
    const hooks = registerWorkspaceHooks({ get: () => reg, logger })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(1)
    expect(logger.warn).toHaveBeenCalledOnce()
    expect(String(logger.warn.mock.calls[0]![0])).toContain('storage down')
  })

  it('⑤ registry 缺失 / 无 archiveSession / 非 registry shape → 0 静默', async () => {
    const missing = registerWorkspaceHooks({ get: () => undefined })
    await expect(missing.archiveSessionsUnder(PATH)).resolves.toBe(0)
    await expect(missing.sessionCountUnder(PATH)).resolves.toBe(0)

    const noArchive = makeRegistry({
      list: vi.fn(() => [{ id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['s1'] }]),
      environments: { mainDirectory: () => PATH },
    })
    const hooksNoArchive = registerWorkspaceHooks({ get: () => noArchive })
    await expect(hooksNoArchive.archiveSessionsUnder(PATH)).resolves.toBe(0)
    await expect(hooksNoArchive.sessionCountUnder(PATH)).resolves.toBe(1)

    const broken = { create: vi.fn(), resolveByPath: vi.fn(), list: vi.fn(() => []) }
    const hooksBroken = registerWorkspaceHooks({ get: () => broken })
    await expect(hooksBroken.archiveSessionsUnder(PATH)).resolves.toBe(0)
    await expect(hooksBroken.sessionCountUnder(PATH)).resolves.toBe(0)
  })

  it('⑥ 无 list 且 resolveByPath reject（目录已删）→ 0 静默，不归档', async () => {
    const reg = makeRegistry({
      resolveByPath: vi.fn().mockRejectedValue(new Error('ENOENT: no such file or directory')),
      archiveSession: vi.fn(),
    })
    const hooks = registerWorkspaceHooks({ get: () => reg })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(0)
    await expect(hooks.sessionCountUnder(PATH)).resolves.toBe(0)
    expect(reg.archiveSession).not.toHaveBeenCalled()
  })

  it('⑦ list() 无该 path → 0（不回退 resolveByPath）', async () => {
    const reg = makeRegistry({
      list: vi.fn(() => [{ id: 'ws-other', defaultEnvironmentId: 'env-other', sessionIds: ['s9'] }]),
      environments: { mainDirectory: () => '/repo/.dsh/worktree/other' },
      archiveSession: vi.fn(),
    })
    const hooks = registerWorkspaceHooks({ get: () => reg })

    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(0)
    await expect(hooks.sessionCountUnder(PATH)).resolves.toBe(0)
    expect(reg.resolveByPath).not.toHaveBeenCalled()
    expect(reg.archiveSession).not.toHaveBeenCalled()
  })

  it('⑨ 多个工作区共享同一主目录 → 并集去重；缺 environments → 0 静默', async () => {
    const archiveSession = vi.fn().mockResolvedValue(undefined)
    const reg = makeRegistry({
      list: vi.fn(() => [
        { id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['s1', 's2'] },
        { id: 'ws-2', defaultEnvironmentId: 'env-2', sessionIds: ['s2', 's3'] },
        { id: 'ws-3', defaultEnvironmentId: 'env-3', sessionIds: ['s9'] },
      ]),
      environments: {
        mainDirectory: (id: string) => (id === 'env-3' ? '/repo/.dsh/worktree/other' : PATH),
      },
      archiveSession,
    })
    const hooks = registerWorkspaceHooks({ get: () => reg })
    await expect(hooks.sessionCountUnder(PATH)).resolves.toBe(3)
    await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(3)
    expect(archiveSession).toHaveBeenCalledTimes(3)

    const noEnvironments = { ...reg, environments: undefined }
    const degraded = registerWorkspaceHooks({ get: () => noEnvironments })
    await expect(degraded.sessionCountUnder(PATH)).resolves.toBe(0)
  })

  it('⑧ logger 缺失时静默且不抛（无 console 出口）', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const reg = makeRegistry({
        list: vi.fn(() => [{ id: 'ws-1', defaultEnvironmentId: 'env-1', sessionIds: ['s1'] }]),
        environments: { mainDirectory: () => PATH },
        archiveSession: vi.fn().mockRejectedValue(new Error('boom')),
      })
      const hooks = registerWorkspaceHooks({ get: () => reg })
      await expect(hooks.archiveSessionsUnder(PATH)).resolves.toBe(1)
      expect(warnSpy).not.toHaveBeenCalled()
    } finally {
      warnSpy.mockRestore()
    }
  })
})
