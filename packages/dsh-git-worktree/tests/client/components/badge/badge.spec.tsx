// @vitest-environment jsdom
/** badge.spec.tsx —— WorktreeBadge：异步 manifest 取数、cwd 兜底、store 即时态、失败降级。 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, act, fireEvent } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { __setWriteClipboardImpl, __setWriteClipboardResult } from '../../../stubs/ui-primitives.ts'
import { WorktreeBadge } from '../../../../src/client/components/badge/worktree-badge.tsx'
import { createWorktreeStore } from '../../../../src/client/behaviors/worktree-store.ts'
import type { WorktreeListItem } from '../../../../src/shared/protocol.ts'

beforeEach(() => {
  cleanup()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

function makeT(key: string): string {
  const map: Record<string, string> = {
    badgePrefix: 'worktree',
    badgeCopyName: '复制 worktree 名称',
    badgeCopyDone: '已复制',
    badgeCopyFailed: '复制失败',
  }
  return map[key] ?? key
}

function makeRow(overrides: Partial<WorktreeListItem> = {}): WorktreeListItem {
  return {
    name: 'x',
    path: '/repo/.dsh/worktree/x',
    branch: 'main',
    head: 'abc',
    exists: true,
    dirty: false,
    state: 'working',
    managed: true,
    baseCommit: null,
    createdAt: '2024-01-01T00:00:00Z',
    createdBy: null,
    ...overrides,
  }
}

function makeFetchMock(rows: WorktreeListItem[]) {
  return vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: rows } }),
  })
}

function makeFetchReject(message = 'Failed to fetch') {
  return vi.fn().mockRejectedValue(new TypeError(message))
}

function makeDeferredResponse(): {
  promise: Promise<{ ok: boolean; json: () => Promise<unknown> }>
  resolve: (rows: WorktreeListItem[]) => void
} {
  let resolve!: (rows: WorktreeListItem[]) => void
  const promise = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((r) => {
    resolve = (rows: WorktreeListItem[]) => {
      r({
        ok: true,
        json: async () => ({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: rows } }),
      })
    }
  })
  return { promise, resolve }
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('WorktreeBadge', () => {
  it('shows workflow name from cwd match (fetch returns empty, cwd fallback)', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => 'sess-1'}
        currentCwd={() => '/repo/.dsh/worktree/login'}
        t={makeT}
      />,
    )
    await waitFor(() => {
      expect(screen.getByText('login')).toBeTruthy()
    })
  })

  it('returns null when cwd is outside .dsh/worktree (fetch returns empty)', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    const { container } = render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo/src'} t={makeT} />,
    )
    await waitFor(() => {
      expect(container.innerHTML).toBe('')
    })
  })

  it('has data-dsh-plugin attribute', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => 'sess-1'}
        currentCwd={() => '/repo/.dsh/worktree/login'}
        t={makeT}
      />,
    )
    await waitFor(() => {
      const badge = document.querySelector('[data-dsh-plugin="git-worktree"]')
      expect(badge?.getAttribute('data-dsh-plugin')).toBe('git-worktree')
    })
  })

  it('v2 reuse: no manifest hit but cwd inside checkout shows inferred name', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => 'sess-1'}
        currentCwd={() => '/repo/.dsh/worktree/feature/login-form'}
        t={makeT}
      />,
    )
    await waitFor(() => {
      expect(screen.getByText('feature/login-form')).toBeTruthy()
      expect(screen.queryByText('worktree')).toBeNull()
    })
  })

  it('D2b: cwd=主仓库 + 无 manifest 命中 → 无徽章', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull()
    })
  })

  it('D2c: cwd 命中 checkout 短名（无 manifest 命中）→ 显示短名', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => 'sess-1'}
        currentCwd={() => '/repo/.dsh/worktree/auto-abc12345'}
        t={makeT}
      />,
    )
    await waitFor(() => {
      expect(screen.getByText('auto-abc12345')).toBeTruthy()
    })
  })

  it('D2d: manifest 命中名优先于 cwd 推断', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'sess-1', exists: true })]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo/.dsh/worktree/b'} t={makeT} />,
    )
    await waitFor(() => {
      expect(screen.getByText('login')).toBeTruthy()
      expect(screen.queryByText('b')).toBeNull()
    })
  })

  it('manifest 命中 createdBy=sess-1 → 显示记录名（非 store 声明驱动）', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'sess-1', exists: true })]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.getByText('login')).toBeTruthy()
      expect(document.querySelector('[data-dsh-plugin="git-worktree"]')?.getAttribute('aria-label')).toBe(
        'worktree: login',
      )
    })
  })

  it('manifest 无命中 + cwd 主仓库 → 消失（非 store clear 驱动）', async () => {
    vi.stubGlobal('fetch', makeFetchMock([]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull()
    })
  })

  it('manifest 命中覆盖 cwd 推断（声明名 != cwd 推断名）', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'sess-1', exists: true })]))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo/.dsh/worktree/b'} t={makeT} />,
    )
    await waitFor(() => {
      expect(screen.getByText('login')).toBeTruthy()
      expect(screen.queryByText('b')).toBeNull()
    })
  })

  it('sessionId 不匹配 createdBy → 不渲染', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'sess-1', exists: true })]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'other-session'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull()
    })
  })

  it('store declare shows as instant feedback when no cwd (fetch not triggered)', () => {
    const store = createWorktreeStore()
    store.declare('sess-1', 'feature/auth')
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
    expect(screen.getByText('feature/auth')).toBeTruthy()
  })

  it('store.clear removes instant feedback when no cwd', () => {
    const store = createWorktreeStore()
    store.declare('sess-1', 'feature/auth')
    const { rerender } = render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />,
    )
    expect(screen.getByText('feature/auth')).toBeTruthy()

    store.clear('sess-1')
    rerender(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('manifest hit: createdBy match + exists true → shows name', async () => {
    vi.stubGlobal(
      'fetch',
      makeFetchMock([
        makeRow({ name: 'feature/x', createdBy: 'sess-1', exists: true }),
        makeRow({ name: 'feature/y', createdBy: 'other', exists: true }),
      ]),
    )
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.getByText('feature/x')).toBeTruthy()
      expect(screen.queryByText('feature/y')).toBeNull()
    })
  })

  it('createdBy mismatch → no display (falls through to cwd fallback)', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'other-session', exists: true })]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull()
    })
  })

  it('exists: false → no display (zombie badge prevented)', async () => {
    vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'deleted-wt', createdBy: 'sess-1', exists: false })]))
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull()
    })
  })

  it('multi-record: same createdBy → picks latest createdAt', async () => {
    vi.stubGlobal(
      'fetch',
      makeFetchMock([
        makeRow({ name: 'old-wt', createdBy: 'sess-1', exists: true, createdAt: '2024-01-01T00:00:00Z' }),
        makeRow({ name: 'new-wt', createdBy: 'sess-1', exists: true, createdAt: '2024-06-15T12:00:00Z' }),
      ]),
    )
    const store = createWorktreeStore()
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.getByText('new-wt')).toBeTruthy()
      expect(screen.queryByText('old-wt')).toBeNull()
    })
  })

  it('fetch failure: silent degradation, no crash', async () => {
    vi.stubGlobal('fetch', makeFetchReject('Network error'))
    const store = createWorktreeStore()
    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => 'sess-1'}
        currentCwd={() => '/repo/.dsh/worktree/login'}
        t={makeT}
      />,
    )
    expect(screen.getByText('login')).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByText('login')).toBeTruthy()
    })
  })

  it('fetch failure: store instant feedback preserved when cwd outside checkout', async () => {
    let resolveFetch!: (v: { ok: boolean; status?: number; json: () => Promise<unknown> }) => void
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () =>
          new Promise((r) => {
            resolveFetch = r
          }),
      ),
    )

    const store = createWorktreeStore()
    store.declare('sess-1', 'my-worktree')
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    expect(screen.getByText('my-worktree')).toBeTruthy()

    resolveFetch({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('bad')
      },
    })
    await waitFor(() => {
      expect(screen.getByText('my-worktree')).toBeTruthy()
    })
  })

  it('in-flight dedup: same cwd triggers only 1 fetch', async () => {
    const fetchMock = makeFetchMock([makeRow({ name: 'dedup-test', createdBy: 'sess-1', exists: true })])
    vi.stubGlobal('fetch', fetchMock)
    const store = createWorktreeStore()

    const { unmount } = render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />,
    )
    await waitFor(() => {
      expect(screen.getByText('dedup-test')).toBeTruthy()
    })
    unmount()

    const fetchMock2 = makeFetchMock([makeRow({ name: 'dedup-test-2', createdBy: 'sess-1', exists: true })])
    vi.stubGlobal('fetch', fetchMock2)
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
    await waitFor(() => {
      expect(screen.getByText('dedup-test-2')).toBeTruthy()
    })
    expect(fetchMock2).toHaveBeenCalledTimes(1)
  })

  it('out-of-order: late stale response from previous cwd does not overwrite current session', async () => {
    const fetchOld = makeDeferredResponse()
    const fetchNew = makeDeferredResponse()
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => fetchOld.promise)
      .mockImplementationOnce(() => fetchNew.promise)
    vi.stubGlobal('fetch', fetchMock)

    let cwd = '/repoA'
    const sid = 'sess-1'
    const listeners: Array<() => void> = []
    const sessionList = {
      subscribe: (fn: () => void) => {
        listeners.push(fn)
        return () => {}
      },
    }
    const store = createWorktreeStore()

    render(
      <WorktreeBadge
        store={store}
        sessionIdOf={() => sid}
        currentCwd={() => cwd}
        t={makeT}
        sessionList={sessionList}
      />,
    )
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    cwd = '/repoB'
    await act(async () => {
      for (const fn of listeners) fn()
    })
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    await act(async () => {
      fetchNew.resolve([makeRow({ name: 'name-b', path: '/repoB/.dsh/worktree/name-b', createdBy: sid, exists: true })])
      await flushAsync()
    })
    expect(screen.getByText('name-b')).toBeTruthy()

    await act(async () => {
      fetchOld.resolve([makeRow({ name: 'name-a', path: '/repoA/.dsh/worktree/name-a', createdBy: sid, exists: true })])
      await flushAsync()
    })
    expect(screen.queryByText('name-a')).toBeNull()
    expect(screen.getByText('name-b')).toBeTruthy()
  })

  function makeFetchNotGitRepo() {
    return vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 'not-a-git-repo', detail: { cwd: '/not-a-repo' } } }),
    })
  }

  it('failure memo: 同一 (sessionId, cwd) 失败后槽重挂不再重复打（400 只打一次）', async () => {
    const fetchMock = makeFetchNotGitRepo()
    vi.stubGlobal('fetch', fetchMock)
    const store = createWorktreeStore()

    const first = render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-x'} currentCwd={() => '/not-a-repo'} t={makeT} />,
    )
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
    await flushAsync()
    first.unmount()

    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-x'} currentCwd={() => '/not-a-repo'} t={makeT} />)
    await flushAsync()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('failure memo: cwd 变了 → 仍然重新取数（记忆不过宽）', async () => {
    const fetchMock = makeFetchNotGitRepo()
    vi.stubGlobal('fetch', fetchMock)
    const store = createWorktreeStore()

    const first = render(
      <WorktreeBadge store={store} sessionIdOf={() => 'sess-y'} currentCwd={() => '/not-a-repo'} t={makeT} />,
    )
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
    await flushAsync()
    first.unmount()

    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-y'} currentCwd={() => '/another-repo'} t={makeT} />)
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })
  })

  const branchSetups = [
    {
      label: 'manifest 命中',
      name: 'login',
      setup: async () => {
        vi.stubGlobal('fetch', makeFetchMock([makeRow({ name: 'login', createdBy: 'sess-1', exists: true })]))
        const store = createWorktreeStore()
        render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => '/repo'} t={makeT} />)
        await waitFor(() => {
          expect(screen.getByText('login')).toBeTruthy()
        })
      },
    },
    {
      label: 'cwd 推断',
      name: 'feature/login-form',
      setup: async () => {
        vi.stubGlobal('fetch', makeFetchMock([]))
        const store = createWorktreeStore()
        render(
          <WorktreeBadge
            store={store}
            sessionIdOf={() => 'sess-1'}
            currentCwd={() => '/repo/.dsh/worktree/feature/login-form'}
            t={makeT}
          />,
        )
        await waitFor(() => {
          expect(screen.getByText('feature/login-form')).toBeTruthy()
        })
      },
    },
    {
      label: 'store 即时态',
      name: 'feature/auth',
      setup: () => {
        const store = createWorktreeStore()
        store.declare('sess-1', 'feature/auth')
        render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
        expect(screen.getByText('feature/auth')).toBeTruthy()
      },
    },
  ] as const

  it('三分支徽章各含复制按钮且为其最后子节点', async () => {
    for (const { label, setup } of branchSetups) {
      cleanup()
      await setup()
      const badge = document.querySelector('[data-dsh-plugin="git-worktree"]')
      expect(badge, `${label}: 徽章存在`).not.toBeNull()
      const btn = badge!.querySelector('[data-testid="badge-copy-name"]')
      expect(btn, `${label}: 复制按钮存在`).not.toBeNull()
      expect(badge!.lastElementChild, `${label}: 按钮为徽章最后子节点`).toBe(btn)
    }
  })

  it('按钮 aria-label = badgeCopyName 文案且不含 worktree name', async () => {
    for (const { label, setup, name } of branchSetups) {
      cleanup()
      await setup()
      const btn = document.querySelector('[data-testid="badge-copy-name"]')
      expect(btn?.getAttribute('aria-label'), label).toBe('复制 worktree 名称')
      expect(btn?.getAttribute('aria-label'), `${label}: 不含 name`).not.toContain(name)
      expect(btn?.getAttribute('title'), label).toBe('复制 worktree 名称')
    }
  })

  it('点击 → writeClipboard 收到徽章显示的 name 原样', async () => {
    for (const { label, setup, name } of branchSetups) {
      cleanup()
      let captured: string | undefined
      __setWriteClipboardImpl((text: string) => {
        captured = text
        return Promise.resolve(true)
      })
      await setup()
      fireEvent.click(document.querySelector('[data-testid="badge-copy-name"]')!)
      await flushAsync()
      expect(captured, `${label}: writeClipboard 收到 name 原样`).toBe(name)
    }
    __setWriteClipboardImpl(undefined)
  })

  it('成功 → icon 切对勾，1500ms 后恢复复制 icon', async () => {
    vi.useFakeTimers()
    try {
      __setWriteClipboardResult(true)
      const store = createWorktreeStore()
      store.declare('sess-1', 'feature/auth')
      render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
      const btn = screen.getByTestId('badge-copy-name')
      expect(btn.querySelector('[data-testid="icon-check-outline-16"]')).toBeNull()
      act(() => {
        fireEvent.click(btn)
      })
      await act(async () => {
        await Promise.resolve()
      })
      expect(btn.querySelector('[data-testid="icon-check-outline-16"]'), '成功 → 对勾').not.toBeNull()
      expect(btn.querySelector('[data-testid="icon-copy-outline-16"]')).toBeNull()
      act(() => {
        vi.advanceTimersByTime(1499)
      })
      expect(btn.querySelector('[data-testid="icon-check-outline-16"]'), '1499ms 仍对勾').not.toBeNull()
      act(() => {
        vi.advanceTimersByTime(2)
      })
      expect(btn.querySelector('[data-testid="icon-copy-outline-16"]'), '1501ms 恢复复制').not.toBeNull()
      expect(btn.querySelector('[data-testid="icon-check-outline-16"]')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('失败（ok=false）→ icon 不变、无浮层、aria-live = badgeCopyFailed', async () => {
    __setWriteClipboardResult(false)
    const store = createWorktreeStore()
    store.declare('sess-1', 'feature/auth')
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
    const btn = screen.getByTestId('badge-copy-name')
    act(() => {
      fireEvent.click(btn)
    })
    await act(async () => {
      await Promise.resolve()
    })
    expect(btn.querySelector('[data-testid="icon-copy-outline-16"]'), 'icon 不变').not.toBeNull()
    expect(btn.querySelector('[data-testid="icon-check-outline-16"]')).toBeNull()
    expect(document.body.querySelectorAll('[role="dialog"], [role="menu"]')).toHaveLength(0)
    expect(screen.getByTestId('badge-copy-live').textContent).toBe('复制失败')
  })

  it('E5b: 失败（reject）→ 与 ok=false 同路', async () => {
    __setWriteClipboardImpl(() => Promise.reject(new Error('denied')))
    const store = createWorktreeStore()
    store.declare('sess-1', 'feature/auth')
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
    const btn = screen.getByTestId('badge-copy-name')
    act(() => {
      fireEvent.click(btn)
    })
    await act(async () => {
      await Promise.resolve()
    })
    expect(btn.querySelector('[data-testid="icon-check-outline-16"]')).toBeNull()
    expect(btn.querySelector('[data-testid="icon-copy-outline-16"]'), 'reject 后 icon 不变').not.toBeNull()
    expect(screen.getByTestId('badge-copy-live').textContent).toBe('复制失败')
    __setWriteClipboardImpl(undefined)
  })

  it('在飞重复点击 → writeClipboard 只调用一次', async () => {
    let calls = 0
    __setWriteClipboardImpl(() => {
      calls++
      return new Promise<boolean>(() => {})
    })
    const store = createWorktreeStore()
    store.declare('sess-1', 'feature/auth')
    render(<WorktreeBadge store={store} sessionIdOf={() => 'sess-1'} currentCwd={() => undefined} t={makeT} />)
    const btn = screen.getByTestId('badge-copy-name')
    act(() => {
      fireEvent.click(btn)
    })
    act(() => {
      fireEvent.click(btn)
    })
    expect(calls, '在飞去重：仅一次调用').toBe(1)
    __setWriteClipboardImpl(undefined)
  })

  it('aria-live 容器三分支都存在 role=status，idle 文案为空', async () => {
    for (const { label, setup } of branchSetups) {
      cleanup()
      await setup()
      const live = document.querySelector('[data-testid="badge-copy-live"]')
      expect(live, `${label}: live 容器存在`).not.toBeNull()
      expect(live?.getAttribute('role'), label).toBe('status')
      expect(live?.getAttribute('aria-live'), label).toBe('polite')
      expect(live?.textContent, `${label}: idle 文案为空`).toBe('')
    }
  })

  it('CSS 契约（badgeCopy flex:none；badge 文本 span 可收缩）', () => {
    const cssSource = readFileSync(
      resolve(
        dirname(fileURLToPath(import.meta.url)),
        '../../../../src/client/components/panels/worktree-panel.module.css',
      ),
      'utf8',
    )
    expect(cssSource).toMatch(/\.badgeCopy\s*\{[^}]*flex:\s*none[^}]*\}/)
    expect(cssSource).toMatch(/\.badge > span\s*\{[^}]*flex:\s*1 1 auto[^}]*min-width:\s*0[^}]*\}/)
  })
})
