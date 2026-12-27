// @vitest-environment jsdom
/**
 * 会话头分叉贡献：注册、归属解析（命中/未命中/失败/取消）、两行顺序、动作执行与宿主通知。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuTargetKind,
  ContextMenusLike,
  SessionHeaderMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, zh } from '../../../../src/client/i18n/index.ts'
import { createWorktreeStore, type WorktreeStore } from '../../../../src/client/behaviors/worktree-store.ts'
import { GIT_WORKTREE_API } from '../../../../src/shared/protocol.ts'
import { FORK_ENTRY_MENU_ICON_KEY } from '../../../../src/client/components/menu/context-menu-register.ts'
import {
  FORK_ENTRY_CONTRIBUTION_ID,
  FORK_ENTRY_CONTRIBUTION_ORDER,
  registerForkEntryContribution,
  type ForkEntryContributionDeps,
  type ForkEntryTranslate,
} from '../../../../src/client/components/menu/fork-entry-contribution.ts'

const WT = { name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' }
const target: SessionHeaderMenuTarget = { sessionId: 's1' }

const zhText = zh as Record<string, string>
const enText = en as Record<string, string>

function translate(lang: 'zh' | 'en'): ForkEntryTranslate {
  const dict = lang === 'zh' ? zhText : enText
  return (key) => dict[key] ?? key
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function installFetch(
  impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(impl)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function installActionFetch(
  activate: () => Response | Promise<Response> = () =>
    jsonResponse({ result: { sessionId: 'w9', name: WT.name, path: WT.path, appended: true } }),
): ReturnType<typeof vi.fn> {
  return installFetch(async (input) => {
    const url = String(input)
    if (url === GIT_WORKTREE_API.worktrees) return jsonResponse({ result: { worktrees: [] } })
    if (url === GIT_WORKTREE_API.activate) return await activate()
    throw new Error(`未预期的端点：${url}`)
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

interface Harness {
  readonly contextMenus: ContextMenusLike
  readonly contributions: Map<string, ContextMenuContribution<'sessionHeader'>>
  readonly notify: ReturnType<typeof vi.fn<(text: string, success?: boolean) => void>>
  readonly disposeCount: () => number
  readonly resolve: (
    resolveTarget: SessionHeaderMenuTarget,
    signal?: AbortSignal,
  ) => readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]> | undefined
}

function makeContextMenus(): Harness {
  const contributions = new Map<string, ContextMenuContribution<'sessionHeader'>>()
  const notify = vi.fn<(text: string, success?: boolean) => void>()
  let disposeCount = 0
  const contextMenus: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      const headerContribution = contribution as ContextMenuContribution<'sessionHeader'>
      contributions.set(headerContribution.id, headerContribution)
      return () => {
        if (!contributions.delete(headerContribution.id)) return
        disposeCount += 1
      }
    },
    notify,
  }
  return {
    contextMenus,
    contributions,
    notify,
    disposeCount: () => disposeCount,
    resolve: (resolveTarget, signal = new AbortController().signal) =>
      contributions.get(FORK_ENTRY_CONTRIBUTION_ID)?.resolve(resolveTarget, signal),
  }
}

type SessionsMock = ForkEntryContributionDeps['sessions'] & {
  fork: ReturnType<typeof vi.fn<(opts: { sessionId: string; increaseTitle?: boolean }) => Promise<string>>>
}

function sessionsStub(forkImpl?: () => Promise<string>): SessionsMock {
  const fork = vi.fn<(opts: { sessionId: string; increaseTitle?: boolean }) => Promise<string>>(
    forkImpl ?? (async () => 'child-1'),
  )
  return {
    list: {
      getSnapshot: () => ({
        ids: ['s1'],
        byId: { s1: { cwd: '/repo', blank: false } },
      }),
    },
    fork,
  }
}

function workspacesStub(): ForkEntryContributionDeps['workspaces'] {
  return {
    list: {
      getSnapshot: () => ({
        items: [{ workspaceId: 'w1', path: '/repo', sessionIds: ['s1'] }],
      }),
    },
  }
}

interface Registered {
  readonly harness: Harness
  readonly dispose: () => void
  readonly sessions: SessionsMock
  readonly openSession: ReturnType<typeof vi.fn<(id: string) => void>>
  readonly openWorkspace: ReturnType<
    typeof vi.fn<(workspaceId: string, beforeOpen?: (sessionId: string) => void) => Promise<void>>
  >
  readonly lookupPath: ReturnType<typeof vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>>
  readonly store: WorktreeStore
  readonly contribution: ContextMenuContribution<'sessionHeader'>
}

function registerContribution(overrides: Partial<ForkEntryContributionDeps> = {}): Registered {
  const harness = makeContextMenus()
  const sessions = (overrides.sessions as SessionsMock | undefined) ?? sessionsStub()
  const openSession = vi.fn<(id: string) => void>()
  const openWorkspace = vi.fn<(workspaceId: string, beforeOpen?: (sessionId: string) => void) => Promise<void>>(
    async (_workspaceId, beforeOpen) => {
      beforeOpen?.('w9')
    },
  )
  const lookupPath = vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>(async () => WT.path)
  const store = createWorktreeStore()
  const dispose = registerForkEntryContribution({
    contextMenus: harness.contextMenus,
    t: translate('zh'),
    sessions,
    openSession,
    workspaces: workspacesStub(),
    uiWorkspace: { openWorkspace },
    store,
    lookupPath,
    ...overrides,
  })
  const contribution = harness.contributions.get(FORK_ENTRY_CONTRIBUTION_ID)
  if (contribution === undefined) throw new Error('会话头分叉贡献未注册')
  return {
    harness,
    dispose,
    sessions,
    openSession,
    openWorkspace,
    lookupPath: (overrides.lookupPath as Registered['lookupPath'] | undefined) ?? lookupPath,
    store,
    contribution,
  }
}

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

async function resolveActions(
  contribution: ContextMenuContribution<'sessionHeader'>,
  signal: AbortSignal = new AbortController().signal,
): Promise<readonly ContextMenuAction[]> {
  return contribution.resolve(target, signal)
}

describe('会话头分叉贡献 · 注册与注销', () => {
  it('注册 id 固定、目标为 sessionHeader、order 位于工作区管理贡献之后', () => {
    const { contribution } = registerContribution()
    expect(contribution.id).toBe(FORK_ENTRY_CONTRIBUTION_ID)
    expect(contribution.id).toBe('dsh-git-worktree.fork-entry')
    expect(contribution.target).toBe('sessionHeader')
    expect(contribution.order).toBe(FORK_ENTRY_CONTRIBUTION_ORDER)
    expect(contribution.order).toBe(600)
    expect(contribution.order).toBeGreaterThan(500)
  })

  it('注销后贡献不再可解析，重复注销幂等只调用一次宿主 disposer', () => {
    const { harness, dispose } = registerContribution()
    expect(harness.resolve(target)).toBeDefined()
    dispose()
    expect(harness.resolve(target)).toBeUndefined()
    dispose()
    expect(harness.disposeCount()).toBe(1)
  })

  it('注销后尚未完成的会话归属查询被取消：异步结果返回后不产出动作', async () => {
    let resolveLookup!: (path: string | null) => void
    const lookupPath = vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>(
      () =>
        new Promise<string | null>((resolve) => {
          resolveLookup = resolve
        }),
    )
    const { contribution, dispose } = registerContribution({ lookupPath })
    const pending = resolveActions(contribution)
    await vi.waitFor(() => {
      expect(lookupPath).toHaveBeenCalledTimes(1)
    })
    dispose()
    resolveLookup(WT.path)
    await expect(pending).resolves.toEqual([])
  })

  it('注销后再次解析不再触发会话查询，也不产出动作', async () => {
    const { contribution, dispose, lookupPath } = registerContribution()
    dispose()
    await expect(resolveActions(contribution)).resolves.toEqual([])
    expect(lookupPath).not.toHaveBeenCalled()
  })
})

describe('会话头分叉贡献 · resolve 归属解析', () => {
  it('命中时返回两行动作，顺序为分叉新会话在前、分叉会话在后，带词典文案与分叉图标 key', async () => {
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['fork-new', 'fork-current'])
    const forkNew = actionById(actions, 'fork-new')
    const forkCurrent = actionById(actions, 'fork-current')
    expect(forkNew.label).toBe('分叉新会话')
    expect(forkCurrent.label).toBe('分叉会话')
    expect(forkNew.icon?.key).toBe(FORK_ENTRY_MENU_ICON_KEY)
    expect(forkNew.icon?.key).toBe('dsh-git-worktree.fork')
    expect(forkCurrent.icon?.key).toBe('dsh-git-worktree.fork')
    expect(forkNew.failureLabel).toBe(zhText.errorForkFailed)
    expect(forkCurrent.failureLabel).toBe(zhText.errorForkFailed)
  })

  it('英文词典下两行动作文案与异常兜底文案齐备', async () => {
    const { contribution } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)
    expect(actionById(actions, 'fork-new').label).toBe('Fork to new session')
    expect(actionById(actions, 'fork-current').label).toBe('Fork session')
    expect(actionById(actions, 'fork-new').failureLabel).toBe(enText.errorForkFailed)
    expect(actionById(actions, 'fork-current').failureLabel).toBe(enText.errorForkFailed)
  })

  it('以捕获的 sessionId 与取消信号调用会话查询', async () => {
    const { contribution, lookupPath } = registerContribution()
    const controller = new AbortController()
    await resolveActions(contribution, controller.signal)
    expect(lookupPath).toHaveBeenCalledTimes(1)
    expect(lookupPath).toHaveBeenCalledWith('s1', controller.signal)
  })

  it('会话没有 worktree 归属（查询返回 null）时返回空动作列表', async () => {
    const { contribution } = registerContribution({
      lookupPath: async () => null,
    })
    await expect(resolveActions(contribution)).resolves.toEqual([])
  })

  it('查询失败（拒绝）时返回空动作列表且不抛出未捕获异常', async () => {
    const lookupPath = vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>(async () => {
      throw new Error('lookup failed')
    })
    const { contribution } = registerContribution({ lookupPath })
    await expect(resolveActions(contribution)).resolves.toEqual([])
  })

  it('查询因取消返回 null 时返回空动作列表', async () => {
    const controller = new AbortController()
    const lookupPath = vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>(
      async (_sessionId, signal) => {
        controller.abort()
        return signal?.aborted === true ? null : WT.path
      },
    )
    const { contribution } = registerContribution({ lookupPath })
    await expect(resolveActions(contribution, controller.signal)).resolves.toEqual([])
  })

  it('等待后检查取消信号：查询返回路径时信号已取消则拒绝且不产出动作', async () => {
    const controller = new AbortController()
    const lookupPath = vi.fn<(sessionId: string, signal?: AbortSignal) => Promise<string | null>>(async () => {
      controller.abort()
      return WT.path
    })
    const { contribution } = registerContribution({ lookupPath })
    const outcome = await resolveActions(contribution, controller.signal).catch((cause: unknown) => cause)
    expect(outcome).toMatchObject({ name: 'AbortError' })
  })
})

describe('会话头分叉贡献 · 动作执行与宿主通知', () => {
  it('分叉新会话调用既有流程：在源会话所属工作区开新会话、绑定复用态并经 notify 成功提示', async () => {
    const fetchMock = installActionFetch()
    const { contribution, openWorkspace, store, harness } = registerContribution()
    const actions = await resolveActions(contribution)

    await actionById(actions, 'fork-new').run?.()

    expect(openWorkspace).toHaveBeenCalledWith('w1', expect.any(Function))
    const activateCall = fetchMock.mock.calls.find((call) => String(call[0]) === GIT_WORKTREE_API.activate)
    if (activateCall === undefined) throw new Error('未发出 /activate 请求')
    const activateInit = activateCall[1] as RequestInit
    expect(JSON.parse(String(activateInit.body))).toEqual({
      sessionId: 'w9',
      cwd: '/repo',
      name: 'wt-1',
      path: WT.path,
    })
    expect(store.stateOf('w9')).toEqual({
      name: 'wt-1',
      worktree: true,
      reuseStaged: { name: 'wt-1', path: WT.path },
      branch: 'reuse',
      base: null,
    })
    expect(harness.notify.mock.calls).toEqual([['已在该 worktree「wt-1」上以复用模式开启新会话。', true]])
  })

  it('英文语言下成功提示经 notify(text, true) 呈现既有词典文案', async () => {
    installActionFetch()
    const { contribution, harness } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)

    await actionById(actions, 'fork-new').run?.()

    expect(harness.notify.mock.calls).toEqual([['Opened a new session on the worktree "wt-1" in reuse mode.', true]])
  })

  it('分叉新会话失败（绑定失败）时经 notify 呈现既有失败文案且不报成功', async () => {
    installActionFetch(() => jsonResponse({ error: { code: 'git-failed' } }, 500))
    const { contribution, harness } = registerContribution()
    const actions = await resolveActions(contribution)

    await expect(actionById(actions, 'fork-new').run?.()).resolves.toBeUndefined()

    expect(harness.notify.mock.calls).toEqual([[zhText.errorActivateFailed]])
  })

  it('分叉会话调用既有流程：fork 子会话并打开它，成功不通知', async () => {
    const { contribution, sessions, openSession, harness } = registerContribution()
    const actions = await resolveActions(contribution)

    await actionById(actions, 'fork-current').run?.()

    expect(sessions.fork).toHaveBeenCalledTimes(1)
    expect(sessions.fork).toHaveBeenCalledWith({ sessionId: 's1', increaseTitle: true })
    expect(openSession).toHaveBeenCalledTimes(1)
    expect(openSession).toHaveBeenCalledWith('child-1')
    expect(harness.notify).not.toHaveBeenCalled()
  })

  it('forkInherit 开启时，分叉会话也把父 worktree 归属交给子会话绑定', async () => {
    const fetchMock = installActionFetch()
    const { contribution, openSession, harness } = registerContribution({ inheritWorktree: () => true })
    const actions = await resolveActions(contribution)

    await actionById(actions, 'fork-current').run?.()

    const activateCall = fetchMock.mock.calls.find((call) => String(call[0]) === GIT_WORKTREE_API.activate)
    if (activateCall === undefined) throw new Error('未发出 /activate 请求')
    expect(JSON.parse(String((activateCall[1] as RequestInit).body))).toEqual({
      sessionId: 'child-1',
      cwd: '/repo',
      name: WT.name,
      path: WT.path,
    })
    expect(openSession).toHaveBeenCalledWith('child-1')
    expect(harness.notify).not.toHaveBeenCalled()
  })

  it('分叉会话失败时经 notify 呈现既有失败文案且不打开子会话', async () => {
    const sessions = sessionsStub(async () => {
      throw new Error('rename failed')
    })
    const { contribution, openSession, harness } = registerContribution({ sessions })
    const actions = await resolveActions(contribution)

    await expect(actionById(actions, 'fork-current').run?.()).resolves.toBeUndefined()

    expect(harness.notify.mock.calls).toEqual([[zhText.errorForkFailed]])
    expect(openSession).not.toHaveBeenCalled()
  })

  it('注销后旧动作不再执行；宿主选择前中止准备信号时动作仍执行', async () => {
    const first = registerContribution()
    const firstActions = await resolveActions(first.contribution)
    first.dispose()
    await actionById(firstActions, 'fork-new').run?.()
    await actionById(firstActions, 'fork-current').run?.()
    expect(first.openWorkspace).not.toHaveBeenCalled()
    expect(first.sessions.fork).not.toHaveBeenCalled()

    installActionFetch()
    const second = registerContribution()
    const controller = new AbortController()
    const secondActions = await resolveActions(second.contribution, controller.signal)
    controller.abort()
    await actionById(secondActions, 'fork-new').run?.()
    await actionById(secondActions, 'fork-current').run?.()
    expect(second.openWorkspace).toHaveBeenCalledTimes(1)
    expect(second.sessions.fork).toHaveBeenCalledTimes(1)
  })
})
