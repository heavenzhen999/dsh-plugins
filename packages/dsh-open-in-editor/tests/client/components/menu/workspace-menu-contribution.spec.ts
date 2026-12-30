// @vitest-environment jsdom
/**
 * 工作区菜单贡献：折叠父项与顶层复制行、开关与偏好过滤、分隔线规则、设置重解析与运行期语义。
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
import { OPEN_WITH_MENU_ICON_KEY } from '../../../../src/client/components/menu/context-menu-register.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import {
  registerWorkspaceMenuContribution,
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
  type WorkspaceMenuContributionDeps,
  type WorkspaceMenuSettings,
  type WorkspaceMenuTranslate,
} from '../../../../src/client/components/menu/workspace-menu-contribution.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'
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

interface SettingsFixture {
  readonly readSettings: () => WorkspaceMenuSettings
  readonly source: ContextMenuObservableSnapshot<unknown>
  readonly set: (patch: Partial<WorkspaceMenuSettings>) => void
}

function makeSettings(initial: Partial<WorkspaceMenuSettings> = {}): SettingsFixture {
  let current: WorkspaceMenuSettings = {
    showWorkspaceMenu: CONFIG_DEFAULTS.showWorkspaceMenu,
    showCopyDirectory: CONFIG_DEFAULTS.showCopyDirectory,
    editorPreferences: CONFIG_DEFAULTS.editorPreferences,
    ...initial,
  }
  const listeners = new Set<() => void>()
  return {
    readSettings: () => current,
    source: {
      getSnapshot: () => current,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    set: (patch) => {
      current = { ...current, ...patch }
      for (const listener of listeners) listener()
    },
  }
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

function parentOf(actions: readonly ContextMenuAction[]): ContextMenuAction {
  return actionById(actions, 'openWith')
}

function childActionsOf(actions: readonly ContextMenuAction[]): readonly ContextMenuAction[] {
  return parentOf(actions).children ?? []
}

function childIdsOf(actions: readonly ContextMenuAction[]): readonly string[] {
  return childActionsOf(actions).map((child) => child.id)
}

function topLevelEditorIds(actions: readonly ContextMenuAction[]): readonly string[] {
  return actions.filter((action) => action.id.startsWith('editor:')).map((action) => action.id)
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

describe('工作区菜单贡献 · 注册与注销', () => {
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

  it('注销后不再产出动作', async () => {
    stubFetch({ installed: ['vscode'] })
    const { dispose, contribution } = registerContribution()
    dispose()
    await expect(resolveActions(contribution)).resolves.toEqual([])
  })
})

describe('工作区菜单贡献 · 折叠形态', () => {
  it('编辑器行折叠进「在应用中打开」子菜单，顶层只剩父项与复制行', async () => {
    const installed = ['ghostty', 'iterm', 'qoder', 'terminal', 'zed', 'finder', 'cursor', 'vscode']
    const stub = stubFetch({ installed })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(topLevelEditorIds(actions)).toEqual([])

    const t = translate('zh')
    const parent = parentOf(actions)
    expect(parent.label).toBe('在应用中打开')
    expect(parent.icon).toEqual({ key: OPEN_WITH_MENU_ICON_KEY })
    // 未写入偏好的已装编辑器按名册顺序追加（不是探测返回顺序）。
    const rosterOrder = EDITOR_ORDER.filter((id) => installed.includes(id))
    expect(childIdsOf(actions)).toEqual(rosterOrder.map((id) => `editor:${id}`))
    for (const id of installed) {
      const child = actionById(childActionsOf(actions), `editor:${id}`)
      expect(child.label).toBe(editorLabelOf(id, t))
      expect(child.icon).toEqual({ key: `dsh-open-in-editor.editor.${id}` })
      expect(child.children).toBeUndefined()
    }
    expect(childIdsOf(actions)).not.toContain('copy-path')
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
  })

  it('子项图标带默认态变体与条目内联数据，无图标时不带 src', async () => {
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
    const children = childActionsOf(await resolveActions(contribution))
    expect(children.map((child) => child.id)).toEqual([
      'editor:cursor',
      'editor:vscode',
      'editor:zed',
      'editor:ghostty',
    ])
    expect(actionById(children, 'editor:ghostty').icon).toEqual({
      key: 'dsh-open-in-editor.editor.default.ghostty',
      src: ghosttyIcon,
    })
    expect(actionById(children, 'editor:vscode').icon).toEqual({
      key: 'dsh-open-in-editor.editor.vscode',
      src: vscodeIcon,
    })
    expect(actionById(children, 'editor:zed').icon).toEqual({ key: 'dsh-open-in-editor.editor.zed' })
    expect(actionById(children, 'editor:cursor').icon).toEqual({ key: 'dsh-open-in-editor.editor.cursor' })
    expect('src' in (actionById(children, 'editor:zed').icon ?? {})).toBe(false)
  })

  it('无 default 条目时子项全为普通变体，不回退首项为默认且不读取本地记忆', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    stubFetch({
      installed: [
        { id: 'ghostty', default: false },
        { id: 'vscode', default: false },
      ],
    })
    getItem.mockClear()
    const { contribution } = registerContribution()
    const children = childActionsOf(await resolveActions(contribution))
    expect(getItem).not.toHaveBeenCalled()
    expect(actionById(children, 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
    expect(actionById(children, 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
  })

  it('默认态只通过图标 key 变体表达，不改变子项文案', async () => {
    stubFetch({ installed: [{ id: 'vscode' }, { id: 'ghostty', default: true }] })
    const { contribution: withDefault } = registerContribution()
    const defaultActions = await resolveActions(withDefault)
    resetEditorsApiCache()
    stubFetch({ installed: [{ id: 'vscode' }, { id: 'ghostty', default: false }] })
    const { contribution: fallbackDefault } = registerContribution()
    const fallbackActions = await resolveActions(fallbackDefault)
    const labelPairs = childActionsOf(defaultActions).map((child) => [child.id, child.label])
    expect(childActionsOf(fallbackActions).map((child) => [child.id, child.label])).toEqual(labelPairs)
    expect(actionById(childActionsOf(defaultActions), 'editor:ghostty').icon?.key).toBe(
      'dsh-open-in-editor.editor.default.ghostty',
    )
    expect(actionById(childActionsOf(defaultActions), 'editor:vscode').icon?.key).toBe(
      'dsh-open-in-editor.editor.vscode',
    )
    expect(actionById(childActionsOf(fallbackActions), 'editor:ghostty').icon?.key).toBe(
      'dsh-open-in-editor.editor.ghostty',
    )
  })

  it('编辑器偏好决定子项顺序与显隐，未列项按名册顺序追加并忽略未知 id', async () => {
    stubFetch({ installed: ['ghostty', 'vscode', 'zed'] })
    const settings = makeSettings({
      editorPreferences: [
        { id: 'zed', visible: true },
        { id: 'vscode', visible: false },
        { id: 'not-installed', visible: true },
      ],
    })
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(childIdsOf(actions)).toEqual(['editor:zed', 'editor:ghostty'])
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
  })
})

describe('工作区菜单贡献 · 开关组合', () => {
  it('两开：父项与顶层复制行同时产出，各带分隔线', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const settings = makeSettings()
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(parentOf(actions).separatorBefore).toBe(true)
    expect(actionById(actions, 'copy-path').separatorBefore).toBe(true)
    for (const child of childActionsOf(actions)) expect(child.separatorBefore).toBeUndefined()
  })

  it('关入口：只留顶层复制行，首项复制行承接分隔线且不探测已装编辑器', async () => {
    const stub = stubFetch({ installed: ['vscode'] })
    const settings = makeSettings({ showWorkspaceMenu: false })
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions).toHaveLength(1)
    expect(actions[0]?.separatorBefore).toBe(true)
    expect(editorListCalls(stub.calls)).toHaveLength(0)
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
  })

  it('关复制：只留父项与子项，父项首行带分隔线', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const settings = makeSettings({ showCopyDirectory: false })
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['openWith'])
    expect(parentOf(actions).separatorBefore).toBe(true)
    expect(childIdsOf(actions)).toEqual(['editor:vscode', 'editor:ghostty'])
  })

  it('两关：不产出任何动作，也不探测已装编辑器', async () => {
    const stub = stubFetch({ installed: ['vscode'] })
    const settings = makeSettings({ showWorkspaceMenu: false, showCopyDirectory: false })
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(actions).toEqual([])
    expect(stub.calls).toHaveLength(0)
  })

  it('缺省设置按 CONFIG_DEFAULTS 取两开，不另立默认值', async () => {
    stubFetch({ installed: ['vscode'] })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(parentOf(actions).separatorBefore).toBe(true)
    expect(actionById(actions, 'copy-path').separatorBefore).toBe(true)
  })
})

describe('工作区菜单贡献 · 分隔线规则', () => {
  it('父项缺席因已装为空时由首项复制行带分隔线，无重复分隔', async () => {
    stubFetch({ installed: [] })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions[0]?.separatorBefore).toBe(true)
    expect(actions.filter((action) => action.separatorBefore === true)).toHaveLength(1)
  })

  it('父项缺席因编辑器全被隐藏时同样由复制行承接分隔线', async () => {
    stubFetch({ installed: ['vscode', 'ghostty'] })
    const settings = makeSettings({
      editorPreferences: [
        { id: 'vscode', visible: false },
        { id: 'ghostty', visible: false },
      ],
    })
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions[0]?.separatorBefore).toBe(true)
  })

  it('父项与复制行同时存在时两条分隔线各落一行，子项不重复', async () => {
    stubFetch({ installed: ['vscode'] })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    const separated = actions.filter((action) => action.separatorBefore === true)
    expect(separated.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(childActionsOf(actions).some((child) => child.separatorBefore === true)).toBe(false)
  })
})

describe('工作区菜单贡献 · 无可见编辑器与探测失败', () => {
  it('探测失败时只产出复制行且不抛错', async () => {
    stubFetch({ installed: 'fail' })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions.map((action) => action.id)).toEqual(['copy-path'])
    expect(actions[0]?.label).toBe('复制目录')
    expect(actions[0]?.separatorBefore).toBe(true)
  })

  it('探测失败时复制行仍可写入工作区路径', async () => {
    stubFetch({ installed: 'fail' })
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await actionById(actions, 'copy-path').run?.()
    expect(clipboard.last).toBe(target.path)
  })
})

describe('工作区菜单贡献 · locale 观察源与设置观察源', () => {
  it('observe 并入 locale 与设置可观察源，缺省时按空数组与仅 locale 处理', () => {
    const settings = makeSettings()
    const withSources = registerContribution({
      localeSource: { getSnapshot: () => 'zh', subscribe: () => () => {} },
      settingsSource: settings.source,
    })
    const sources = withSources.contribution.observe?.(target) ?? []
    expect(sources).toHaveLength(2)
    expect(sources[1]).toBe(settings.source)

    const withoutSources = registerContribution()
    expect(withoutSources.contribution.observe?.(target)).toEqual([])
  })

  it('语言切换后重解析输出新语言文案', async () => {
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
    const zhActions = await resolveActions(contribution)
    expect(parentOf(zhActions).label).toBe('在应用中打开')
    expect(actionById(childActionsOf(zhActions), 'editor:vscode').label).toBe('在 VS Code 中打开')
    expect(actionById(zhActions, 'copy-path').label).toBe('复制目录')

    language.set('en')
    for (const listener of listeners) listener()
    const enActions = await resolveActions(contribution)
    expect(parentOf(enActions).label).toBe('Open in')
    expect(actionById(childActionsOf(enActions), 'editor:vscode').label).toBe('Open in VS Code')
    expect(actionById(enActions, 'copy-path').label).toBe('Copy directory')
    expect(actionById(enActions, 'copy-path').failureLabel).toBe('Copy failed')
  })

  it('设置变化后重解析取最新快照，无需重新注册', async () => {
    stubFetch({ installed: ['vscode'] })
    const settings = makeSettings()
    const { contribution } = registerContribution({
      readSettings: settings.readSettings,
      settingsSource: settings.source,
    })
    expect((await resolveActions(contribution)).map((action) => action.id)).toEqual(['openWith', 'copy-path'])

    settings.set({ showCopyDirectory: false })
    const parentOnly = await resolveActions(contribution)
    expect(parentOnly.map((action) => action.id)).toEqual(['openWith'])

    settings.set({ showWorkspaceMenu: false, showCopyDirectory: true })
    const copyOnly = await resolveActions(contribution)
    expect(copyOnly.map((action) => action.id)).toEqual(['copy-path'])
    expect(copyOnly[0]?.separatorBefore).toBe(true)

    settings.set({ showCopyDirectory: false })
    expect(await resolveActions(contribution)).toEqual([])
  })
})

describe('工作区菜单贡献 · 取消与过期解析', () => {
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
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(childIdsOf(actions)).toEqual(['editor:vscode'])
  })
})

describe('工作区菜单贡献 · 编辑器子项 run', () => {
  it('打开成功只发出打开请求、不写本地存储且无失败通知', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const stub = stubFetch({ installed: ['vscode', 'ghostty'], openEditor: 'ok' })
    const { harness, contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    await actionById(childActionsOf(actions), 'editor:ghostty').run?.()
    const calls = openEditorCalls(stub.calls)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toContain(OPEN_IN_EDITOR_API.openEditor)
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ editorId: 'ghostty', cwd: target.path })
    expect(setItem).not.toHaveBeenCalled()
    expect(harness.notifications).toEqual([])
  })

  it('打开成功后下一次解析见新默认项，旧默认项恢复普通图标', async () => {
    const stub = stubFetch({
      installed: [
        { id: 'vscode', default: true },
        { id: 'ghostty', default: false },
      ],
      openEditor: 'ok',
    })
    const { contribution } = registerContribution()
    const before = await resolveActions(contribution)
    expect(actionById(childActionsOf(before), 'editor:vscode').icon?.key).toBe(
      'dsh-open-in-editor.editor.default.vscode',
    )
    await actionById(childActionsOf(before), 'editor:ghostty').run?.()
    const after = await resolveActions(contribution)
    expect(actionById(childActionsOf(after), 'editor:ghostty').icon?.key).toBe(
      'dsh-open-in-editor.editor.default.ghostty',
    )
    expect(actionById(childActionsOf(after), 'editor:vscode').icon?.key).toBe('dsh-open-in-editor.editor.vscode')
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
    await expect(actionById(childActionsOf(actions), 'editor:vscode').run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual([{ text: '工作区目录不存在', success: undefined }])
    expect(setItem).not.toHaveBeenCalled()
    const after = await resolveActions(contribution)
    expect(actionById(childActionsOf(after), 'editor:vscode').icon?.key).toBe(
      'dsh-open-in-editor.editor.default.vscode',
    )
    expect(actionById(childActionsOf(after), 'editor:ghostty').icon?.key).toBe('dsh-open-in-editor.editor.ghostty')
  })

  it('打开失败映射英文错误文案，失败后可再次执行', async () => {
    stubFetch({ installed: ['vscode'], openEditor: { status: 500, code: 'unknown-code' } })
    const { harness, contribution } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)
    const action = actionById(childActionsOf(actions), 'editor:vscode')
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
    const action = actionById(childActionsOf(actions), 'editor:vscode')
    const first = action.run?.()
    const second = action.run?.()
    await expect(second).resolves.toBeUndefined()
    expect(openEditorCalls(stub.calls)).toHaveLength(1)
    stub.releaseOpenEditor()
    await first
    await action.run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(2)
  })

  it('宿主在选择动作前中止准备信号时，动作仍应执行（信号只管准备阶段）', async () => {
    const stub = stubFetch({ installed: ['vscode'], openEditor: 'ok' })
    const controller = new AbortController()
    const { harness, contribution } = registerContribution()
    const actions = await resolveActions(contribution, controller.signal)
    controller.abort()
    await actionById(childActionsOf(actions), 'editor:vscode').run?.()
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
    await actionById(childActionsOf(actions), 'editor:vscode').run?.()
    await actionById(actions, 'copy-path').run?.()
    expect(openEditorCalls(stub.calls)).toHaveLength(0)
    expect(clipboard.last).toBe('')
  })
})

describe('工作区菜单贡献 · 复制目录行 run', () => {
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
})
