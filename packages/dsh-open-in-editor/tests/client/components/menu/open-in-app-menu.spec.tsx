// @vitest-environment jsdom
/**
 * `OpenInAppMenu` / `OpenInAppMenuSeat` 组件测试（座位件在 `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu-seat.tsx`）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { OpenInAppMenu, type OpenInAppMenuProps } from '../../../../src/client/components/menu/open-in-app-menu.tsx'
import {
  OpenInAppMenuSeat,
  type OpenInAppMenuSeatProps,
} from '../../../../src/client/components/menu/open-in-app-menu-seat.tsx'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import { setSessionCwd, setWorkspacePathDeps } from '../../../../src/client/behaviors/session-path.ts'
import { APP_LABEL_KEY } from '../../../../src/client/components/menu/app-labels.ts'
import { en, zh } from '../../../../src/client/i18n/index.ts'
import { OPEN_IN_EDITOR_API } from '../../../../src/shared/protocol.ts'

const clipboard = vi.hoisted(() => ({ ok: true, last: '' }))

vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    writeClipboard: async (text: string): Promise<boolean> => {
      clipboard.last = text
      return clipboard.ok
    },
  }
})

const t = (key: string, params?: Record<string, string | number | undefined>): string => {
  let text = (zh as Record<string, string>)[key] ?? key
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value ?? `{${name}}`))
  }
  return text
}

const tEn = (key: string, params?: Record<string, string | number | undefined>): string => {
  let text = (en as Record<string, string>)[key] ?? key
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value ?? `{${name}}`))
  }
  return text
}

const tOf = (id: string): string => t(APP_LABEL_KEY[id] ?? `app.${id}`)

interface InstalledFixture {
  id: string
  default?: boolean
  icon?: string | null
}

interface WireEntry {
  id: string
  name: string
  resolved: string
  default: boolean
  icon: string | null
}

const installedOf = (entry: string | InstalledFixture): WireEntry => {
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
    installed?: readonly (string | InstalledFixture)[] | 'fail'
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
        if (routes.installed === 'fail')
          return Promise.resolve({ ok: false, status: 500, json: async () => ({}) } as unknown as Response)
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ editors: [...(routes.installed ?? [])].map(installedOf) }),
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

const openEditorCalls = (calls: Array<{ url: string; init: RequestInit | undefined }>) =>
  calls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))

/** 服务端最终列表原样对应的行文案（顺序即列表顺序）。 */
const textsOf = (entries: readonly (string | InstalledFixture)[]): string[] =>
  entries.map((entry) => tOf(typeof entry === 'string' ? entry : entry.id))

function renderMenu(overrides: Partial<OpenInAppMenuProps> = {}): ReturnType<typeof render> {
  return render(<OpenInAppMenu path="/ws/dsh-plugins" t={t} {...overrides} />)
}

async function renderSettled(): Promise<void> {
  await waitFor(() => {
    expect(screen.queryByLabelText(t('menu.toggle'))).not.toBeNull()
  })
}

function openCard(): void {
  fireEvent.click(screen.getByLabelText(t('menu.toggle')))
}

async function openCardSettled(): Promise<void> {
  await renderSettled()
  openCard()
}

/** 卡片内全部原生项文案（按 DOM 顺序）。 */
function itemTexts(): string[] {
  return screen.queryAllByRole('menuitem').map((el) => el.textContent?.trim() ?? '')
}

function cardOpen(): boolean {
  return screen.queryAllByRole('menuitem').length > 0
}

function mainButton(): HTMLButtonElement {
  const found = screen
    .getAllByRole('button')
    .find((el) => el.getAttribute('aria-haspopup') === 'menu' && !el.hasAttribute('aria-expanded'))
  expect(found).toBeDefined()
  return found as HTMLButtonElement
}

beforeEach(() => {
  clipboard.ok = true
  clipboard.last = ''
  resetEditorsApiCache()
  window.localStorage.clear()
  setWorkspacePathDeps({})
  stubFetch({ installed: [] })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('· OpenInAppMenu · 卡片结构', () => {
  it('渲染 split button；开卡片后为「全部列表行 → 分隔线 → 复制目录行」，无任何自定义命令行', async () => {
    stubFetch({ installed: ['finder', { id: 'cursor', default: true }] })
    renderMenu()
    await renderSettled()
    const main = screen.getByLabelText(t('open.title', { app: tOf('cursor') }))
    const chevron = screen.getByLabelText(t('menu.toggle'))
    expect(main.getAttribute('aria-haspopup')).toBe('menu')
    expect(chevron.getAttribute('aria-haspopup')).toBe('menu')
    expect(chevron.getAttribute('aria-expanded')).toBe('false')
    openCard()
    expect(chevron.getAttribute('aria-expanded')).toBe('true')
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('finder'), tOf('cursor'), t('menu.item.copyPath')])
    })
    expect(screen.getAllByRole('separator')).toHaveLength(1)
    expect(itemTexts()).toHaveLength(3)
  })

  it('行序 = 服务端列表顺序（原样呈现，不重排、不按名册重算）', async () => {
    stubFetch({ installed: ['zed', 'cursor', 'finder'] })
    renderMenu({ showCopyPath: false })
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual(textsOf(['zed', 'cursor', 'finder']))
    })
    expect(itemTexts()).toEqual([tOf('zed'), tOf('cursor'), tOf('finder')])
  })

  it('A2b: 选中态取官方值 selection="fill"（上游默认 \'check\'）→ 菜单 data-selection="fill"', async () => {
    stubFetch({ installed: ['cursor'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), t('menu.item.copyPath')])
    })
    const menu = screen.getByRole('menu')
    expect(menu.getAttribute('data-selection')).toBe('fill')
    expect(menu.getAttribute('data-selection')).not.toBe('check')
  })

  it('showCopyPath={false} → 卡片中没有复制行（git-worktree 场景）', async () => {
    stubFetch({ installed: ['cursor'] })
    renderMenu({ showCopyPath: false })
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor')])
    })
    expect(screen.queryByText(t('menu.item.copyPath'))).toBeNull()
    expect(screen.queryAllByRole('separator')).toHaveLength(0)
  })

  it('名册外 id 整项跳过，不渲染、不报错', async () => {
    stubFetch({ installed: ['cursor', '__unknown__'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), t('menu.item.copyPath')])
    })
    expect(screen.queryByText('__unknown__')).toBeNull()
  })

  it('菜单行与主按钮使用条目内联图标；缺失或加载失败回落线稿', async () => {
    const cursorIcon = 'data:image/png;base64,Y3Vyc29y'
    const zedIcon = 'data:image/svg+xml;base64-emZmQ'
    const calls = stubFetch({
      installed: [
        { id: 'cursor', default: true, icon: cursorIcon },
        { id: 'zed', icon: zedIcon },
        { id: 'finder', icon: null },
      ],
    })
    const { container } = renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed'), tOf('finder'), t('menu.item.copyPath')])
    })
    const rows = screen.getAllByRole('menuitem')
    expect(rows[0]!.querySelector('img')?.getAttribute('src')).toBe(cursorIcon)
    expect(rows[1]!.querySelector('img')?.getAttribute('src')).toBe(zedIcon)
    expect(rows[2]!.querySelector('img')).toBeNull()
    expect(rows[2]!.querySelector('svg path')).not.toBeNull()
    const main = screen.getByLabelText(t('open.title', { app: tOf('cursor') }))
    expect(main.querySelector('img')?.getAttribute('src')).toBe(cursorIcon)
    for (const img of [...container.querySelectorAll('img')]) fireEvent.error(img)
    expect(container.querySelectorAll('img')).toHaveLength(0)
    for (const row of rows.slice(0, 3)) expect(row.querySelector('svg path'), '失败后行缺线稿').not.toBeNull()
    expect(main.querySelector('svg path'), '失败后主按钮缺线稿').not.toBeNull()
    expect(calls.every((call) => call.url === OPEN_IN_EDITOR_API.editors)).toBe(true)
  })

  it('卡片靠视口底部 → side=top（用 8/34/9/4/12 常量估算）', async () => {
    stubFetch({ installed: ['cursor'] })
    vi.stubGlobal('innerHeight', 200)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 150,
      bottom: 178,
      left: 0,
      right: 40,
      width: 40,
      height: 28,
      x: 0,
      y: 150,
      toJSON: () => ({}),
    } as DOMRect)
    renderMenu()
    await openCardSettled()
    const split = document.querySelector('[data-menu-side]')
    expect(split).not.toBeNull()
    expect(split!.getAttribute('data-menu-side')).toBe('top')
  })
})

describe('· OpenInAppMenu · 空态', () => {
  it('path 与 sessionId 皆缺 → 不渲染任何 DOM', async () => {
    stubFetch({ installed: ['cursor'] })
    const { container } = render(<OpenInAppMenu t={t} />)
    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('A6b: 路径解析为 null（会话不在注册表）→ 不渲染任何 DOM', async () => {
    stubFetch({ installed: ['cursor'] })
    const { container } = render(<OpenInAppMenu sessionId="missing" t={t} />)
    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('探测失败（空表）+ showCopyPath={false} → 返回 null（空态用可见列表判定）', async () => {
    stubFetch({ installed: 'fail' })
    const { container } = renderMenu({ showCopyPath: false })
    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('A1d: 探测中主按钮禁用、chevron 仍可用（可先开卡片后填充）', async () => {
    stubFetch({ installed: ['cursor'] })
    renderMenu()
    await renderSettled()
    const chevron = screen.getByLabelText(t('menu.toggle'))
    expect(chevron.hasAttribute('disabled')).toBe(false)
    openCard()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), t('menu.item.copyPath')])
    })
  })
})

describe('· OpenInAppMenu · 全量条目直接呈现（不分组、不去重）', () => {
  it('同族编辑器与终端同时安装 → 每项各成一行，顺序与服务端列表一致', async () => {
    stubFetch({ installed: ['ghostty', 'iterm', 'cursor', 'terminal', 'vscode', 'qoder'] })
    renderMenu({ showCopyPath: false })
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual(textsOf(['ghostty', 'iterm', 'cursor', 'terminal', 'vscode', 'qoder']))
    })
    for (const id of ['ghostty', 'iterm', 'cursor', 'terminal', 'vscode', 'qoder']) {
      expect(screen.getByText(tOf(id))).toBeTruthy()
    }
  })

  it.each(['cursor', 'finder', 'vscode', 'zed', 'qoder'])('单条目 %s 照常单独成行', async (id) => {
    stubFetch({ installed: [id] })
    renderMenu({ showCopyPath: false })
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf(id)])
    })
  })
})

describe('· OpenInAppMenu · 路径解析', () => {
  it('path 与 sessionId 同给 → path 优先（打开/复制同口径）', async () => {
    setWorkspacePathDeps({ lookupWorktreePath: () => '/wt/p', sessionCwd: () => '/sessions/other' })
    const calls = stubFetch({ installed: ['cursor'] })
    renderMenu({ path: '/x', sessionId: 's1' })
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('cursor')))
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({ editorId: 'cursor', cwd: '/x' })
  })

  it('只给 sessionId 且 worktree 命中 → 目标路径 = 命中路径', async () => {
    setWorkspacePathDeps({ lookupWorktreePath: () => Promise.resolve('/wt/p') })
    const calls = stubFetch({ installed: ['cursor'] })
    renderMenu({ path: undefined, sessionId: 's1' })
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('cursor')))
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({ editorId: 'cursor', cwd: '/wt/p' })
  })

  it('只给 sessionId，服务缺席 → 回落会话 cwd；不得抛错或 console.error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    setSessionCwd('s1', '/sessions/cwd')
    const calls = stubFetch({ installed: ['cursor'] })
    renderMenu({ path: undefined, sessionId: 's1' })
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('cursor')))
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({
      editorId: 'cursor',
      cwd: '/sessions/cwd',
    })
    expect(errors).not.toHaveBeenCalled()
  })

  it('A5b: lookup 抛错 / 返回非 string → 回落注入的会话 cwd 通道（不 throw）', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    setWorkspacePathDeps({
      lookupWorktreePath: () => {
        throw new Error('boom')
      },
      sessionCwd: () => '/injected/cwd',
    })
    const calls = stubFetch({ installed: ['cursor'] })
    renderMenu({ path: undefined, sessionId: 's2' })
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('cursor')))
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({
      editorId: 'cursor',
      cwd: '/injected/cwd',
    })
    expect(errors).not.toHaveBeenCalled()
  })
})

describe('· OpenInAppMenu · 复制目录行', () => {
  it('writeClipboard 返回 false → 行内错误文案，菜单保持打开', async () => {
    clipboard.ok = false
    stubFetch({ installed: ['cursor'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(t('menu.item.copyPath'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(t('menu.item.copyPath')))
    await waitFor(() => {
      expect(screen.getByText(t('copyPath.failed'))).toBeTruthy()
    })
    expect(screen.getByText(tOf('cursor'))).toBeTruthy() // 菜单保持打开
  })

  it('A11b: 复制成功 → 写剪贴板（resolvedPath）并关菜单', async () => {
    stubFetch({ installed: ['cursor'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(t('menu.item.copyPath'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(t('menu.item.copyPath')))
    await waitFor(() => {
      expect(clipboard.last).toBe('/ws/dsh-plugins')
    })
    await waitFor(() => {
      expect(cardOpen()).toBe(false)
    })
  })

  it('会话头（只给 sessionId）→ 写的是会话工作区解析结果，不是行级 path', async () => {
    const WORKTREE_HIT = '/wt/session-copy'
    setWorkspacePathDeps({ lookupWorktreePath: () => Promise.resolve(WORKTREE_HIT), sessionCwd: () => '/cwd/fallback' })
    setSessionCwd('s-copy', '/cwd/fallback')
    stubFetch({ installed: ['cursor'] })
    render(<OpenInAppMenu sessionId="s-copy" t={t} />)
    await openCardSettled()
    const row = await waitFor(() => {
      const copyRow = screen.getByText(t('menu.item.copyPath')).closest('[role="menuitem"]')
      expect(copyRow).not.toBeNull()
      return copyRow as HTMLElement
    })
    expect(itemTexts().at(-1)).toBe(t('menu.item.copyPath')) // 复制行在末尾
    expect(clipboard.last).toBe('')
    fireEvent.click(row)
    await waitFor(() => {
      expect(clipboard.last).toBe(WORKTREE_HIT)
    })
    await waitFor(() => {
      expect(cardOpen()).toBe(false)
    })
  })
})

describe('· OpenInAppMenu · 打开交互', () => {
  it('点击任一编辑器行 → POST 本包打开路由（editorId + 当前目标路径），不经任何第二通道', async () => {
    const calls = stubFetch({ installed: ['cursor', 'zed'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('zed'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('zed')))
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    const request = openEditorCalls(calls)[0]!
    expect(request.init?.method).toBe('POST')
    expect(JSON.parse(String(request.init?.body))).toEqual({ editorId: 'zed', cwd: '/ws/dsh-plugins' })
    expect(calls.every((call) => call.url.startsWith('/api/dsh-open-in-editor/'))).toBe(true)
  })

  it('打开成功 → 用返回的更新列表刷新默认标记并关菜单；不写本地记忆', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubFetch({ installed: [{ id: 'cursor', default: true }, 'zed'] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('zed'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('zed')))
    await waitFor(() => {
      expect(cardOpen()).toBe(false)
    })
    await waitFor(() => {
      expect(screen.getByLabelText(t('open.title', { app: tOf('zed') }))).toBeTruthy()
    })
    openCard()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed'), t('menu.item.copyPath')])
    })
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected.map((el) => el.textContent?.trim())).toEqual([tOf('zed')])
    expect(setItem).not.toHaveBeenCalled()
  })

  it('打开失败（502 launch-failed）→ 不关菜单、不改默认状态、行内当前语言提示 + onError 一次', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubFetch({
      installed: [{ id: 'cursor', default: true }, 'zed'],
      openEditor: { status: 502, code: 'launch-failed' },
    })
    const onError = vi.fn()
    renderMenu({ onError })
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('zed'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('zed')))
    await waitFor(() => {
      expect(screen.getByText(t('error.launch-failed'))).toBeTruthy()
    })
    expect(cardOpen()).toBe(true) // 菜单保持打开，可重试
    expect(screen.getByText(t('menu.item.copyPath'))).toBeTruthy()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(String(onError.mock.calls[0]![0])).toBe(t('error.launch-failed'))
    const row = screen.getByText(t('error.launch-failed')).closest('[role="menuitem"]')!
    expect(row.getAttribute('data-danger')).toBe('true')
    expect(row.querySelector('[data-error="true"]')).not.toBeNull()
    expect(mainButton().getAttribute('aria-label')).toBe(t('open.error'))
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected.map((el) => el.textContent?.trim())).toEqual([tOf('cursor')])
    expect(setItem).not.toHaveBeenCalled()
  })

  it('未提供 onError → 失败仅体现在组件内错误态（不抛错、不 console.error）', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    stubFetch({ installed: ['cursor'], openEditor: { status: 400, code: 'body-invalid' } })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(tOf('cursor')))
    await waitFor(() => {
      expect(screen.getByText(t('error.body-invalid'))).toBeTruthy()
    })
    expect(errors).not.toHaveBeenCalled()
  })

  it('启动进行期间重复点击被忽略（同一 inFlight 门），请求结束后可再次触发', async () => {
    const calls = stubFetch({ installed: ['cursor'], openEditor: { status: 502, code: 'launch-failed' } })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(tOf('cursor'))).toBeTruthy()
    })
    const row = screen.getByText(tOf('cursor')).closest('[role="menuitem"]')!
    fireEvent.click(row)
    fireEvent.click(row) // 同一 tick 内第二次必须被在飞门吞掉
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    await waitFor(() => {
      expect(screen.getByText(t('error.launch-failed'))).toBeTruthy() // 门已释放
    })
    fireEvent.click(screen.getAllByRole('menuitem')[0]!)
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(2)
    })
  })
})

describe('· OpenInAppMenu · 默认项取列表默认标记', () => {
  it('默认标记条目选中且主按钮指向它（不读本地存储）', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const calls = stubFetch({ installed: [{ id: 'cursor' }, { id: 'zed', default: true }] })
    renderMenu()
    const main = await waitFor(() => screen.getByLabelText(t('open.title', { app: tOf('zed') })))
    fireEvent.click(main)
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({
      editorId: 'zed',
      cwd: '/ws/dsh-plugins',
    })
    expect(getItem).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
  })

  it('无条目带默认标记 → 不回退首项：主按钮禁用、菜单无选中行但可展开', async () => {
    stubFetch({ installed: ['zed', 'cursor'] })
    renderMenu()
    await renderSettled()
    const main = mainButton()
    expect(main.disabled).toBe(true)
    openCard()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('zed'), tOf('cursor'), t('menu.item.copyPath')])
    })
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected).toHaveLength(0)
  })

  it('默认态落在服务端标记条目的行上（selection="fill" + 该行 selected）+ 主按钮指向同一项', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    stubFetch({ installed: [{ id: 'cursor' }, { id: 'zed', default: true }] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('zed'), t('menu.item.copyPath')])
    })
    expect(screen.getByRole('menu').getAttribute('data-selection')).toBe('fill')
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(selected[0]!.textContent?.trim()).toBe(tOf('zed'))
    expect(screen.getByLabelText(t('open.title', { app: tOf('zed') }))).toBeTruthy()
    expect(getItem).not.toHaveBeenCalled()
  })
})

describe('· OpenInAppMenu · 多应用共存与默认项（不分组、不去重）', () => {
  it('vscode / cursor / qoder 同装 → 全部成行，默认标记项为 qoder', async () => {
    stubFetch({ installed: [{ id: 'cursor' }, { id: 'vscode' }, { id: 'zed' }, { id: 'qoder', default: true }] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), tOf('vscode'), tOf('zed'), tOf('qoder'), t('menu.item.copyPath')])
    })
    const selected = screen.queryAllByRole('menuitem').filter((el) => el.getAttribute('data-selected') === 'true')
    expect(selected.map((el) => el.textContent?.trim())).toEqual([tOf('qoder')])
    expect(screen.getByLabelText(t('open.title', { app: tOf('qoder') }))).toBeTruthy()
  })

  it('主按钮默认编辑器就是 qoder 时同样走本包打开路由', async () => {
    const calls = stubFetch({ installed: [{ id: 'qoder', default: true }] })
    renderMenu()
    const main = await waitFor(() => screen.getByLabelText(t('open.title', { app: tOf('qoder') })))
    fireEvent.click(main)
    await waitFor(() => {
      expect(openEditorCalls(calls)).toHaveLength(1)
    })
    expect(JSON.parse(String(openEditorCalls(calls)[0]!.init?.body))).toEqual({
      editorId: 'qoder',
      cwd: '/ws/dsh-plugins',
    })
  })
})

describe('· OpenInAppMenu · 语言即时性', () => {
  it('切换语言（换 `t` 源）→ 行文案与触发器当帧重算', async () => {
    stubFetch({ installed: ['cursor'] })
    const { rerender } = render(<OpenInAppMenu path="/ws/dsh-plugins" t={t} />)
    await openCardSettled()
    expect(itemTexts()).toContain(t('menu.item.copyPath'))

    rerender(<OpenInAppMenu path="/ws/dsh-plugins" t={tEn} />)
    await waitFor(() => {
      expect(itemTexts()).toContain(tEn('menu.item.copyPath'))
    })
    expect(itemTexts()).toContain(tEn(APP_LABEL_KEY['cursor']!))

    const tTagged: typeof t = (key, params) => (key === APP_LABEL_KEY['cursor'] ? 'Cursor/xx' : tEn(key, params))
    rerender(<OpenInAppMenu path="/ws/dsh-plugins" t={tTagged} />)
    await waitFor(() => {
      expect(itemTexts()).toContain('Cursor/xx')
    })
  })
})

describe('· OpenInAppMenuSeat（槽位适配层）', () => {
  function seatProps(overrides: Record<string, unknown> = {}): OpenInAppMenuSeatProps {
    return {
      sessionId: 's1',
      useSessions: (selector: (state: { byId: Record<string, { cwd?: string }> }) => unknown) =>
        selector({ byId: { s1: { cwd: '/sessions/seat' } } }),
      t,
      openInEditorSettings: {
        getSnapshot: () => ({ status: 'ready' as const, value: { showMenuItems: true } }),
        subscribe: () => () => {},
      },
      ...overrides,
    } as unknown as OpenInAppMenuSeatProps
  }

  it('Seat 取 sessionId + 会话 cwd 写入注册表，行集合与行级场景同形（无自定义命令行）', async () => {
    stubFetch({ installed: ['cursor'] })
    render(<OpenInAppMenuSeat {...seatProps()} />)
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([tOf('cursor'), t('menu.item.copyPath')])
    })
    const { resolveWorkspacePath } = await import('../../../../src/client/behaviors/session-path.ts')
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/sessions/seat')
  })

  it('A17b: Seat 的复制行目标路径 = 会话 cwd', async () => {
    stubFetch({ installed: ['cursor'] })
    render(<OpenInAppMenuSeat {...seatProps()} />)
    await openCardSettled()
    await waitFor(() => {
      expect(screen.getByText(t('menu.item.copyPath'))).toBeTruthy()
    })
    fireEvent.click(screen.getByText(t('menu.item.copyPath')))
    await waitFor(() => {
      expect(clipboard.last).toBe('/sessions/seat')
    })
  })

  it('A17c: 会话 cwd 缺失（非会话上下文）→ Seat 不渲染', async () => {
    stubFetch({ installed: ['cursor'] })
    const { container } = render(
      <OpenInAppMenuSeat
        {...seatProps({
          useSessions: (selector: (state: { byId: Record<string, { cwd?: string }> }) => unknown) =>
            selector({ byId: {} }),
        })}
      />,
    )
    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })
})

describe('· 与最终列表同形（行集合、默认态与内联图标原样取自列表）', () => {
  const ICON = 'data:image/png;base64,QUJD'
  const LIST = [
    { id: 'vscode', icon: ICON },
    { id: 'cursor' },
    { id: 'qoder', default: true, icon: null },
    { id: 'terminal', icon: 'data:image/svg+xml;base64,REVG' },
  ] as const

  it('全量行、默认选中与图标数据 == 服务端列表原样（无分组/去重/本地记忆参与）', async () => {
    stubFetch({ installed: [...LIST] })
    renderMenu()
    await openCardSettled()
    await waitFor(() => {
      expect(itemTexts()).toEqual([...LIST.map((entry) => tOf(entry.id)), t('menu.item.copyPath')])
    })

    const rows = screen.getAllByRole('menuitem')
    expect(rows.slice(0, LIST.length).map((row) => row.querySelector('img')?.getAttribute('src') ?? null)).toEqual([
      ICON,
      null,
      null,
      'data:image/svg+xml;base64,REVG',
    ])
    const selected = rows
      .filter((row) => row.getAttribute('data-selected') === 'true')
      .map((row) => row.textContent?.trim())
    expect(selected).toEqual([tOf('qoder')])
    expect(screen.getByLabelText(t('open.title', { app: tOf('qoder') }))).toBeTruthy()

    for (const img of [...window.document.querySelectorAll('img')]) {
      expect(img.getAttribute('alt')).toBe('')
    }
  })
})
