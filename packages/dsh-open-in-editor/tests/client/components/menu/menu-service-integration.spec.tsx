// @vitest-environment jsdom
/**
 * 菜单、服务面与配置门控集成测试：会话头菜单、经 `openInEditorMenu` 服务复用的菜单与工作区贡献
 * 共享同一编辑器子集/默认项/图标；两个菜单贡献按「开关 OR 复制行」挂载，全关时注销且设置卡仍可访问。
 */
import { createElement, type ComponentType } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Context } from '@deepseek-ai/cordis'
import {
  CONTEXT_MENU_ICON_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  type ConfigCardActions,
  type ConfigCardState,
  type ContextMenuAction,
  type ContextMenuContribution,
  type ContextMenuTargetKind,
  type ContextMenusLike,
  type SessionHeaderMenuTarget,
  type SessionMenuTarget,
  type WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { inject } from '../../../../src/client/index.ts'
import { apply } from '../../../../src/client/index.ts'
import { PLUGIN_PACKAGE_NAME } from '../../../../src/client/components/settings/register.ts'
import { NS } from '../../../../src/client/i18n/index.ts'
import {
  OPEN_IN_EDITOR_MENU_SERVICE,
  type OpenInEditorMenuFace,
} from '../../../../src/client/components/menu/service.ts'
import { OPEN_IN_EDITOR_API } from '../../../../src/shared/protocol.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import { APP_LABEL_KEY } from '../../../../src/client/components/menu/app-labels.ts'
import { iconOf } from '../../../../src/client/components/menu/icon-paths.ts'
import {
  COPY_PATH_MENU_ICON_KEY,
  OPEN_WITH_MENU_ICON_KEY,
  editorMenuIconKey,
} from '../../../../src/client/components/menu/context-menu-register.ts'
import { SESSION_MENU_CONTRIBUTION_ID } from '../../../../src/client/components/menu/session-menu-contribution.ts'
import { WORKSPACE_MENU_CONTRIBUTION_ID } from '../../../../src/client/components/menu/workspace-menu-contribution.ts'
import { OpenInAppMenu } from '../../../../src/client/components/menu/open-in-app-menu.tsx'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'

const TARGET: WorkspaceMenuTarget = {
  workspaceId: 'workspace-1',
  path: '/ws/dsh-plugins',
  displayTitle: 'workspace',
}

const SESSION_ID = 'session-1'
const SESSION_TARGET: SessionMenuTarget = { sessionId: SESSION_ID, displayTitle: 'Session 1' }
const SESSION_HEADER_TARGET: SessionHeaderMenuTarget = { sessionId: SESSION_ID }

function deferred<T = void>(): { readonly promise: Promise<T>; readonly resolve: (value: T) => void } {
  let resolve!: (value: T | PromiseLike<T>) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

type Translate = (key: string, params?: Record<string, string | number | undefined>) => string

interface InstalledFixture {
  readonly id: string
  readonly default?: boolean
  readonly icon?: string | null
}

interface WireEntry {
  readonly id: string
  readonly name: string
  readonly resolved: string
  readonly default: boolean
  readonly icon: string | null
}

function installedOf(entry: string | InstalledFixture): WireEntry {
  const fixture = typeof entry === 'string' ? { id: entry } : entry
  return {
    id: fixture.id,
    name: fixture.id,
    resolved: `/usr/local/bin/${fixture.id}`,
    default: fixture.default ?? false,
    icon: fixture.icon ?? null,
  }
}

interface FetchCall {
  readonly url: string
  readonly init: RequestInit | undefined
}

function stubFetch(routes: {
  readonly installed: readonly (string | InstalledFixture)[]
  readonly openEditor?: 'ok' | { readonly status: number; readonly code?: string }
}): FetchCall[] {
  const calls: FetchCall[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string | URL, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.includes(OPEN_IN_EDITOR_API.editors)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ editors: routes.installed.map(installedOf) }),
        } as unknown as Response)
      }
      if (target.includes(OPEN_IN_EDITOR_API.openEditor)) {
        const spec = routes.openEditor ?? 'ok'
        if (spec === 'ok')
          return Promise.resolve({ ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response)
        return Promise.resolve({
          ok: false,
          status: spec.status,
          json: async () => ({ error: { code: spec.code } }),
        } as unknown as Response)
      }
      throw new Error(`unexpected fetch: ${target}`)
    }),
  )
  return calls
}

function makeScope(initial: Record<string, unknown>) {
  let value = initial
  let revision = 1
  const listeners: Array<() => void> = []
  const snapshot = () => ({
    status: 'ready' as const,
    value,
    base: undefined,
    user: undefined,
    revision,
    writable: true,
    mode: 'host' as const,
  })
  const scope = {
    getSnapshot: snapshot,
    subscribe: (listener: () => void): (() => void) => {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      }
    },
    mutate: async (): Promise<boolean> => true,
  }
  return {
    binder: { get: vi.fn(() => scope) },
    scope,
    setValue(next: Record<string, unknown>): void {
      value = next
      revision += 1
      for (const listener of [...listeners]) listener()
    },
  }
}

function makeLocale(initial: 'zh' | 'en' = 'zh') {
  let active: 'zh' | 'en' = initial
  let revision = 0
  const dicts = new Map<string, Readonly<Record<string, string>>>()
  const listeners = new Set<() => void>()
  const publish = (): void => {
    revision += 1
    for (const listener of [...listeners]) listener()
  }
  return {
    register(ns: string, all: Record<string, Record<string, string>>): () => void {
      for (const [locale, dict] of Object.entries(all)) dicts.set(`${ns}:${locale}`, dict)
      publish()
      return () => {}
    },
    bind(ns: string): Translate {
      return (key, params) => {
        let text = dicts.get(`${ns}:${active}`)?.[key] ?? key
        for (const [name, value] of Object.entries(params ?? {})) {
          text = text.replaceAll(`{${name}}`, String(value ?? `{${name}}`))
        }
        return text
      }
    },
    getLocale: () => ({ active, revision }),
    getSnapshot: () => ({ active, revision }),
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

interface SlotRegistration {
  readonly slot: string
  readonly spec: Record<string, unknown>
  readonly component: unknown
  disposed: boolean
  dispose: () => void
}

interface SlotInjection {
  readonly slot: string
  disposed: boolean
  dispose: () => void
}

function makeSlots() {
  const registrations: SlotRegistration[] = []
  const injections: SlotInjection[] = []
  const slots = {
    inject(slot: string, callback: () => unknown): () => void {
      const produced = callback()
      const disposers: Array<() => void> = []
      if (typeof produced === 'function') {
        disposers.push(produced as () => void)
      } else if (typeof produced === 'object' && produced !== null && Symbol.iterator in produced) {
        for (const disposer of produced as Iterable<() => void>) disposers.push(disposer)
      }
      const injection: SlotInjection = {
        slot,
        disposed: false,
        dispose: () => {
          if (injection.disposed) return
          injection.disposed = true
          for (const dispose of disposers.splice(0)) dispose()
        },
      }
      injections.push(injection)
      return injection.dispose
    },
    register(spec: Record<string, unknown>, component: unknown): () => void {
      const registration: SlotRegistration = {
        slot: String(spec.name),
        spec,
        component,
        disposed: false,
        dispose: () => {
          registration.disposed = true
        },
      }
      registrations.push(registration)
      return registration.dispose
    },
    spec: (): unknown => undefined,
    subscribe: (): (() => void) => () => {},
  }
  return { slots, registrations, injections }
}

interface SessionsFixture {
  readonly list: {
    getSnapshot: () => { readonly byId: Record<string, { readonly cwd?: string } | undefined> }
    subscribe: (listener: () => void) => () => void
  }
  readonly setCwd: (sessionId: string, cwd: string | undefined) => void
}

function makeSessions(initial: Record<string, string | undefined>): SessionsFixture {
  const toById = (
    entries: Readonly<Record<string, string | undefined>>,
  ): Record<string, { readonly cwd?: string } | undefined> => {
    const byId: Record<string, { readonly cwd?: string } | undefined> = {}
    for (const [id, cwd] of Object.entries(entries)) byId[id] = cwd === undefined ? undefined : { cwd }
    return byId
  }
  let entries: Record<string, string | undefined> = { ...initial }
  let snapshot = { byId: toById(entries) }
  const listeners = new Set<() => void>()
  const list: SessionsFixture['list'] = {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return {
    list,
    setCwd: (sessionId, cwd) => {
      entries = { ...entries, [sessionId]: cwd }
      snapshot = { byId: toById(entries) }
      for (const listener of [...listeners]) listener()
    },
  }
}

interface ContributionRecord {
  readonly contribution: ContextMenuContribution<ContextMenuTargetKind>
  readonly target: ContextMenuTargetKind
  active: boolean
  readonly dispose: () => void
}

function makeContextMenus() {
  const registrations: ContributionRecord[] = []
  const activeKeys = new Set<string>()
  const notify = vi.fn<(text: string, success?: boolean) => void>()
  const impl: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      const target: ContextMenuTargetKind = contribution.target
      const key = `${target}:${contribution.id}`
      if (activeKeys.has(key)) throw new Error(`重复的上下文菜单贡献：${key}`)
      activeKeys.add(key)
      const record: ContributionRecord = {
        contribution: contribution as unknown as ContextMenuContribution<ContextMenuTargetKind>,
        target,
        active: true,
        dispose: vi.fn((): void => {
          if (!record.active) return
          record.active = false
          activeKeys.delete(key)
        }),
      }
      registrations.push(record)
      return record.dispose
    },
    notify,
  }
  return {
    impl,
    registrations,
    notify,
    activeFor: (target: ContextMenuTargetKind): ContextMenuContribution<ContextMenuTargetKind>[] =>
      registrations.filter((record) => record.active && record.target === target).map((record) => record.contribution),
    activeContributions: (): ContextMenuContribution<ContextMenuTargetKind>[] =>
      registrations.filter((record) => record.active).map((record) => record.contribution),
    activeKeys: (): string[] => [...activeKeys],
  }
}

interface MountedPlugin {
  readonly root: Context
  readonly Face: OpenInEditorMenuFace['OpenInAppMenu']
  readonly scope: ReturnType<typeof makeScope>
  readonly locale: ReturnType<typeof makeLocale>
  readonly slots: ReturnType<typeof makeSlots>
  readonly contextMenus: ReturnType<typeof makeContextMenus>
  readonly sessions: SessionsFixture
  readonly t: Translate
}

async function mountPlugin(
  initial: Record<string, unknown> = { showMenuItems: true, showWorkspaceMenu: true },
  sessionsInitial: Record<string, string | undefined> = { [SESSION_ID]: '/ws/session-project' },
): Promise<MountedPlugin> {
  const scope = makeScope(initial)
  const locale = makeLocale('zh')
  const slots = makeSlots()
  const contextMenus = makeContextMenus()
  const sessions = makeSessions(sessionsInitial)
  const root = new Context()
  await root.plugin({
    name: 'fake-slots',
    inject: [],
    apply: (ctx: Context) => ctx.provide('slots', slots.slots),
  })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', { list: sessions.list }),
  })
  await root.plugin({
    name: 'fake-workspaces',
    inject: [],
    apply: (ctx: Context) => ctx.provide('workspaces', { list: { getSnapshot: () => ({ items: [] }) } }),
  })
  await root.plugin({
    name: 'fake-locale',
    inject: [],
    apply: (ctx: Context) => ctx.provide('locale', locale),
  })
  await root.plugin({
    name: 'fake-settings',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', scope.binder),
  })
  await root.plugin({
    name: 'fake-context-menus',
    inject: [],
    apply: (ctx: Context) => ctx.provide('contextMenus', contextMenus.impl),
  })
  await root.plugin({
    name: 'ui-open-in-editor',
    inject: [...inject],
    apply: (ctx: Context) => apply(ctx),
  })
  const face = root.get(OPEN_IN_EDITOR_MENU_SERVICE) as OpenInEditorMenuFace | undefined
  if (face === undefined) throw new Error('openInEditorMenu service missing')
  return { root, Face: face.OpenInAppMenu, scope, locale, slots, contextMenus, sessions, t: locale.bind(NS) }
}

function tOf(t: Translate, id: string): string {
  return t(APP_LABEL_KEY[id] ?? `app.${id}`)
}

function itemRows(): HTMLElement[] {
  return screen.queryAllByRole('menuitem')
}

function itemTexts(): string[] {
  return itemRows().map((el) => el.textContent?.trim() ?? '')
}

async function openCard(t: Translate): Promise<void> {
  const chevron = await waitFor(() => {
    const found = screen.getAllByLabelText(t('menu.toggle')).find((el) => el.hasAttribute('aria-expanded'))
    expect(found).toBeDefined()
    return found as HTMLElement
  })
  fireEvent.click(chevron)
  await waitFor(() => {
    expect(itemRows().length).toBeGreaterThan(0)
  })
}

function mainButton(): HTMLButtonElement {
  const found = screen
    .getAllByRole('button')
    .find((el) => el.getAttribute('aria-haspopup') === 'menu' && !el.hasAttribute('aria-expanded'))
  expect(found).toBeDefined()
  return found as HTMLButtonElement
}

function selectedTexts(): string[] {
  return itemRows()
    .filter((el) => el.getAttribute('data-selected') === 'true')
    .map((el) => el.textContent?.trim() ?? '')
}

interface MenuView {
  readonly texts: string[]
  readonly selected: string[]
  readonly mainLabel: string
  readonly mainIconSrc: string | null
  readonly mainFallbackPaths: string[]
  readonly iconSrcs: Array<string | null>
  readonly fallbackPaths: string[][]
}

function snapshotMenu(editorCount: number): MenuView {
  const rows = itemRows()
  const editorRows = rows.slice(0, editorCount)
  const iconSrcs = editorRows.map((row) => row.querySelector('img')?.getAttribute('src') ?? null)
  const fallbackPaths = editorRows.map((row, index) =>
    iconSrcs[index] === null ? [...row.querySelectorAll('svg path')].map((path) => path.getAttribute('d') ?? '') : [],
  )
  const main = mainButton()
  const mainIconSrc = main.querySelector('img')?.getAttribute('src') ?? null
  const mainFallbackPaths =
    mainIconSrc === null ? [...main.querySelectorAll('svg path')].map((path) => path.getAttribute('d') ?? '') : []
  return {
    texts: rows.map((el) => el.textContent?.trim() ?? ''),
    selected: selectedTexts(),
    mainLabel: main.getAttribute('aria-label') ?? '',
    mainIconSrc,
    mainFallbackPaths,
    iconSrcs,
    fallbackPaths,
  }
}

function activeWorkspaceContributions(mounted: MountedPlugin): ContextMenuContribution<'workspace'>[] {
  return mounted.contextMenus.activeFor('workspace') as ContextMenuContribution<'workspace'>[]
}

async function resolveSession(
  mounted: MountedPlugin,
  kind: 'session' | 'sessionHeader',
): Promise<readonly ContextMenuAction[]> {
  const contribution = mounted.contextMenus
    .activeFor(kind)
    .find((candidate) => candidate.id === SESSION_MENU_CONTRIBUTION_ID)
  expect(contribution, `缺少本包会话贡献：${kind}`).toBeDefined()
  const resolve = (
    contribution as unknown as {
      resolve(
        target: unknown,
        signal: AbortSignal,
      ): readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]>
    }
  ).resolve.bind(contribution)
  return await Promise.resolve(
    resolve(kind === 'session' ? SESSION_TARGET : SESSION_HEADER_TARGET, new AbortController().signal),
  )
}

async function resolveWorkspace(mounted: MountedPlugin): Promise<readonly ContextMenuAction[]> {
  const contributions = activeWorkspaceContributions(mounted)
  expect(contributions).toHaveLength(1)
  return contributions[0]!.resolve(TARGET, new AbortController().signal)
}

async function activeWorkspaceActions(mounted: MountedPlugin): Promise<readonly ContextMenuAction[]> {
  const resolved = await Promise.all(
    activeWorkspaceContributions(mounted).map((contribution) =>
      contribution.resolve(TARGET, new AbortController().signal),
    ),
  )
  return resolved.flat()
}

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

function workspaceIconRender(
  mounted: MountedPlugin,
  action: ContextMenuAction,
): { readonly src: string | null; readonly fallbackPaths: string[]; readonly hasDefaultMark: boolean } {
  const icon = action.icon
  expect(icon).toBeDefined()
  const registration = mounted.slots.registrations.find(
    (candidate) => candidate.slot === CONTEXT_MENU_ICON_SLOT && candidate.spec.key === icon?.key,
  )
  expect(registration, `缺少图标槽注册：${icon?.key ?? ''}`).toBeDefined()
  const Component = registration!.component as ComponentType<{ icon?: { key: string; src?: string } }>
  const iconProp = icon?.src === undefined ? { key: icon!.key } : { key: icon!.key, src: icon!.src }
  const view = render(createElement(Component, { icon: iconProp }))
  const src = view.container.querySelector('img')?.getAttribute('src') ?? null
  const primary = view.container.querySelector('svg[width="14"]')
  const fallbackPaths =
    primary === null ? [] : [...primary.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '')
  const hasDefaultMark = view.container.querySelector('svg[width="8"]') !== null
  view.unmount()
  return { src, fallbackPaths, hasDefaultMark }
}

beforeEach(() => {
  resetEditorsApiCache()
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetEditorsApiCache()
})

describe('三处菜单共享最终列表、顺序、默认项与图标', () => {
  const ICON_ZED = 'data:image/png;base64,WkVE'
  const ICON_VSCODE = 'data:image/png;base64,VlNDT0RF'
  const ICON_GHOSTTY = 'data:image/png;base64,R0hPU1RUWQ=='
  const ICON_CURSOR = 'data:image/svg+xml;base64,Q1VSU09S'
  const ICON_TERMINAL = 'data:image/svg+xml;base64,VEVSTUlOQUw='
  /** 故意不按名册顺序排列：三处都必须原样保留服务端列表顺序。 */
  const LIST: readonly InstalledFixture[] = [
    { id: 'zed', icon: ICON_ZED },
    { id: 'vscode', icon: ICON_VSCODE },
    { id: 'ghostty', default: true, icon: ICON_GHOSTTY },
    { id: 'cursor', icon: ICON_CURSOR },
    { id: 'terminal', icon: ICON_TERMINAL },
    { id: 'qoder', icon: null },
    { id: 'iterm', icon: null },
  ]

  it('会话头菜单、工作区贡献与经服务复用的菜单：同列表子集/默认项/内联与回落图标；贡献子项按生效顺序（名册序）', async () => {
    const calls = stubFetch({ installed: LIST })
    const mounted = await mountPlugin()
    const t = mounted.t
    const editorTexts = LIST.map((entry) => tOf(t, entry.id))
    const defaultEntry = LIST.find((entry) => entry.default === true)!
    const expectedSrcs = LIST.map((entry) => entry.icon ?? null)
    const expectedFallbackPaths = LIST.map((entry) =>
      entry.icon === null || entry.icon === undefined ? iconOf(entry.id).d : [],
    )
    // 菜单贡献按「偏好优先、未列项按名册顺序追加」产出；未写偏好（空数组）即名册顺序。
    const orderedEntries = EDITOR_ORDER.filter((id) => LIST.some((entry) => entry.id === id)).map((id) =>
      LIST.find((entry) => entry.id === id)!,
    )
    const orderedIds = orderedEntries.map((entry) => `editor:${entry.id}`)
    const orderedTexts = orderedEntries.map((entry) => tOf(t, entry.id))
    const orderedFallbackPaths = orderedEntries.map((entry) =>
      entry.icon === null || entry.icon === undefined ? iconOf(entry.id).d : [],
    )

    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    const header = snapshotMenu(LIST.length)
    cleanup()

    const actions = await resolveWorkspace(mounted)
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    const parent = actions[0]!
    expect(parent.label).toBe(t('menu.toggle'))
    expect(parent.icon?.key).toBe(OPEN_WITH_MENU_ICON_KEY)
    expect(parent.run).toBeUndefined()
    expect(parent.separatorBefore).toBe(true)
    const children = parent.children ?? []
    expect(children.map((action) => action.id)).toEqual(orderedIds)
    expect(children.map((action) => action.label)).toEqual(
      orderedEntries.map((entry) => t('open.workspaceIn', { name: tOf(t, entry.id) })),
    )
    const copyAction = actions[1]!
    expect(copyAction.label).toBe(t('menu.item.copyPath'))
    expect(copyAction.icon?.key).toBe(COPY_PATH_MENU_ICON_KEY)
    expect(copyAction.failureLabel).toBe(t('copyPath.failed'))
    expect(copyAction.separatorBefore).toBe(true)
    expect(children.filter((action) => action.icon?.key.includes('.default.')).map((action) => action.id)).toEqual([
      `editor:${defaultEntry.id}`,
    ])

    for (const [index, entry] of orderedEntries.entries()) {
      const action = children[index]!
      expect(action.icon?.key).toBe(editorMenuIconKey(entry.id, entry.default === true ? 'default' : 'regular'))
      if (entry.icon === null || entry.icon === undefined) {
        expect('src' in (action.icon ?? {})).toBe(false)
      } else {
        expect(action.icon?.src).toBe(entry.icon)
      }
      const rendered = workspaceIconRender(mounted, action)
      expect(rendered.src).toBe(entry.icon ?? null)
      expect(rendered.fallbackPaths).toEqual(orderedFallbackPaths[index])
      expect(rendered.hasDefaultMark).toBe(entry.default === true)
    }

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    const service = snapshotMenu(LIST.length)
    cleanup()

    for (const [label, view] of [
      ['会话头菜单', header],
      ['经服务复用的菜单', service],
    ] as const) {
      expect(view.texts, `${label}行集合`).toEqual([...editorTexts, t('menu.item.copyPath')])
      expect(view.selected, `${label}默认项`).toEqual([tOf(t, defaultEntry.id)])
      expect(view.mainLabel, `${label}主按钮标题`).toBe(t('open.title', { app: tOf(t, defaultEntry.id) }))
      expect(view.iconSrcs, `${label}内联图标`).toEqual(expectedSrcs)
      expect(view.fallbackPaths, `${label}缺省图标回落`).toEqual(expectedFallbackPaths)
      expect(view.mainIconSrc, `${label}主按钮图标`).toBe(defaultEntry.icon ?? null)
    }
    expect(service).toEqual(header)

    expect(
      mounted.slots.registrations.some(
        (registration) =>
          registration.slot === CONTEXT_MENU_ICON_SLOT && registration.spec.key === OPEN_WITH_MENU_ICON_KEY,
      ),
    ).toBe(true)
    const sessionActions = await resolveSession(mounted, 'session')
    const headerActions = await resolveSession(mounted, 'sessionHeader')
    for (const [label, actions] of [
      ['会话行菜单', sessionActions],
      ['会话头更多菜单', headerActions],
    ] as const) {
      expect(
        actions.map((action) => action.id),
        `${label}顶层`,
      ).toEqual(['openWith', 'copy-path'])
      const parent = actions[0]!
      expect(parent.label, `${label}父动作标题`).toBe(t('menu.toggle'))
      expect(parent.icon?.key, `${label}父动作图标`).toBe(OPEN_WITH_MENU_ICON_KEY)
      expect(parent.run, `${label}父动作无直接执行`).toBeUndefined()
      const children = parent.children ?? []
      expect(
        children.map((action) => action.id),
        `${label}子项`,
      ).toEqual(orderedIds)
      expect(
        children.map((action) => action.label),
        `${label}应用名`,
      ).toEqual(orderedTexts)
      const copyAction = actions[1]!
      expect(copyAction.label, `${label}复制文案`).toBe(t('menu.item.copyPath'))
      expect(copyAction.icon?.key).toBe(COPY_PATH_MENU_ICON_KEY)
      expect(copyAction.failureLabel).toBe(t('copyPath.failed'))
      expect(copyAction.separatorBefore).toBe(true)
      expect(
        children.filter((action) => action.icon?.key.includes('.default.')).map((action) => action.id),
        `${label}默认态`,
      ).toEqual([`editor:${defaultEntry.id}`])
      for (const [index, entry] of orderedEntries.entries()) {
        const action = children[index]!
        expect(action.icon?.key).toBe(editorMenuIconKey(entry.id, entry.default === true ? 'default' : 'regular'))
        expect(action.icon?.src).toBe(entry.icon ?? undefined)
        const rendered = workspaceIconRender(mounted, action)
        expect(rendered.src).toBe(entry.icon ?? null)
        expect(rendered.fallbackPaths).toEqual(orderedFallbackPaths[index])
        expect(rendered.hasDefaultMark).toBe(entry.default === true)
      }
    }
    expect(sessionActions[0]!.separatorBefore).toBeUndefined()
    expect(headerActions[0]!.separatorBefore).toBe(true)

    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))).toHaveLength(1)
    expect(
      calls.every((call) => call.url === OPEN_IN_EDITOR_API.editors || call.url === OPEN_IN_EDITOR_API.openEditor),
    ).toBe(true)

    await mounted.root.fiber.dispose()
  })

  it('打开成功后共享缓存的默认项更新：会话头成功 → 工作区下一次 resolve 与复用菜单；工作区成功 → 下一次 resolve 与两处新挂载', async () => {
    const ICON_CURSOR = 'data:image/svg+xml;base64,Q1VSU09S'
    const ICON_TERMINAL = 'data:image/svg+xml;base64,VEVSTUlOQUw='
    const LIST: readonly InstalledFixture[] = [
      { id: 'vscode', default: true, icon: null },
      { id: 'cursor', icon: ICON_CURSOR },
      { id: 'ghostty', icon: null },
      { id: 'terminal', icon: ICON_TERMINAL },
    ]
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const calls = stubFetch({ installed: LIST, openEditor: 'ok' })
    const mounted = await mountPlugin()
    const t = mounted.t

    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    expect(selectedTexts()).toEqual([tOf(t, 'vscode')])
    expect(snapshotMenu(LIST.length).mainFallbackPaths).toEqual(iconOf('vscode').d)
    fireEvent.click(screen.getByText(tOf(t, 'cursor')))
    await waitFor(() => {
      expect(itemRows()).toHaveLength(0)
    })
    await waitFor(() => {
      expect(screen.getByLabelText(t('open.title', { app: tOf(t, 'cursor') }))).toBeTruthy()
    })
    expect(
      screen
        .getByLabelText(t('open.title', { app: tOf(t, 'cursor') }))
        .querySelector('img')
        ?.getAttribute('src'),
    ).toBe(ICON_CURSOR)
    cleanup()

    const afterHeader = await resolveWorkspace(mounted)
    const afterHeaderChildren = afterHeader[0]!.children ?? []
    expect(actionById(afterHeaderChildren, 'editor:cursor').icon).toEqual({
      key: editorMenuIconKey('cursor', 'default'),
      src: ICON_CURSOR,
    })
    expect(actionById(afterHeaderChildren, 'editor:vscode').icon).toEqual({
      key: editorMenuIconKey('vscode', 'regular'),
    })
    expect(workspaceIconRender(mounted, actionById(afterHeaderChildren, 'editor:vscode')).fallbackPaths).toEqual(
      iconOf('vscode').d,
    )
    const sessionAfterHeader = await resolveSession(mounted, 'session')
    expect(actionById(sessionAfterHeader[0]!.children!, 'editor:cursor').icon).toEqual({
      key: editorMenuIconKey('cursor', 'default'),
      src: ICON_CURSOR,
    })
    expect(actionById(sessionAfterHeader[0]!.children!, 'editor:vscode').icon).toEqual({
      key: editorMenuIconKey('vscode', 'regular'),
    })

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    const serviceAfterHeader = snapshotMenu(LIST.length)
    expect(serviceAfterHeader.selected).toEqual([tOf(t, 'cursor')])
    expect(serviceAfterHeader.mainLabel).toBe(t('open.title', { app: tOf(t, 'cursor') }))
    expect(serviceAfterHeader.mainIconSrc).toBe(ICON_CURSOR)
    cleanup()

    await actionById(afterHeaderChildren, 'editor:ghostty').run?.()
    const afterWorkspace = await resolveWorkspace(mounted)
    const afterWorkspaceChildren = afterWorkspace[0]!.children ?? []
    expect(actionById(afterWorkspaceChildren, 'editor:ghostty').icon).toEqual({
      key: editorMenuIconKey('ghostty', 'default'),
    })
    expect(actionById(afterWorkspaceChildren, 'editor:cursor').icon).toEqual({
      key: editorMenuIconKey('cursor', 'regular'),
      src: ICON_CURSOR,
    })
    const sessionAfterWorkspace = await resolveSession(mounted, 'sessionHeader')
    expect(actionById(sessionAfterWorkspace[0]!.children!, 'editor:ghostty').icon).toEqual({
      key: editorMenuIconKey('ghostty', 'default'),
    })
    expect(actionById(sessionAfterWorkspace[0]!.children!, 'editor:cursor').icon).toEqual({
      key: editorMenuIconKey('cursor', 'regular'),
      src: ICON_CURSOR,
    })

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    const serviceAfterWorkspace = snapshotMenu(LIST.length)
    expect(serviceAfterWorkspace.selected).toEqual([tOf(t, 'ghostty')])
    expect(serviceAfterWorkspace.mainLabel).toBe(t('open.title', { app: tOf(t, 'ghostty') }))
    expect(serviceAfterWorkspace.mainIconSrc).toBeNull()
    expect(serviceAfterWorkspace.mainFallbackPaths).toEqual(iconOf('ghostty').d)
    cleanup()

    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    const headerAfterWorkspace = snapshotMenu(LIST.length)
    expect(headerAfterWorkspace.selected).toEqual([tOf(t, 'ghostty')])
    expect(headerAfterWorkspace.mainLabel).toBe(t('open.title', { app: tOf(t, 'ghostty') }))
    cleanup()

    expect(getItem).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))).toHaveLength(1)
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(2)
    await mounted.root.fiber.dispose()
  })

  it('打开失败不跨菜单更新默认项：会话头保持行内错误与菜单打开，工作区 notify 既有文案，复用菜单仍指向原默认项', async () => {
    const calls = stubFetch({
      installed: [
        { id: 'cursor', default: false, icon: null },
        { id: 'zed', default: true, icon: null },
      ],
      openEditor: { status: 502, code: 'launch-failed' },
    })
    const mounted = await mountPlugin()
    const t = mounted.t
    const onError = vi.fn()

    render(createElement(OpenInAppMenu, { path: TARGET.path, t, onError }))
    await openCard(t)
    fireEvent.click(screen.getByText(tOf(t, 'cursor')))
    await waitFor(() => {
      expect(screen.getByText(t('error.launch-failed'))).toBeTruthy()
    })
    expect(itemRows().length).toBeGreaterThan(0)
    expect(selectedTexts()).toEqual([tOf(t, 'zed')])
    expect(mainButton().getAttribute('aria-label')).toBe(t('open.error'))
    expect(onError).toHaveBeenCalledTimes(1)
    expect(String(onError.mock.calls[0]![0])).toBe(t('error.launch-failed'))
    cleanup()

    const actions = await resolveWorkspace(mounted)
    const actionChildren = actions[0]!.children ?? []
    expect(actionById(actionChildren, 'editor:zed').icon?.key).toBe(editorMenuIconKey('zed', 'default'))
    expect(actionById(actionChildren, 'editor:cursor').icon?.key).toBe(editorMenuIconKey('cursor', 'regular'))
    await actionById(actionChildren, 'editor:cursor').run?.()
    expect(mounted.contextMenus.notify).toHaveBeenCalledTimes(1)
    expect(mounted.contextMenus.notify.mock.calls[0]![0]).toBe(t('error.launch-failed'))
    const afterWorkspaceFailure = await resolveWorkspace(mounted)
    const afterFailureChildren = afterWorkspaceFailure[0]!.children ?? []
    expect(actionById(afterFailureChildren, 'editor:zed').icon?.key).toBe(editorMenuIconKey('zed', 'default'))
    expect(actionById(afterFailureChildren, 'editor:cursor').icon?.key).toBe(editorMenuIconKey('cursor', 'regular'))

    const sessionActions = await resolveSession(mounted, 'session')
    expect(actionById(sessionActions[0]!.children!, 'editor:zed').icon?.key).toBe(editorMenuIconKey('zed', 'default'))
    await actionById(sessionActions[0]!.children!, 'editor:cursor').run?.()
    expect(mounted.contextMenus.notify).toHaveBeenCalledTimes(2)
    expect(mounted.contextMenus.notify.mock.calls[1]![0]).toBe(t('error.launch-failed'))
    const sessionAfterFailure = await resolveSession(mounted, 'sessionHeader')
    expect(actionById(sessionAfterFailure[0]!.children!, 'editor:zed').icon?.key).toBe(
      editorMenuIconKey('zed', 'default'),
    )
    expect(actionById(sessionAfterFailure[0]!.children!, 'editor:cursor').icon?.key).toBe(
      editorMenuIconKey('cursor', 'regular'),
    )

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    expect(selectedTexts()).toEqual([tOf(t, 'zed')])
    expect(snapshotMenu(2).mainLabel).toBe(t('open.title', { app: tOf(t, 'zed') }))
    cleanup()

    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(3)
    await mounted.root.fiber.dispose()
  })
})

describe('配置门控集成：两菜单开关独立与设置卡可访问', () => {
  it('工作区 OR 门：只关工作区开关仍保留复制行贡献，三开关全关才注销；设置卡仍注册/渲染并可恢复', async () => {
    stubFetch({ installed: ['cursor', 'terminal'] })
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true })
    const t = mounted.t
    const editorIds = ['editor:cursor', 'editor:terminal']

    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    const initiallyResolved = await activeWorkspaceActions(mounted)
    expect(initiallyResolved.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(initiallyResolved[0]!.children?.map((action) => action.id)).toEqual(editorIds)

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: true })
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    const copyOnly = await activeWorkspaceActions(mounted)
    expect(copyOnly.map((action) => action.id)).toEqual(['copy-path'])
    expect(copyOnly[0]!.separatorBefore).toBe(true)
    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    expect(itemTexts()).toEqual([tOf(t, 'cursor'), tOf(t, 'terminal'), t('menu.item.copyPath')])
    cleanup()

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    expect((await activeWorkspaceActions(mounted)).map((action) => action.id)).toEqual(['openWith', 'copy-path'])

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(activeWorkspaceContributions(mounted)).toEqual([])
    expect(await activeWorkspaceActions(mounted)).toEqual([])
    expect(mounted.root.get(OPEN_IN_EDITOR_MENU_SERVICE)).toBeDefined()

    const cardInjections = mounted.slots.injections.filter((injection) => injection.slot === PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(cardInjections).toHaveLength(1)
    expect(cardInjections[0]!.disposed).toBe(false)
    const cardRegistrations = mounted.slots.registrations.filter(
      (registration) => registration.slot === PLUGINS_BUNDLE_CONFIG_SLOT,
    )
    expect(cardRegistrations).toHaveLength(1)
    expect(cardRegistrations[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })
    expect(cardRegistrations[0]!.component).toBeTypeOf('function')

    const offValue = { showMenuItems: false, showWorkspaceMenu: false, showCopyDirectory: false }
    const cardActions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const cardState: ConfigCardState = {
      status: 'ready',
      value: offValue,
      writable: true,
      dirty: false,
      saving: false,
      failed: false,
      invalid: false,
      field: (field) => ({
        text: String(offValue[field as keyof typeof offValue] ?? ''),
        overridden: false,
        invalid: false,
      }),
    }
    render(createElement(SettingsCard, { state: cardState, actions: cardActions, t }))
    const switches = screen.getAllByRole('switch')
    expect(switches).toHaveLength(3)
    expect(switches.map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false'])
    fireEvent.click(switches[0]!)
    expect(cardActions.edit).toHaveBeenCalledWith('showMenuItems', true)
    cleanup()

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    expect((await activeWorkspaceActions(mounted)).map((action) => action.id)).toEqual(['openWith', 'copy-path'])

    await mounted.root.fiber.dispose()
  })

  it('会话开关独立摘挂两个会话目标：重开后恢复可解析，无关设置变化不重挂，工作区开关不影响会话', async () => {
    stubFetch({ installed: ['cursor', 'terminal'] })
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true })
    const sessionKeys = [`session:${SESSION_MENU_CONTRIBUTION_ID}`, `sessionHeader:${SESSION_MENU_CONTRIBUTION_ID}`]
    const workspaceKey = `workspace:${WORKSPACE_MENU_CONTRIBUTION_ID}`
    expect(mounted.contextMenus.activeKeys().sort()).toEqual([...sessionKeys, workspaceKey].sort())
    expect(mounted.contextMenus.registrations).toHaveLength(3)
    const workspaceRecord = mounted.contextMenus.registrations.find((record) => record.target === 'workspace')!
    const sessionRecords = mounted.contextMenus.registrations.filter((record) => record.target !== 'workspace')

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: false })
    for (const record of sessionRecords) expect(record.dispose).toHaveBeenCalledTimes(1)
    expect(workspaceRecord.active).toBe(true)
    expect(workspaceRecord.dispose).not.toHaveBeenCalled()
    expect(mounted.contextMenus.activeKeys().sort()).toEqual([workspaceKey])

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(mounted.contextMenus.activeKeys()).toEqual([])
    expect(mounted.contextMenus.registrations).toHaveLength(3)

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(mounted.contextMenus.registrations).toHaveLength(5)
    expect(mounted.contextMenus.activeKeys().sort()).toEqual(sessionKeys.sort())
    expect((await resolveSession(mounted, 'session')).map((action) => action.id)).toEqual(['openWith'])
    expect((await resolveSession(mounted, 'sessionHeader')).map((action) => action.id)).toEqual(['openWith'])

    mounted.scope.setValue({
      showMenuItems: true,
      showWorkspaceMenu: false,
      showCopyDirectory: false,
      showWorkspaceEditorRows: false,
    })
    expect(mounted.contextMenus.registrations).toHaveLength(5)

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(mounted.contextMenus.activeKeys().sort()).toEqual([...sessionKeys, workspaceKey].sort())
    await mounted.root.fiber.dispose()
  })
})

describe('会话入口集成：cwd 晚到、官方风格共存与卸载生命周期', () => {
  it('会话贡献 observe 暴露会话列表源；cwd 晚到后按最新 cwd 解析并打开', async () => {
    const calls = stubFetch({ installed: ['cursor', 'terminal'], openEditor: 'ok' })
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true }, {})
    const sessionRegistration = mounted.contextMenus.registrations.find(
      (record) => record.target === 'session' && record.contribution.id === SESSION_MENU_CONTRIBUTION_ID,
    )!
    const sources =
      (sessionRegistration.contribution as ContextMenuContribution<'session'>).observe?.(SESSION_TARGET) ?? []
    expect(sources).toContain(mounted.sessions.list)
    expect(sources.some((source) => source !== mounted.sessions.list)).toBe(true)

    await expect(resolveSession(mounted, 'session')).resolves.toEqual([])
    await expect(resolveSession(mounted, 'sessionHeader')).resolves.toEqual([])
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))).toHaveLength(0)

    mounted.sessions.setCwd(SESSION_ID, '/ws/late-session')
    const actions = await resolveSession(mounted, 'session')
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(actions[0]!.children?.map((action) => action.id)).toEqual(['editor:cursor', 'editor:terminal'])
    expect(actions[1]!.separatorBefore).toBe(true)
    const headerActions = await resolveSession(mounted, 'sessionHeader')
    expect(headerActions[0]!.separatorBefore).toBe(true)
    expect(headerActions[0]!.children?.map((action) => action.id)).toEqual(['editor:cursor', 'editor:terminal'])
    expect(headerActions[1]!.separatorBefore).toBe(true)

    await actionById(actions[0]!.children!, 'editor:cursor').run?.()
    const openCalls = calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))
    expect(openCalls).toHaveLength(1)
    expect(JSON.parse(String(openCalls[0]!.init?.body))).toEqual({
      editorId: 'cursor',
      cwd: '/ws/late-session',
    })
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))).toHaveLength(1)
    await mounted.root.fiber.dispose()
  })

  it('同 order 500 的官方风格贡献与本包会话贡献同时注册：均被接受且互不覆盖，开关只摘挂本包', async () => {
    stubFetch({ installed: ['cursor'] })
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true })
    const officialSession: ContextMenuContribution<'session'> = {
      id: 'ui-open-in-app.openWith',
      target: 'session',
      order: 500,
      resolve: async () => [{ id: 'official-session-open', label: '打开方式（官方）' }],
    }
    const officialHeader: ContextMenuContribution<'sessionHeader'> = {
      id: 'ui-open-in-app.openWith',
      target: 'sessionHeader',
      order: 500,
      resolve: async () => [{ id: 'official-header-open', label: '打开方式（官方）' }],
    }
    const disposeOfficialSession = mounted.contextMenus.impl.register(officialSession)
    const disposeOfficialHeader = mounted.contextMenus.impl.register(officialHeader)

    for (const target of ['session', 'sessionHeader'] as const) {
      const active = mounted.contextMenus.activeFor(target)
      expect(active.map((contribution) => contribution.id).sort()).toEqual(
        [SESSION_MENU_CONTRIBUTION_ID, 'ui-open-in-app.openWith'].sort(),
      )
      expect(active.map((contribution) => contribution.order)).toEqual([500, 500])
    }
    expect((await resolveSession(mounted, 'session')).map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect((await resolveSession(mounted, 'sessionHeader')).map((action) => action.id)).toEqual([
      'openWith',
      'copy-path',
    ])
    await expect(officialSession.resolve(SESSION_TARGET, new AbortController().signal)).resolves.toEqual([
      { id: 'official-session-open', label: '打开方式（官方）' },
    ])
    await expect(officialHeader.resolve(SESSION_HEADER_TARGET, new AbortController().signal)).resolves.toEqual([
      { id: 'official-header-open', label: '打开方式（官方）' },
    ])

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: false })
    for (const target of ['session', 'sessionHeader'] as const) {
      expect(mounted.contextMenus.activeFor(target).map((contribution) => contribution.id)).toEqual([
        'ui-open-in-app.openWith',
      ])
    }

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: true })
    for (const target of ['session', 'sessionHeader'] as const) {
      expect(
        mounted.contextMenus
          .activeFor(target)
          .map((contribution) => contribution.id)
          .sort(),
      ).toEqual([SESSION_MENU_CONTRIBUTION_ID, 'ui-open-in-app.openWith'].sort())
    }
    disposeOfficialSession()
    disposeOfficialHeader()
    await mounted.root.fiber.dispose()
  })

  it('卸载后旧会话动作失效且不重挂；同一编辑器并发重复点击只启动一次', async () => {
    const openGate = deferred<void>()
    const calls: FetchCall[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL, init?: RequestInit) => {
        const target = String(url)
        calls.push({ url: target, init })
        if (target.includes(OPEN_IN_EDITOR_API.editors)) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              editors: [
                { id: 'cursor', name: 'cursor', resolved: '/usr/local/bin/cursor', default: false, icon: null },
              ],
            }),
          } as unknown as Response
        }
        if (target.includes(OPEN_IN_EDITOR_API.openEditor)) {
          await openGate.promise
          return { ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response
        }
        throw new Error(`unexpected fetch: ${target}`)
      }),
    )
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true })
    const actions = await resolveSession(mounted, 'session')
    const editorAction = actionById(actions[0]!.children!, 'editor:cursor')
    const first = Promise.resolve(editorAction.run!())
    const second = Promise.resolve(editorAction.run!())
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(1)
    openGate.resolve()
    await Promise.all([first, second])
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(1)
    expect(mounted.contextMenus.notify).not.toHaveBeenCalled()

    const sessionRecord = mounted.contextMenus.registrations.find(
      (record) => record.target === 'session' && record.contribution.id === SESSION_MENU_CONTRIBUTION_ID,
    )!
    const registeredCount = mounted.contextMenus.registrations.length
    await mounted.root.fiber.dispose()
    expect(sessionRecord.active).toBe(false)
    await editorAction.run!()
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(1)
    expect(mounted.contextMenus.notify).not.toHaveBeenCalled()
    await expect(
      (sessionRecord.contribution as ContextMenuContribution<'session'>).resolve(
        SESSION_TARGET,
        new AbortController().signal,
      ),
    ).resolves.toEqual([])

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: false })
    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(mounted.contextMenus.registrations).toHaveLength(registeredCount)
  })
})
