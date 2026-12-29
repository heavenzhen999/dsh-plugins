/**
 * dsh-open-in-editor · `session-path` 契约 + 装配类断言。
 */
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { MaybeSnapshotSelectorHook } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import { createElement } from 'react'
import { render } from '@testing-library/react'
import {
  resolveWorkspacePath,
  setSessionCwd,
  setWorkspacePathDeps,
} from '../../../src/client/behaviors/session-path.ts'
import { inject } from '../../../src/client/index.ts'

interface WorktreeSessionLookupRef {
  pathOf: (sessionId: string) => Promise<string | null>
}

const touchedSessionIds = new Set<string>()

function seedCwd(sessionId: string, cwd: string): void {
  touchedSessionIds.add(sessionId)
  setSessionCwd(sessionId, cwd)
}

let depsDisposer: (() => void) | undefined

beforeEach(() => {
  depsDisposer = undefined
})

afterEach(() => {
  depsDisposer?.()
  depsDisposer = undefined
  for (const id of touchedSessionIds) setSessionCwd(id, '')
  touchedSessionIds.clear()
  vi.restoreAllMocks()
})

describe('resolveWorkspacePath — 纯函数契约（场景表 1-20）', () => {
  it('1: 行级场景 — path 优先于 lookup 命中', async () => {
    const lookup = vi.fn(() => '/w/b')
    depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: lookup })
    await expect(resolveWorkspacePath({ path: '/w/a', sessionId: 's1' })).resolves.toBe('/w/a')
    expect(lookup).not.toHaveBeenCalled()
  })

  it('2: path 前后空白被 trim 后返回', async () => {
    await expect(resolveWorkspacePath({ path: '  /w/a  ' })).resolves.toBe('/w/a')
  })

  it('3: path 为空串 → 视为缺失，回落会话 cwd', async () => {
    seedCwd('s1', '/c/1')
    await expect(resolveWorkspacePath({ path: '', sessionId: 's1' })).resolves.toBe('/c/1')
  })

  it('4: path 纯空白 → 同空串处理', async () => {
    seedCwd('s1', '/c/1')
    await expect(resolveWorkspacePath({ path: '   ', sessionId: 's1' })).resolves.toBe('/c/1')
  })

  it('5: 会话场景 — lookup 命中 → 用命中路径（并收到 trim 后的 id）', async () => {
    const lookup = vi.fn((id: string) => (id === 's1' ? '/w/b' : null))
    depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: lookup })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/w/b')
    expect(lookup).toHaveBeenCalledWith('s1')
  })

  it('6: worktree 命中优先于注册表里的会话 cwd', async () => {
    seedCwd('s1', '/c/1')
    depsDisposer = setWorkspacePathDeps({
      lookupWorktreePath: () => '/w/b',
      sessionCwd: () => '/c/1',
    })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/w/b')
  })

  it('7: 未安装 deps → 回读模块内注册表', async () => {
    seedCwd('s1', '/c/1')
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
  })

  it('8: deps 无 lookupWorktreePath → 只走注入的 sessionCwd', async () => {
    depsDisposer = setWorkspacePathDeps({ sessionCwd: () => '/c/2' })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/2')
  })

  it('9: lookup 命中 null → 回落注册表 cwd', async () => {
    seedCwd('s1', '/c/1')
    depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: () => null })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
  })

  it('lookup 返回 undefined → 视为未命中（非 string）', async () => {
    seedCwd('s1', '/c/1')
    depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: () => undefined })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
  })

  it('lookup 返回 42 / {} / [] → 一律未命中 → 无 cwd 时 null', async () => {
    for (const value of [42, {}, []] as const) {
      seedCwd('s1', '/c/1')
      depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: () => value })
      await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
      depsDisposer()
      depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: () => value })
      await expect(resolveWorkspacePath({ sessionId: 's-no-cwd' })).resolves.toBeNull()
      depsDisposer()
      depsDisposer = undefined
    }
  })

  it('lookup 返回空串 / 纯空白 → 未命中 → 回落 cwd', async () => {
    seedCwd('s1', '/c/1')
    for (const value of ['', '   '] as const) {
      depsDisposer = setWorkspacePathDeps({ lookupWorktreePath: () => value })
      await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
      depsDisposer()
      depsDisposer = undefined
    }
  })

  it('lookup 同步抛错 → 恒 resolve（回落 cwd / null），不 console.error', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    seedCwd('s1', '/c/1')
    depsDisposer = setWorkspacePathDeps({
      lookupWorktreePath: () => {
        throw new Error('boom')
      },
    })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
    await expect(resolveWorkspacePath({ sessionId: 's-no-cwd' })).resolves.toBeNull()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('lookup 返回 reject 的 Promise → 同上（await 在 try 内）', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    seedCwd('s1', '/c/1')
    depsDisposer = setWorkspacePathDeps({
      lookupWorktreePath: () => Promise.reject(new Error('boom')),
    })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
    await expect(resolveWorkspacePath({ sessionId: 's-no-cwd' })).resolves.toBeNull()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('sessionCwd 抛错 → null（不 reject、不 console.error）', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    depsDisposer = setWorkspacePathDeps({
      sessionCwd: () => {
        throw new Error('boom')
      },
    })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBeNull()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('无 path 且无有效 sessionId → null（不读注册表）', async () => {
    seedCwd('s1', '/c/1')
    for (const input of [{}, { path: '' }, { sessionId: '' }, { sessionId: '  ' }] as const) {
      await expect(resolveWorkspacePath(input)).resolves.toBeNull()
    }
  })

  it('注册表无该 sessionId → null', async () => {
    await expect(resolveWorkspacePath({ sessionId: 'walk-in' })).resolves.toBeNull()
  })

  it('setSessionCwd 幂等覆盖（同 id 后写胜出）', async () => {
    seedCwd('s1', '/c/1')
    seedCwd('s1', '/c/2')
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/2')
  })

  it('deps 替换 — 旧 disposer 不影响新 deps（代际令牌）', async () => {
    const disposeA = setWorkspacePathDeps({ sessionCwd: () => '/a' })
    depsDisposer = setWorkspacePathDeps({ sessionCwd: () => '/b' })
    disposeA()
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/b')
  })

  it('deps 卸载 — 注入通道失效，回读注册表', async () => {
    seedCwd('s1', '/c/1')
    const disposeA = setWorkspacePathDeps({ sessionCwd: () => '/a', lookupWorktreePath: () => '/w/a' })
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/w/a')
    disposeA()
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
  })
})

interface AssemblyHarness {
  root: Context
  lookupCalls: string[]
}

async function mountConsumer(withProvider: boolean): Promise<AssemblyHarness> {
  const root = new Context()
  const lookupCalls: string[] = []
  if (withProvider) {
    await root.plugin({
      name: 'fake-worktree-session-lookup',
      inject: [],
      apply: (ctx: Context) =>
        ctx.provide('worktreeSessionLookup', {
          pathOf: async (id: string): Promise<string | null> => (id === 's1' ? '/w/b' : null),
        } satisfies WorktreeSessionLookupRef),
    })
  }
  await root.plugin({
    name: 'fake-session-path-consumer',
    inject: [],
    apply: (ctx: Context) => {
      const dispose = setWorkspacePathDeps({
        lookupWorktreePath: (id) => {
          lookupCalls.push(id)
          const face = ctx.get('worktreeSessionLookup') as WorktreeSessionLookupRef | undefined
          return face?.pathOf(id) ?? null
        },
      })
      ctx.effect(() => dispose, 'fake-session-path-consumer: deps')
    },
  })
  return { root, lookupCalls }
}

describe('装配类断言 — 真 cordis 组合根', () => {
  it('真 cordis 根 — 惰性 ctx.get 经 deps 接通 worktreeSessionLookup（命中 → 用命中路径）', async () => {
    const { root, lookupCalls } = await mountConsumer(true)
    expect(lookupCalls).toEqual([])
    await expect(resolveWorkspacePath({ path: '/w/a', sessionId: 's1' })).resolves.toBe('/w/a')
    expect(lookupCalls).toEqual([])
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/w/b')
    await expect(resolveWorkspacePath({ sessionId: 's2' })).resolves.toBeNull()
    expect(lookupCalls).toEqual(['s1', 's2'])
    await root.fiber.dispose()
    await expect(resolveWorkspacePath({ sessionId: 's2' })).resolves.toBeNull()
  })

  // degrade: open-in-editor-worktree-session-lookup
  it('真 cordis 根 — 对端缺席 → 恒 resolve、不 throw、回落 cwd / null', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { root } = await mountConsumer(false)
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBeNull()
    seedCwd('s1', '/c/1')
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
    expect(errorSpy).not.toHaveBeenCalled()
    await root.fiber.dispose()
    // 幂等卸载：卸载后再解析仍不抛。
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
    expect(errorSpy).not.toHaveBeenCalled()
    await root.fiber.dispose()
    // 防回归：本模块**未**把 `worktreeSessionLookup` 塞进 inject 声明面
    // （`inject` 含第 7 步消费的 `workspaces`，与本模块的惰性服务名无关）。
    expect(inject).toEqual(['slots', 'locale', 'workspaces'])
  })

  it('A1-第二重: Seat 渲染期同步 —— setSessionCwd 在组件函数返回时已被调用', async () => {
    const track = vi.fn((id: string, cwd: string) => {
      setSessionCwd(id, cwd)
    })
    function useSessionsStub<S>(sel: (s: SessionListState) => S): S | undefined {
      return sel({
        ids: [],
        byId: { s1: { id: 's1', cwd: '/c/1', displayTitle: 's1' } },
        current: 's1',
        phase: 'ready',
        subagentsByParent: {},
        jobsBySession: {},
        currentAddress: undefined,
      } as unknown as SessionListState)
    }
    const useSessionsHook = useSessionsStub as unknown as MaybeSnapshotSelectorHook<SessionListState>
    // 最小 Seat 替身：吃槽标准 props（sessionId + useSessions），在**渲染期**推送 cwd
    // （无 useEffect；`render()` 返回时 spy 已 ≥1 = 渲染期同步的证据，渲染期同步性的回归门）。
    function SeatDouble(props: { sessionId: string; useSessions: MaybeSnapshotSelectorHook<SessionListState> }): null {
      const { sessionId, useSessions } = props
      const cwd = useSessions(
        (state: SessionListState): string | undefined =>
          (state.byId as Record<string, { readonly cwd?: string } | undefined>)[sessionId]?.cwd,
      )
      if (typeof cwd === 'string' && cwd !== '') track(String(sessionId), cwd)
      return null
    }
    render(createElement(SeatDouble, { sessionId: 's1', useSessions: useSessionsHook }))
    expect(track).toHaveBeenCalledWith('s1', '/c/1')
    expect(track.mock.calls.length).toBeGreaterThanOrEqual(1)
    track.mockClear()
    SeatDouble({ sessionId: 's1', useSessions: useSessionsHook })
    expect(track).toHaveBeenCalledWith('s1', '/c/1')
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/c/1')
  })
})
