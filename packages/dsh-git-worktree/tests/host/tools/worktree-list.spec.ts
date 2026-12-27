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

describe('worktree_list', () => {
  beforeEach(() => {
    toolDefs.length = 0
  })

  it('execute: returns {repoRoot, dir, worktrees} from manager.list', async () => {
    const worktrees = [
      {
        name: 'a',
        path: '/repo/.dsh/worktree/a',
        branch: 'a',
        baseCommit: 'aaa',
        createdAt: '2026-09-01T00:00:00.000Z',
        createdBy: null,
        state: 'working' as const,
        exists: true,
        head: 'aaa',
        dirty: false,
        managed: true,
      },
    ]
    const listResult = { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees }
    const { ctx } = makeCtx({ cwd: '/repo' })
    const manager = makeManagerStub({ list: vi.fn().mockResolvedValue(listResult) })

    const { registerWorktreeList } = await import('../../../src/host/tools/worktree-list.ts')
    registerWorktreeList(ctx, manager)

    const listTool = toolDefs.find((d) => d.name === 'worktree_list')!
    const result = await listTool.execute({}, { agent: { session: { id: 'test-session' } }, signal: undefined })

    expect(manager.list).toHaveBeenCalledWith('/repo', undefined)
    expect(result).toEqual({
      repoRoot: '/repo',
      dir: '/repo/.dsh/worktree',
      worktrees: [
        {
          name: 'a',
          path: '/repo/.dsh/worktree/a',
          branch: 'a',
          baseCommit: 'aaa',
          createdAt: '2026-09-01T00:00:00.000Z',
          createdBy: null,
          state: 'working',
          permanent: true,
          exists: true,
          head: 'aaa',
          dirty: false,
        },
      ],
    })
    expect((result as { worktrees: unknown[] }).worktrees).toHaveLength(1)
  })

  it('execute: cwd missing → throw', async () => {
    const { ctx } = makeCtx()
    const manager = makeManagerStub()

    const { registerWorktreeList } = await import('../../../src/host/tools/worktree-list.ts')
    registerWorktreeList(ctx, manager)

    const listTool = toolDefs.find((d) => d.name === 'worktree_list')!
    await expect(listTool.execute({}, { agent: {}, signal: undefined })).rejects.toThrow('无法确定当前会话的工作目录')
  })
})
