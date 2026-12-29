// @vitest-environment jsdom
/**
 * **服务出口面**（跨包消费路径）的回归断言。
 */
import type { ComponentProps, JSX } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Context } from '@deepseek-ai/cordis'
import { apply, inject } from '../../../../src/client/index.ts'
import { NS } from '../../../../src/client/i18n/index.ts'
import {
  OPEN_IN_EDITOR_MENU_SERVICE,
  type OpenInEditorMenuFace,
} from '../../../../src/client/components/menu/service.ts'
import type { OpenInAppMenuProps } from '../../../../src/client/components/menu/open-in-app-menu.tsx'
import { APP_LABEL_KEY } from '../../../../src/client/components/menu/app-labels.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import { setSessionCwd, setWorkspacePathDeps } from '../../../../src/client/behaviors/session-path.ts'
import { OPEN_IN_EDITOR_API } from '../../../../src/shared/protocol.ts'
import { createOpenInEditorMenuFace, OpenInAppMenu } from '../../../../src/client/components/menu/open-in-app-menu.tsx'

/** 跨包消费方实际渲染的组件面（服务 face 只按契约暴露四 props 签名）。 */
type FaceComponent = (props: {
  path?: string
  sessionId?: string
  showCopyPath?: boolean
  onError?: (message: string) => void
}) => JSX.Element | null

type Face = { OpenInAppMenu: FaceComponent }

// 四 props 冻结（前置：服务面契约不扩展）

type Equal<A, B> = (<K>() => K extends A ? 1 : 2) extends <K>() => K extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

/** 契约四 props：跨插件消费方**只**传这四个。 */
type ContractProps = Pick<OpenInAppMenuProps, 'path' | 'sessionId' | 'showCopyPath' | 'onError'>
/** 包内非契约字段（槽注入面；消费方恒不传，缺省即降级）。 */
type InternalProps = Pick<OpenInAppMenuProps, 't'>

/** 冻结 ①：props 键集恒为「契约四 + 包内一」——冒出第 6 个键（如 `editorRows` / `writeClipboard`）即失败。 */
type PropsKeySetFrozen = Assert<Equal<keyof OpenInAppMenuProps, keyof (ContractProps & InternalProps)>>
/** 冻结 ②：契约四 props 全部可选（消费方不必传全，能力由组件内部提供）。 */
type ContractAllOptional = Assert<{} extends ContractProps ? true : false>
type FacePropsFrozen = Assert<Equal<ComponentProps<OpenInEditorMenuFace['OpenInAppMenu']>, OpenInAppMenuProps>>
/** 冻结 ③：服务面工厂只持 locale 参数，不再接收设置作用域。 */
type FaceFactoryParamsFrozen = Assert<Equal<Parameters<typeof createOpenInEditorMenuFace>['length'], 1>>

const dicts = new Map<string, Record<string, string>>()

const localeState = { active: 'en' }

function fakeLocale(): {
  register: (ns: string, all: Record<string, Record<string, string>>) => () => void
  bind: (ns: string) => (key: string, params?: Record<string, string | number | undefined>) => string
  getLocale: () => { active: string; revision: number }
  subscribe: (fn: () => void) => () => void
  switchTo: (locale: string) => void
} {
  const listeners = new Set<() => void>()
  let snapshot = { active: localeState.active, revision: 0 }
  const publish = (): void => {
    snapshot = { active: localeState.active, revision: snapshot.revision + 1 }
    for (const fn of listeners) fn()
  }
  return {
    register: (ns, all) => {
      for (const [locale, dict] of Object.entries(all)) dicts.set(`${ns}:${locale}`, dict)
      publish() // 字典注册推进 revision（真实现同此）
      return () => {}
    },
    bind: (ns: string) => (key: string, params?: Record<string, string | number | undefined>) => {
      const template = dicts.get(`${ns}:${snapshot.active}`)?.[key] ?? key
      if (params === undefined) return template
      return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
    },
    getLocale: () => snapshot,
    subscribe: (fn: () => void) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    switchTo: (locale: string) => {
      localeState.active = locale
      publish()
    },
  }
}

function makeScope(initial: Record<string, unknown>): {
  getSnapshot: () => Record<string, unknown>
  subscribe: (fn: () => void) => () => void
  setValue: (next: Record<string, unknown>) => void
} {
  let snapshot: Record<string, unknown> = {
    status: 'ready',
    value: initial,
    base: undefined,
    user: undefined,
    revision: 1,
    writable: true,
    mode: 'host',
  }
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => snapshot,
    subscribe: (fn: () => void) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    setValue: (next: Record<string, unknown>) => {
      snapshot = {
        status: 'ready',
        value: next,
        base: undefined,
        user: undefined,
        revision: 2,
        writable: true,
        mode: 'host',
      }
      for (const fn of listeners) fn()
    },
  }
}

const t = (key: string, params?: Record<string, string | number | undefined>): string => {
  const template = dicts.get(`${NS}:${localeState.active}`)?.[key] ?? key
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
}
const tOf = (id: string): string => t(APP_LABEL_KEY[id] ?? `app.${id}`)

const fakeSlots = {
  inject: () => () => {},
  register: () => () => {},
  spec: (_key: string): unknown => undefined,
  subscribe:
    (_key: string, _fn: () => void): (() => void) =>
    () => {},
}
const fakeSessions = { list: { getSnapshot: () => ({ items: [] }) } }
const fakeWorkspaces = { list: { getSnapshot: () => ({ items: [] }) } }

async function mountServiceFace(initial: Record<string, unknown> = { showMenuItems: true }): Promise<{
  root: Context
  Face: FaceComponent
  scope: ReturnType<typeof makeScope>
  locale: ReturnType<typeof fakeLocale>
}> {
  const scope = makeScope(initial)
  const locale = fakeLocale()
  const root = new Context()
  await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', fakeSlots) })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', fakeSessions),
  })
  await root.plugin({
    name: 'fake-workspaces',
    inject: [],
    apply: (ctx: Context) => ctx.provide('workspaces', fakeWorkspaces),
  })
  await root.plugin({ name: 'fake-locale', inject: [], apply: (ctx: Context) => ctx.provide('locale', locale) })
  await root.plugin({
    name: 'fake-settings',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', { get: () => scope }),
  })
  await root.plugin({
    name: 'ui-open-in-editor',
    inject: [...inject],
    apply: (ctx: Context) => apply(ctx),
  })
  const face = root.get(OPEN_IN_EDITOR_MENU_SERVICE) as Face | undefined
  if (face === undefined) throw new Error('openInEditorMenu service missing')
  return { root, Face: face.OpenInAppMenu, scope, locale }
}

interface InstalledFixture {
  id: string
  default?: boolean
  icon?: string | null
}

const installedOf = (
  entry: string | InstalledFixture,
): {
  id: string
  name: string
  resolved: string
  default: boolean
  icon: string | null
} => {
  const fixture = typeof entry === 'string' ? { id: entry } : entry
  return {
    id: fixture.id,
    name: fixture.id,
    resolved: `/usr/local/bin/${fixture.id}`,
    default: fixture.default ?? false,
    icon: fixture.icon ?? null,
  }
}

function stubFetch(
  routes: {
    installed?: readonly (string | InstalledFixture)[]
    openEditor?: 'ok' | { status: number; code?: string }
  } = {},
): Array<{ url: string; init: RequestInit | undefined }> {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string | URL, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, init })
      if (target.includes(OPEN_IN_EDITOR_API.editors)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            editors: [...(routes.installed ?? [])].map(installedOf),
          }),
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

/** 卡片内全部原生项文案（按 DOM 顺序）。 */
function itemTexts(): string[] {
  return screen.queryAllByRole('menuitem').map((el) => el.textContent?.trim() ?? '')
}

async function openCardSettled(): Promise<void> {
  await waitFor(() => {
    expect(screen.queryAllByLabelText(t('menu.toggle')).some((el) => el.hasAttribute('aria-expanded'))).toBe(true)
  })
  const chevron = screen.getAllByLabelText(t('menu.toggle')).find((el) => el.hasAttribute('aria-expanded'))
  expect(chevron).toBeDefined()
  fireEvent.click(chevron!)
}

function mainButton(): HTMLButtonElement | undefined {
  return screen
    .getAllByRole('button')
    .find((el) => el.getAttribute('aria-haspopup') === 'menu' && !el.hasAttribute('aria-expanded')) as
    | HTMLButtonElement
    | undefined
}

/**
 * 剪贴板替身：平台 `writeClipboard` 桩读 `navigator.clipboard?.writeText`（jsdom 无此对象 →默认「成功但不留痕」），
 * 故断言「写了什么」必须装上一份可读回的同形实现。
 */
function stubClipboard(ok = true): string[] {
  const written: string[] = []
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string): Promise<void> => {
        written.push(text)
        if (!ok) throw new Error('clipboard denied')
      },
    },
  })
  return written
}

beforeEach(() => {
  dicts.clear()
  localeState.active = 'en'
  resetEditorsApiCache()
  window.localStorage.clear()
  setWorkspacePathDeps({})
  setSessionCwd('s0', '/ws/dsh-plugins')
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('· 服务出口面 · 跨包文案（J4 缺陷）', () => {
  it('只传四 props（无 `t`）→ 编辑器名称为可读文案，且**不含 locale key 原文**', async () => {
    stubFetch({ installed: ['finder', 'vscode', 'zed'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toContain(tOf('finder'))
    })
    expect(itemTexts()).toEqual([tOf('finder'), tOf('vscode'), tOf('zed')])
    // 回归的核心断言：key 原文不得出现在渲染结果里（修复前 = `app.finder` 等）
    expect(document.body.textContent).not.toContain('app.finder')
    expect(document.body.textContent).not.toContain('app.vscode')
    expect(document.body.textContent).not.toContain('app.zed')
    await root.fiber.dispose()
  })

  it('触发器 chrome 文案同源（`menu.toggle` / `open.title` 可读，非 key 原文）', async () => {
    stubFetch({ installed: [{ id: 'finder', default: true }] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await waitFor(() => {
      expect(screen.queryByLabelText(t('menu.toggle'))).not.toBeNull()
      expect(screen.queryByLabelText(t('open.title', { app: tOf('finder') }))).not.toBeNull()
    })
    expect(screen.queryByLabelText('menu.toggle')).toBeNull()
    expect(screen.queryByLabelText('open.title')).toBeNull()
    await root.fiber.dispose()
  })

  it('F2b: 语言切换（locale 订阅唤醒）→ 触发器与卡片文案当帧重算（不是「下次渲染」）', async () => {
    stubFetch({ installed: [{ id: 'finder', default: true }] })
    const { root, Face, locale } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await waitFor(() => {
      expect(screen.queryByLabelText(t('open.title', { app: tOf('finder') }))).not.toBeNull()
    })
    locale.switchTo('zh')
    await waitFor(() => {
      expect(screen.queryByLabelText(t('open.title', { app: tOf('finder') }))).not.toBeNull()
    })
    expect(screen.queryByLabelText('open.title')).toBeNull()
    fireEvent.click(screen.getByLabelText(t('menu.toggle')))
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('finder')])
    })
    await root.fiber.dispose()
  })

  it('`locale` 服务无 `bind`（宿主裁剪）→ fail-open 回落 key 原文，不 throw、不 console.error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    dicts.clear()
    stubFetch({ installed: ['finder'] })
    const scope = makeScope({ showMenuItems: true })
    const root = new Context()
    await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', fakeSlots) })
    await root.plugin({
      name: 'fake-sessions',
      inject: [],
      apply: (ctx: Context) => ctx.provide('sessions', fakeSessions),
    })
    await root.plugin({
      name: 'fake-workspaces',
      inject: [],
      apply: (ctx: Context) => ctx.provide('workspaces', fakeWorkspaces),
    })
    await root.plugin({
      name: 'fake-settings',
      inject: [],
      apply: (ctx: Context) => ctx.provide('configForms', { get: () => scope }),
    })
    await root.plugin({
      name: 'fake-locale-bare',
      inject: [],
      apply: (ctx: Context) =>
        ctx.provide('locale', {
          register: (ns: string, all: Record<string, Record<string, string>>) => {
            for (const [loc, dict] of Object.entries(all)) dicts.set(`${ns}:${loc}`, dict)
            return () => {}
          },
        }),
    })
    await root.plugin({ name: 'ui-open-in-editor', inject: [...inject], apply: (ctx: Context) => apply(ctx) })
    const Face = (root.get(OPEN_IN_EDITOR_MENU_SERVICE) as Face | undefined)!.OpenInAppMenu
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    fireEvent.click(await waitFor(() => screen.getByLabelText('menu.toggle')))
    await waitFor(() => {
      expect(itemTexts()).toEqual(['app.finder'])
    })
    expect(errors).not.toHaveBeenCalled()
    await root.fiber.dispose()
  })
})

describe('· 服务出口面 · 行集合（同一份最终列表）', () => {
  it('行集合 = 服务端最终列表原样（含同族多应用与终端）＋复制行，无任何非名册条目', async () => {
    stubFetch({ installed: ['zed', 'finder', 'ghostty', 'iterm', 'terminal'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([
        tOf('zed'),
        tOf('finder'),
        tOf('ghostty'),
        tOf('iterm'),
        tOf('terminal'),
        t('menu.item.copyPath'),
      ])
    })
    await root.fiber.dispose()
  })

  it('设置快照里残留的旧自定义命令键 → 服务面不出任何对应条目（按未知键忽略）', async () => {
    stubFetch({ installed: ['finder'] })
    const { root, Face, scope } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('finder')])
    })
    scope.setValue({ showMenuItems: true, customCommands: [{ name: 'Qoder' }] })
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('finder')])
    })
    await root.fiber.dispose()
  })

  it('默认态取列表默认标记：服务面与另两处同一选中态表达，且不读本地存储', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    stubFetch({ installed: [{ id: 'cursor' }, { id: 'zed', default: true }] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByRole('menu').getAttribute('data-selection')).toBe('fill')
    })
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(selected[0]!.textContent?.trim()).toBe(tOf('zed'))
    expect(screen.queryByLabelText(t('open.title', { app: tOf('zed') }))).not.toBeNull()
    expect(getItem).not.toHaveBeenCalled()
    await root.fiber.dispose()
  })

  it('无条目带默认标记 → 服务面不回退首项：无选中行、主按钮禁用', async () => {
    stubFetch({ installed: ['cursor', 'zed'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed')])
    })
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected).toHaveLength(0)
    const main = mainButton()
    expect(main).toBeDefined()
    expect(main!.disabled).toBe(true)
    await root.fiber.dispose()
  })
})

describe('· 服务出口面 · 跨插件一致性（需求 4.6 / 5.1）', () => {
  it('四 props（只给 path，其余走契约缺省）→ 全量列表行原样呈现、复制行在末尾', async () => {
    const calls = stubFetch({ installed: ['vscode', 'cursor', 'qoder'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('vscode'), tOf('cursor'), tOf('qoder'), t('menu.item.copyPath')])
    })
    expect(calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors)).length).toBeGreaterThan(0)
    await root.fiber.dispose()
  })

  it('git-worktree 弹窗真实调用（path + onError，不传 showCopyPath）→ 全量列表行、末尾有复制行', async () => {
    stubFetch({ installed: ['vscode', 'cursor', 'qoder'] })
    const { root, Face } = await mountServiceFace()
    const onError = vi.fn()
    render(<Face path="/wt/branch-a" onError={onError} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('vscode'), tOf('cursor'), tOf('qoder'), t('menu.item.copyPath')])
    })
    // 末尾一行**确为复制行本体**（不只比对条数）；顺序 = 列表行 → 复制行
    const rows = screen.queryAllByRole('menuitem')
    expect(rows.at(-1)?.textContent?.trim()).toBe(t('menu.item.copyPath'))
    await root.fiber.dispose()
  })

  it('服务面打开成功 → 返回列表刷新默认标记并关菜单；不写本地存储', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubFetch({ installed: [{ id: 'cursor', default: true }, 'zed'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed')])
    })
    fireEvent.click(screen.getByText(tOf('zed')))
    await waitFor(() => {
      expect(screen.queryAllByRole('menuitem')).toHaveLength(0)
    })
    fireEvent.click(screen.getByLabelText(t('menu.toggle')))
    await waitFor(() => {
      expect(selectedText()).toBe(tOf('zed'))
    })
    expect(screen.getByLabelText(t('open.title', { app: tOf('zed') }))).toBeTruthy()
    expect(setItem).not.toHaveBeenCalled()
    await root.fiber.dispose()
  })

  it('服务面打开失败 → 保持菜单与错误态、不改默认标记', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubFetch({
      installed: [{ id: 'cursor', default: true }, 'zed'],
      openEditor: { status: 502, code: 'launch-failed' },
    })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" showCopyPath={false} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed')])
    })
    fireEvent.click(screen.getByText(tOf('zed')))
    await waitFor(() => {
      expect(screen.getByText(t('error.launch-failed'))).toBeTruthy()
    })
    expect(screen.queryAllByRole('menuitem').length).toBeGreaterThan(0)
    expect(selectedText()).toBe(tOf('cursor'))
    expect(mainButton()?.getAttribute('aria-label')).toBe(t('open.error'))
    expect(setItem).not.toHaveBeenCalled()
    await root.fiber.dispose()
  })

  it('复制行点击（四 props）→ 写入该 path 并关菜单；剪贴板能力在组件内部（不经 props 注入）', async () => {
    const written = stubClipboard()
    stubFetch({ installed: ['cursor', 'vscode'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    const row = await waitFor(() => {
      const copyRow = screen.getByText(t('menu.item.copyPath')).closest('[role="menuitem"]')
      expect(copyRow).not.toBeNull()
      return copyRow as HTMLElement
    })
    expect(written).toEqual([]) // 点击前未写
    fireEvent.click(row)
    await waitFor(() => {
      expect(written).toEqual(['/ws/dsh-plugins'])
    })
    await waitFor(() => {
      expect(screen.queryAllByRole('menuitem')).toHaveLength(0) // 成功 → 关菜单
    })
    await root.fiber.dispose()
  })

  it('写剪贴板被拒 → 行内提示、菜单保持打开、不写空串（失败语义与服务面同一份实现）', async () => {
    const written = stubClipboard(false)
    stubFetch({ installed: ['cursor'] })
    const { root, Face } = await mountServiceFace()
    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    const row = await waitFor(() => {
      const copyRow = screen.getByText(t('menu.item.copyPath')).closest('[role="menuitem"]')
      expect(copyRow).not.toBeNull()
      return copyRow as HTMLElement
    })
    fireEvent.click(row)
    await waitFor(() => {
      expect(screen.getByText(t('copyPath.failed'))).toBeTruthy()
    })
    expect(written).toEqual(['/ws/dsh-plugins']) // 尝试写入的是目标路径本身
    expect(screen.queryAllByRole('menuitem').length).toBeGreaterThan(0) // 菜单保持打开
    await root.fiber.dispose()
  })
})

function selectedText(): string | undefined {
  const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
  expect(selected).toHaveLength(1)
  return selected[0]!.textContent?.trim()
}

function iconSrcs(): (string | null)[] {
  return screen.queryAllByRole('menuitem').map((el) => el.querySelector('img')?.getAttribute('src') ?? null)
}

function iconPaths(): string[][] {
  const rows = screen.queryAllByRole('menuitem')
  for (const row of rows) for (const img of [...row.querySelectorAll('img')]) fireEvent.error(img)
  return rows.map((el) => [...el.querySelectorAll('svg path')].map((path) => path.getAttribute('d') ?? ''))
}

describe('· 会话头菜单与服务面同形（同一最终列表、默认项与图标）', () => {
  const ICON_A = 'data:image/png;base64,QWE='
  const ICON_B = 'data:image/svg+xml;base64,QmI='
  const LIST = [
    { id: 'vscode', icon: ICON_A },
    { id: 'qoder', default: true, icon: null },
    { id: 'cursor', icon: ICON_B },
    { id: 'ghostty', icon: null },
    { id: 'terminal', icon: ICON_A },
  ] as const

  it('会话头菜单与服务面：全量行、默认态与图标面逐项相同', async () => {
    stubFetch({ installed: [...LIST] })
    const { root, Face } = await mountServiceFace()

    const header = render(<OpenInAppMenu path="/ws/dsh-plugins" t={t} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([...LIST.map((entry) => tOf(entry.id)), t('menu.item.copyPath')])
    })
    expect(selectedText()).toBe(tOf('qoder'))
    const headerSrcs = iconSrcs()
    expect(headerSrcs).toEqual([ICON_A, null, ICON_B, null, ICON_A, null])
    const headerIcons = iconPaths()
    header.unmount()

    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([...LIST.map((entry) => tOf(entry.id)), t('menu.item.copyPath')])
    })
    expect(selectedText()).toBe(tOf('qoder'))
    expect(iconSrcs()).toEqual(headerSrcs)
    expect(iconPaths()).toEqual(headerIcons)
    await root.fiber.dispose()
  })
})

describe('· 服务面工厂与设置作用域解耦（需求 4.6）', () => {
  it('createOpenInEditorMenuFace 只持 locale 参数，不接收设置作用域', () => {
    expect(createOpenInEditorMenuFace.length).toBe(1)
    expect(typeof createOpenInEditorMenuFace(undefined)).toBe('function')
  })
})

describe('· 第三配置项已移除：残留旧键不隐藏服务面菜单的编辑器行（需求 4.1 / 4.2）', () => {
  it('快照残留 showWorkspaceEditorRows: false 时服务面仍呈现全部编辑器行与复制行', async () => {
    stubFetch({ installed: [{ id: 'cursor' }, { id: 'zed', default: true }] })
    const { root, Face } = await mountServiceFace({
      showMenuItems: true,
      showWorkspaceMenu: true,
      showWorkspaceEditorRows: false,
    })
    render(<Face path="/ws/dsh-plugins" />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed'), t('menu.item.copyPath')])
    })
    expect(screen.getByLabelText(t('open.title', { app: tOf('zed') }))).toBeTruthy()
    await root.fiber.dispose()
  })
})

// 类型级契约的值面落点：任一条断言为假，`tsc` 在下面这条元组标注处报错（`true` 不可赋给 `false`）。
const TYPE_CONTRACTS: [PropsKeySetFrozen, ContractAllOptional, FacePropsFrozen, FaceFactoryParamsFrozen] = [
  true,
  true,
  true,
  true,
]

describe('类型级契约（编译期断言）', () => {
  it('全部成立', () => {
    expect(TYPE_CONTRACTS.every(Boolean)).toBe(true)
  })
})
