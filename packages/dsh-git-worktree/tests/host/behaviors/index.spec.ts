/**
 * index.spec.ts —— 注入文案断言 + apply 机制测试。
 *
 * @module dsh-git-worktree/tests/host/behaviors/index.spec
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Context } from '@deepseek-ai/cordis'

vi.mock('../../../src/host/tools/index.ts', () => ({
  registerTools: vi.fn(),
}))

vi.mock('../../../src/host/behaviors/workspace.ts', () => ({
  registerWorkspaceHooks: vi.fn(() => ({
    unregister: vi.fn().mockResolvedValue(undefined),
    archiveSessionsUnder: vi.fn().mockResolvedValue(0),
    sessionCountUnder: vi.fn().mockResolvedValue(0),
  })),
}))

vi.mock('../../../src/host/routes/index.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/host/routes/index.ts')>()
  return { ...actual, makeRoutes: vi.fn(actual.makeRoutes) }
})

vi.mock('../../../src/host/behaviors/git.ts', () => ({
  createSubprocessRunner: vi.fn(() => vi.fn()),
}))

vi.mock('../../../src/host/behaviors/manager.ts', () => ({
  createWorktreeManager: vi.fn(() => ({ lookupBySession: vi.fn() })),
}))

vi.mock('../../../src/host/commands/worktree.ts', () => ({
  registerWorktreeCommand: vi.fn(),
}))

vi.mock('@deepseek-ai/dsh-llm', () => ({
  createUserMessage: vi.fn((input: Parameters<typeof createUserMessage>[0]) => ({
    ...input,
    id: 'mock-message-id',
    role: 'user',
  })),
}))

import { apply, Config } from '../../../src/host/index.ts'
import { buildWorktreeInstruction } from '../../../src/host/behaviors/worktree-instruction.ts'
import { registerWorktreeCommand } from '../../../src/host/commands/worktree.ts'
import { registerWorkspaceHooks } from '../../../src/host/behaviors/workspace.ts'
import { isDirectoryPath } from '@heavenzhen999/dsh-plugin-shared'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import { createWorktreeManager } from '../../../src/host/behaviors/manager.ts'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { WorktreeLookupService } from '../../../src/host/behaviors/lookup-service.ts'
import { GIT_WORKTREE_API } from '../../../src/shared/protocol.ts'

describe('buildWorktreeInstruction — text variants (v3 payload)', () => {
  it('create + named "login" → contains branch name "login"', () => {
    const text = buildWorktreeInstruction({ kind: 'create', name: 'login' })
    expect(text).toContain('分支名为 "login" 的')
    expect(text).toContain('worktree_create')
    expect(text).toContain('worktree/')
    expect(text).toContain('绝对路径')
  })

  it('reuse → contains quoted absolute path + 已存在 checkout wording, no create', () => {
    const text = buildWorktreeInstruction({ kind: 'reuse', name: 'login', path: '/repo/.dsh/worktree/login' })
    expect(text).toContain('已存在 checkout "/repo/.dsh/worktree/login"')
    expect(text).toContain('绝对路径')
    expect(text).toContain('不要调用 worktree_create 新建')
  })

  it('reuse with space-containing path keeps path verbatim', () => {
    const text = buildWorktreeInstruction({ kind: 'reuse', name: 'login', path: '/Users/My Repo/.dsh/worktree/login' })
    expect(text).toContain('"/Users/My Repo/.dsh/worktree/login"')
  })

  const BANNED_WORDS = ['提醒', '收尾', 'bring-back', 'remove', '清理', '任务完成'] as const
  const VARIANTS = [
    { kind: 'create', name: 'worktree/login' },
    { kind: 'reuse', name: 'login', path: '/repo/.dsh/worktree/login' },
  ] as const

  describe.each(BANNED_WORDS)('banned word: "%s"', (banned) => {
    it(`create/named does NOT contain "${banned}"`, () => {
      expect(buildWorktreeInstruction({ kind: 'create', name: 'login' })).not.toContain(banned)
    })

    it(`reuse does NOT contain "${banned}"`, () => {
      expect(buildWorktreeInstruction({ kind: 'reuse', name: 'login', path: '/p' })).not.toContain(banned)
    })
  })

  it('both variants share the workflow mode declaration prefix', () => {
    for (const payload of VARIANTS) {
      expect(buildWorktreeInstruction(payload)).toMatch(/^本次对话以任务 worktree 模式开始/)
    }
  })

  describe.each(BANNED_WORDS)('banned word (base variant): "%s"', (banned) => {
    it(`create+named+base does NOT contain "${banned}"`, () => {
      expect(buildWorktreeInstruction({ kind: 'create', name: 'login', baseCommit: 'feat/x' })).not.toContain(banned)
    })
  })

  it('create named variant uses quoted branch name', () => {
    const text = buildWorktreeInstruction({ kind: 'create', name: 'feature/login' })
    expect(text).toContain('"feature/login"')
  })

  const VERBATIM_NO_BASE =
    '本次对话以任务 worktree 模式开始：请在本轮最先调用 worktree_create 创建分支名为 "worktree/add-x" 的任务 worktree（分支名统一以 worktree/ 开头），创建后本次对话的工作请在返回的 worktree 路径（用绝对路径）内进行，不要在主工作区散落改动。'
  const VERBATIM_WITH_BASE =
    '本次对话以任务 worktree 模式开始：请在本轮最先调用 worktree_create 创建分支名为 "worktree/add-x" 的任务 worktree，baseCommit 传 "feat/add-log-msg"（分支名统一以 worktree/ 开头），创建后本次对话的工作请在返回的 worktree 路径（用绝对路径）内进行，不要在主工作区散落改动。'

  it('create + 具名 + 无 baseCommit → 逐字 = 无 base 文本', () => {
    expect(buildWorktreeInstruction({ kind: 'create', name: 'worktree/add-x' })).toBe(VERBATIM_NO_BASE)
  })

  it('create + 具名 + baseCommit → 逐字 = base 文本（含 baseCommit 传 "…"）', () => {
    expect(buildWorktreeInstruction({ kind: 'create', name: 'worktree/add-x', baseCommit: 'feat/add-log-msg' })).toBe(
      VERBATIM_WITH_BASE,
    )
  })

  it('B2b: baseCommit 空串 → 等价无 base 变体（防御分支）', () => {
    const withEmpty = buildWorktreeInstruction({ kind: 'create', name: 'worktree/add-x', baseCommit: '' })
    expect(withEmpty).toBe(VERBATIM_NO_BASE)
  })
})

type CapturedHandler = (...args: unknown[]) => void

interface WebServerStub {
  register: ReturnType<typeof vi.fn>
}

function makeHostCtx(capturedHandlers: Record<string, CapturedHandler>) {
  const ctx = new Context()
  const provideService = ctx.provide.bind(ctx)
  const webServer = { register: vi.fn(() => () => {}) }
  ctx.provide('webServer', webServer)
  const patch = {
    on: vi.fn((event: string, handler: CapturedHandler) => {
      capturedHandlers[event] = handler
      return () => {
        if (capturedHandlers[event] === handler) delete capturedHandlers[event]
      }
    }),
    commands: { register: vi.fn() },
    inject: vi.fn(),
    effect: vi.fn((fn: () => unknown) => fn()),
    provide: vi.fn((_name: string, _value: WorktreeLookupService) => () => {}),
  }
  Object.assign(ctx, patch)
  return { ctx, patch, webServer, provideService }
}

function capturedModeActions(): NonNullable<Parameters<typeof registerWorktreeCommand>[2]> {
  const actions = vi.mocked(registerWorktreeCommand).mock.calls[0]?.[2]
  if (actions === undefined) throw new Error('registerWorktreeCommand 未收到 modeActions')
  return actions
}

describe('apply — injection mechanism', () => {
  let capturedHandlers: Record<string, CapturedHandler>
  let host: ReturnType<typeof makeHostCtx>
  let webServer: WebServerStub

  beforeEach(() => {
    vi.clearAllMocks()
    capturedHandlers = {}

    host = makeHostCtx(capturedHandlers)
    webServer = host.webServer

    apply(host.ctx, Config({ dirName: '.dsh' }))
  })

  it('registers agent/inbox/inserted handler', () => {
    expect(capturedHandlers['agent/inbox/inserted']).toBeDefined()
  })

  it('registers agent/disposed handler', () => {
    expect(capturedHandlers['agent/disposed']).toBeDefined()
  })

  it('registers api-session/added handler (fork-inherit seam)', () => {
    expect(capturedHandlers['api-session/added']).toBeDefined()
    expect(typeof capturedHandlers['api-session/added']).toBe('function')
  })

  it('api-session/added handler does not throw synchronously', () => {
    expect(() => capturedHandlers['api-session/added']({})).not.toThrow()
  })

  it('registerWorktreeCommand was called', () => {
    expect(registerWorktreeCommand).toHaveBeenCalled()
  })

  it('provides worktreeLookup service inside ctx.effect with stable label', () => {
    expect(host.patch.provide).toHaveBeenCalledTimes(1)
    expect(host.patch.provide.mock.calls[0][0]).toBe('worktreeLookup')
    expect(typeof host.patch.provide.mock.calls[0][1].lookup).toBe('function')
    expect(host.patch.effect).toHaveBeenCalledWith(expect.any(Function), 'dsh-git-worktree: worktreeLookup')
  })

  it('armed create with baseCommit → injects base text variant; one-shot', () => {
    const mockAgent = {
      id: 'agent-base-1',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-base-1', { kind: 'create', name: 'worktree/add-x', baseCommit: 'feat/add-log-msg' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })

    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
    const injected = mockAgent.inject.mock.calls[0][0]
    expect(injected.content[0].text).toContain('baseCommit 传 "feat/add-log-msg"')
    expect(injected.content[0].text).not.toContain('的任务 worktree（分支名统一以 worktree/ 开头）')

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })
    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
  })

  it('armed user message → agent.inject called with plugin source + instructions form', () => {
    const mockAgent = {
      id: 'agent-test-1',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-test-1', { kind: 'create', name: 'login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })

    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
    const injected = mockAgent.inject.mock.calls[0][0]
    expect(createUserMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        source: expect.objectContaining({
          kind: 'plugin:dsh-git-worktree',
          form: 'instructions',
        }),
      }),
    )
    expect(injected.content[0].text).toContain('worktree_create')
    expect(injected.content[0].text).toContain('login')
  })

  it('armed reuse payload → injects reuse instruction with verbatim path; one-shot', () => {
    const mockAgent = {
      id: 'agent-reuse-1',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-reuse-1', { kind: 'reuse', name: 'login', path: '/repo/.dsh/worktree/login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })

    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
    const injected = mockAgent.inject.mock.calls[0][0]
    expect(injected.content[0].text).toContain('/repo/.dsh/worktree/login')
    expect(injected.content[0].text).toContain('已存在 checkout')
    expect(injected.content[0].text).toContain('不要调用 worktree_create 新建')
    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })
    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
  })

  it('armed reuse with space-containing path → path verbatim in injected text', () => {
    const mockAgent = {
      id: 'agent-reuse-2',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-reuse-2', { kind: 'reuse', name: 'login', path: '/Users/My Repo/.dsh/worktree/login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })

    expect(mockAgent.inject).toHaveBeenCalledTimes(1)
    const injected = mockAgent.inject.mock.calls[0][0]
    expect(injected.content[0].text).toContain('/Users/My Repo/.dsh/worktree/login')
  })

  it('non-user message → NOT injected', () => {
    const mockAgent = {
      id: 'agent-test-2',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-test-2', { kind: 'create', name: 'worktree/login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'model' } },
    })

    expect(mockAgent.inject).not.toHaveBeenCalled()
  })

  it('message with undefined source → NOT injected', () => {
    const mockAgent = {
      id: 'agent-test-3',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-test-3', { kind: 'create', name: 'worktree/login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: undefined },
    })

    expect(mockAgent.inject).not.toHaveBeenCalled()
  })

  it('armed is one-shot: cleared after injection', () => {
    const mockAgent = {
      id: 'agent-test-4',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-test-4', { kind: 'create', name: 'worktree/login' })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })
    expect(mockAgent.inject).toHaveBeenCalledTimes(1)

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })
    expect(mockAgent.inject).toHaveBeenCalledTimes(1) // still 1, not 2
  })

  it('agent/disposed clears armed state', () => {
    const mockAgent = {
      id: 'agent-test-5',
      inject: vi.fn(),
    }

    const actions = capturedModeActions()
    actions.arm('agent-test-5', { kind: 'create', name: 'worktree/login' })

    capturedHandlers['agent/disposed']({ agent: mockAgent })

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })
    expect(mockAgent.inject).not.toHaveBeenCalled()
  })

  it('agent without armed state → inbox/inserted is no-op', () => {
    const mockAgent = {
      id: 'agent-not-armed',
      inject: vi.fn(),
    }

    capturedHandlers['agent/inbox/inserted']({
      agent: mockAgent,
      message: { source: { kind: 'user' } },
    })

    expect(mockAgent.inject).not.toHaveBeenCalled()
  })

  it('registers seven exact routes (worktrees + branches + manage + adminRemove + adminPrune + lookup + activate) for GIT_WORKTREE_API', () => {
    const register = webServer.register
    expect(register).toHaveBeenCalledTimes(7)
    const calls = register.mock.calls as unknown as Array<[{ kind: string; path: string; handler: unknown }]>
    const worktrees = calls.find(([route]) => route.path === GIT_WORKTREE_API.worktrees)
    const branches = calls.find(([route]) => route.path === GIT_WORKTREE_API.branches)
    const manage = calls.find(([route]) => route.path === GIT_WORKTREE_API.manage)
    const adminRemove = calls.find(([route]) => route.path === GIT_WORKTREE_API.adminRemove)
    const adminPrune = calls.find(([route]) => route.path === GIT_WORKTREE_API.adminPrune)
    const lookup = calls.find(([route]) => route.path === GIT_WORKTREE_API.lookup)
    const activate = calls.find(([route]) => route.path === GIT_WORKTREE_API.activate)
    expect(worktrees).toBeDefined()
    expect(branches).toBeDefined()
    expect(manage).toBeDefined()
    expect(adminRemove).toBeDefined()
    expect(adminPrune).toBeDefined()
    expect(lookup).toBeDefined()
    expect(activate).toBeDefined()
    for (const [route] of calls) {
      expect(route.kind).toBe('exact')
      expect(typeof route.handler).toBe('function')
    }
  })

  it('⑭ makeRoutes 收到三个新 dep（复用同一 workspaceHooks 实例），并透传给 registerWorktreeCommand', async () => {
    const makeRoutesMock = vi.mocked(makeRoutes)
    expect(makeRoutesMock).toHaveBeenCalledOnce()
    const deps = makeRoutesMock.mock.calls[0]![0]
    expect(typeof deps.archiveSessions).toBe('function')
    expect(typeof deps.countSessions).toBe('function')
    expect(typeof deps.unregister).toBe('function')
    expect(deps.dirExists).toBe(isDirectoryPath)

    expect(typeof deps.sessionExists).toBe('function')
    expect(typeof deps.armMode).toBe('function')
    expect(typeof deps.notifyFailure).toBe('function')

    const hooks = vi.mocked(registerWorkspaceHooks).mock.results[0]!.value as {
      archiveSessionsUnder: ReturnType<typeof vi.fn>
      sessionCountUnder: ReturnType<typeof vi.fn>
      unregister: ReturnType<typeof vi.fn>
    }
    await expect(deps.countSessions!('/repo/wt')).resolves.toBe(0)
    expect(hooks.sessionCountUnder).toHaveBeenCalledWith('/repo/wt')
    await deps.archiveSessions!('/repo/wt')
    await deps.unregister!('/repo/wt')
    expect(hooks.archiveSessionsUnder).toHaveBeenCalledWith('/repo/wt')
    expect(hooks.unregister).toHaveBeenCalledWith('/repo/wt')

    expect(vi.mocked(registerWorktreeCommand)).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      hooks,
    )
  })

  it('Ⓝ makeRoutes 收到 lookupSession dep，且委托到同一 manager 的 lookupBySession', async () => {
    const deps = vi.mocked(makeRoutes).mock.calls[0]![0] as unknown as {
      lookupSession: (id: string) => Promise<string | null>
    }
    expect(typeof deps.lookupSession).toBe('function')

    host.provideService('sessions', {
      get: (id: string) => (id === 's1' ? { header: { cwd: '/repo' } } : undefined),
    })

    const entry = {
      name: 'auto-1',
      path: '/repo/.dsh/worktree/auto-1',
      branch: 'auto-1',
      baseCommit: 'abc123',
      createdAt: '2026-09-15T00:00:00.000Z',
      createdBy: 's1',
      state: 'working' as const,
      permanent: true as const,
    }
    const lookupBySession = vi.fn(async () => ({ path: entry.path, entry }))
    ;(vi.mocked(createWorktreeManager).mock.results[0]!.value as { lookupBySession: unknown }).lookupBySession =
      lookupBySession

    await expect(deps.lookupSession('s1')).resolves.toBe('/repo/.dsh/worktree/auto-1')
    expect(lookupBySession).toHaveBeenCalledWith({ cwd: '/repo', sessionId: 's1' })

    lookupBySession.mockClear()
    await expect(deps.lookupSession('nope')).resolves.toBeNull()
    expect(lookupBySession).not.toHaveBeenCalled()
  })

  // degrade: git-worktree-agents
  it('agents 服务缺席 → fork-inherit 失败提示退化为 ctx.logger.warn（agentOf 返 undefined，不抛）', async () => {
    const managerMock = vi.mocked(createWorktreeManager).mock.results[0]!.value as unknown as {
      lookupBySession: ReturnType<typeof vi.fn>
      bindExisting: ReturnType<typeof vi.fn>
    }
    managerMock.lookupBySession.mockResolvedValue({ path: '/repo/.dsh/worktree/x', entry: { name: 'x' } })
    managerMock.bindExisting = vi.fn().mockRejectedValue(new Error('bind failed'))
    host.provideService('sessions', {
      get: (id: string) => (id === 'parent' ? { header: { cwd: '/repo' } } : undefined),
    })
    const warn = vi.fn()
    Object.assign(host.ctx, { logger: { warn } })

    expect(() =>
      capturedHandlers['api-session/added']({ sessionId: 'child', parentSessionId: 'parent', cwd: '/repo' }),
    ).not.toThrow()
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('未能自动继承'))
    })
  })

  // degrade: git-worktree-agents
  it('routes notifyFailure：agents 服务缺席 → 退化为 ctx.logger.warn；服务在场则落进会话内提示', () => {
    const deps = vi.mocked(makeRoutes).mock.calls[0]![0] as unknown as {
      notifyFailure: (sessionId: string, message: string) => void
    }
    const warn = vi.fn()
    Object.assign(host.ctx, { logger: { warn } })

    expect(() => deps.notifyFailure('sess-x', 'bind 失败')).not.toThrow()
    expect(warn).toHaveBeenCalledWith('bind 失败')

    const inject = vi.fn()
    host.provideService('agents', { get: (id: string) => (id === 'sess-x' ? { inject } : undefined) })
    deps.notifyFailure('sess-x', 'bind 失败')
    expect(inject).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('forkInherit 开关门控', () => {
  function box<T>(initial: T): { ref: { get(): T }; set(next: T): void } {
    let value = initial
    return {
      ref: { get: () => value },
      set: (next: T) => {
        value = next
      },
    }
  }

  function applyWithToggle(initial: boolean) {
    vi.clearAllMocks()
    const captured: Record<string, CapturedHandler> = {}
    const host = makeHostCtx(captured)
    const forkInherit = box(initial)
    apply(host.ctx, { dirName: '.dsh', forkInherit: forkInherit.ref } as unknown as Parameters<typeof apply>[1])
    const emitVolatileUpdate = (): void => {
      captured['loader/volatile-update']!()
    }
    return { captured, forkInherit, emitVolatileUpdate }
  }

  it('forkInherit=false → 不注册 api-session/added 继承链（子会话按普通会话处理）', () => {
    vi.clearAllMocks()
    const captured: Record<string, CapturedHandler> = {}
    const host = makeHostCtx(captured)
    apply(host.ctx, Config({ dirName: '.dsh', forkInherit: false }))
    expect(captured['api-session/added']).toBeUndefined()
  })

  it('运行期 volatile 翻转：true→false 摘除处理器，false→true 重新挂载', () => {
    const { captured, forkInherit, emitVolatileUpdate } = applyWithToggle(true)
    expect(captured['api-session/added']).toBeDefined()

    forkInherit.set(false)
    emitVolatileUpdate()
    expect(captured['api-session/added']).toBeUndefined()

    forkInherit.set(true)
    emitVolatileUpdate()
    expect(captured['api-session/added']).toBeDefined()
  })

  it('初始 false 时运行期打开开关 → 经 volatile-update 补挂处理器', () => {
    const { captured, forkInherit, emitVolatileUpdate } = applyWithToggle(false)
    expect(captured['api-session/added']).toBeUndefined()

    forkInherit.set(true)
    emitVolatileUpdate()
    expect(captured['api-session/added']).toBeDefined()
  })
})

describe('inject metadata', () => {
  it('inject includes tools, commands, subprocess, webServer', async () => {
    const mod = await import('../../../src/host/index.ts')
    expect(mod.inject).toEqual(['tools', 'commands', 'subprocess', 'webServer'])
  })
})
