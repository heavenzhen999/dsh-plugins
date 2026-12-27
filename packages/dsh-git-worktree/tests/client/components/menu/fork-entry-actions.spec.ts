// @vitest-environment jsdom
/**
 * fork-entry-actions.spec.ts —— 「分叉会话 / 分叉新会话」两个动作。
 * 契约：fetch URL 一律取 `GIT_WORKTREE_API.activate`（禁止手写字符串副本）；时序：activate 必须排在 `openWorkspace` await 之后。
 */
import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  createForkEntryActions,
  type ForkEntryActionsDeps,
  type ForkEntryHandlers,
} from '../../../../src/client/components/menu/fork-entry-actions.ts'
import { zh as zhDict } from '../../../../src/client/i18n/index.ts'
import { createWorktreeStore, type WorktreeStore } from '../../../../src/client/behaviors/worktree-store.ts'
import { WorktreePanel } from '../../../../src/client/components/panels/worktree-panel.tsx'
import type { WorktreeListItem } from '../../../../src/shared/protocol.ts'
import { GIT_WORKTREE_API } from '../../../../src/shared/protocol.ts'
import { createElement } from 'react'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(() => {
  vi.unstubAllGlobals()
})

const tStub = (key: string): string => key

const tZh = (key: string): string => (zhDict as Record<string, string>)[key] ?? key

function sessionsStub(
  overrides: {
    cwd?: string | undefined
    fork?: (opts: { sessionId: string; increaseTitle?: boolean }) => Promise<string>
  } = {},
): ForkEntryActionsDeps['sessions'] {
  const cwd = 'cwd' in overrides ? overrides.cwd : '/repo'
  return {
    list: {
      getSnapshot: () => ({
        ids: ['s1'],
        byId: { s1: cwd === undefined ? {} : { cwd, blank: false } },
      }),
    },
    fork: vi.fn(overrides.fork ?? (async () => 's2')),
  }
}

function workspacesStub(
  items: Array<{ workspaceId: string; path: string; sessionIds?: string[] }> = [
    { workspaceId: 'w1', path: '/repo', sessionIds: ['s1'] },
  ],
): ForkEntryActionsDeps['workspaces'] {
  const rows = items.map((item) => ({ ...item }))
  return { list: { getSnapshot: () => ({ items: rows }) } }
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

const WT = { name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' }

function makeDeps(
  parts: {
    sessions?: ForkEntryActionsDeps['sessions']
    workspaces?: ForkEntryActionsDeps['workspaces']
    uiWorkspace?: ForkEntryActionsDeps['uiWorkspace']
    showError?: (message: string) => void
    store?: WorktreeStore
  } = {},
): ForkEntryActionsDeps & {
  showError: ReturnType<typeof vi.fn>
  showNotice: ReturnType<typeof vi.fn>
  store: WorktreeStore
} {
  const showError = vi.fn(parts.showError ?? ((): void => {}))
  return {
    sessions: parts.sessions ?? sessionsStub(),
    openSession: vi.fn(),
    workspaces: parts.workspaces ?? workspacesStub(),
    uiWorkspace: parts.uiWorkspace ?? openWorkspaceStub('w9'),
    t: tStub,
    showError,
    showNotice: vi.fn((_message: string): void => {}),
    store: parts.store ?? createWorktreeStore(),
  }
}

function openWorkspaceStub(targetId: string | undefined): {
  openWorkspace: ReturnType<
    typeof vi.fn<(workspaceId: string, beforeOpen?: (sessionId: string) => void) => Promise<void>>
  >
} {
  return {
    openWorkspace: vi.fn<(workspaceId: string, beforeOpen?: (sessionId: string) => void) => Promise<void>>(
      async (_workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void> => {
        if (targetId !== undefined) beforeOpen?.(targetId)
      },
    ),
  }
}

describe('forkSession', () => {
  it('fork 恰 1 次（increaseTitle:true）→ open 子会话，且不发任何 fetch（补记归 host）', async () => {
    const deps = makeDeps()
    const fetchMock = installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions(deps)

    await actions.forkSession('s1')

    expect(deps.sessions.fork).toHaveBeenCalledTimes(1)
    expect(deps.sessions.fork).toHaveBeenCalledWith({ sessionId: 's1', increaseTitle: true })
    expect(deps.openSession).toHaveBeenCalledTimes(1)
    expect(deps.openSession).toHaveBeenCalledWith('s2')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('fork 抛错 → showError(t(errorForkFailed)) 恰 1 次、不重试、不 open', async () => {
    const deps = makeDeps({
      sessions: sessionsStub({
        fork: async () => {
          throw new Error('rename failed')
        },
      }),
    })
    const fetchMock = installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions(deps)

    await actions.forkSession('s1')

    expect(deps.showError).toHaveBeenCalledTimes(1)
    expect(deps.showError).toHaveBeenCalledWith('errorForkFailed')
    expect(deps.sessions.fork).toHaveBeenCalledTimes(1)
    expect(deps.openSession).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('forkSession · forkInherit 继承', () => {
  it('开启 + 有 worktree 归属 → fork 后按 manifest 名 activate 子会话再 open', async () => {
    const deps = makeDeps()
    deps.inheritWorktree = () => true
    const fetchMock = installRoutedFetch({
      worktrees: () => jsonResponse({ result: { worktrees: [managedRow('worktree/auto-1', WT.path)] } }),
    })
    const actions = createForkEntryActions(deps)

    await actions.forkSession('s1', WT)

    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual([
      GIT_WORKTREE_API.worktrees,
      GIT_WORKTREE_API.activate,
    ])
    expect(JSON.parse(String(activateCallOf(fetchMock)[1].body))).toEqual({
      sessionId: 's2',
      cwd: '/repo',
      name: 'worktree/auto-1',
      path: WT.path,
    })
    expect(deps.openSession).toHaveBeenCalledTimes(1)
    expect(deps.openSession).toHaveBeenCalledWith('s2')
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('关闭 → fork 后零 fetch，只 open 子会话', async () => {
    const deps = makeDeps()
    deps.inheritWorktree = () => false
    const fetchMock = installRoutedFetch()
    const actions = createForkEntryActions(deps)

    await actions.forkSession('s1', WT)

    expect(deps.sessions.fork).toHaveBeenCalledTimes(1)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(deps.openSession).toHaveBeenCalledWith('s2')
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('继承绑定失败 → showError(t(errorForkFailed)) 且不打开子会话', async () => {
    const deps = makeDeps()
    deps.inheritWorktree = () => true
    installRoutedFetch({ activate: () => jsonResponse({ error: { code: 'git-failed' } }, 500) })
    const actions = createForkEntryActions(deps)

    await actions.forkSession('s1', WT)

    expect(deps.showError).toHaveBeenCalledWith('errorForkFailed')
    expect(deps.openSession).not.toHaveBeenCalled()
  })
})

describe('forkNewSession（主路线）', () => {
  it('openWorkspace 先、activate 后；body/URL 逐字段正确', async () => {
    const order: string[] = []
    const deps = makeDeps()
    deps.openSession = vi.fn(() => {
      order.push('openSession')
    })
    const uiWorkspace = openWorkspaceStub('w9')
    uiWorkspace.openWorkspace.mockImplementation(
      async (_workspaceId: string, beforeOpen?: (sessionId: string) => void) => {
        order.push('openWorkspace')
        beforeOpen?.('w9')
      },
    )
    const fetchMock = installFetch(async () => {
      order.push('fetch')
      return jsonResponse({ result: { sessionId: 'w9', name: 'wt-1', path: WT.path, appended: true } })
    })
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual([
      GIT_WORKTREE_API.worktrees,
      GIT_WORKTREE_API.activate,
    ])
    const [url, init] = activateCallOf(fetchMock)
    expect(url).toBe(GIT_WORKTREE_API.activate)
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      sessionId: 'w9',
      cwd: '/repo', // cwd = 目标会话真实 cwd（主仓）；不传 worktree.path
      name: 'wt-1',
      path: '/repo/.dsh/worktree/wt-1',
    })
    expect(order[0]).toBe('openWorkspace') // activate 恒在 openWorkspace await 之后
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('openWorkspace 未回调（被后续导航取代）→ 零 fetch、零 showError（静默放弃）', async () => {
    const deps = makeDeps()
    const uiWorkspace = openWorkspaceStub(undefined)
    const fetchMock = installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(fetchMock).not.toHaveBeenCalled()
    expect(deps.showError).not.toHaveBeenCalled()
    expect(deps.openSession).not.toHaveBeenCalled()
  })

  it('源会话 cwd 缺失 → showError(t(errorForkNoWorkspace))、零 openWorkspace、零 fetch', async () => {
    const deps = makeDeps({ sessions: sessionsStub({ cwd: undefined }) })
    const uiWorkspace = openWorkspaceStub('w9')
    const fetchMock = installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(deps.showError).toHaveBeenCalledTimes(1)
    expect(deps.showError).toHaveBeenCalledWith('errorForkNoWorkspace')
    expect(uiWorkspace.openWorkspace).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('撤销方案 A：open 的是源会话归属 workspaceId，且 workspaces 快照零新增（不注册工作区）', async () => {
    const deps = makeDeps()
    const uiWorkspace = openWorkspaceStub('blank-1')
    installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(uiWorkspace.openWorkspace).toHaveBeenCalledWith('w1', expect.any(Function))
    expect(deps.workspaces.list.getSnapshot().items).toHaveLength(1)
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('反查不在 sessionIds、仅 path 命中源会话 cwd → 用该 workspaceId（退一步口径保留）', async () => {
    const deps = makeDeps({ workspaces: workspacesStub([{ workspaceId: 'w-by-path', path: '/repo', sessionIds: [] }]) })
    const uiWorkspace = openWorkspaceStub('blank-1')
    installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(uiWorkspace.openWorkspace).toHaveBeenCalledWith('w-by-path', expect.any(Function))
  })

  it('反查失败（源会话不在任何 workspace）→ showError(t(errorForkNoWorkspace))、零 openWorkspace、零 fetch', async () => {
    const deps = makeDeps({
      workspaces: workspacesStub([{ workspaceId: 'w-other', path: '/elsewhere', sessionIds: [] }]),
    })
    const uiWorkspace = openWorkspaceStub('w9')
    const fetchMock = installFetch(async () => jsonResponse({ result: {} }))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await expect(actions.forkNewSession('s1', WT)).resolves.toBeUndefined()
    expect(deps.showError).toHaveBeenCalledTimes(1)
    expect(deps.showError).toHaveBeenCalledWith('errorForkNoWorkspace')
    expect(uiWorkspace.openWorkspace).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('activate 返回 500 {error:{code:git-failed}} → showError(t(errorActivateFailed))、promise resolve 不抛', async () => {
    const deps = makeDeps()
    const uiWorkspace = openWorkspaceStub('w9')
    installFetch(async () => jsonResponse({ error: { code: 'git-failed', detail: 'boom' } }, 500))
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await expect(actions.forkNewSession('s1', WT)).resolves.toBeUndefined()
    expect(deps.showError).toHaveBeenCalledTimes(1)
    expect(deps.showError).toHaveBeenCalledWith('errorActivateFailed')
  })

  it('activate 返回 200 {result:{…,appended:false}} → 无 showError、promise resolve', async () => {
    const deps = makeDeps()
    const uiWorkspace = openWorkspaceStub('w9')
    installFetch(async () =>
      jsonResponse({ result: { sessionId: 'w9', name: 'wt-1', path: WT.path, appended: false } }),
    )
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await expect(actions.forkNewSession('s1', WT)).resolves.toBeUndefined()
    expect(deps.showError).not.toHaveBeenCalled()
  })
})

describe('rc.2 单一路线：旧世代方法零触达', () => {
  it('成功、静默放弃与失败路径均不触达已移除的创建/打开方法', async () => {
    const deps = makeDeps()
    const legacyCreate = vi.fn(async () => 'never')
    const legacyOpen = vi.fn()
    Object.assign(deps.sessions, { create: legacyCreate, open: legacyOpen })

    installRoutedFetch()
    await createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') }).forkNewSession('s1', WT)

    // 未回调（被后续导航取代）→ 静默放弃
    await createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub(undefined) }).forkNewSession('s1', WT)

    installRoutedFetch({ activate: () => jsonResponse({ error: { code: 'git-failed' } }, 500) })
    await createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') }).forkNewSession('s1', WT)

    expect(legacyCreate).not.toHaveBeenCalled()
    expect(legacyOpen).not.toHaveBeenCalled()
    expect(deps.openSession).not.toHaveBeenCalled()
  })
})

describe('ForkEntryHandlers 契约', () => {
  it('createForkEntryActions 返回两个动作，满足 04 两行回调面', () => {
    const actions: ForkEntryHandlers = createForkEntryActions(makeDeps())
    expect(Object.keys(actions).sort()).toEqual(['forkNewSession', 'forkSession'])
    expect(typeof actions.forkSession).toBe('function')
    expect(typeof actions.forkNewSession).toBe('function')
  })
})

function activateCallOf(fetchMock: ReturnType<typeof vi.fn>): [string, RequestInit] {
  const call = fetchMock.mock.calls.find((c) => String(c[0]) === GIT_WORKTREE_API.activate)
  if (call === undefined) throw new Error('未发出 /activate 请求')
  return call as [string, RequestInit]
}

function installRoutedFetch(
  parts: {
    worktrees?: () => Response | Promise<Response>
    activate?: () => Response | Promise<Response>
  } = {},
): ReturnType<typeof vi.fn> {
  return installFetch(async (input) => {
    const url = String(input)
    if (url === GIT_WORKTREE_API.worktrees) {
      return parts.worktrees === undefined ? jsonResponse({ result: { worktrees: [] } }) : await parts.worktrees()
    }
    if (url === GIT_WORKTREE_API.activate) {
      return parts.activate === undefined
        ? jsonResponse({ result: { sessionId: 'w9', name: 'wt-1', path: WT.path, appended: true } })
        : await parts.activate()
    }
    throw new Error(`未预期的端点：${url}`)
  })
}

function managedRow(name: string, path: string): Record<string, unknown> {
  return {
    name,
    path,
    branch: 'wt',
    head: 'abc1234',
    exists: true,
    dirty: false,
    state: 'working',
    managed: true,
    baseCommit: null,
    createdAt: '2026-09-20T13:27:00Z',
    createdBy: 's1',
  }
}

describe('v0.11.0 缺陷修复 · I-1（新会话复用态同步）', () => {
  it('activate 成功后新会话 store 三态皆为复用态（面板据此显示复用中）', async () => {
    const deps = makeDeps()
    installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    expect(deps.store.stateOf('w9')).toEqual({
      name: 'wt-1',
      worktree: true,
      reuseStaged: { name: 'wt-1', path: WT.path },
      branch: 'reuse',
      base: null,
    })
  })

  it('activate 失败（500）→ 新会话 store 零声明（面板保持 OFF）', async () => {
    const deps = makeDeps()
    installRoutedFetch({ activate: () => jsonResponse({ error: { code: 'git-failed' } }, 500) })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    expect(deps.store.stateOf('w9').worktree).toBe(false)
    expect(deps.store.stateOf('w9').branch).toBeNull()
  })

  it('openWorkspace 未回调（被后续导航取代）→ 新会话 store 零声明、零请求', async () => {
    const deps = makeDeps()
    const fetchMock = installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub(undefined) })

    await actions.forkNewSession('s1', WT)

    expect(fetchMock).not.toHaveBeenCalled()
    expect(deps.store.stateOf('w9').worktree).toBe(false)
  })
})

describe('v0.11.0 缺陷修复 · I-2（成功确认）', () => {
  it('成功后 showNotice 恰 1 次，文案带复用语义与本 worktree 名', async () => {
    const deps = makeDeps()
    installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9'), t: tZh })

    await actions.forkNewSession('s1', WT)

    expect(deps.showNotice).toHaveBeenCalledTimes(1)
    expect(deps.showNotice).toHaveBeenCalledWith('已在该 worktree「wt-1」上以复用模式开启新会话。')
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('activate 失败 → 只 showError，不 showNotice', async () => {
    const deps = makeDeps()
    installRoutedFetch({ activate: () => jsonResponse({ error: { code: 'git-failed' } }, 500) })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    expect(deps.showError).toHaveBeenCalledWith('errorActivateFailed')
    expect(deps.showNotice).not.toHaveBeenCalled()
  })
})

describe('v0.11.0 需求修正（撤销方案 A：仅携带信息、不切换工作区）', () => {
  it('主路线：不注册 workspace / 不调 create，open 的是源会话归属 workspace', async () => {
    const deps = makeDeps()
    const uiWorkspace = openWorkspaceStub('blank-1')
    const fetchMock = installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace })

    await actions.forkNewSession('s1', WT)

    expect(uiWorkspace.openWorkspace).toHaveBeenCalledWith('w1', expect.any(Function))
    expect(JSON.parse(String(activateCallOf(fetchMock)[1].body)).sessionId).toBe('blank-1')
    expect(deps.showError).not.toHaveBeenCalled()
  })

  it('成功提示逐字保持（撤销方案 A 不动 I-2 专用 key 与插值）', async () => {
    const deps = makeDeps()
    installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('blank-1'), t: tZh })

    await actions.forkNewSession('s1', WT)

    expect(deps.showNotice).toHaveBeenCalledTimes(1)
    expect(deps.showNotice).toHaveBeenCalledWith('已在该 worktree「wt-1」上以复用模式开启新会话。')
  })
})

const SOURCE_CWD = '/repo'

function panelPropsOf(store: WorktreeStore, list: WorktreeListItem[]) {
  store.setList({ worktreeList: list, listError: null }) // refreshWorktrees 的结果缓存
  return {
    store,
    sessionIdOf: () => 'blank-1', // 面板读「当前会话」= 被 fork 出来的新会话 id
    currentCwd: () => SOURCE_CWD,
    currentBlank: () => true,
    armWorktreeMode: vi.fn(async (_name: string) => {}),
    armReuseMode: vi.fn(async (_path: string, _name: string) => {}),
    disarmWorktreeMode: vi.fn(async () => {}),
    refreshWorktrees: vi.fn(async () => list),
    refreshBranches: vi.fn(async () => []),
    t: tZh,
  }
}

describe('v0.11.0 需求修正 · 携带的三项信息在面板真实读取口径上生效', () => {
  it('worktree 模式开启 + 模式切到「复用」+ worktree menu 选中该 worktree', async () => {
    const deps = makeDeps()
    installRoutedFetch({
      worktrees: () => jsonResponse({ result: { worktrees: [managedRow('worktree/auto-1', WT.path)] } }),
    })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('blank-1') })

    await actions.forkNewSession('s1', WT)
    cleanup() // 干净挂载（本用例只渲染一次面板）

    const list = [managedRow('worktree/auto-1', WT.path) as unknown as WorktreeListItem]
    render(createElement(WorktreePanel, panelPropsOf(deps.store, list)))

    const modeSwitch = screen.getByRole('switch', { name: 'Worktree 模式' }) // 官方 Switch = button[role=switch]
    expect(modeSwitch.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: '复用' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: '新建' }).getAttribute('aria-checked')).toBe('false')
    const reuseTrigger = await screen.findByTestId('reuse-select')
    expect((reuseTrigger as HTMLInputElement).value).toBe(`worktree/auto-1（${WT.path}）`)
  })

  it('面板读取的分片就是三态写入的分片（写错分片 → 面板读默认态，本用例失败）', async () => {
    const deps = makeDeps()
    installRoutedFetch()
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('blank-1') })

    await actions.forkNewSession('s1', WT)

    const reader = () => 'blank-1'
    expect(deps.store.stateOf(reader()).worktree).toBe(true)
    // 源会话分片不得被污染（不切工作区、不动源会话）
    expect(deps.store.stateOf('s1').worktree).toBe(false)
    expect(deps.store.stateOf('s1').branch).toBeNull()
  })
})

describe('v0.11.0 缺陷修复 · I-3（activate name 用 manifest 口径）', () => {
  it('`/worktrees` 命中该 path 的受管行 → activate name = manifest 名', async () => {
    const deps = makeDeps()
    const fetchMock = installRoutedFetch({
      worktrees: () => jsonResponse({ result: { worktrees: [managedRow('worktree/auto-1', WT.path)] } }),
    })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    const body = JSON.parse(String(activateCallOf(fetchMock)[1].body)) as Record<string, unknown>
    expect(body.name).toBe('worktree/auto-1')
    expect(body.path).toBe(WT.path)
  })

  it('`/worktrees` 未命中该 path → name 回退候选名，activate 照发', async () => {
    const deps = makeDeps()
    const fetchMock = installRoutedFetch({ worktrees: () => jsonResponse({ result: { worktrees: [] } }) })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    expect(JSON.parse(String(activateCallOf(fetchMock)[1].body)).name).toBe('wt-1')
  })

  it('`/worktrees` 请求失败（500）→ name 回退候选名，activate 照发、零 showError', async () => {
    const deps = makeDeps()
    const fetchMock = installRoutedFetch({
      worktrees: () => jsonResponse({ error: { code: 'git-failed' } }, 500),
    })
    const actions = createForkEntryActions({ ...deps, uiWorkspace: openWorkspaceStub('w9') })

    await actions.forkNewSession('s1', WT)

    expect(JSON.parse(String(activateCallOf(fetchMock)[1].body)).name).toBe('wt-1')
    expect(deps.showError).not.toHaveBeenCalled()
  })
})
