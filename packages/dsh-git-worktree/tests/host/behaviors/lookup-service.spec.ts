/**
 * lookup-service.spec.ts —— host 只读服务 `worktreeLookup` 契约单测（空态不抛错是唯一闭合点）。
 *
 * @module dsh-git-worktree/tests/host/behaviors/lookup-service.spec
 */
import { describe, it, expect, vi } from 'vitest'
import { registerWorktreeLookup } from '../../../src/host/behaviors/lookup-service.ts'
import { WorktreeError, type WorktreeEntry, type WorktreeManager } from '../../../src/host/behaviors/manager.ts'

const EMPTY = { isWorktree: false, path: null, manifest: null }

const entry = (over: Partial<WorktreeEntry> = {}): WorktreeEntry => ({
  name: 'feature/login',
  path: '/repo/.dsh/worktree/feature/login',
  branch: 'feature/login',
  baseCommit: 'abc123',
  createdAt: '2026-09-14T00:00:00.000Z',
  createdBy: 's1',
  state: 'working',
  permanent: true,
  ...over,
})

function makeCtx(sessions?: unknown) {
  const provided: Array<{ name: string; value: unknown }> = []
  const ctx = {
    get: (key: string) => (key === 'sessions' ? sessions : undefined),
    provide: vi.fn((name: string, value: unknown) => {
      provided.push({ name, value })
      return () => {}
    }),
    effect: vi.fn((fn: () => unknown, _label?: string) => fn()),
  }
  return { ctx, provided }
}

const mgr = (lookup: WorktreeManager['lookup'], lookupBySession: WorktreeManager['lookupBySession'] = vi.fn()) =>
  ({ lookup, lookupBySession }) as unknown as WorktreeManager

const serviceOf = (provided: Array<{ name: string; value: unknown }>) =>
  provided[0]!.value as {
    lookup(id: string): Promise<unknown>
    lookupBySession(id: string): Promise<unknown>
  }

describe('registerWorktreeLookup — 装配', () => {
  it('在 ctx.effect 内 provide，恰 1 次、名字与 label 逐字、value.lookup 与 value.lookupBySession 都是函数', () => {
    const { ctx, provided } = makeCtx(new Map())
    registerWorktreeLookup(ctx, mgr(vi.fn()))

    expect(ctx.effect).toHaveBeenCalledTimes(1)
    expect(ctx.effect.mock.calls[0]![1]).toBe('dsh-git-worktree: worktreeLookup')
    expect(provided).toHaveLength(1)
    expect(provided[0]!.name).toBe('worktreeLookup')
    expect(typeof (provided[0]!.value as { lookup?: unknown }).lookup).toBe('function')
    expect(typeof (provided[0]!.value as { lookupBySession?: unknown }).lookupBySession).toBe('function')
  })
})

describe('worktreeLookup.lookup — 命中', () => {
  it('cwd 精确命中 → isWorktree true + 顶层 path + manifest 精确 7 字段（不含 path）', async () => {
    const hit = entry()
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo/.dsh/worktree/feature/login' } }]]))
    const lookup = vi.fn(async () => ({ path: hit.path, entry: hit }))
    registerWorktreeLookup(ctx, mgr(lookup))

    const result = await serviceOf(provided).lookup('s1')

    expect(lookup).toHaveBeenCalledWith({ cwd: '/repo/.dsh/worktree/feature/login' })
    expect(result).toEqual({
      isWorktree: true,
      path: hit.path,
      manifest: {
        name: 'feature/login',
        branch: 'feature/login',
        baseCommit: 'abc123',
        createdAt: '2026-09-14T00:00:00.000Z',
        createdBy: 's1',
        state: 'working',
        permanent: true,
      },
    })
    const manifest = (result as { manifest: Record<string, unknown> }).manifest
    expect(Object.keys(manifest).sort()).toEqual([
      'baseCommit',
      'branch',
      'createdAt',
      'createdBy',
      'name',
      'permanent',
      'state',
    ])
    expect(manifest).not.toHaveProperty('path')
  })
})

describe('worktreeLookup.lookup — 空态归一', () => {
  it('sessions 为空 Map → 空态，且 manager.lookup 未被调用', async () => {
    const { ctx, provided } = makeCtx(new Map())
    const lookup = vi.fn()
    registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup']))

    await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
    expect(lookup).not.toHaveBeenCalled()
  })

  // degrade: git-worktree-sessions
  it('sessions 服务缺失（ctx.get 返回 undefined）→ 空态，不抛', async () => {
    const { ctx, provided } = makeCtx(undefined)
    const lookup = vi.fn()
    registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup']))

    await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
    expect(lookup).not.toHaveBeenCalled()
  })

  it('session 存在但 header.cwd 缺失 / 空串 / 非 string → 空态，且不调 manager', async () => {
    for (const header of [{}, { cwd: '' }, { cwd: 42 as unknown as string }, undefined]) {
      const { ctx, provided } = makeCtx(new Map([['s1', { header }]]))
      const lookup = vi.fn()
      registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup']))

      await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
      expect(lookup).not.toHaveBeenCalled()
    }
  })

  it('sessionId 未登记 → 空态', async () => {
    const { ctx, provided } = makeCtx(new Map([['other', { header: { cwd: '/repo' } }]]))
    const lookup = vi.fn()
    registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup']))

    await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
    expect(lookup).not.toHaveBeenCalled()
  })

  it('manager.lookup resolve null → 空态', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    registerWorktreeLookup(
      ctx,
      mgr(async () => null),
    )

    await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
  })

  it('manager.lookup reject（MANIFEST_CORRUPT / 裸 Error）→ resolve 空态，不得 reject', async () => {
    for (const err of [new WorktreeError('MANIFEST_CORRUPT', 'bad manifest'), new Error('GIT_FAILED')]) {
      const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
      registerWorktreeLookup(
        ctx,
        mgr(async () => {
          throw err
        }),
      )

      await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
    }
  })

  it('sessions 形状漂移（get 缺失）→ 空态，不抛', async () => {
    const { ctx, provided } = makeCtx({ notASessionStore: true })
    const lookup = vi.fn()
    registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup']))

    await expect(serviceOf(provided).lookup('s1')).resolves.toEqual(EMPTY)
    expect(lookup).not.toHaveBeenCalled()
  })
})

describe('worktreeLookup.lookupBySession — 命中', () => {
  it('会话 cwd → manager.lookupBySession({cwd, sessionId}) 命中 → {isWorktree:true, path, manifest 7 字段}', async () => {
    const hit = entry({ createdBy: 's1', state: 'working' })
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    const lookup = vi.fn()
    const lookupBySession = vi.fn(async () => ({ path: hit.path, entry: hit }))
    registerWorktreeLookup(ctx, mgr(lookup as unknown as WorktreeManager['lookup'], lookupBySession))

    const result = await serviceOf(provided).lookupBySession('s1')

    // 入参契约：只有 cwd + sessionId，**不得**带 signal 键
    expect(lookupBySession).toHaveBeenCalledTimes(1)
    expect(lookupBySession).toHaveBeenCalledWith({ cwd: '/repo', sessionId: 's1' })
    expect(lookup).not.toHaveBeenCalled()
    expect(result).toEqual({
      isWorktree: true,
      path: hit.path,
      manifest: {
        name: 'feature/login',
        branch: 'feature/login',
        baseCommit: 'abc123',
        createdAt: '2026-09-14T00:00:00.000Z',
        createdBy: 's1',
        state: 'working',
        permanent: true,
      },
    })
    const manifest = (result as { manifest: Record<string, unknown> }).manifest
    expect(Object.keys(manifest).sort()).toEqual([
      'baseCommit',
      'branch',
      'createdAt',
      'createdBy',
      'name',
      'permanent',
      'state',
    ])
    expect(manifest).not.toHaveProperty('path')
  })
})

describe('worktreeLookup.lookupBySession — 空态归一（A2–A9）', () => {
  it('manager resolve null → 深等于空态常量', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    const lookupBySession = vi.fn(async () => null)
    registerWorktreeLookup(ctx, mgr(vi.fn(), lookupBySession))

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
    expect(lookupBySession).toHaveBeenCalledTimes(1)
  })

  it('sessions 为空 Map（get 返回 undefined）→ 空态，manager 零调用', async () => {
    const { ctx, provided } = makeCtx(new Map())
    const lookupBySession = vi.fn()
    registerWorktreeLookup(ctx, mgr(vi.fn(), lookupBySession))

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
    expect(lookupBySession).not.toHaveBeenCalled()
  })

  it('sessions 服务缺席（ctx.get → undefined）→ 空态，manager 零调用', async () => {
    const { ctx, provided } = makeCtx(undefined)
    const lookupBySession = vi.fn()
    registerWorktreeLookup(ctx, mgr(vi.fn(), lookupBySession))

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
    expect(lookupBySession).not.toHaveBeenCalled()
  })

  it('header 缺失 / cwd 空串 / cwd 非 string → 空态，manager 零调用', async () => {
    for (const header of [{}, { cwd: '' }, { cwd: 42 as unknown as string }, undefined]) {
      const { ctx, provided } = makeCtx(new Map([['s1', { header }]]))
      const lookupBySession = vi.fn()
      registerWorktreeLookup(ctx, mgr(vi.fn(), lookupBySession))

      await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
      expect(lookupBySession).not.toHaveBeenCalled()
    }
  })

  it('入参自守——空串 / 非 string → 空态，manager 零调用', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    const lookupBySession = vi.fn()
    registerWorktreeLookup(ctx, mgr(vi.fn(), lookupBySession))

    await expect(serviceOf(provided).lookupBySession('')).resolves.toEqual(EMPTY)
    await expect(serviceOf(provided).lookupBySession(42 as unknown as string)).resolves.toEqual(EMPTY)
    expect(lookupBySession).not.toHaveBeenCalled()
  })

  it('manager reject MANIFEST_CORRUPT → resolve 空态，不得 reject', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    const boom = async (): Promise<never> => {
      throw new WorktreeError('MANIFEST_CORRUPT', 'bad manifest')
    }
    registerWorktreeLookup(ctx, mgr(vi.fn(), boom))

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
  })

  it('manager reject 裸 Error（GIT_FAILED）→ resolve 空态', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    const boom = async (): Promise<never> => {
      throw new Error('GIT_FAILED')
    }
    registerWorktreeLookup(ctx, mgr(vi.fn(), boom))

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
  })

  it('manager 形状漂移（lookupBySession 属性缺失）→ 空态，不抛', async () => {
    const { ctx, provided } = makeCtx(new Map([['s1', { header: { cwd: '/repo' } }]]))
    registerWorktreeLookup(ctx, { lookup: vi.fn(), notAMethod: true } as unknown as WorktreeManager)

    await expect(serviceOf(provided).lookupBySession('s1')).resolves.toEqual(EMPTY)
  })
})
