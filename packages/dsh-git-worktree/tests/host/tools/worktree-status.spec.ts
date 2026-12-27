import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { WorktreeManager, WorktreeEntry } from '../../../src/host/behaviors/manager.ts'

const toolDefs: Array<{
  name: string
  description: string
  parameters: Record<string, unknown>
  output: unknown
  execute: (args: Record<string, unknown>, exec: unknown) => Promise<unknown>
  presentCall?: (args: Record<string, unknown>) => unknown
}> = []

vi.mock('@deepseek-ai/dsh-tools', () => ({
  defineTool: (def: (typeof toolDefs)[number]) => {
    toolDefs.push(def)
    return def
  },
}))

function makeManagerStub(overrides?: Partial<WorktreeManager>): WorktreeManager {
  return {
    create: vi.fn().mockResolvedValue({
      repoRoot: '/repo',
      worktree: {
        name: 'feature/login',
        path: '/repo/.dsh/worktree/feature/login',
        branch: 'feature/login',
        baseCommit: 'abc123',
        createdAt: '2026-09-01T00:00:00.000Z',
        createdBy: null,
        state: 'working',
        permanent: true as const,
      },
    }),
    list: vi.fn().mockResolvedValue({
      repoRoot: '/repo',
      dir: '/repo/.dsh/worktree',
      worktrees: [],
    }),
    status: vi.fn().mockResolvedValue({ worktree: null }),
    finish: vi.fn(),
    bringBack: vi.fn(),
    remove: vi.fn(),
    prune: vi.fn(),
    ...overrides,
  } as WorktreeManager
}

function makeCtx(overrides?: { cwd?: string }) {
  const registered: unknown[] = []
  return {
    ctx: {
      tools: { register: vi.fn((tool: unknown) => registered.push(tool)) },
      get: overrides?.cwd
        ? (key: string) => {
            if (key === 'sessions') {
              return new Map([['test-session', { header: { cwd: overrides.cwd } }]])
            }
            return undefined
          }
        : undefined,
    },
    registered,
  }
}

describe('worktree_status', () => {
  beforeEach(() => {
    toolDefs.length = 0
  })

  it('execute: returns {worktree: WorktreeEntry|null}', async () => {
    const entry: WorktreeEntry = {
      name: 'feature/login',
      path: '/repo/.dsh/worktree/feature/login',
      branch: 'feature/login',
      baseCommit: 'abc123',
      createdAt: '2026-09-01T00:00:00.000Z',
      createdBy: null,
      state: 'working',
      permanent: true,
    }
    const { ctx } = makeCtx({ cwd: '/repo' })
    const manager = makeManagerStub({
      status: vi.fn().mockResolvedValue({ worktree: entry }),
    })

    const { registerWorktreeStatus } = await import('../../../src/host/tools/worktree-status.ts')
    registerWorktreeStatus(ctx, manager)

    const statusTool = toolDefs.find((d) => d.name === 'worktree_status')!
    const result = await statusTool.execute(
      { name: 'feature/login' },
      { agent: { session: { id: 'test-session' } }, signal: undefined },
    )

    expect(manager.status).toHaveBeenCalledWith({
      name: 'feature/login',
      cwd: '/repo',
      signal: undefined,
    })
    expect(result).toEqual({ worktree: entry })
  })

  it('execute: no name → passes undefined to manager.status', async () => {
    const { ctx } = makeCtx({ cwd: '/repo' })
    const manager = makeManagerStub({
      status: vi.fn().mockResolvedValue({ worktree: null }),
    })

    const { registerWorktreeStatus } = await import('../../../src/host/tools/worktree-status.ts')
    registerWorktreeStatus(ctx, manager)

    const statusTool = toolDefs.find((d) => d.name === 'worktree_status')!
    const result = await statusTool.execute({}, { agent: { session: { id: 'test-session' } }, signal: undefined })

    expect(manager.status).toHaveBeenCalledWith({
      name: undefined,
      cwd: '/repo',
      signal: undefined,
    })
    expect(result).toEqual({ worktree: null })
  })

  it('execute: cwd missing → throw', async () => {
    const { ctx } = makeCtx()
    const manager = makeManagerStub()

    const { registerWorktreeStatus } = await import('../../../src/host/tools/worktree-status.ts')
    registerWorktreeStatus(ctx, manager)

    const statusTool = toolDefs.find((d) => d.name === 'worktree_status')!
    await expect(statusTool.execute({}, { agent: {}, signal: undefined })).rejects.toThrow('无法确定当前会话的工作目录')
  })
})
