import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { WorktreeManager } from '../../../src/host/behaviors/manager.ts'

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

describe('worktree_create', () => {
  beforeEach(() => {
    toolDefs.length = 0
  })

  it('parameter schema: name required; baseCommit and includeUncommitted optional', async () => {
    const { ctx } = makeCtx({ cwd: '/repo' })
    const manager = makeManagerStub()

    const { registerWorktreeCreate } = await import('../../../src/host/tools/worktree-create.ts')
    registerWorktreeCreate(ctx, manager)

    const createTool = toolDefs.find((d) => d.name === 'worktree_create')!
    expect(createTool).toBeDefined()
    const params = createTool.parameters as Record<
      string,
      {
        type: string
        required?: boolean
        description?: string
      }
    >
    expect(params.name).toEqual(expect.objectContaining({ type: 'string', required: true }))
    expect(params.baseCommit).toEqual(expect.objectContaining({ type: 'string' }))
    expect(params.baseCommit.required).toBeUndefined()
    expect(params.includeUncommitted).toEqual(expect.objectContaining({ type: 'boolean' }))
    expect(params.includeUncommitted.required).toBeUndefined()
  })

  it('execute: passes through {name, baseCommit, includeUncommitted, cwd, createdBy, signal} and returns 6 fields', async () => {
    const { ctx } = makeCtx({ cwd: '/repo' })
    const manager = makeManagerStub()
    const fakeSignal = new AbortController().signal

    const { registerWorktreeCreate } = await import('../../../src/host/tools/worktree-create.ts')
    registerWorktreeCreate(ctx, manager)

    const createTool = toolDefs.find((d) => d.name === 'worktree_create')!
    const result = await createTool.execute(
      { name: 'feature/login', baseCommit: 'abc123', includeUncommitted: true },
      { agent: { session: { id: 'test-session' } }, signal: fakeSignal },
    )

    expect(manager.create).toHaveBeenCalledWith({
      name: 'feature/login',
      baseCommit: 'abc123',
      includeUncommitted: true,
      cwd: '/repo',
      createdBy: 'test-session',
      signal: fakeSignal,
    })
    expect(result).toEqual({
      name: 'feature/login',
      path: '/repo/.dsh/worktree/feature/login',
      branch: 'feature/login',
      repoRoot: '/repo',
      baseCommit: 'abc123',
      createdAt: '2026-09-01T00:00:00.000Z',
    })
    expect(Object.keys(result as object)).toHaveLength(6)
  })

  it('execute: cwd missing → throw "无法确定当前会话的工作目录"', async () => {
    const { ctx } = makeCtx() // no cwd
    const manager = makeManagerStub()

    const { registerWorktreeCreate } = await import('../../../src/host/tools/worktree-create.ts')
    registerWorktreeCreate(ctx, manager)

    const createTool = toolDefs.find((d) => d.name === 'worktree_create')!
    await expect(createTool.execute({ name: 'test' }, { agent: {}, signal: undefined })).rejects.toThrow(
      '无法确定当前会话的工作目录',
    )
  })
})
