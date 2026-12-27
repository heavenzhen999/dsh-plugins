// @vitest-environment jsdom
/**
 * manager-modal.spec.tsx —— WorktreeManagerModal 单测（jsdom；定位一律 role / testid / text / data 属性，禁 CSS class）。
 * fetch mock 范式照 client-index；ui-primitives 经 vitest alias 指向 packages/dsh-git-worktree/tests/stubs/ui-primitives.ts（Modal/RiskConfirmation 忠实替身）。
 */
import { readFileSync } from 'node:fs'
// CSS 源码断言的路径按本文件自身位置（import.meta.url）解析，不依赖 vitest 的 cwd。
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within, act } from '@testing-library/react'
import { createElement, type ReactElement } from 'react'
import {
  STATUS_DESC_KEY,
  STATUS_LABEL_KEY,
  WorktreeManagerModal,
  type OpenInAppMenuLike,
  type OpenInAppMenuLikeProps,
  type WorktreeManagerModalProps,
} from '../../../../src/client/components/base/worktree-manager-modal.tsx'
import { adminPrune, adminRemoveWorktree, fetchManage } from '../../../../src/client/behaviors/worktree-api.ts'
import { GIT_WORKTREE_API, type WorktreeAdminStatus, type WorktreeManageItem } from '../../../../src/shared/protocol.ts'
import { zh } from '../../../../src/client/i18n/index.ts'
import { ManagerModalHolder } from '../../../../src/client/components/panels/manager-modal-holder.tsx'
import { createManagerModalState } from '../../../../src/client/components/panels/manager-modal-state.ts'
import css from '../../../../src/client/components/panels/worktree-manager-modal.module.css'

beforeEach(() => {
  cleanup()
})
afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  oiaCalls.length = 0
})

const zhT = (key: string): string => zh[key as keyof typeof zh] ?? key

type Resp = { status: number; body: unknown }
type RouteResult = Resp | { hold: true }
interface Req {
  method: string
  url: string
  body: string | undefined
}

const calls: Req[] = []
let routeHitCount: Record<string, number> = {}
const held: Array<{ method: string; url: string; resolve: (r: Resp) => void }> = []

function routeKey(method: string, url: string): string {
  return `${method} ${url}`
}

/** 路由比对：open-in-app 三路由经 `new URL(route, openInAppHostBase())` 拼成含 origin 的绝对 URL（jsdom 下 `location.origin === 'null'`），
 * 插件自身 REST 路由是相对路径；比对时统一剥成 pathname。 */
function pathnameOf(url: string): string {
  try {
    return new URL(url).pathname
  } catch {
    return url
  }
}

function makeResp(r: Resp): { ok: boolean; status: number; json: () => Promise<unknown> } {
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body }
}

function stubFetch(
  handlers: Array<{ method: string; url: string; handle: (req: Req, hit: number) => RouteResult }>,
): void {
  calls.length = 0
  held.length = 0
  routeHitCount = {}
  const fetchMock = vi.fn(async (input: unknown, init?: { method?: string; body?: string }) => {
    const url = String(input)
    const method = (init?.method ?? 'GET').toUpperCase()
    calls.push({ method, url, body: init?.body })
    const key = routeKey(method, url)
    const hit = routeHitCount[key] ?? 0
    routeHitCount[key] = hit + 1
    const path = pathnameOf(url)
    const handler = handlers.find((h) => h.method === method && pathnameOf(h.url) === path)
    if (handler === undefined) return makeResp({ status: 404, body: null })
    const result = handler.handle({ method, url, body: init?.body }, hit)
    if ('hold' in result) {
      return await new Promise<ReturnType<typeof makeResp>>((resolve) => {
        held.push({ method, url, resolve: (r: Resp) => resolve(makeResp(r)) })
      })
    }
    return makeResp(result)
  })
  vi.stubGlobal('fetch', fetchMock)
}

function release(method: string, url: string, status: number, body: unknown): void {
  const path = pathnameOf(url)
  const index = held.findIndex((h) => h.method === method && pathnameOf(h.url) === path)
  if (index < 0) throw new Error(`no held request for ${routeKey(method, url)}`)
  const entry = held.splice(index, 1)[0]!
  entry.resolve({ status, body })
}

const jsonBody = (init: { body?: string } | undefined): unknown => {
  if (init?.body === undefined) return undefined
  try {
    return JSON.parse(init.body)
  } catch {
    return init.body
  }
}

function item(over: Partial<WorktreeManageItem> & { name: string }): WorktreeManageItem {
  return {
    path: `/repo/.dsh/worktree/${over.name}`,
    branch: null,
    head: null,
    isMain: false,
    managed: true,
    dirty: false,
    state: 'working',
    inGitLs: true,
    dirExists: true,
    inManifest: true,
    manifestDirExists: true,
    locked: false,
    prunable: null,
    status: null,
    baseCommit: null,
    createdAt: null,
    createdBy: null,
    sessionCount: 0,
    ...over,
  }
}

function listEnvelope(rows: WorktreeManageItem[]): {
  kind: 'list'
  state: 'main-root'
  repoRoot: string
  dir: string
  namespaceDirExists: boolean
  manifestFileExists: boolean
  rows: WorktreeManageItem[]
} {
  return {
    kind: 'list',
    state: 'main-root',
    repoRoot: '/repo',
    dir: '/repo',
    namespaceDirExists: true,
    manifestFileExists: true,
    rows,
  }
}

function installListRoutes(rows: WorktreeManageItem[], manageResponse?: unknown): void {
  stubFetch([
    {
      method: 'POST',
      url: GIT_WORKTREE_API.manage,
      handle: () => ({ status: 200, body: { result: manageResponse ?? listEnvelope(rows) } }),
    },
  ])
}

const OIA_STUB_TESTID = 'oia-stub'
const oiaCalls: Array<Record<string, unknown>> = []

function renderOiaStub(props: OpenInAppMenuLikeProps): ReactElement {
  oiaCalls.push({ ...props })
  return (
    <button type="button" data-testid={OIA_STUB_TESTID}>
      {props.path}
    </button>
  )
}

/** 替身收到的全部 props（按 push 顺序）。 */
const stubProps = (): Array<Record<string, unknown>> => oiaCalls

const lastStubOnError = (): ((message: string) => void) => {
  const props = oiaCalls.at(-1)
  if (props === undefined) throw new Error('替身尚未收到任何 props')
  return props.onError as (message: string) => void
}

function renderModalWith(
  extraProps?: Partial<WorktreeManagerModalProps>,
  stub: WorktreeManagerModalProps['OpenInAppMenu'] = renderOiaStub,
): ReturnType<typeof vi.fn> {
  const onClose = vi.fn()
  render(<WorktreeManagerModal cwd="/repo" onClose={onClose} t={zhT} OpenInAppMenu={stub} {...extraProps} />)
  return onClose
}

function renderModal(extraProps?: Partial<WorktreeManagerModalProps>): ReturnType<typeof vi.fn> {
  return renderModalWith(extraProps)
}

function renderModalWithoutStub(extraProps?: Partial<WorktreeManagerModalProps>): ReturnType<typeof vi.fn> {
  return renderModalWith(extraProps, null)
}

describe('数据层 fetchManage / admin 写端点', () => {
  it('fetchManage：POST /manage body {cwd}，成功解 list 载荷（不抛）', async () => {
    installListRoutes([item({ name: 'foo' })])
    const result = await fetchManage('/repo', zhT)
    expect(result.kind).toBe('list')
    if (result.kind !== 'list') return
    expect(result.repoRoot).toBe('/repo')
    expect(result.rows.map((r) => r.name)).toEqual(['foo'])
    const manage = calls.find((c) => c.url === GIT_WORKTREE_API.manage)
    expect(jsonBody(manage)).toEqual({ cwd: '/repo' })
  })

  it('fetchManage：hint 是成功态（kind:hint 不抛，reason 透传）', async () => {
    installListRoutes([], { kind: 'hint', reason: 'not-git', cwd: '/nope' })
    const result = await fetchManage('/nope', zhT)
    expect(result).toEqual({ kind: 'hint', reason: 'not-git', cwd: '/nope' })
  })

  it('fetchManage：守卫错误信封 → throw 本地化文案（error code 分支）', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => ({ status: 400, body: { error: { code: 'missing-fields' } } }),
      },
    ])
    await expect(fetchManage('/repo', zhT)).rejects.toThrow(zh.errorMissingFields)
  })

  it('fetchManage：同 cwd in-flight 去重——pending 中二次调用复用同一 promise，只发一次', async () => {
    stubFetch([{ method: 'POST', url: GIT_WORKTREE_API.manage, handle: () => ({ hold: true }) }])
    const first = fetchManage('/repo', zhT)
    const second = fetchManage('/repo', zhT)
    const probeCallCount = () => calls.filter((c) => c.url === GIT_WORKTREE_API.manage).length
    expect(probeCallCount()).toBe(1) // 第二次未重发
    release('POST', GIT_WORKTREE_API.manage, 200, { result: listEnvelope([item({ name: 'foo' })]) })
    const [a, b] = await Promise.all([first, second])
    expect(a.kind).toBe('list')
    expect(b.kind).toBe('list')
    expect(probeCallCount()).toBe(1)
  })

  it('adminRemoveWorktree：POST /admin/remove body 原样透传；成功 void 不抛', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 200, body: { result: { removed: { kind: 'managed', name: 'foo' } } } }),
      },
    ])
    await expect(
      adminRemoveWorktree({ cwd: '/repo', kind: 'managed', name: 'foo', force: true }, zhT),
    ).resolves.toBeUndefined()
    const call = calls.find((c) => c.url === GIT_WORKTREE_API.adminRemove)!
    expect(jsonBody(call)).toEqual({ cwd: '/repo', kind: 'managed', name: 'foo', force: true })
  })

  it('adminRemoveWorktree：业务拒绝（git-failed + detail.code）→ throw 本地化', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 409, body: { error: { code: 'git-failed', detail: { code: 'IN_USE' } } } }),
      },
    ])
    await expect(
      adminRemoveWorktree({ cwd: '/repo', kind: 'managed', name: 'foo', force: true }, zhT),
    ).rejects.toThrow()
  })

  it('adminPrune：POST /admin/prune body {cwd}；成功返回 pruned 名单', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminPrune,
        handle: () => ({ status: 200, body: { result: { pruned: ['foo', 'bar'] } } }),
      },
    ])
    const pruned = await adminPrune('/repo', zhT)
    expect(pruned).toEqual(['foo', 'bar'])
    const call = calls.find((c) => c.url === GIT_WORKTREE_API.adminPrune)!
    expect(jsonBody(call)).toEqual({ cwd: '/repo' })
  })
})

describe('WorktreeManagerModal', () => {
  it('加载成功 list：repo 名 + 逐行渲染（name/path/tag/操作按钮 per 操作表）', async () => {
    installListRoutes([
      item({ name: 'main-ish', isMain: true, status: 'main', path: '/repo' }),
      item({ name: 'foo', dirty: true }),
      item({ name: 'wt-x', path: '/repo/wt-x', managed: false, inManifest: false, status: null, branch: 'feat/x' }),
    ])
    renderModal()
    expect((await screen.findByTestId('manager-repo')).textContent).toContain('/repo')
    expect(screen.getByText('main-ish')).toBeTruthy()
    expect(screen.getByText('.dsh/worktree/foo')).toBeTruthy()
    expect(screen.getByTestId('row-path-2').textContent).toBe('wt-x')
    expect(screen.queryByTestId('row-status-0')).toBeNull()
    expect(screen.queryByTestId('row-status-1')).toBeNull()
    expect(screen.queryByTestId('row-status-2')).toBeNull()
    expect(screen.getByTestId('row-main-0').textContent).toContain('主工作区')
    expect(screen.getByTestId('row-dsh-1').textContent).toBe(zh.indicatorDirOn)
    expect(screen.getByTestId('row-manifest-1').textContent).toBe(zh.manifestTag)
    expect(screen.queryByTestId('row-manifest-2')).toBeNull()
    expect(screen.getByTestId('row-dirty-1').textContent).toContain('有改动')
    expect(screen.getAllByTestId(/^row-\d+$/)).toHaveLength(3)
  })

  it('loading 态：fetch pending → manager-loading 可见；resolve 后行渲染', async () => {
    stubFetch([{ method: 'POST', url: GIT_WORKTREE_API.manage, handle: () => ({ hold: true }) }])
    renderModal()
    expect(screen.getByTestId('manager-loading').textContent).toContain('加载中…')
    expect(calls.filter((c) => c.url === GIT_WORKTREE_API.manage)).toHaveLength(1)
    release('POST', GIT_WORKTREE_API.manage, 200, { result: listEnvelope([item({ name: 'foo' })]) })
    expect(await screen.findByText('foo')).toBeTruthy()
    expect(screen.queryByTestId('manager-loading')).toBeNull()
  })

  it('空态：kind:list rows=[] → manager-empty', async () => {
    installListRoutes([])
    renderModal()
    expect((await screen.findByTestId('manager-empty')).textContent).toContain('暂无 worktree 记录')
  })

  it('hint：kind:hint reason:not-git → 非 git 提示卡 + 关闭按钮关弹窗', async () => {
    installListRoutes([], { kind: 'hint', reason: 'not-git', cwd: '/nope' })
    const onClose = renderModal()
    const card = await screen.findByTestId('manager-non-git')
    expect(card.textContent).toContain(zh.managerNonGitTitle)
    expect(card.textContent).toContain(zh.managerReasonNotGit.replace('{path}', '/nope'))
    expect(screen.queryByRole('row')).toBeNull()
    fireEvent.click(within(card).getByRole('button', { name: zh.managerClose }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('hint：reason subdir/bare/git-dir 文案各异（path 插值）', async () => {
    installListRoutes([], { kind: 'hint', reason: 'subdir', cwd: '/repo/sub', repoRoot: '/repo' })
    renderModal()
    const card = await screen.findByTestId('manager-non-git')
    expect(card.textContent).toContain(zh.managerReasonSubdir.replace('{path}', '/repo/sub'))
  })

  it('error：守卫错误信封（400 missing-fields）→ manager-error role=alert 本地化', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => ({ status: 400, body: { error: { code: 'missing-fields' } } }),
      },
    ])
    renderModal()
    const alert = await screen.findByTestId('manager-error')
    expect(alert.textContent).toContain(zh.errorMissingFields)
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  it('行操作可用性：dirExists=false + 有记录（原 ghost）→ 无行内 open/reveal、只有清除记录 + 下拉禁用', async () => {
    installListRoutes([
      item({
        name: 'ghosty',
        dirExists: false,
        inGitLs: false,
        inManifest: true,
        manifestDirExists: false,
        status: null,
        prunable: null,
      }),
    ])
    renderModal()
    await screen.findByText('ghosty')
    const row = screen.getByTestId('row-0')
    const buttons = within(row).getAllByRole('button')
    const labels = buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent ?? '')
    expect(labels.some((l) => l.includes('在编辑器') || l.includes('文件管理器'))).toBe(false)
    expect(labels).toContain(zh.rowClearRecord)
    expect(labels).not.toContain(zh.rowRemove)
    const trigger = await waitFor(() =>
      within(screen.getByTestId('row-open-0')).getByRole('button', { name: zh.managerOpenInApp }),
    )
    expect((trigger as HTMLButtonElement).disabled).toBe(true)
    expect(trigger.getAttribute('title')).toBe(zh.managerOpenInAppMissing)
    expect(within(screen.getByTestId('row-open-0')).queryByTestId(OIA_STUB_TESTID)).toBeNull()
    expect(stubProps()).toHaveLength(0)
  })

  it('行操作可用性：isMain（main）→ 无删除动作（行尾只剩打开方式下拉）', async () => {
    installListRoutes([item({ name: 'mainsy', isMain: true, status: 'main', path: '/repo' })])
    renderModal()
    await screen.findByText('mainsy')
    const labels = within(screen.getByTestId('row-0'))
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent ?? '')
    expect(labels.some((l) => l.includes('在编辑器') || l.includes('文件管理器'))).toBe(false)
    expect(labels.some((l) => l.includes('删除') || l.includes('清除'))).toBe(false)
    expect(labels).toContain(zh.managerCopyPath)
  })

  it('行操作可用性：locked-overlay → 无删除 + locked tooltip 提示 unlock', async () => {
    installListRoutes([item({ name: 'locky', locked: true, status: 'locked-overlay' })])
    renderModal()
    await screen.findByText('locky')
    const row = screen.getByTestId('row-0')
    expect(screen.getByTestId('row-status-0').textContent).toContain('锁定')
    expect(
      within(row)
        .getAllByRole('button')
        .some((b) => (b.getAttribute('aria-label') ?? '').includes('删除')),
    ).toBe(false)
    expect(row.querySelector(`[data-tooltip="${zh.statusLockedHint}"]`)).toBeTruthy()
  })

  it('行尾打开方式下拉：thead 3 列表头（无分支列）+ 每行 3 个 cell + name/path 合并单元格', async () => {
    installListRoutes([item({ name: 'foo' }), item({ name: 'bar' })])
    renderModal()
    await screen.findByText('foo')
    // <thead> 三列表头，顺序严格 = 工作区/状态/操作（无分支列）
    expect(screen.getAllByRole('columnheader').map((el) => el.textContent)).toEqual([
      zh.colWorktree,
      zh.colStatus,
      zh.colActions,
    ])
    expect(within(screen.getByTestId('row-0')).getAllByRole('cell')).toHaveLength(3)
    const firstCell = within(screen.getByTestId('row-0')).getAllByRole('cell')[0]!
    expect(firstCell.textContent).toContain('foo')
    expect(firstCell.textContent).toContain('.dsh/worktree/foo')
  })

  it('T6：repoRoot 内 path 显示相对路径；repoRoot 外 path 显示绝对路径', async () => {
    installListRoutes([
      item({ name: 'foo' }),
      item({ name: 'outside', path: '/outside/wt', managed: false, inManifest: false, status: null }),
    ])
    renderModal()
    await screen.findByText('foo')
    expect(screen.getByTestId('row-path-0').textContent).toBe('.dsh/worktree/foo')
    expect(screen.getByTestId('row-path-1').textContent).toBe('/outside/wt')
  })

  it('行内装配：跨插件组件在场 → 替身收到该行 path，props 键集恰为两项（不抑制复制行）', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')
    const slot = await waitFor(() => {
      const el = screen.getByTestId('row-open-0')
      expect(within(el).getAllByRole('button')).toHaveLength(1)
      return el
    })
    const stub = within(slot).getByTestId(OIA_STUB_TESTID)
    expect(stub.textContent).toBe('/repo/.dsh/worktree/foo')
    const received = stubProps().at(-1)!
    expect(Object.keys(received).sort()).toEqual(['onError', 'path'])
    expect(received).not.toHaveProperty('showCopyPath')
    expect(received.path).toBe('/repo/.dsh/worktree/foo')
    expect(typeof received.onError).toBe('function')
    // 顺序：打开方式槽位在 actions 单元格内 remove 之前的**第一个**控件
    const row = screen.getByTestId('row-0')
    const cells = within(row).getAllByRole('cell')
    const actionsCell = cells[cells.length - 1]!
    const buttonsInActions = within(actionsCell).getAllByRole('button')
    expect(buttonsInActions[0]).toBe(stub)
  })

  it('DOM 顺序（修订 A1）：actions 单元格内打开方式触发器在删除按钮之前（删除按钮最右）', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')
    const trigger = await waitFor(() => within(screen.getByTestId('row-open-0')).getByTestId(OIA_STUB_TESTID))
    const removeBtn = screen.getByTestId('row-action-remove-managed')
    const pos = trigger.compareDocumentPosition(removeBtn)
    expect(pos & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy() // trigger follows → no; remove follows trigger
    const row = screen.getByTestId('row-0')
    const cells = within(row).getAllByRole('cell')
    const actionsCell = cells[cells.length - 1]!
    const buttonsInActions = within(actionsCell).getAllByRole('button')
    const triggerIdx = buttonsInActions.indexOf(trigger)
    const removeIdx = buttonsInActions.indexOf(removeBtn)
    expect(triggerIdx).toBeGreaterThanOrEqual(0)
    expect(removeIdx).toBeGreaterThanOrEqual(0)
    expect(triggerIdx).toBeLessThan(removeIdx) // 打开方式在前，删除按钮在后（最右）
  })

  // degrade: git-worktree-open-in-editor-menu
  it('行尾打开方式：对端组件缺席（未注入）→ 该槽位不渲染任何控件（fail-open，不报错）', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModalWithoutStub()
    await screen.findByText('foo')
    await waitFor(() => {
      expect(within(screen.getByTestId('row-open-0')).queryAllByRole('button')).toHaveLength(0)
    })
    expect(within(screen.getByTestId('row-open-0')).queryByTestId(OIA_STUB_TESTID)).toBeNull()
    expect(screen.getByTestId('row-action-remove-managed')).toBeTruthy()
  })

  it('打开失败：跨插件组件 onError(msg) → 行内 role=alert（managerOpenInAppFailed + msg），行保留', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')
    const stub = await waitFor(() => within(screen.getByTestId('row-open-0')).getByTestId(OIA_STUB_TESTID))
    expect(stub).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByTestId('row-action-remove-managed')).toBeTruthy()
    })
    const reason = 'launch-failed (502)'
    act(() => {
      lastStubOnError()(reason)
    })

    const alert = await screen.findByTestId('row-error-0')
    const prefix = zh.managerOpenInAppFailed.replace('{reason}', '')
    expect(alert.textContent).toContain(prefix)
    expect(alert.textContent).toContain('502')
    expect(alert.textContent).toContain('launch-failed')
    expect(screen.getByText('foo')).toBeTruthy() // 行保留、无硬错弹窗
  })

  it('名称过滤：命中串收敛行 + 行数同步；无命中 → manager-filter-empty；清空 → 恢复全量', async () => {
    installListRoutes([item({ name: 'foo' }), item({ name: 'bar' })])
    renderModal()
    await screen.findByText('foo')
    const filter = screen.getByTestId('manager-filter') as HTMLInputElement
    fireEvent.change(filter, { target: { value: 'fo' } })
    expect(screen.queryByText('bar')).toBeNull()
    expect(screen.getByText('foo')).toBeTruthy()
    expect(screen.getAllByTestId(/^row-\d+$/)).toHaveLength(1)

    fireEvent.change(filter, { target: { value: 'zzz' } })
    expect(screen.getByTestId('manager-filter-empty').textContent).toContain(zh.managerFilterEmpty)
    expect(screen.queryByRole('row')).toBeNull()

    fireEvent.change(filter, { target: { value: '' } })
    expect(screen.getByText('bar')).toBeTruthy()
    expect(screen.getAllByTestId(/^row-\d+$/)).toHaveLength(2)
  })

  it('无下标漂移：过滤后行级状态/动作按 (path,createdBy) 定位——复制的是该行自身绝对路径', async () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    installListRoutes([item({ name: 'foo', createdBy: 'A' }), item({ name: 'bar', createdBy: 'B' })])
    renderModal()
    await screen.findByText('foo')
    fireEvent.change(screen.getByTestId('manager-filter'), { target: { value: 'bar' } })
    expect(screen.queryByText('foo')).toBeNull()
    fireEvent.click(screen.getByTestId('row-copy-0'))
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('/repo/.dsh/worktree/bar')
    })
  })

  it('剪贴板：点行内复制按钮 → writeText 收到绝对路径（界面显示相对路径）；clipboard 不可用则静默', async () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')
    expect(screen.getByTestId('row-path-0').textContent).toBe('.dsh/worktree/foo')
    const copy = screen.getByTestId('row-copy-0')
    expect(copy.getAttribute('aria-label')).toBe(zh.managerCopyPath)
    expect(copy.getAttribute('title')).toBe(zh.managerCopyPath)
    fireEvent.click(copy)
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('/repo/.dsh/worktree/foo')
    })

    writeText.mockClear()
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    fireEvent.click(copy)
    expect(writeText).not.toHaveBeenCalled()
  })

  it('RiskConfirmation 流：删除 → 勾选前 confirm disabled → 勾选 enabled → confirm 发 /admin/remove（body kind/name/force）→ 成功刷新 + 确认层关', async () => {
    let manageHits = 0
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => {
          manageHits += 1
          return { status: 200, body: { result: listEnvelope(manageHits === 1 ? [item({ name: 'foo' })] : []) } }
        },
      },
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 200, body: { result: { removed: { kind: 'managed', name: 'foo' } } } }),
      },
    ])
    renderModal()
    await screen.findByText('foo')
    const row = screen.getByTestId('row-0')
    fireEvent.click(within(row).getByRole('button', { name: zh.rowRemove }))

    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain(item({ name: 'foo' }).path) // description 含 path
    const confirm = within(dialog).getByRole('button', { name: zh.deleteConfirm })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)
    const checkbox = within(dialog).getByRole('checkbox')
    fireEvent.click(checkbox)
    expect((confirm as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(confirm)

    await waitFor(() => {
      const removeCall = calls.find((c) => c.url === GIT_WORKTREE_API.adminRemove)
      expect(removeCall).toBeTruthy()
      expect(jsonBody(removeCall)).toEqual({ cwd: '/repo', kind: 'managed', name: 'foo', force: true })
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: zh.deleteTitle })).toBeNull()
      expect(manageHits).toBe(2)
      expect(screen.getByTestId('manager-empty')).toBeTruthy()
    })
  })

  it('RiskConfirmation：删除失败（409 git-failed IN_USE）→ 保留确认层 + 失败文案可见、行保留', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => ({ status: 200, body: { result: listEnvelope([item({ name: 'foo' })]) } }),
      },
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 409, body: { error: { code: 'git-failed', detail: { code: 'IN_USE' } } } }),
      },
    ])
    renderModal()
    await screen.findByText('foo')
    const row = screen.getByTestId('row-0')
    fireEvent.click(within(row).getByRole('button', { name: zh.rowRemove }))
    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    fireEvent.click(within(dialog).getByRole('checkbox'))
    fireEvent.click(within(dialog).getByRole('button', { name: zh.deleteConfirm }))
    await waitFor(() => {
      const dialogAfterFail = screen.getByRole('dialog', { name: zh.deleteTitle })
      expect(dialogAfterFail.textContent).toContain(zh.errorAdminInUse)
    })
    expect(screen.getByText('foo')).toBeTruthy() // 行保留
    fireEvent.click(
      within(screen.getByRole('dialog', { name: zh.deleteTitle })).getByRole('button', { name: zh.cancel }),
    )
    expect(screen.queryByRole('dialog', { name: zh.deleteTitle })).toBeNull()
  })

  it('嵌套 Escape 守卫：确认层开时一次 Escape 只关内层（manager-dialog 仍在）；再 Escape 关整个弹窗', async () => {
    installListRoutes([item({ name: 'foo' })])
    const onClose = renderModal()
    await screen.findByText('foo')
    const row = screen.getByTestId('row-0')
    fireEvent.click(within(row).getByRole('button', { name: zh.rowRemove }))
    expect(screen.getByRole('dialog', { name: zh.deleteTitle })).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: zh.deleteTitle })).toBeNull()
    })
    expect(screen.getByTestId('manager-dialog')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('close：manager-close 按钮 → onClose；mask 点击 → onClose（无确认层时）', async () => {
    installListRoutes([item({ name: 'foo' })])
    const onClose = renderModal()
    await screen.findByText('foo')
    fireEvent.click(screen.getByTestId('manager-close'))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByTestId('modal-mask'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('行级 remove 不再携带记录身份：行含 createdBy 也只发 name → 请求体精确不含 createdBy 键', async () => {
    // host 侧同 canonical path 只出一行，故用单行 fixture；行仍显式带 createdBy，证明「行有记录身份但请求体不带」。
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => ({
          status: 200,
          body: { result: listEnvelope([item({ name: 'dup', createdBy: 'B' })]) },
        }),
      },
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 200, body: { result: { removed: { kind: 'managed', name: 'dup' } } } }),
      },
    ])
    renderModal()
    await waitFor(() => {
      expect(screen.getByTestId('row-0')).toBeTruthy()
    })
    fireEvent.click(within(screen.getByTestId('row-0')).getByRole('button', { name: zh.rowRemove }))
    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    fireEvent.click(within(dialog).getByRole('checkbox'))
    fireEvent.click(within(dialog).getByRole('button', { name: zh.deleteConfirm }))

    await waitFor(() => {
      const call = calls.find((c) => c.url === GIT_WORKTREE_API.adminRemove)
      expect(call).toBeTruthy()
      const body = jsonBody(call) as Record<string, unknown>
      expect(body).toEqual({ cwd: '/repo', kind: 'managed', name: 'dup', force: true })
      expect(Object.keys(body)).not.toContain('createdBy')
    })
  })

  it('行级 remove：external / orphan 行按 path 定位，请求体不写 createdBy', async () => {
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => ({
          status: 200,
          body: {
            result: listEnvelope([
              item({
                name: 'ext-wt',
                path: '/repo/wt-x',
                managed: false,
                inManifest: false,
                status: null,
                createdBy: 'B',
              }),
            ]),
          },
        }),
      },
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminRemove,
        handle: () => ({ status: 200, body: { result: { removed: { kind: 'external', path: '/repo/wt-x' } } } }),
      },
    ])
    renderModal()
    await screen.findByText('ext-wt')
    fireEvent.click(within(screen.getByTestId('row-0')).getByRole('button', { name: zh.rowRemoveExternal }))
    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    fireEvent.click(within(dialog).getByRole('checkbox'))
    fireEvent.click(within(dialog).getByRole('button', { name: zh.deleteConfirm }))
    await waitFor(() => {
      const call = calls.find((c) => c.url === GIT_WORKTREE_API.adminRemove)
      expect(call).toBeTruthy()
      expect(jsonBody(call)).toEqual({ cwd: '/repo', kind: 'external', path: '/repo/wt-x', force: true })
    })
  })

  it('刷新按钮 → 重拉 /manage（nonce+1）', async () => {
    let hits = 0
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => {
          hits += 1
          return {
            status: 200,
            body: { result: listEnvelope(hits === 1 ? [item({ name: 'foo' })] : [item({ name: 'bar' })]) },
          }
        },
      },
    ])
    renderModal()
    await screen.findByText('foo')
    fireEvent.click(screen.getByTestId('manager-refresh'))
    expect(await screen.findByText('bar')).toBeTruthy()
    expect(hits).toBe(2)
  })

  it('stale 行：行级「清理（整仓）」→ POST /admin/prune；成功后 notice + 刷新（footer 清理入口已随 V4 删除）', async () => {
    let manageHits = 0
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => {
          manageHits += 1
          return {
            status: 200,
            body: {
              result: listEnvelope(
                manageHits === 1
                  ? [
                      item({
                        name: 'gone',
                        dirExists: false,
                        inGitLs: true,
                        inManifest: false,
                        status: 'stale',
                        prunable: '/repo/.dsh/worktree/gone',
                      }),
                      item({
                        name: 'ghosty',
                        dirExists: false,
                        inGitLs: false,
                        inManifest: true,
                        manifestDirExists: false,
                        status: null,
                      }),
                    ]
                  : [],
              ),
            },
          }
        },
      },
      {
        method: 'POST',
        url: GIT_WORKTREE_API.adminPrune,
        handle: () => ({ status: 200, body: { result: { pruned: ['gone', 'ghosty'] } } }),
      },
    ])
    renderModal()
    await screen.findByText('gone')
    expect(screen.getByTestId('row-status-0').textContent).toContain('失效')
    expect(screen.queryByTestId('manager-prune')).toBeNull()
    expect(screen.queryByTestId('manager-footer-close')).toBeNull()
    const row = screen.getByTestId('row-0')
    expect(within(row).getByTestId('row-action-prune')).toBeTruthy()
    expect(within(row).queryByTestId('row-action-remove-ghost')).toBeNull()
    fireEvent.click(within(row).getByRole('button', { name: zh.rowPrune }))
    const notice = await screen.findByTestId('manager-notice')
    expect(notice.textContent).toContain('已清理 2 项失效记录')
    await waitFor(() => expect(manageHits).toBe(2))
  })

  it('refreshNonce prop 变化触发重拉（外部强制刷新）', async () => {
    let manageCalls = 0
    stubFetch([
      {
        method: 'POST',
        url: GIT_WORKTREE_API.manage,
        handle: () => {
          manageCalls += 1
          return {
            status: 200,
            body: { result: listEnvelope(manageCalls === 1 ? [item({ name: 'v0' })] : [item({ name: 'v1' })]) },
          }
        },
      },
    ])
    const { rerender } = render(<WorktreeManagerModal cwd="/repo" onClose={() => undefined} t={zhT} refreshNonce={0} />)
    await waitFor(() => expect(screen.getByTestId('row-0').textContent).toContain('v0'))
    rerender(<WorktreeManagerModal cwd="/repo" onClose={() => undefined} t={zhT} refreshNonce={1} />)
    await waitFor(() => expect(screen.getByTestId('row-0').textContent).toContain('v1'))
    expect(manageCalls).toBe(2)
  })
})

describe('v0.8.0：三列 + Session 徽标 + 指示徽标 + 图例', () => {
  it('D2/D6 Session 徽标：sessionCount=3 → 名称格出现「Session: 3」；= 0 → 不出现 Session: 字样', async () => {
    installListRoutes([
      item({ name: 'with-sessions', sessionCount: 3 }),
      item({ name: 'no-sessions', sessionCount: 0 }),
    ])
    renderModal()
    await screen.findByText('with-sessions')
    expect(screen.getByTestId('row-session-0').textContent).toBe('Session: 3')
    expect(screen.queryByTestId('row-session-1')).toBeNull()
    expect(screen.getByTestId('row-1').textContent).not.toContain('Session:')
  })

  it('tag 词汇：常态行无状态 tag；[Dsh]/[Manifest] 出 tag 且 title 非空（L2 纯存在性）', async () => {
    installListRoutes([
      item({
        name: 'no-dir',
        dirExists: false,
        inManifest: true,
        state: 'brought-back',
        manifestDirExists: false,
        status: null,
      }),
      item({ name: 'residual-row', inGitLs: false, inManifest: true, status: 'residual' }),
    ])
    renderModal()
    await screen.findByText('no-dir')
    expect(screen.queryByTestId('row-status-0')).toBeNull()
    expect(screen.queryByTestId('row-dsh-0')).toBeNull()
    const manifestPill = screen.getByTestId('row-manifest-0')
    expect(manifestPill.textContent).toBe(zh.manifestTag)
    expect(zh.manifestTag).toBe('Manifest')
    expect(manifestPill.textContent).not.toContain('已带回')
    expect(manifestPill.textContent).not.toContain('工作中')
    expect(manifestPill.getAttribute('title')).toBe(zh.indicatorRecordHint)
    expect(screen.getByTestId('row-status-1').getAttribute('title')).toBe(
      zh[STATUS_DESC_KEY.residual as keyof typeof zh],
    )
    expect(screen.getByTestId('row-dsh-1').getAttribute('title')).toBe(zh.indicatorDirHint)
    expect(screen.getByTestId('row-manifest-1').textContent).toBe(zh.manifestTag)
  })

  it('状态 tag 逐值真渲染：映射表恰 5 值（异常态 + main）；main 行不产状态 tag', async () => {
    const STATUSES: WorktreeAdminStatus[] = ['main', 'residual', 'stale', 'orphan', 'locked-overlay']
    expect(Object.keys(STATUS_LABEL_KEY).sort()).toEqual([...STATUSES].sort())
    expect(Object.keys(STATUS_DESC_KEY).sort()).toEqual([...STATUSES].sort())

    installListRoutes(
      STATUSES.map((status, i) =>
        item({
          name: `s-${i}`,
          status,
          sessionCount: i,
          ...(status === 'main' ? { isMain: true } : {}),
          ...(status === 'stale' ? { dirExists: false, inManifest: false } : {}),
        }),
      ),
    )
    renderModal()
    await screen.findByText('s-0')
    expect(screen.queryByTestId('row-status-0')).toBeNull()
    expect(screen.getByTestId('row-main-0')).toBeTruthy()
    STATUSES.slice(1).forEach((status, offset) => {
      const i = offset + 1
      const pill = screen.getByTestId(`row-status-${i}`)
      const labelKey = STATUS_LABEL_KEY[status] as keyof typeof zh
      const descKey = STATUS_DESC_KEY[status] as keyof typeof zh
      expect(pill.textContent).toBe(zh[labelKey])
      expect(pill.textContent).not.toBe('')
      expect(pill.getAttribute('title')).toBe(zh[descKey])
      expect(pill.getAttribute('title')).not.toBe('')
      expect(pill.getAttribute('title')).not.toBe(labelKey)
    })
  })

  it('图例：</table> 之后渲染 role=note；删「图例：」标题行、恰 9 条且文案与 tag 词汇同源', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')
    const legend = screen.getByTestId('manager-legend')
    expect(legend.getAttribute('role')).toBe('note')
    expect(legend.textContent).not.toContain('图例：')
    const items = within(legend).getAllByTestId('manager-legend-item')
    expect(items).toHaveLength(9)
    // L4 按列填充：左列恒为 5 条状态 = 主工作区/残留/失效/孤儿/锁定；右列 4 条按序
    const texts = items.map((el) => el.textContent ?? '')
    const LEFT5 = ['[主工作区]', '[残留]', '[失效]', '[孤儿]', '[锁定]']
    LEFT5.forEach((tagText, i) => {
      expect(texts[i]).toContain(tagText)
    })
    const RIGHT4 = [`[Session: n]`, `[${zh.indicatorDirOn}]`, `[${zh.manifestTag}]`, `[${zh.statusDirty}]`]
    RIGHT4.forEach((tagText, i) => {
      expect(texts[5 + i]).toContain(tagText)
    })
    expect(zh.indicatorDirOn).toBe('Dsh')
    expect(texts[6]).toBe(`[Dsh]：${zh.indicatorDirHint}`)
    expect(texts[7]).toBe(`[Manifest]：${zh.legendManifestHint}`)
    const text = texts.join('\n')
    expect(text).toContain(`[${zh.indicatorDirOn}]`)
    expect(text).toContain(`[${zh.manifestTag}]`)
    expect(text).toContain(`[${zh.statusDirty}]`)
    expect(text).toContain('[Session: n]')
    expect(text).toContain(zh.indicatorDirHint)
    expect(text).toContain(zh.legendSessionHint)
    expect(text).toContain(zh.legendManifestHint)
    const table = screen.getByRole('table')
    expect(table.compareDocumentPosition(legend) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('分支列删除后：分支/head 文案不再出现在表格中（三列 = 工作区/状态/操作）', async () => {
    installListRoutes([item({ name: 'foo', branch: 'feat/branch-column-gone', head: 'abcdef1234' })])
    renderModal()
    await screen.findByText('foo')
    expect(screen.queryByText('feat/branch-column-gone')).toBeNull()
    expect(screen.getByRole('table').textContent).not.toContain('@abcdef1')
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
  })
})

describe('V1：删除类动作 = 红色 icon-only（可访问性断言，禁 class 定位）', () => {
  it('五种删除类动作均无可访问文本子节点，aria-label === title === 对应行文案', async () => {
    installListRoutes([
      item({ name: 'w-managed' }),
      item({ name: 'w-external', path: '/outside/ext', managed: false, inManifest: false, status: null }),
      item({ name: 'w-orphan', inGitLs: false, inManifest: false, status: 'orphan' }),
      item({
        name: 'w-ghost',
        dirExists: false,
        inGitLs: false,
        inManifest: true,
        manifestDirExists: false,
        status: null,
      }),
      item({ name: 'w-residual', inGitLs: false, inManifest: true, manifestDirExists: false, status: 'residual' }),
    ])
    renderModal()
    await screen.findByText('w-managed')

    const assertIconOnly = (index: number, key: string, label: string): void => {
      const row = screen.getByTestId(`row-${index}`)
      const button = within(row).getByTestId(`row-action-${key}`)
      expect(button.textContent).toBe('') // 无可访问文本子节点
      expect(button.getAttribute('aria-label')).toBe(label)
      expect(button.getAttribute('title')).toBe(label)
      expect(within(row).getByRole('button', { name: label })).toBe(button)
    }
    assertIconOnly(0, 'remove-managed', zh.rowRemove)
    assertIconOnly(1, 'remove-external', zh.rowRemoveExternal)
    assertIconOnly(2, 'remove-orphan', zh.rowRemoveOrphan)
    assertIconOnly(3, 'remove-ghost', zh.rowClearRecord)
    assertIconOnly(4, 'remove-ghost', zh.rowClearResidual)
  })
})

describe('V3：header 两行 + 复制仓库根路径', () => {
  it('第 1 行 标题/过滤/刷新/关闭；第 2 行 manager-repo + manager-copy-path → clipboard.writeText(repoRoot)', async () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    installListRoutes([item({ name: 'foo' })])
    renderModal()
    await screen.findByText('foo')

    const row1 = screen.getByTestId('manager-title').parentElement as HTMLElement
    const repo = screen.getByTestId('manager-repo')
    const row2 = repo.parentElement as HTMLElement
    expect(row2).not.toBe(row1)
    expect(row1.contains(screen.getByTestId('manager-filter'))).toBe(true)
    expect(row1.contains(screen.getByTestId('manager-refresh'))).toBe(true)
    expect(row1.contains(screen.getByTestId('manager-close'))).toBe(true)
    expect(repo.textContent).toBe('/repo')
    const copy = screen.getByTestId('manager-copy-path')
    expect(row2.contains(copy)).toBe(true)
    expect(row1.contains(repo)).toBe(false)
    expect(copy.getAttribute('aria-label')).toBe(zh.managerCopyPath)
    expect(copy.getAttribute('title')).toBe(zh.managerCopyPath)
    fireEvent.click(copy)
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('/repo')
    })
  })

  it('repoRoot 缺失（hint 态）→ 第 2 行与复制按钮都不渲染', async () => {
    installListRoutes([], { kind: 'hint', reason: 'not-git', cwd: '/nope' })
    renderModal()
    await screen.findByTestId('manager-non-git')
    expect(screen.queryByTestId('manager-repo')).toBeNull()
    expect(screen.queryByTestId('manager-copy-path')).toBeNull()
  })
})

describe('V4：footer 整块移除', () => {
  it('DOM 无 manager-count / manager-prune / manager-footer-close；managerClose 只由头部 × 触发', async () => {
    installListRoutes([
      item({
        name: 'gone',
        dirExists: false,
        inGitLs: true,
        inManifest: false,
        status: 'stale',
        prunable: '/repo/.dsh/worktree/gone',
      }),
      item({ name: 'ghosty', dirExists: false, inGitLs: false, manifestDirExists: false, status: null }),
    ])
    const onClose = renderModal()
    await screen.findByText('gone')
    expect(screen.queryByTestId('manager-count')).toBeNull()
    expect(screen.queryByTestId('manager-prune')).toBeNull()
    expect(screen.queryByTestId('manager-footer-close')).toBeNull()
    expect(screen.getAllByRole('button', { name: zh.managerClose })).toHaveLength(1)
    fireEvent.click(screen.getByTestId('manager-close'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('V5：确认层归档说明行', () => {
  it('sessionCount > 0 → description 含归档文案与 N；= 0 → 不含；deleteAck* 语义不变', async () => {
    installListRoutes([item({ name: 'foo', sessionCount: 2 })])
    renderModal()
    await screen.findByText('foo')
    fireEvent.click(within(screen.getByTestId('row-0')).getByRole('button', { name: zh.rowRemove }))
    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    expect(dialog.textContent).toContain(zh.deleteArchiveSessions.replace('{n}', '2'))
    expect(dialog.textContent).toContain(zh.deleteAckManaged) // ack 语义不变
    fireEvent.click(within(dialog).getByRole('button', { name: zh.cancel }))
    cleanup()

    installListRoutes([item({ name: 'bar', sessionCount: 0 })])
    renderModal()
    await screen.findByText('bar')
    fireEvent.click(within(screen.getByTestId('row-0')).getByRole('button', { name: zh.rowRemove }))
    const dialogZero = screen.getByRole('dialog', { name: zh.deleteTitle })
    expect(dialogZero.textContent).not.toContain('会话将被归档')
  })

  it('旧 host 无 sessionCount 字段 → ?? 0 宽容，不追加归档行', async () => {
    const legacy: Partial<WorktreeManageItem> = item({ name: 'legacy' })
    delete legacy.sessionCount
    installListRoutes([legacy as WorktreeManageItem])
    renderModal()
    await screen.findByText('legacy')
    fireEvent.click(within(screen.getByTestId('row-0')).getByRole('button', { name: zh.rowRemove }))
    const dialog = screen.getByRole('dialog', { name: zh.deleteTitle })
    expect(dialog.textContent).not.toContain('会话将被归档')
  })
})

describe('V2：worktree-manager-modal.module.css 样式契约（源码正则，不按 class 定位 DOM）', () => {
  const cssSource = readFileSync(
    resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../../src/client/components/panels/worktree-manager-modal.module.css',
    ),
    'utf8',
  )

  it('表格区固定 480px 高度（约 10 行，行少不再变矮）+ 显式 box-sizing: border-box', () => {
    expect(cssSource).toMatch(/\.managerTableView\s*\{[^}]*[\s;{]height:\s*480px/s)
    expect(cssSource).not.toMatch(/\.managerTableView\s*\{[^}]*max-height:\s*480px/s)
    expect(cssSource).toMatch(/\.managerTableView\s*\{[^}]*box-sizing:\s*border-box/s)
  })

  it('L1/L4/L5 样式契约：.indicators 无 margin-left、图例按列填充 5 行、tag 统一 chip 款 + 橙覆写', () => {
    expect(cssSource).not.toMatch(/\.indicators\s*\{[^}]*margin-left/s)
    expect(cssSource).toMatch(/\.indicators\s*\{[^}]*gap:\s*4px/s)
    expect(cssSource).toMatch(/\.legend\s*\{[^}]*display:\s*grid/s)
    expect(cssSource).toMatch(/\.legend\s*\{[^}]*grid-auto-flow:\s*column/s)
    expect(cssSource).toMatch(/\.legend\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s)
    expect(cssSource).toMatch(/\.legend\s*\{[^}]*grid-template-rows:\s*repeat\(5,\s*auto\)/s)
    expect(cssSource).not.toMatch(/\.legendTitleCell\s*\{/)
    expect(cssSource).toMatch(
      /\.tag\s*\{[^}]*box-shadow:\s*inset 0 0 0 1px var\(--dsw-alias-button-ghost-active-border/s,
    )
    expect(cssSource).toMatch(/\.tag\s*\{[^}]*background:\s*var\(--dsw-alias-button-ghost-active-fill/s)
    expect(cssSource).toMatch(/\.tag\s*\{[^}]*color:\s*var\(--dsw-alias-label-primary/s)
    expect(cssSource).toMatch(/\.tagDirty\s*\{[^}]*color:\s*var\(--dsw-alias-state-warn-primary,\s*#d97706\)/s)
    expect(cssSource).toMatch(
      /\.tagDirty\s*\{[^}]*box-shadow:\s*inset 0 0 0 1px var\(--dsw-alias-state-warn-primary,\s*#d97706\)/s,
    )
    expect(cssSource).not.toMatch(/\.indicatorOff\s*\{/)
  })

  it('内部滚动容器 + 表头 sticky 且不透明底色', () => {
    expect(cssSource).toMatch(/\.managerTableScroll\s*\{[^}]*overflow-y:\s*auto/s)
    expect(cssSource).toMatch(/\.table th\s*\{[^}]*position:\s*sticky/s)
    expect(cssSource).toMatch(/\.table th\s*\{[^}]*background:\s*var\(--dsw-alias-bg-layer-2/s)
  })

  it('notice / opError 置于滚动区之外且 flex: none', () => {
    expect(cssSource).toMatch(/\.notice\s*\{[^}]*flex:\s*none/s)
    expect(cssSource).toMatch(/\.opError\s*\{[^}]*flex:\s*none/s)
  })

  it('.managerBody 允许外部滚动（overflow-y: auto），短视口时不裁切', () => {
    expect(cssSource).toMatch(/\.managerBody\s*\{[^}]*overflow-y:\s*auto/s)
  })

  it('header 两行对齐：第 1 行 过滤/刷新/关闭 靠右（filter margin-left:auto）；第 2 行 复制按钮紧贴路径（repo 不撑满行）', () => {
    expect(cssSource).toMatch(/\.managerFilter\s*\{[^}]*margin-left:\s*auto/s)
    expect(cssSource).toMatch(/\.managerRepo\s*\{[^}]*flex:\s*0 1 auto/s)
    expect(cssSource).not.toMatch(/\.managerRepo\s*\{[^}]*flex:\s*1 1 auto/s)
  })

  it('删除类 icon-only 危险色 = error token；footer 死样式规则块已删', () => {
    expect(cssSource).toMatch(/\.dangerIconBtn\s*\{[^}]*color:\s*var\(--dsw-alias-state-error-primary/s)
    expect(cssSource).not.toMatch(/\.managerFooter\s*\{/)
    expect(cssSource).not.toMatch(/\.countText\s*\{/)
  })
})

describe('V2 补充：dangerIconBtn class 绑定（className 实际绑定，非仅 CSS 声明）', () => {
  it('managed 行删除按钮 className 含 dangerIconBtn；stale 行 prune 按钮不含', async () => {
    installListRoutes([
      item({ name: 'w-managed' }),
      item({
        name: 'gone',
        dirExists: false,
        inGitLs: true,
        inManifest: false,
        status: 'stale',
        prunable: '/repo/.dsh/worktree/gone',
      }),
    ])
    renderModal()
    await screen.findByText('w-managed')

    const removeBtn = screen.getByTestId('row-action-remove-managed')
    expect(removeBtn.className).toContain(css.dangerIconBtn)

    const pruneBtn = screen.getByTestId('row-action-prune')
    expect(pruneBtn.className).not.toContain(css.dangerIconBtn)
  })
})

describe('模块：管理弹窗行消费跨插件自建打开菜单', () => {
  const ROW0_PATH = '/repo/.dsh/worktree/foo'

  it('C1：替身收到 path = 该行 checkout 绝对路径、不传 showCopyPath（复制行按缺省渲染）、键集恰两项', async () => {
    installListRoutes([item({ name: 'foo' }), item({ name: 'bar' })])
    renderModal()
    await screen.findByText('foo')
    await waitFor(() => {
      expect(within(screen.getByTestId('row-open-0')).queryByTestId(OIA_STUB_TESTID)).not.toBeNull()
    })

    // 该行收到的**每一次** props 都必须满足冻结契约（替身可能被多次 render 调用）
    const row0 = stubProps().filter((props) => props.path === ROW0_PATH)
    expect(row0.length).toBeGreaterThan(0)
    for (const props of row0) {
      expect(Object.keys(props).sort()).toEqual(['onError', 'path'])
      // 需求 6.1：不得抑制复制行——`showCopyPath` 键根本不得出现（false 会让菜单省略复制行）
      expect(props).not.toHaveProperty('showCopyPath')
      expect(typeof props.onError).toBe('function')
    }
    expect([...new Set(stubProps().map((props) => props.path))].sort()).toEqual(
      [ROW0_PATH, '/repo/.dsh/worktree/bar'].sort(),
    )
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0)
  })

  it('C2：替身主动 onError(reason) → 仅该行出现 row-error-0；其余行与行本体不受影响', async () => {
    installListRoutes([item({ name: 'foo' }), item({ name: 'bar' })])
    renderModal()
    await screen.findByTestId('row-1')
    const stub = await waitFor(() => within(screen.getByTestId('row-open-0')).getByTestId(OIA_STUB_TESTID))
    expect(stub).toBeTruthy()

    expect(screen.queryByTestId('row-error-0')).toBeNull()
    expect(screen.queryByTestId('row-error-1')).toBeNull()
    const reason = zh['error.entry-not-found']
    const onErrorRow0 = stubProps()
      .filter((props) => props.path === ROW0_PATH)
      .at(-1)!.onError as (m: string) => void
    act(() => {
      onErrorRow0(reason)
    })

    const alert = await screen.findByTestId('row-error-0')
    expect(alert.textContent).toBe(zh.managerOpenInAppFailed.replace('{reason}', reason))
    expect(screen.queryByTestId('row-error-1')).toBeNull() // 不阻断其他行
    expect(screen.getByText('foo')).toBeTruthy()
    expect(screen.getByText('bar')).toBeTruthy()
  })

  it('C3：对端组件缺席（未注入）→ row-open-0 内不渲染任何元素', async () => {
    installListRoutes([item({ name: 'foo' })])
    renderModalWithoutStub()
    await screen.findByText('foo')
    const slot = await waitFor(() => screen.getByTestId('row-open-0'))
    expect(slot.querySelectorAll('button')).toHaveLength(0)
    expect(slot.textContent).toBe('')
    expect(screen.getByTestId('row-action-remove-managed')).toBeTruthy()
  })
})

describe('ManagerModalHolder：shell.overlay 条目按打开态条件渲染', () => {
  const noOpenInAppMenu = (): undefined => undefined

  it('关闭态：无 role="dialog"、无覆盖节点，底层按钮点击仍命中监听且无 Toast', () => {
    const underlying = document.createElement('button')
    underlying.setAttribute('data-testid', 'underlying')
    document.body.appendChild(underlying)
    const onClick = vi.fn()
    underlying.addEventListener('click', onClick)

    const state = createManagerModalState()
    const { container } = render(<ManagerModalHolder state={state} resolveOpenInAppMenu={noOpenInAppMenu} t={zhT} />)

    expect(container.innerHTML).toBe('')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(underlying)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[data-testid="ui-toast"]')).toBeNull()
    underlying.remove()
  })

  it('打开态：出现宿主动弹并可经 onClose 关闭，再次打开不残留', async () => {
    installListRoutes([item({ name: 'foo' })])
    const state = createManagerModalState()
    render(<ManagerModalHolder state={state} resolveOpenInAppMenu={noOpenInAppMenu} t={zhT} />)

    act(() => state.open('/repo'))
    expect(await screen.findByText('foo')).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.click(screen.getByTestId('manager-close'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0)

    act(() => state.open('/repo'))
    expect(await screen.findByText('foo')).toBeTruthy()
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(document.querySelector('[data-testid="ui-toast"]')).toBeNull()
  })

  it('OpenInAppMenu 每次渲染惰性解析：服务面换代后新组件生效、缺席不报错', async () => {
    installListRoutes([item({ name: 'foo' })])
    const StubA = (props: OpenInAppMenuLikeProps): ReactElement =>
      createElement('span', { 'data-testid': 'oia-a', 'data-path': props.path })
    const StubB = (props: OpenInAppMenuLikeProps): ReactElement =>
      createElement('span', { 'data-testid': 'oia-b', 'data-path': props.path })
    let current: OpenInAppMenuLike | undefined = StubA
    const resolve = vi.fn(() => current)
    const state = createManagerModalState()
    render(<ManagerModalHolder state={state} resolveOpenInAppMenu={resolve} t={zhT} />)

    act(() => state.open('/repo'))
    expect(await screen.findByTestId('oia-a')).toBeTruthy()
    const callsAfterFirst = resolve.mock.calls.length

    current = StubB
    act(() => state.close())
    act(() => state.open('/repo'))
    expect(await screen.findByTestId('oia-b')).toBeTruthy()
    expect(screen.queryByTestId('oia-a')).toBeNull()
    expect(resolve.mock.calls.length).toBeGreaterThan(callsAfterFirst)

    current = undefined
    act(() => state.close())
    act(() => state.open('/repo'))
    expect(await screen.findByText('foo')).toBeTruthy()
    expect(screen.queryByTestId('oia-b')).toBeNull()
  })

  it('卸载即回收：unmount 后弹窗与 portal 无残留', async () => {
    installListRoutes([item({ name: 'foo' })])
    const state = createManagerModalState()
    const { unmount } = render(<ManagerModalHolder state={state} resolveOpenInAppMenu={noOpenInAppMenu} t={zhT} />)
    act(() => state.open('/repo'))
    expect(await screen.findByText('foo')).toBeTruthy()

    unmount()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.body.querySelectorAll('[role="dialog"]')).toHaveLength(0)
  })
})
