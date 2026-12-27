/**
 * fork-inherit.spec.ts —— host 补记链 `registerForkInherit` 契约单测。
 *
 * @module dsh-git-worktree/tests/host/behaviors/fork-inherit.spec
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { registerForkInherit, type ForkInheritDeps } from '../../../src/host/behaviors/fork-inherit.ts'

const HIT = { name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' }

interface Harness {
  readonly handler: (summary: unknown) => void
  readonly deps: ForkInheritDeps
  readonly bind: ReturnType<typeof vi.fn>
  readonly lookupParent: ReturnType<typeof vi.fn>
  readonly sessionCwd: ReturnType<typeof vi.fn>
  readonly agentOf: ReturnType<typeof vi.fn>
  readonly warn: ReturnType<typeof vi.fn>
  readonly inject: ReturnType<typeof vi.fn>
}

function harness(over: Partial<Record<keyof ForkInheritDeps, unknown>> = {}): Harness {
  const captured: Record<string, (summary: unknown) => void> = {}
  const bus = {
    on(event: string, listener: (summary: unknown) => void) {
      captured[event] = listener
      return undefined
    },
  }
  const inject = vi.fn()
  const agent = { inject: inject as (message: unknown) => void }
  const bind = vi.fn(async () => undefined)
  const lookupParent = vi.fn(async () => HIT as { name: string; path: string } | null)
  const sessionCwd = vi.fn(() => undefined as string | undefined)
  const agentOf = vi.fn(() => agent as { inject(message: unknown): void } | undefined)
  const warn = vi.fn()
  const deps: ForkInheritDeps = {
    bind,
    lookupParent,
    sessionCwd,
    agentOf,
    warn,
    ...(over as Partial<ForkInheritDeps>),
  }
  registerForkInherit(bus, deps)
  return {
    handler: captured['api-session/added']!,
    deps,
    bind: deps.bind as Harness['bind'],
    lookupParent: deps.lookupParent as Harness['lookupParent'],
    sessionCwd: deps.sessionCwd as Harness['sessionCwd'],
    agentOf: deps.agentOf as Harness['agentOf'],
    warn: deps.warn as Harness['warn'],
    inject,
  }
}

async function fire(h: Harness, summary: unknown): Promise<void> {
  h.handler(summary)
  for (let i = 0; i < 8; i += 1) await Promise.resolve()
}

function expectNoSyncThrow(h: Harness, summary: unknown): void {
  expect(() => h.handler(summary)).not.toThrow()
}

const CHILD = { sessionId: 'child', parentSessionId: 'parent', cwd: '/repo' }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('registerForkInherit · 挂点与命中补记', () => {
  it('注册后 api-session/added 挂点存在', () => {
    const h = harness()
    expect(h.handler).toBeDefined()
    expect(typeof h.handler).toBe('function')
  })

  it('父归属命中：bind 恰 1 次，createdBy 为子会话 id', async () => {
    const h = harness()
    expectNoSyncThrow(h, { ...CHILD })
    await vi.waitFor(
      () => {
        expect(h.bind).toHaveBeenCalledTimes(1)
      },
      { timeout: 500 },
    )

    expect(h.bind).toHaveBeenCalledWith({
      name: 'wt-1',
      path: '/repo/.dsh/worktree/wt-1',
      cwd: '/repo',
      createdBy: 'child',
    })
    expect(h.lookupParent).toHaveBeenCalledWith('parent')
  })

  it('事件 payload 缺 cwd 时回退 sessionCwd', async () => {
    const h = harness({ sessionCwd: vi.fn(() => '/repo') })
    await fire(h, { sessionId: 'child', parentSessionId: 'parent' })
    await vi.waitFor(
      () => {
        expect(h.bind).toHaveBeenCalledTimes(1)
      },
      { timeout: 500 },
    )

    expect(h.bind.mock.calls[0]![0]).toMatchObject({ cwd: '/repo', createdBy: 'child' })
  })
})

describe('registerForkInherit · 静默分支（不补记、不提示）', () => {
  it('父未命中（lookupParent → null）：bind 与 agentOf 零调用，不注入', async () => {
    const h = harness({ lookupParent: vi.fn(async () => null) })
    expectNoSyncThrow(h, { ...CHILD })
    await fire(h, { ...CHILD })

    expect(h.bind).not.toHaveBeenCalled()
    expect(h.agentOf).not.toHaveBeenCalled()
    expect(h.inject).not.toHaveBeenCalled()
    expect(h.warn).not.toHaveBeenCalled()
  })

  it('origin 为 subagent：bind 与 lookupParent 均零调用', async () => {
    const h = harness()
    await fire(h, { ...CHILD, origin: 'subagent' })

    expect(h.bind).not.toHaveBeenCalled()
    expect(h.lookupParent).not.toHaveBeenCalled()
  })

  it('origin 精确等值：大小写/前缀变体不触发排除（只按 subagent 字面量）', async () => {
    const h = harness()
    await fire(h, { ...CHILD, origin: 'SubAgent' })

    expect(h.bind).toHaveBeenCalledTimes(1)
  })

  it('parentSessionId 缺失或空串：bind 与 lookupParent 均零调用', async () => {
    const h = harness()
    await fire(h, { sessionId: 'child', cwd: '/repo' })
    await fire(h, { sessionId: 'child', parentSessionId: '', cwd: '/repo' })

    expect(h.bind).not.toHaveBeenCalled()
    expect(h.lookupParent).not.toHaveBeenCalled()
  })

  it('cwd 缺失且 sessionCwd 返回 undefined：bind 与 lookupParent 均零调用', async () => {
    const h = harness()
    await fire(h, { sessionId: 'child', parentSessionId: 'parent' })

    expect(h.lookupParent).not.toHaveBeenCalled()
    expect(h.bind).not.toHaveBeenCalled()
  })

  it('sessionId 缺失：什么都不做，且不抛', async () => {
    const h = harness()
    expectNoSyncThrow(h, { parentSessionId: 'parent', cwd: '/repo' })

    expect(h.bind).not.toHaveBeenCalled()
    expect(h.lookupParent).not.toHaveBeenCalled()
  })

  it('payload 非对象：静默返回且不抛', async () => {
    const h = harness()
    expectNoSyncThrow(h, null)
    expectNoSyncThrow(h, 'bogus')
    expectNoSyncThrow(h, 42)

    expect(h.bind).not.toHaveBeenCalled()
  })
})

describe('registerForkInherit · 失败可见性与异常隔离', () => {
  it('bind 抛错：注入 1 条 plugin/notice 消息，且 handler 同步不抛', async () => {
    const h = harness({
      bind: vi.fn(async () => {
        throw new Error('INVALID_INPUT')
      }),
    })
    const summary = { ...CHILD }

    expectNoSyncThrow(h, summary)
    await vi.waitFor(() => {
      expect(h.inject).toHaveBeenCalledTimes(1)
    })

    expect(h.agentOf).toHaveBeenCalledWith('child')
    const message = h.inject.mock.calls[0]![0] as {
      role: string
      content: readonly { type: string; text: string }[]
      source: { kind: string; form: string; summary: string }
    }
    expect(message.role).toBe('user')
    expect(message.content[0]!.text).toContain('git-worktree')
    expect(message.source.kind).toBe('plugin:dsh-git-worktree')
    expect(message.source.form).toBe('notice')
    expect(message.source.summary.length).toBeLessThanOrEqual(120)
  })

  it('bind 抛错且 agentOf 返回 undefined：warn 恰 1 次，不注入、不抛', async () => {
    const h = harness({
      bind: vi.fn(async () => {
        throw new Error('INVALID_INPUT')
      }),
      agentOf: vi.fn(() => undefined),
    })
    const summary = { ...CHILD }

    expectNoSyncThrow(h, summary)
    await vi.waitFor(() => {
      expect(h.warn).toHaveBeenCalledTimes(1)
    })

    expect(h.inject).not.toHaveBeenCalled()
    expect(String(h.warn.mock.calls[0]![0])).toContain('git-worktree')
  })

  it('lookupParent 意外 reject（装配层未归一）：注入失败提示，不抛', async () => {
    const h = harness({
      lookupParent: vi.fn(async () => {
        throw new Error('boom')
      }),
    })
    const summary = { ...CHILD }

    expectNoSyncThrow(h, summary)
    await vi.waitFor(
      () => {
        expect(h.inject).toHaveBeenCalledTimes(1)
      },
      { timeout: 500 },
    )

    expect(h.bind).not.toHaveBeenCalled()
    expect(String((h.inject.mock.calls[0]![0] as { content: readonly { text: string }[] }).content[0]!.text)).toContain(
      'boom',
    )
  })

  it('deps.warn 自身抛错也不冒泡到 emit 链路', async () => {
    const throwingWarn = vi.fn(() => {
      throw new Error('logger exploded')
    })
    const h = harness({
      bind: vi.fn(async () => {
        throw new Error('INVALID_INPUT')
      }),
      agentOf: vi.fn(() => undefined),
      warn: throwingWarn,
    })
    const summary = { ...CHILD }

    expect(() => h.handler(summary)).not.toThrow()
    await vi.waitFor(
      () => {
        expect(throwingWarn).toHaveBeenCalledTimes(1)
      },
      { timeout: 500 },
    )
  })

  it('agent.inject 自身抛错也不冒泡', async () => {
    const throwingInject = vi.fn(() => {
      throw new Error('inject exploded')
    })
    const h = harness({
      bind: vi.fn(async () => {
        throw new Error('INVALID_INPUT')
      }),
      agentOf: vi.fn(() => ({ inject: throwingInject })),
    })
    const summary = { ...CHILD }

    expect(() => h.handler(summary)).not.toThrow()
    await vi.waitFor(
      () => {
        expect(throwingInject).toHaveBeenCalledTimes(1)
      },
      { timeout: 500 },
    )
  })
})

describe('registerForkInherit · resume 重放幂等', () => {
  it('同一 summary 连续两次：bind 2 次且无异常（幂等交给 bindExisting）', async () => {
    const h = harness()
    const summary = { ...CHILD }

    expectNoSyncThrow(h, summary)
    expectNoSyncThrow(h, summary)
    await vi.waitFor(
      () => {
        expect(h.bind).toHaveBeenCalledTimes(2)
      },
      { timeout: 500 },
    )

    expect(h.warn).not.toHaveBeenCalled()
  })
})
