// @vitest-environment jsdom
/**
 * 会话菜单贡献：双目标注册、路径解析、双开关过滤、顶层复制行、分隔线、打开/复制动作、
 * 设置观察、取消与幂等注销。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenuTargetKind,
  ContextMenusLike,
  SessionHeaderMenuTarget,
  SessionMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, fmt, zh } from '../../../../src/client/i18n/index.ts'
import { setWorkspacePathDeps } from '../../../../src/client/behaviors/session-path.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import {
  registerSessionMenuContribution,
  SESSION_MENU_CONTRIBUTION_ID,
  SESSION_MENU_CONTRIBUTION_ORDER,
  type SessionListSourceLike,
  type SessionMenuContributionDeps,
  type SessionMenuSettings,
  type SessionMenuTranslate,
} from '../../../../src/client/components/menu/session-menu-contribution.ts'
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

const sessionTarget: SessionMenuTarget = { sessionId: 'session-1', displayTitle: 'Session 1' }
const headerTarget: SessionHeaderMenuTarget = { sessionId: 'session-1' }

const zhText = zh as Record<string, string>
const enText = en as Record<string, string>

function translate(lang: 'zh' | 'en'): SessionMenuTranslate {
  const dict = lang === 'zh' ? zhText : enText
  return (key, params) => fmt(dict[key] ?? key, params ?? {})
}

function liveLanguage(initial: 'zh' | 'en' = 'zh'): {
  t: SessionMenuTranslate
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

interface SessionsFixture {
  readonly source: SessionListSourceLike
  readonly setCwd: (sessionId: string, cwd: string | undefined) => void
}

function makeSessions(
  initial: Readonly<Record<string, string | undefined>> = { 'session-1': '/Users/dev/project' },
): SessionsFixture {
  const toById = (
    entries: Readonly<Record<string, string | undefined>>,
  ): Record<string, { readonly cwd?: string } | undefined> => {
    const byId: Record<string, { readonly cwd?: string } | undefined> = {}
    for (const [id, cwd] of Object.entries(entries)) {
      byId[id] = cwd === undefined ? undefined : { cwd }
    }
    return byId
  }
  let entries: Record<string, string | undefined> = { ...initial }
  let snapshot = { byId: toById(entries) }
  const listeners = new Set<() => void>()
  const source: SessionListSourceLike = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return {
    source,
    setCwd: (sessionId, cwd) => {
      entries = { ...entries, [sessionId]: cwd }
      snapshot = { byId: toById(entries) }
      for (const listener of listeners) listener()
    },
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

interface CapturedNotification {
  readonly text: string
  readonly success: boolean | undefined
}

type SessionContribution = ContextMenuContribution<'session'> | ContextMenuContribution<'sessionHeader'>

interface Harness {
  readonly contextMenus: ContextMenusLike
  readonly contributions: SessionContribution[]
  readonly notifications: CapturedNotification[]
  readonly disposeCount: () => number
}

function makeContextMenus(): Harness {
  const contributions: SessionContribution[] = []
  const notifications: CapturedNotification[] = []
  let disposeCount = 0
  const contextMenus: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      contributions.push(contribution as unknown as SessionContribution)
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

interface RegisterOptions {
  readonly cwd?: Readonly<Record<string, string | undefined>>
  readonly worktreePath?: (sessionId: string) => Promise<unknown> | unknown
}

const pathDisposers: Array<() => void> = []

function registerContribution(
  overrides: Partial<SessionMenuContributionDeps> = {},
  options: RegisterOptions = {},
): { harness: Harness; dispose: () => void; sessions: SessionsFixture } {
  const harness = makeContextMenus()
  const sessions = makeSessions(options.cwd ?? { 'session-1': '/Users/dev/project' })
  pathDisposers.push(
    setWorkspacePathDeps({
      ...(options.worktreePath === undefined ? {} : { lookupWorktreePath: options.worktreePath }),
      sessionCwd: (id) => sessions.source.getSnapshot().byId?.[id]?.cwd,
    }),
  )
  const dispose = registerSessionMenuContribution({
    contextMenus: harness.contextMenus,
    t: translate('zh'),
    sessionsSource: sessions.source,
    ...overrides,
  })
  return { harness, dispose, sessions }
}

function contributionOf(harness: Harness, kind: 'session' | 'sessionHeader'): SessionContribution {
  const contribution = harness.contributions.find((candidate) => candidate.target === kind)
  if (contribution === undefined) throw new Error(`缺少 ${kind} 贡献`)
  return contribution
}

async function resolveActions(
  harness: Harness,
  kind: 'session' | 'sessionHeader',
  signal: AbortSignal = new AbortController().signal,
): Promise<readonly ContextMenuAction[]> {
  const contribution = contributionOf(harness, kind)
  if (contribution.target === 'session') return contribution.resolve(sessionTarget, signal)
  return contribution.resolve(headerTarget, signal)
}

function observeOf(
  harness: Harness,
  kind: 'session' | 'sessionHeader',
): readonly ContextMenuObservableSnapshot<unknown>[] {
  const contribution = contributionOf(harness, kind)
  if (contribution.target === 'session') return contribution.observe?.(sessionTarget) ?? []
  return contribution.observe?.(headerTarget) ?? []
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

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

function childrenOf(actions: readonly ContextMenuAction[]): readonly ContextMenuAction[] {
  return actionById(actions, 'openWith').children ?? []
}

async function waitUntil(predicate: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return
    await Promise.resolve()
  }
  throw new Error('等待条件超时')
}

interface SettingsFixture {
  readonly readSettings: () => SessionMenuSettings
  readonly source: ContextMenuObservableSnapshot<unknown>
  readonly set: (next: Partial<SessionMenuSettings>) => void
}

function makeSettings(initial: Partial<SessionMenuSettings> = {}): SettingsFixture {
  let current: SessionMenuSettings = { openEntry: true, copyEntry: true, preferences: [], ...initial }
  const listeners = new Set<() => void>()
  const source: ContextMenuObservableSnapshot<unknown> = {
    getSnapshot: () => current,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return {
    readSettings: () => current,
    source,
    set: (next) => {
      current = { ...current, ...next }
      for (const listener of listeners) listener()
    },
  }
}

beforeEach(() => {
  resetEditorsApiCache()
  localStorage.clear()
  clipboard.mode = 'ok'
  clipboard.last = ''
})

afterEach(() => {
  for (const dispose of pathDisposers.splice(0)) dispose()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetEditorsApiCache()
  localStorage.clear()
})

describe('会话菜单贡献 · 注册与注销', () => {
  it('为会话行与会话头注册同一 id、order 500 的贡献', () => {
    const { harness } = registerContribution()
    expect(harness.contributions).toHaveLength(2)
    const session = contributionOf(harness, 'session')
    const header = contributionOf(harness, 'sessionHeader')
    for (const contribution of [session, header]) {
      expect(contribution.id).toBe(SESSION_MENU_CONTRIBUTION_ID)
      expect(contribution.id).toBe('dsh-open-in-editor.openWith')
      expect(contribution.order).toBe(SESSION_MENU_CONTRIBUTION_ORDER)
      expect(contribution.order).toBe(500)
      expect(typeof contribution.resolve).toBe('function')
    }
    expect(session.target).toBe('session')
    expect(header.target).toBe('sessionHeader')
  })

  it('注销函数幂等并同时回收两个目标', () => {
    const { harness, dispose } = registerContribution()
    dispose()
    expect(harness.disposeCount()).toBe(2)
    dispose()
    dispose()
    expect(harness.disposeCount()).toBe(2)
  })

  it('observe 返回 locale、sessions 与设置可观察源并按提供情况去空', () => {
    const localeSource: ContextMenuObservableSnapshot<string> = {
      getSnapshot: () => 'zh',
      subscribe: () => () => {},
    }
    const settings = makeSettings()
    const all = registerContribution({ localeSource, settingsSource: settings.source })
    expect(observeOf(all.harness, 'session')).toEqual([localeSource, all.sessions.source, settings.source])
    expect(observeOf(all.harness, 'sessionHeader')).toEqual([localeSource, all.sessions.source, settings.source])

    const onlyLocale = registerContribution({
      localeSource,
      sessionsSource: undefined,
      settingsSource: undefined,
    })
    expect(observeOf(onlyLocale.harness, 'session')).toEqual([localeSource])

    const onlySessions = registerContribution()
    expect(observeOf(onlySessions.harness, 'sessionHeader')).toEqual([onlySessions.sessions.source])

    const onlySettings = registerContribution({ sessionsSource: undefined, settingsSource: settings.source })
    expect(observeOf(onlySettings.harness, 'session')).toEqual([settings.source])

    const none = registerContribution({ sessionsSource: undefined })
    expect(observeOf(none.harness, 'session')).toEqual([])
  })
})

describe('会话菜单贡献 · 路径解析与回退', () => {
  it('工作区目录解析不到时返回空数组且不探测编辑器', async () => {
    const stub = stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution({}, { cwd: {} })
    await expect(resolveActions(harness, 'session')).resolves.toEqual([])
    await expect(resolveActions(harness, 'sessionHeader')).resolves.toEqual([])
    expect(stub.calls).toHaveLength(0)
  })

  it('会话 cwd 晚到后按最新列表快照解析路径', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const { harness, sessions } = registerContribution({}, { cwd: {} })
    await expect(resolveActions(harness, 'session')).resolves.toEqual([])
    expect(observeOf(harness, 'session')).toContain(sessions.source)
    sessions.setCwd('session-1', '/Users/dev/late')
    const actions = await resolveActions(harness, 'session')
    await actionById(childrenOf(actions), 'editor:vscode').run?.()
    const calls = openEditorCalls(stub.calls)
    expect(calls).toHaveLength(1)
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ editorId: 'vscode', cwd: '/Users/dev/late' })
  })

  it('worktree 路径优先于会话 cwd，并用于编辑器打开与复制目录', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const { harness } = registerContribution(
      {},
      {
        cwd: { 'session-1': '/Users/dev/session-cwd' },
        worktreePath: () => '/Users/dev/worktree',
      },
    )
    const actions = await resolveActions(harness, 'session')
    await actionById(childrenOf(actions), 'editor:vscode').run?.()
    await actionById(actions, 'copy-path').run?.()
    const calls = openEditorCalls(stub.calls)
    expect(calls).toHaveLength(1)
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ editorId: 'vscode', cwd: '/Users/dev/worktree' })
    expect(clipboard.last).toBe('/Users/dev/worktree')
  })

  it('无已装编辑器时只返回顶层复制行，两个目标各带一条分隔标记', async () => {
    stubFetch({ installed: [] })
    const { harness } = registerContribution()
    const sessionActions = await resolveActions(harness, 'session')
    expect(sessionActions.map((action) => action.id)).toEqual(['copy-path'])
    const sessionCopy = sessionActions[0]
    expect(sessionCopy?.label).toBe('复制目录')
    expect(sessionCopy?.icon).toEqual({ key: 'dsh-open-in-editor.copy-path' })
    expect(sessionCopy?.failureLabel).toBe('复制失败')
    expect(sessionCopy?.separatorBefore).toBe(true)
    expect(sessionCopy?.children).toBeUndefined()
    await expect(sessionCopy?.run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe('/Users/dev/project')

    const headerActions = await resolveActions(harness, 'sessionHeader')
    expect(headerActions.map((action) => action.id)).toEqual(['copy-path'])
    expect(headerActions[0]?.separatorBefore).toBe(true)
  })

  it('编辑器探测失败时同样回退为复制目录动作且不抛错', async () => {
    stubFetch({ installed: 'fail' })
    const { harness } = registerContribution()
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions[0]?.label).toBe('复制目录')
  })
})

describe('会话菜单贡献 · 动作树', () => {
  it('有编辑器时返回父项与顶层复制行，子项只列已装编辑器且按名册顺序排列', async () => {
    const installed = ['ghostty', 'iterm', 'qoder', 'terminal', 'zed', 'finder', 'cursor', 'vscode']
    const ordered = ['finder', 'cursor', 'vscode', 'zed', 'ghostty', 'iterm', 'terminal', 'qoder']
    const stub = stubFetch({ installed })
    const { harness } = registerContribution()
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    const parent = actionById(actions, 'openWith')
    expect(parent.label).toBe('在应用中打开')
    expect(parent.icon).toEqual({ key: 'dsh-open-in-editor.open-with' })
    expect(parent.run).toBeUndefined()
    expect('run' in parent).toBe(false)
    expect(parent.separatorBefore).toBeUndefined()
    const children = parent.children ?? []
    expect(children.map((action) => action.id)).toEqual(ordered.map((id) => `editor:${id}`))
    expect(new Set(children.map((action) => action.id)).size).toBe(children.length)
    expect(children.some((action) => action.id === 'copy-path')).toBe(false)
    const t = translate('zh')
    for (const id of ordered) {
      const child = actionById(children, `editor:${id}`)
      expect(child.label).toBe(t(`app.${id}`))
      expect(child.icon).toEqual({ key: `dsh-open-in-editor.editor.${id}` })
      expect(child.separatorBefore).toBeUndefined()
      expect(child.children).toBeUndefined()
    }
    const copy = actionById(actions, 'copy-path')
    expect(copy.label).toBe('复制目录')
    expect(copy.icon).toEqual({ key: 'dsh-open-in-editor.copy-path' })
    expect(copy.failureLabel).toBe('复制失败')
    expect(copy.separatorBefore).toBe(true)
    expect(copy.run).toBeDefined()
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
  })

  it('会话头目标的父动作带分隔标记，子项结构与会话目标一致', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const { harness } = registerContribution()
    const sessionActions = await resolveActions(harness, 'session')
    const headerActions = await resolveActions(harness, 'sessionHeader')
    expect(headerActions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    const headerParent = actionById(headerActions, 'openWith')
    expect(headerParent.separatorBefore).toBe(true)
    expect(headerParent.label).toBe('在应用中打开')
    expect(headerParent.run).toBeUndefined()
    expect(headerParent.children?.map((action) => action.id)).toEqual(['editor:vscode', 'editor:ghostty'])
    expect(actionById(headerActions, 'copy-path').separatorBefore).toBe(true)
    expect(headerParent?.children?.map((action) => [action.id, action.label])).toEqual(
      childrenOf(sessionActions).map((action) => [action.id, action.label]),
    )
  })

  it('编辑器子项保留默认态变体、内联图标与本地化应用名', async () => {
    const ghosttyIcon = 'data:image/png;base64,Z2hvc3R0eQ=='
    const vscodeIcon = 'data:image/svg+xml;base64,PHN2Zy8+'
    stubFetch({
      installed: [
        { id: 'ghostty', default: true, icon: ghosttyIcon },
        { id: 'vscode', default: false, icon: vscodeIcon },
        { id: 'zed', default: false, icon: null },
      ],
    })
    const { harness } = registerContribution()
    const actions = await resolveActions(harness, 'session')
    const children = childrenOf(actions)
    expect(actionById(children, 'editor:ghostty').icon).toEqual({
      key: 'dsh-open-in-editor.editor.default.ghostty',
      src: ghosttyIcon,
    })
    expect(actionById(children, 'editor:vscode').icon).toEqual({
      key: 'dsh-open-in-editor.editor.vscode',
      src: vscodeIcon,
    })
    expect(actionById(children, 'editor:zed').icon).toEqual({ key: 'dsh-open-in-editor.editor.zed' })
    expect('src' in (actionById(children, 'editor:zed').icon ?? {})).toBe(false)
    expect(actionById(children, 'editor:ghostty').label).toBe('Ghostty')
    expect(actionById(children, 'editor:vscode').label).toBe('VS Code')
  })

  it('语言切换后重解析输出新语言的父动作、应用名与复制文案', async () => {
    stubFetch({ installed: ['vscode', 'terminal'] })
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
    const { harness } = registerContribution({ t: language.t, localeSource })
    expect(observeOf(harness, 'session')[0]).toBe(localeSource)
    const zhActions = await resolveActions(harness, 'session')
    expect(actionById(childrenOf(zhActions), 'editor:terminal').label).toBe('终端')
    expect(actionById(zhActions, 'copy-path').label).toBe('复制目录')
    expect(actionById(zhActions, 'copy-path').failureLabel).toBe('复制失败')
    language.set('en')
    for (const listener of listeners) listener()
    const enActions = await resolveActions(harness, 'session')
    const enParent = actionById(enActions, 'openWith')
    expect(enParent.label).toBe('Open in')
    expect(actionById(enParent.children ?? [], 'editor:terminal').label).toBe('Terminal')
    const enCopy = actionById(enActions, 'copy-path')
    expect(enCopy.label).toBe('Copy directory')
    expect(enCopy.failureLabel).toBe('Copy failed')
  })
})

describe('会话菜单贡献 · 打开编辑器动作', () => {
  it('打开成功发送编辑器与目录并同步默认项，下一次解析保留默认态变体', async () => {
    const stub = stubFetch({
      installed: [
        { id: 'vscode', default: true },
        { id: 'ghostty', default: false },
      ],
      openEditor: 'ok',
    })
    const { harness } = registerContribution()
    const before = childrenOf(await resolveActions(harness, 'session'))
    expect(actionById(before, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.default.vscode')
    expect(actionById(before, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
    await actionById(before, 'editor:ghostty').run?.()
    const calls = openEditorCalls(stub.calls)
    expect(calls).toHaveLength(1)
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ editorId: 'ghostty', cwd: '/Users/dev/project' })
    expect(harness.notifications).toEqual([])
    const after = childrenOf(await resolveActions(harness, 'session'))
    expect(actionById(after, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.default.ghostty')
    expect(actionById(after, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
  })

  it('打开失败经 notify 发送本地化文案且默认项不变', async () => {
    stubFetch({
      installed: [
        { id: 'vscode', default: true },
        { id: 'ghostty', default: false },
      ],
      openEditor: { status: 500, code: 'dir-missing' },
    })
    const { harness } = registerContribution()
    const children = childrenOf(await resolveActions(harness, 'session'))
    const child = actionById(children, 'editor:vscode')
    await expect(child.run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual([{ text: '工作区目录不存在', success: undefined }])
    const after = childrenOf(await resolveActions(harness, 'session'))
    expect(actionById(after, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.default.vscode')
    expect(actionById(after, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
  })

  it('打开失败映射英文文案且失败后可再次执行', async () => {
    stubFetch({ installed: ['vscode'], openEditor: { status: 500, code: 'unknown-code' } })
    const { harness } = registerContribution({ t: translate('en') })
    const child = actionById(childrenOf(await resolveActions(harness, 'session')), 'editor:vscode')
    await expect(child.run?.()).resolves.toBeUndefined()
    await expect(child.run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual([
      { text: 'Failed to open', success: undefined },
      { text: 'Failed to open', success: undefined },
    ])
  })

  it('同一编辑器在飞期间忽略重复点击，完成后释放', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'hold' })
    const { harness } = registerContribution()
    const child = actionById(childrenOf(await resolveActions(harness, 'session')), 'editor:vscode')
    const first = child.run?.()
    const second = child.run?.()
    await expect(second).resolves.toBeUndefined()
    expect(openEditorCalls(stub.calls)).toHaveLength(1)
    stub.releaseOpenEditor()
    await first
    await child.run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(2)
  })
})

describe('会话菜单贡献 · 复制目录动作', () => {
  it('复制成功把会话工作区路径写入剪贴板且无通知', async () => {
    stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution()
    const copy = actionById(await resolveActions(harness, 'session'), 'copy-path')
    await expect(copy.run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe('/Users/dev/project')
    expect(harness.notifications).toEqual([])
  })

  it('复制失败携带对应语言的失败文案抛出供宿主展示', async () => {
    stubFetch({ installed: ['vscode'] })
    clipboard.mode = 'false'
    const zh = registerContribution()
    const zhCopy = actionById(await resolveActions(zh.harness, 'session'), 'copy-path')
    expect(zhCopy.failureLabel).toBe('复制失败')
    await expect(zhCopy.run?.()).rejects.toThrow('复制失败')

    const enRegister = registerContribution({ t: translate('en') })
    const enCopy = actionById(await resolveActions(enRegister.harness, 'session'), 'copy-path')
    expect(enCopy.failureLabel).toBe('Copy failed')
    await expect(enCopy.run?.()).rejects.toThrow('Copy failed')
  })
})

describe('会话菜单贡献 · 取消、注销与异步隔离', () => {
  it('已中止的信号取消准备并以 AbortError 拒绝', async () => {
    stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution()
    const controller = new AbortController()
    controller.abort()
    await expect(resolveActions(harness, 'session', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
    await expect(resolveActions(harness, 'sessionHeader', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('等待路径解析期间中止：旧解析拒绝且不探测编辑器', async () => {
    const gate = deferred<void>()
    const stub = stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution(
      {},
      {
        worktreePath: async () => {
          await gate.promise
          return '/Users/dev/worktree'
        },
      },
    )
    const controller = new AbortController()
    const pending = resolveActions(harness, 'session', controller.signal)
    controller.abort()
    gate.resolve()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    expect(stub.calls).toHaveLength(0)
  })

  it('等待编辑器探测期间中止：过期解析拒绝且不产出动作', async () => {
    const stub = stubFetch({ installed: 'hold' })
    const { harness } = registerContribution()
    const controller = new AbortController()
    const pending = resolveActions(harness, 'session', controller.signal)
    await waitUntil(() => stub.calls.length === 1)
    controller.abort()
    stub.releaseEditors()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('同一菜单重新打开只呈现最新一次解析，旧信号被取消', async () => {
    stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution()
    const stale = new AbortController()
    const latest = new AbortController()
    const stalePending = resolveActions(harness, 'session', stale.signal)
    const latestPending = resolveActions(harness, 'session', latest.signal)
    stale.abort()
    await expect(stalePending).rejects.toMatchObject({ name: 'AbortError' })
    const actions = await latestPending
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
  })

  it('注销后两个目标不再返回动作，旧动作不再执行', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const { harness, dispose } = registerContribution()
    const actions = await resolveActions(harness, 'session')
    const children = childrenOf(actions)
    dispose()
    const callsAfterDispose = stub.calls.length
    await expect(resolveActions(harness, 'session')).resolves.toEqual([])
    await expect(resolveActions(harness, 'sessionHeader')).resolves.toEqual([])
    expect(stub.calls).toHaveLength(callsAfterDispose)
    await actionById(children, 'editor:vscode').run?.()
    await actionById(actions, 'copy-path').run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
    expect(clipboard.last).toBe('')
    expect(harness.notifications).toEqual([])
  })

  it('注销时尚未完成的解析在恢复后返回空数组，不产出动作', async () => {
    const stub = stubFetch({ installed: 'hold' })
    const { harness, dispose } = registerContribution()
    const pending = resolveActions(harness, 'session')
    await waitUntil(() => stub.calls.length === 1)
    dispose()
    stub.releaseEditors()
    await expect(pending).resolves.toEqual([])
  })
})

describe('会话菜单贡献 · 双开关与设置观察', () => {
  it('两个开关同开时父项与顶层复制行并存，复制行不进子菜单', async () => {
    stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution()
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(childrenOf(actions).map((action) => action.id)).toEqual(['editor:vscode'])
    expect(actionById(actions, 'copy-path').separatorBefore).toBe(true)
  })

  it('关闭打开入口时只留顶层复制行且不探测编辑器', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const settings = makeSettings({ openEntry: false })
    const { harness } = registerContribution({ readSettings: settings.readSettings })
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions[0]?.separatorBefore).toBe(true)
    expect(stub.calls).toHaveLength(0)
    await expect(actions[0]?.run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe('/Users/dev/project')
  })

  it('关闭复制行时只留父项，父项子菜单不含复制行', async () => {
    stubFetch({ installed: ['vscode'] })
    const settings = makeSettings({ copyEntry: false })
    const { harness } = registerContribution({ readSettings: settings.readSettings })
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['openWith'])
    expect(childrenOf(actions).map((action) => action.id)).toEqual(['editor:vscode'])
  })

  it('两个开关同关时返回空数组且不探测编辑器', async () => {
    const stub = stubFetch({ installed: ['vscode'] })
    const settings = makeSettings({ openEntry: false, copyEntry: false })
    const { harness } = registerContribution({ readSettings: settings.readSettings })
    await expect(resolveActions(harness, 'session')).resolves.toEqual([])
    await expect(resolveActions(harness, 'sessionHeader')).resolves.toEqual([])
    expect(stub.calls).toHaveLength(0)
  })

  it('设置观察源并入 observe，设置变化后重解析取最新快照', async () => {
    stubFetch({ installed: ['vscode'] })
    const settings = makeSettings()
    const { harness } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    expect(observeOf(harness, 'session')).toContain(settings.source)
    expect((await resolveActions(harness, 'session')).map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    settings.set({ openEntry: false })
    expect((await resolveActions(harness, 'session')).map((action) => action.id)).toEqual(['copy-path'])
    settings.set({ copyEntry: false })
    await expect(resolveActions(harness, 'session')).resolves.toEqual([])
    expect(observeOf(harness, 'sessionHeader')).toContain(settings.source)
  })

  it('父项子项按 editorPreferences 排序并隐藏关闭显示的编辑器', async () => {
    stubFetch({ installed: ['vscode', 'ghostty', 'zed', 'iterm'] })
    const settings = makeSettings({
      preferences: [
        { id: 'zed', visible: true },
        { id: 'vscode', visible: false },
        { id: 'ghostty', visible: true },
      ],
    })
    const { harness } = registerContribution({ readSettings: settings.readSettings })
    const children = childrenOf(await resolveActions(harness, 'session'))
    expect(children.map((action) => action.id)).toEqual(['editor:zed', 'editor:ghostty', 'editor:iterm'])
    expect(children.some((action) => action.id === 'editor:vscode')).toBe(false)
  })

  it('全部编辑器被隐藏时父项不出现，只留顶层复制行', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const settings = makeSettings({
      preferences: [
        { id: 'vscode', visible: false },
        { id: 'ghostty', visible: false },
      ],
    })
    const { harness } = registerContribution({ readSettings: settings.readSettings })
    const sessionActions = await resolveActions(harness, 'session')
    expect(sessionActions.map((action) => action.id)).toEqual(['copy-path'])
    const headerActions = await resolveActions(harness, 'sessionHeader')
    expect(headerActions.map((action) => action.id)).toEqual(['copy-path'])
    expect(headerActions[0]?.separatorBefore).toBe(true)
  })

  it('缺省设置读取按默认值解析：父项与复制行同开、偏好为空', async () => {
    stubFetch({ installed: ['vscode'] })
    const { harness } = registerContribution({ readSettings: undefined })
    const actions = await resolveActions(harness, 'session')
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
  })
})
