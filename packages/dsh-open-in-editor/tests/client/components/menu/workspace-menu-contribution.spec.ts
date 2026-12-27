// @vitest-environment jsdom
/**
 * 工作区菜单贡献：注册、resolve 全部条目与内联图标、编辑器打开/复制目录动作与取消/失败路径。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuTargetKind,
  ContextMenusLike,
  ContextMenuObservableSnapshot,
  WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, fmt, zh } from '../../../../src/client/i18n/index.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import {
  registerWorkspaceMenuContribution,
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
  type WorkspaceMenuContributionDeps,
  type WorkspaceMenuTranslate,
} from '../../../../src/client/components/menu/workspace-menu-contribution.ts'
import { OPEN_IN_EDITOR_API, type BuiltinEditorStatus, type EditorId } from '../../../../src/shared/protocol.ts'

const clipboard = vi.hoisted(() => ({ mode: 'ok' as 'ok' | 'false' | 'throw', last: '' }))

vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    writeClipboard: async (text: string): Promise<boolean> => {
      clipboard.last = text
      if (clipboard.mode === 'throw') throw new Error('clipboard denied')
      return clipboard.mode === 'ok'
    },
  }
})

const target: WorkspaceMenuTarget = {
  workspaceId: 'workspace-1',
  path: '/Users/dev/workspace',
  displayTitle: 'workspace',
}

const zhText = zh as Record<string, string>
const enText = en as Record<string, string>

function translate(lang: 'zh' | 'en'): WorkspaceMenuTranslate {
  const dict = lang === 'zh' ? zhText : enText
  return (key, params) => fmt(dict[key] ?? key, params ?? {})
}

function liveLanguage(initial: 'zh' | 'en' = 'zh'): {
  t: WorkspaceMenuTranslate
  set: (next: 'zh' | 'en') => void
  get: () => 'zh' | 'en'
} {
  let lang = initial
  return {
    t: (key, params) => fmt((lang === 'zh' ? zhText : enText)[key] ?? key, params ?? {}),
    set: (next) => {
      lang = next
    },
    get: () => lang,
  }
}

interface InstalledFixture {
  readonly id: string
  readonly default?: boolean
  readonly icon?: string | null
}

function installedOf(entry: string | InstalledFixture): BuiltinEditorStatus {
  const fixture = typeof entry === 'string' ? { id: entry } : entry
  return {
    id: fixture.id as EditorId,
    name: fixture.id,
    resolved: `/usr/local/bin/${fixture.id}`,
    default: fixture.default ?? false,
    icon: fixture.icon ?? null,
  }
}

function appNameOf(id: string, t: WorkspaceMenuTranslate): string {
  return t(`app.${id}`)
}

function editorLabelOf(id: string, t: WorkspaceMenuTranslate): string {
  return fmt(t('open.workspaceIn'), { name: appNameOf(id, t) })
}

interface CapturedNotification {
  readonly text: string
  readonly success: boolean | undefined
}

interface Harness {
  readonly contextMenus: ContextMenusLike
  readonly contributions: ContextMenuContribution<'workspace'>[]
  readonly notifications: CapturedNotification[]
  readonly disposeCount: () => number
}

function makeContextMenus(): Harness {
  const contributions: ContextMenuContribution<'workspace'>[] = []
  const notifications: CapturedNotification[] = []
  let disposeCount = 0
  const contextMenus: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      contributions.push(contribution as ContextMenuContribution<'workspace'>)
      return () => {
        disposeCount += 1
      }
    },
    notify(text: string, success?: boolean): void {
      notifications.push({ text, success })
    },
  }
  return { contextMenus, contributions, notifications, disposeCount: () => disposeCount }
}

function registerContribution(overrides: Partial<WorkspaceMenuContributionDeps> = {}): {
  harness: Harness
  dispose: () => void
  contribution: ContextMenuContribution<'workspace'>
} {
  const harness = makeContextMenus()
  const deps: WorkspaceMenuContributionDeps = {
    contextMenus: harness.contextMenus,
    t: translate('zh'),
    ...overrides,
  }
  const dispose = registerWorkspaceMenuContribution(deps)
  const contribution = harness.contributions[0]
  if (contribution === undefined) throw new Error('工作区菜单贡献未注册')
  return { harness, dispose, contribution }
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

interface FetchRoutes {
  readonly installed?: readonly (string | InstalledFixture)[] | 'fail' | 'hold'
  readonly openEditor?: 'ok' | { readonly status: number; readonly code?: string } | 'hold'
}

interface FetchStub {
  readonly calls: Array<{ readonly url: string; readonly init: RequestInit | undefined }>
  readonly releaseEditors: () => void
  readonly releaseOpenEditor: () => void
}

function stubFetch(routes: FetchRoutes = {}): FetchStub {
  const calls: Array<{ readonly url: string; readonly init: RequestInit | undefined }> = []
  const editorsGate = deferred<void>()
  const openGate = deferred<void>()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      const targetUrl = String(url)
      calls.push({ url: targetUrl, init })
      if (targetUrl.includes(OPEN_IN_EDITOR_API.editors)) {
        if (routes.installed === 'hold') await editorsGate.promise
        if (routes.installed === 'fail')
          return { ok: false, status: 500, json: async () => ({}) } as unknown as Response
        const entries = Array.isArray(routes.installed) ? routes.installed : []
        return {
          ok: true,
          status: 200,
          json: async () => ({ editors: entries.map(installedOf) }),
        } as unknown as Response
      }
      if (targetUrl.includes(OPEN_IN_EDITOR_API.openEditor)) {
        if (routes.openEditor === 'hold') await openGate.promise
        const spec = routes.openEditor === undefined || routes.openEditor === 'hold' ? 'ok' : routes.openEditor
        if (spec === 'ok')
          return {
            ok: true,
            status: 200,
            json: async () => ({ result: {} }),
          } as unknown as Response
        return {
          ok: false,
          status: spec.status,
          json: async () => ({ error: { code: spec.code } }),
        } as unknown as Response
      }
      throw new Error(`unexpected fetch: ${targetUrl}`)
    }),
  )
  return {
    calls,
    releaseEditors: () => editorsGate.resolve(),
    releaseOpenEditor: () => openGate.resolve(),
  }
}

function openEditorCalls(calls: FetchStub['calls']): FetchStub['calls'] {
  return calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))
}

function editorListCalls(calls: FetchStub['calls']): FetchStub['calls'] {
  return calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))
}

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

async function resolveActions(
  contribution: ContextMenuContribution<'workspace'>,
  signal: AbortSignal = new AbortController().signal,
): Promise<readonly ContextMenuAction[]> {
  return contribution.resolve(target, signal)
}

beforeEach(() => {
  resetEditorsApiCache()
  localStorage.clear()
  clipboard.mode = 'ok'
  clipboard.last = ''
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetEditorsApiCache()
  localStorage.clear()
})

describe('工作区菜单贡献 · 注册', () => {
  it('注册 id 固定、目标为 workspace、order 位于宿主 rename/delete 之后', () => {
    const { contribution } = registerContribution()
    expect(contribution.id).toBe(WORKSPACE_MENU_CONTRIBUTION_ID)
    expect(contribution.id).toBe('dsh-open-in-editor.workspace')
    expect(contribution.target).toBe('workspace')
    expect(contribution.order).toBe(WORKSPACE_MENU_CONTRIBUTION_ORDER)
    expect(contribution.order).toBe(400)
    expect(contribution.order).toBeGreaterThan(300)
    expect(contribution.order).toBeGreaterThan(100)
    expect(typeof contribution.resolve).toBe('function')
  })

  it('返回的注销函数幂等，重复调用只触发一次宿主 disposer', () => {
    const { harness, dispose } = registerContribution()
    dispose()
    dispose()
    expect(harness.disposeCount()).toBe(1)
  })
})

describe('工作区菜单贡献 · resolve 动作集合', () => {
  it('按服务端列表原样列出全部已装条目（不分组去重），末尾追加复制目录动作', async () => {
    const installed = ['ghostty', 'iterm', 'qoder', 'terminal', 'zed', 'finder', 'cursor', 'vscode']
    const stub = stubFetch({ installed })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual([...installed.map((id) => `editor:${id}`), 'copy-path'])
    expect(new Set(actions.map((action) => action.id)).size).toBe(actions.length)
    expect(stub.calls.every((call) => call.url === OPEN_IN_EDITOR_API.editors)).toBe(true)

    const t = translate('zh')
    for (const id of installed) {
      const action = actionById(actions, `editor:${id}`)
      expect(action.label).toBe(editorLabelOf(id, t))
      expect(action.icon).toEqual({ key: `dsh-open-in-editor.editor.${id}` })
    }
    const copy = actionById(actions, 'copy-path')
    expect(copy.label).toBe('复制目录')
    expect(copy.icon?.key).toBe('dsh-open-in-editor.copy-path')
    expect(copy.failureLabel).toBe('复制失败')
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
  })

  it('默认变体图标按条目 default 选择，动作图标携带条目内联数据；无图标时不带 src', async () => {
    const ghosttyIcon = 'data:image/png;base64,Z2hvc3R0eQ=='
    const vscodeIcon = 'data:image/svg+xml;base64,PHN2Zy8+'
    stubFetch({
      installed: [
        { id: 'ghostty', default: true, icon: ghosttyIcon },
        { id: 'vscode', default: false, icon: vscodeIcon },
        { id: 'zed', default: false, icon: null },
        { id: 'cursor' },
      ],
    })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual([
      'editor:ghostty',
      'editor:vscode',
      'editor:zed',
      'editor:cursor',
      'copy-path',
    ])
    expect(actionById(actions, 'editor:ghostty').icon).toEqual({
      key: 'dsh-open-in-editor.editor.default.ghostty',
      src: ghosttyIcon,
    })
    expect(actionById(actions, 'editor:vscode').icon).toEqual({
      key: 'dsh-open-in-editor.editor.vscode',
      src: vscodeIcon,
    })
    expect(actionById(actions, 'editor:zed').icon).toEqual({ key: 'dsh-open-in-editor.editor.zed' })
    expect(actionById(actions, 'editor:cursor').icon).toEqual({ key: 'dsh-open-in-editor.editor.cursor' })
    expect('src' in (actionById(actions, 'editor:zed').icon ?? {})).toBe(false)
  })

  it('无 default 条目时全部为普通变体，不回退首项为默认且不读取本地记忆', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    stubFetch({
      installed: [
        { id: 'ghostty', default: false },
        { id: 'vscode', default: false },
      ],
    })
    getItem.mockClear()
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(getItem).not.toHaveBeenCalled()
    expect(actionById(actions, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
    expect(actionById(actions, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
  })

  it('默认态只通过图标 key 变体表达，不改变行文案', async () => {
    stubFetch({ installed: [{ id: 'vscode' }, { id: 'ghostty', default: true }] })
    const { contribution: withDefault } = registerContribution()
    const defaultActions = await resolveActions(withDefault)
    resetEditorsApiCache()
    stubFetch({ installed: [{ id: 'vscode' }, { id: 'ghostty', default: false }] })
    const { contribution: fallbackDefault } = registerContribution()
    const fallbackActions = await resolveActions(fallbackDefault)
    const labelPairs = defaultActions.map((action) => [action.id, action.label])
    expect(fallbackActions.map((action) => [action.id, action.label])).toEqual(labelPairs)
    expect(actionById(defaultActions, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.default.ghostty')
    expect(actionById(defaultActions, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
    expect(actionById(fallbackActions, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
    expect(actionById(fallbackActions, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
  })

  it('探测失败时只产出复制目录动作且不抛错', async () => {
    stubFetch({ installed: 'fail' })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(copyLabelOf(actions)).toBe('复制目录')
  })

  it('已装编辑器为空表时只产出复制目录动作', async () => {
    stubFetch({ installed: [] })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(copyLabelOf(actions)).toBe('复制目录')
  })

  it('abort 后的信号不产出动作：resolve 以 AbortError 拒绝', async () => {
    stubFetch({ installed: ['vscode'] })
    const { contribution } = registerContribution()
    const controller = new AbortController()
    controller.abort()
    const outcome = await resolveActions(contribution, controller.signal).catch((cause: unknown) => cause)
    expect(outcome).toMatchObject({ name: 'AbortError' })
  })

  it('等待探测期间 abort：过期解析被拒绝，不产出动作', async () => {
    const stub = stubFetch({ installed: 'hold' })
    const { contribution } = registerContribution()
    const controller = new AbortController()
    const pending = resolveActions(contribution, controller.signal)
    controller.abort()
    stub.releaseEditors()
    const outcome = await pending.catch((cause: unknown) => cause)
    expect(outcome).toMatchObject({ name: 'AbortError' })
  })

  it('同一工作区重新打开只呈现最新一次解析：旧信号被取消，新解析正常返回动作', async () => {
    const stub = stubFetch({ installed: ['vscode'] })
    const { contribution } = registerContribution()
    const stale = new AbortController()
    const latest = new AbortController()
    const stalePending = resolveActions(contribution, stale.signal)
    const latestPending = resolveActions(contribution, latest.signal)
    stale.abort()
    stub.releaseEditors()
    const staleOutcome = await stalePending.catch((cause: unknown) => cause)
    expect(staleOutcome).toMatchObject({ name: 'AbortError' })
    const actions = await latestPending
    expect(actions.map((action) => action.id)).toEqual(['editor:vscode', 'copy-path'])
  })
})

function copyLabelOf(actions: readonly ContextMenuAction[]): string | undefined {
  return actions.find((action) => action.id === 'copy-path')?.label
}

describe('工作区菜单贡献 · locale 观察源重解析', () => {
  it('observe 返回 locale 可观察源，语言切换后重解析输出新语言文案', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const language = liveLanguage('zh')
    const listeners = new Set<() => void>()
    const localeSource: ContextMenuObservableSnapshot<string> = {
      getSnapshot: () => language.get(),
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    }
    const { contribution } = registerContribution({ t: language.t, localeSource })
    expect(contribution.observe?.(target)).toEqual([localeSource])
    const zhActions = await resolveActions(contribution)
    expect(actionById(zhActions, 'editor:vscode').label).toBe('在 VS Code 中打开')
    expect(actionById(zhActions, 'copy-path').label).toBe('复制目录')
    language.set('en')
    for (const listener of listeners) listener()
    expect(localeSource.getSnapshot()).toBe('en')
    const enActions = await resolveActions(contribution)
    expect(actionById(enActions, 'editor:vscode').label).toBe('Open in VS Code')
    expect(actionById(enActions, 'copy-path').label).toBe('Copy directory')
    expect(actionById(enActions, 'copy-path').failureLabel).toBe('Copy failed')
  })

  it('无 locale 观察源时 observe 返回空数组', () => {
    const { contribution } = registerContribution()
    expect(contribution.observe?.(target)).toEqual([])
  })
})

describe('工作区菜单贡献 · 编辑器动作 run', () => {
  it('打开成功只发出打开请求、不写本地存储且无失败通知', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const stub = stubFetch({ installed: ['vscode', 'ghostty'], openEditor: 'ok' })
    const { harness, contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await actionById(actions, 'editor:ghostty').run?.()
    const calls = openEditorCalls(stub.calls)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toContain(OPEN_IN_EDITOR_API.openEditor)
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ editorId: 'ghostty', cwd: target.path })
    expect(setItem).not.toHaveBeenCalled()
    expect(harness.notifications).toEqual([])
  })

  it('打开成功后下一次 resolve 见新默认项，旧默认项恢复普通图标（缓存默认已同步）', async () => {
    const stub = stubFetch({
      installed: [
        { id: 'vscode', default: true },
        { id: 'ghostty', default: false },
      ],
      openEditor: 'ok',
    })
    const { contribution } = registerContribution()
    const before = await resolveActions(contribution)
    expect(actionById(before, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.default.vscode')
    expect(actionById(before, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
    await actionById(before, 'editor:ghostty').run?.()
    const after = await resolveActions(contribution)
    expect(actionById(after, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.default.ghostty')
    expect(actionById(after, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
    expect(editorListCalls(stub.calls)).toHaveLength(1)
    expect(openEditorCalls(stub.calls)).toHaveLength(1)
  })

  it('打开失败经 notify 呈现映射后的本地化错误文案，正常结束且缓存默认不变', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubFetch({
      installed: [
        { id: 'vscode', default: true },
        { id: 'ghostty', default: false },
      ],
      openEditor: { status: 500, code: 'dir-missing' },
    })
    const { harness, contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await expect(actionById(actions, 'editor:vscode').run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual([{ text: '工作区目录不存在', success: undefined }])
    expect(setItem).not.toHaveBeenCalled()
    const after = await resolveActions(contribution)
    expect(actionById(after, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.default.vscode')
    expect(actionById(after, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
  })

  it('打开失败映射英文错误文案，失败后可再次执行', async () => {
    stubFetch({ installed: ['vscode'], openEditor: { status: 500, code: 'unknown-code' } })
    const { harness, contribution } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)
    const action = actionById(actions, 'editor:vscode')
    await expect(action.run?.()).resolves.toBeUndefined()
    await expect(action.run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual([
      { text: 'Failed to open', success: undefined },
      { text: 'Failed to open', success: undefined },
    ])
  })

  it('同一编辑器打开请求在飞期间忽略重复执行，完成后释放', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'hold' })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    const action = actionById(actions, 'editor:vscode')
    const first = action.run?.()
    const second = action.run?.()
    await expect(second).resolves.toBeUndefined()
    expect(openEditorCalls(stub.calls)).toHaveLength(1)
    stub.releaseOpenEditor()
    await first
    const after = await resolveActions(contribution)
    expect(actionById(after, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.default.vscode')
    await action.run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(2)
  })

  it('宿主在选择动作前中止准备信号时，动作仍应执行（信号只管准备阶段）', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const controller = new AbortController()
    const { harness, contribution } = registerContribution()
    const actions = await resolveActions(contribution, controller.signal)
    controller.abort()
    await actionById(actions, 'editor:vscode').run?.()
    await actionById(actions, 'copy-path').run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(1)
    expect(clipboard.last).toBe(target.path)
    expect(harness.notifications).toEqual([])
  })

  it('注销后旧动作不再执行', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const { dispose, contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    dispose()
    await actionById(actions, 'editor:vscode').run?.()
    await actionById(actions, 'copy-path').run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
    expect(clipboard.last).toBe('')
  })
})

describe('工作区菜单贡献 · 复制目录动作 run', () => {
  it('写入工作区绝对路径到剪贴板并成功结束', async () => {
    stubFetch({ installed: ['vscode'] })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await expect(actionById(actions, 'copy-path').run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe(target.path)
  })

  it('writeClipboard 返回 false 时以拒绝结束，并带 failureLabel', async () => {
    stubFetch({ installed: ['vscode'] })
    clipboard.mode = 'false'
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    const copy = actionById(actions, 'copy-path')
    expect(copy.failureLabel).toBe('复制失败')
    await expect(copy.run?.()).rejects.toThrow('复制失败')
  })

  it('writeClipboard 抛错时以拒绝结束，英文 failureLabel 齐备', async () => {
    stubFetch({ installed: ['vscode'] })
    clipboard.mode = 'throw'
    const { contribution } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)
    const copy = actionById(actions, 'copy-path')
    expect(copy.label).toBe('Copy directory')
    expect(copy.failureLabel).toBe('Copy failed')
    await expect(copy.run?.()).rejects.toThrow('clipboard denied')
  })

  it('探测器失败时复制行仍可写入路径', async () => {
    stubFetch({ installed: 'fail' })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await actionById(actions, 'copy-path').run?.()
    expect(clipboard.last).toBe(target.path)
  })
})
