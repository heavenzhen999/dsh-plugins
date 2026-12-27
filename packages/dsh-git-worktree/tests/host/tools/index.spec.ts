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

describe('registerTools', () => {
  beforeEach(() => {
    toolDefs.length = 0
  })

  it('registers exactly 3 tools: worktree_create, worktree_list, worktree_status', async () => {
    const { ctx, registered } = makeCtx()
    const manager = makeManagerStub()

    const { registerTools } = await import('../../../src/host/tools/index.ts')
    registerTools(ctx, manager)

    expect(ctx.tools.register).toHaveBeenCalledTimes(3)
    expect(toolDefs.map((d) => d.name)).toEqual(['worktree_create', 'worktree_list', 'worktree_status'])
    expect(registered).toHaveLength(3)
  })
})
