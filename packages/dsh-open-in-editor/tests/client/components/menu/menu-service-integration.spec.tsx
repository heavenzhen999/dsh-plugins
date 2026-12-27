// @vitest-environment jsdom
/**
 * 菜单、服务面与配置门控集成测试：会话头菜单、经 `openInEditorMenu` 服务复用的菜单与工作区贡献
 * 共享同一最终列表/顺序/默认项/图标；两菜单开关独立，工作区关闭时整块贡献消失且设置卡仍可访问。
 */
import { createElement, type ComponentType } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Context } from '@deepseek-ai/cordis'
import {
  CONTEXT_MENU_ICON_SLOT,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  type ConfigCardActions,
  type ConfigCardState,
  type ContextMenuAction,
  type ContextMenuContribution,
  type ContextMenuTargetKind,
  type ContextMenusLike,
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
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import { APP_LABEL_KEY } from '../../../../src/client/components/menu/app-labels.ts'
import { iconOf } from '../../../../src/client/components/menu/icon-paths.ts'
import {
  COPY_PATH_MENU_ICON_KEY,
  editorMenuIconKey,
} from '../../../../src/client/components/menu/context-menu-register.ts'
import { OpenInAppMenu } from '../../../../src/client/components/menu/open-in-app-menu.tsx'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'

const TARGET: WorkspaceMenuTarget = {
  workspaceId: 'workspace-1',
  path: '/ws/dsh-plugins',
  displayTitle: 'workspace',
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

interface ContributionRecord {
  readonly contribution: ContextMenuContribution<'workspace'>
  active: boolean
  readonly dispose: () => void
}

function makeContextMenus() {
  const registrations: ContributionRecord[] = []
  const activeIds = new Set<string>()
  const notify = vi.fn<(text: string, success?: boolean) => void>()
  const impl: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      const entry = contribution as unknown as ContextMenuContribution<'workspace'>
      if (activeIds.has(entry.id)) throw new Error(`重复的上下文菜单贡献 id：${entry.id}`)
      activeIds.add(entry.id)
      const record: ContributionRecord = {
        contribution: entry,
        active: true,
        dispose: () => {
          if (!record.active) return
          record.active = false
          activeIds.delete(entry.id)
        },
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
    activeContributions: (): ContextMenuContribution<'workspace'>[] =>
      registrations.filter((record) => record.active).map((record) => record.contribution),
  }
}

interface MountedPlugin {
  readonly root: Context
  readonly Face: OpenInEditorMenuFace['OpenInAppMenu']
  readonly scope: ReturnType<typeof makeScope>
  readonly locale: ReturnType<typeof makeLocale>
  readonly slots: ReturnType<typeof makeSlots>
  readonly contextMenus: ReturnType<typeof makeContextMenus>
  readonly t: Translate
}

async function mountPlugin(
  initial: Record<string, unknown> = { showMenuItems: true, showWorkspaceMenu: true },
): Promise<MountedPlugin> {
  const scope = makeScope(initial)
  const locale = makeLocale('zh')
  const slots = makeSlots()
  const contextMenus = makeContextMenus()
  const root = new Context()
  await root.plugin({
    name: 'fake-slots',
    inject: [],
    apply: (ctx: Context) => ctx.provide('slots', slots.slots),
  })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', { list: { getSnapshot: () => ({ items: [] }) } }),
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
  return { root, Face: face.OpenInAppMenu, scope, locale, slots, contextMenus, t: locale.bind(NS) }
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
  return mounted.contextMenus.activeContributions()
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

  it('会话头菜单、工作区贡献与经服务复用的菜单：同列表/顺序/默认项/内联与回落图标（多编辑器族与终端同现）', async () => {
    const calls = stubFetch({ installed: LIST })
    const mounted = await mountPlugin()
    const t = mounted.t
    const editorTexts = LIST.map((entry) => tOf(t, entry.id))
    const defaultEntry = LIST.find((entry) => entry.default === true)!
    const expectedSrcs = LIST.map((entry) => entry.icon ?? null)
    const expectedFallbackPaths = LIST.map((entry) =>
      entry.icon === null || entry.icon === undefined ? iconOf(entry.id).d : [],
    )
    const expectedIds = [...LIST.map((entry) => `editor:${entry.id}`), 'copy-path']

    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    const header = snapshotMenu(LIST.length)
    cleanup()

    const actions = await resolveWorkspace(mounted)
    expect(actions.map((action) => action.id)).toEqual(expectedIds)
    expect(actions.slice(0, LIST.length).map((action) => action.label)).toEqual(
      LIST.map((entry) => t('open.workspaceIn', { name: tOf(t, entry.id) })),
    )
    expect(actions.at(-1)?.label).toBe(t('menu.item.copyPath'))
    expect(actions.at(-1)?.icon?.key).toBe(COPY_PATH_MENU_ICON_KEY)
    expect(actions.at(-1)?.failureLabel).toBe(t('copyPath.failed'))
    expect(
      actions
        .slice(0, LIST.length)
        .filter((action) => action.icon?.key.includes('.default.'))
        .map((action) => action.id),
    ).toEqual([`editor:${defaultEntry.id}`])

    for (const [index, entry] of LIST.entries()) {
      const action = actions[index]!
      expect(action.icon?.key).toBe(editorMenuIconKey(entry.id, entry.default === true ? 'default' : 'regular'))
      if (entry.icon === null || entry.icon === undefined) {
        expect('src' in (action.icon ?? {})).toBe(false)
      } else {
        expect(action.icon?.src).toBe(entry.icon)
      }
      const rendered = workspaceIconRender(mounted, action)
      expect(rendered.src).toBe(entry.icon ?? null)
      expect(rendered.fallbackPaths).toEqual(expectedFallbackPaths[index])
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
    expect(actionById(afterHeader, 'editor:cursor').icon).toEqual({
      key: editorMenuIconKey('cursor', 'default'),
      src: ICON_CURSOR,
    })
    expect(actionById(afterHeader, 'editor:vscode').icon).toEqual({ key: editorMenuIconKey('vscode', 'regular') })
    expect(workspaceIconRender(mounted, actionById(afterHeader, 'editor:vscode')).fallbackPaths).toEqual(
      iconOf('vscode').d,
    )

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    const serviceAfterHeader = snapshotMenu(LIST.length)
    expect(serviceAfterHeader.selected).toEqual([tOf(t, 'cursor')])
    expect(serviceAfterHeader.mainLabel).toBe(t('open.title', { app: tOf(t, 'cursor') }))
    expect(serviceAfterHeader.mainIconSrc).toBe(ICON_CURSOR)
    cleanup()

    await actionById(afterHeader, 'editor:ghostty').run?.()
    const afterWorkspace = await resolveWorkspace(mounted)
    expect(actionById(afterWorkspace, 'editor:ghostty').icon).toEqual({
      key: editorMenuIconKey('ghostty', 'default'),
    })
    expect(actionById(afterWorkspace, 'editor:cursor').icon).toEqual({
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
    expect(actionById(actions, 'editor:zed').icon?.key).toBe(editorMenuIconKey('zed', 'default'))
    expect(actionById(actions, 'editor:cursor').icon?.key).toBe(editorMenuIconKey('cursor', 'regular'))
    await actionById(actions, 'editor:cursor').run?.()
    expect(mounted.contextMenus.notify).toHaveBeenCalledTimes(1)
    expect(mounted.contextMenus.notify.mock.calls[0]![0]).toBe(t('error.launch-failed'))
    const afterWorkspaceFailure = await resolveWorkspace(mounted)
    expect(actionById(afterWorkspaceFailure, 'editor:zed').icon?.key).toBe(editorMenuIconKey('zed', 'default'))
    expect(actionById(afterWorkspaceFailure, 'editor:cursor').icon?.key).toBe(editorMenuIconKey('cursor', 'regular'))

    render(createElement(mounted.Face, { path: TARGET.path }))
    await openCard(t)
    expect(selectedTexts()).toEqual([tOf(t, 'zed')])
    expect(snapshotMenu(2).mainLabel).toBe(t('open.title', { app: tOf(t, 'zed') }))
    cleanup()

    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(2)
    await mounted.root.fiber.dispose()
  })
})

describe('配置门控集成：两菜单开关独立与设置卡可访问', () => {
  it('工作区关闭 → 整块贡献（含复制目录）消失且会话头保留；会话头关闭 → 工作区保留；双关时设置卡仍注册/渲染并可恢复', async () => {
    stubFetch({ installed: ['cursor', 'terminal'] })
    const mounted = await mountPlugin({ showMenuItems: true, showWorkspaceMenu: true })
    const t = mounted.t
    const headerInjections = (): SlotInjection[] =>
      mounted.slots.injections.filter((injection) => injection.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)
    const activeHeader = (): SlotInjection[] => headerInjections().filter((injection) => !injection.disposed)
    const expectedActions = ['editor:cursor', 'editor:terminal', 'copy-path']

    expect(activeHeader()).toHaveLength(1)
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    expect((await activeWorkspaceActions(mounted)).map((action) => action.id)).toEqual(expectedActions)

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: false })
    expect(activeWorkspaceContributions(mounted)).toEqual([])
    expect(await activeWorkspaceActions(mounted)).toEqual([])
    expect(activeHeader()).toHaveLength(1)
    render(createElement(OpenInAppMenu, { path: TARGET.path, t }))
    await openCard(t)
    expect(itemTexts()).toEqual([tOf(t, 'cursor'), tOf(t, 'terminal'), t('menu.item.copyPath')])
    cleanup()

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: true })
    expect(activeHeader()).toHaveLength(0)
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    expect((await activeWorkspaceActions(mounted)).map((action) => action.id)).toEqual(expectedActions)

    mounted.scope.setValue({ showMenuItems: false, showWorkspaceMenu: false })
    expect(activeHeader()).toHaveLength(0)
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

    const offValue = { showMenuItems: false, showWorkspaceMenu: false }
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
    expect(switches).toHaveLength(2)
    expect(switches.map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'false'])
    fireEvent.click(switches[0]!)
    expect(cardActions.edit).toHaveBeenCalledWith('showMenuItems', true)
    cleanup()

    mounted.scope.setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(activeHeader()).toHaveLength(1)
    expect(activeWorkspaceContributions(mounted)).toHaveLength(1)
    expect((await activeWorkspaceActions(mounted)).map((action) => action.id)).toEqual(expectedActions)

    await mounted.root.fiber.dispose()
  })
})
