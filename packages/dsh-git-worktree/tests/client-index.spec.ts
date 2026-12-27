// @vitest-environment jsdom
/** client-index.spec.ts：apply 装配（slot / locale / effect 序列）、hero 槽注入面的按会话武装/复用/解除与 fetch/refresh 用例。 */
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { SettingsFormScope, SettingsFormScopeSnapshot } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  CONVERSATION_HERO_OPTIONS_SLOT,
  CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  CONTEXT_MENU_ICON_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  SHELL_OVERLAY_SLOT,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { apply, type WorktreeClientContext } from '../src/client/index.ts'
import { WORKTREE_SESSION_LOOKUP_SERVICE } from '../src/client/behaviors/session-lookup.ts'
import { fetchBranches, fetchWorktrees } from '../src/client/behaviors/worktree-api.ts'
import { GIT_WORKTREE_API, type WorktreeListItem } from '../src/shared/protocol.ts'
import { NS, zh } from '../src/client/i18n/index.ts'
import {
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
} from '../src/client/components/menu/workspace-menu-contribution.ts'
import {
  FORK_ENTRY_CONTRIBUTION_ID,
  FORK_ENTRY_CONTRIBUTION_ORDER,
} from '../src/client/components/menu/fork-entry-contribution.ts'
import {
  FORK_ENTRY_MENU_ICON_KEY,
  WORKSPACE_MANAGE_MENU_ICON_KEY,
} from '../src/client/components/menu/context-menu-register.ts'
import type { ManagerModalState } from '../src/client/components/panels/manager-modal-state.ts'
import { HeroArmingSlot, type HeroArmingSlotInjected } from '../src/client/components/panels/hero-arming-slot.tsx'
import { WorktreePanel, type WorktreePanelProps } from '../src/client/components/panels/worktree-panel.tsx'
import { createElement } from 'react'

/** hero 武装槽 effect 标签（旧 DOM 注入 effect 的替代物）。 */
const HERO_EFFECT_LABEL = 'dsh-git-worktree: hero arming slot'

/** 旧 hero DOM 注入器所在目录：迁移后必须整体消失。 */
const LEGACY_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/client/components/legacy')

interface FakeSnapshotRow {
  cwd?: string
  blank?: boolean
  retainedBy?: Readonly<Record<string, number>>
}

type SessionListFace = WorktreeClientContext['sessions']['list']

interface FakeConfigForms {
  forms: NonNullable<WorktreeClientContext['configForms']>
  /** 每次 `get(namespace)` 的命名空间实参（顺序即取数顺序）。 */
  calls: string[]
  instances: SettingsFormScope<never>[]
  listeners: Array<() => void>
  push(value: Record<string, unknown>): void
}

/** `configForms` 替身：`get` 恒交回同一实例；类型面收在 `SettingsFormScope<never>`（可赋给任何 `T | undefined`）——写成 `Record<string, unknown>` 会撞 TS2322。 */
function fakeConfigForms(initial: Record<string, unknown> = {}): FakeConfigForms {
  const calls: string[] = []
  const instances: SettingsFormScope<never>[] = []
  const listeners: Array<() => void> = []
  let value = initial
  const scope: SettingsFormScope<never> = {
    getSnapshot: () => {
      const snapshot: SettingsFormScopeSnapshot<never> = {
        status: 'ready',
        base: undefined,
        user: undefined,
        writable: true,
        revision: 1,
        value: undefined,
      }
      return Object.assign(snapshot, { value })
    },
    subscribe: (listener: () => void) => {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      }
    },
    mutate: async () => true,
  }
  return {
    forms: {
      get: (namespace: string) => {
        calls.push(namespace)
        instances.push(scope)
        return scope
      },
    },
    calls,
    instances,
    listeners,
    push(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

interface CapturedAction {
  readonly id: string
  readonly label: string
  readonly icon?: { readonly key: string }
  readonly failureLabel?: string
  run?: () => void | Promise<void>
}

interface CapturedContribution {
  readonly id: string
  readonly target: string
  readonly order: number
  readonly resolve: (
    target: unknown,
    signal: AbortSignal,
  ) => readonly CapturedAction[] | Promise<readonly CapturedAction[]>
}

interface FakeMenus {
  readonly impl: { register: (contribution: unknown) => () => void; notify: (text: string, success?: boolean) => void }
  readonly registrations: Array<{ contribution: CapturedContribution; dispose: ReturnType<typeof vi.fn> }>
  readonly notify: ReturnType<typeof vi.fn>
  readonly register: ReturnType<typeof vi.fn>
}

function makeFakeContextMenus(): FakeMenus {
  const registrations: Array<{ contribution: CapturedContribution; dispose: ReturnType<typeof vi.fn> }> = []
  const notify = vi.fn()
  const register = vi.fn((contribution: unknown) => {
    const typed = contribution as CapturedContribution
    if (registrations.some((entry) => entry.contribution.id === typed.id)) {
      throw new Error(`重复注册贡献 id：${typed.id}`)
    }
    const entry = { contribution: typed, dispose: vi.fn() }
    entry.dispose.mockImplementation(() => {
      const index = registrations.indexOf(entry)
      if (index >= 0) registrations.splice(index, 1)
    })
    registrations.push(entry)
    return entry.dispose
  })
  return { impl: { register, notify }, registrations, notify, register }
}

function createFakeCtx(
  options: { contextMenus?: unknown; remoteCommands?: { execute: ReturnType<typeof vi.fn> } } = {},
) {
  const effects: Array<{ cb: () => unknown; label?: string }> = []
  const slots: Array<{ meta: Record<string, unknown>; component: (...args: never[]) => unknown }> = []
  const injectedSlots: Array<{ slot: string; register: () => unknown; dispose: ReturnType<typeof vi.fn> }> = []

  const localeRegister = vi.fn()
  const localeBind = vi.fn().mockReturnValue((key: string) => key)
  const provide = vi.fn(() => () => {})

  // `current` 是旧宿主快照可能残留的字段：仅用于断言「存在也不影响结果」，本包不读取。
  const sessionSnapshot = {
    ids: [] as string[],
    byId: {} as Record<string, FakeSnapshotRow>,
    current: undefined as string | undefined,
  }
  const fakeSession = {
    command: vi.fn().mockResolvedValue({ ok: true, value: { matched: true } }),
  }
  const fakeBinding = vi.fn().mockReturnValue({ session: fakeSession })
  const sessionList: SessionListFace = { getSnapshot: () => sessionSnapshot }
  const configForms = fakeConfigForms()

  const ctx = {
    effect: vi.fn((cb: () => unknown, label?: string) => {
      effects.push({ cb, label })
    }),
    locale: {
      register: localeRegister,
      bind: localeBind,
    },
    slots: {
      spec: vi.fn(() => undefined),
      // 宿主形态：注入面的 disposer 回收本次注册，重复回收不抛错。
      inject: vi.fn((slot: string, register: () => unknown) => {
        let inner: (() => void) | undefined
        const invoke = (): unknown => {
          const result = register()
          if (typeof result === 'function') inner = result as () => void
          return result
        }
        const dispose = vi.fn((): void => {
          inner?.()
          inner = undefined
        })
        injectedSlots.push({ slot, register: invoke, dispose })
        return dispose
      }),
      register: vi.fn((meta: Record<string, unknown>, component: (...args: never[]) => unknown) => {
        const record = { meta, component }
        slots.push(record)
        return vi.fn((): void => {
          const index = slots.indexOf(record)
          if (index >= 0) slots.splice(index, 1)
        })
      }),
    },
    configForms: configForms.forms,
    sessions: {
      list: sessionList,
      binding: fakeBinding,
      fork: vi.fn(),
    },
    workspaces: { list: { getSnapshot: () => ({ items: [] }) } },
    uiWorkspace: {
      openWorkspace: vi.fn(async (_workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void> => {
        beforeOpen?.('sess-new')
      }),
      openSession: vi.fn(),
    },
    get: vi.fn((name: string): unknown => {
      if (name === 'contextMenus') return options.contextMenus
      if (name === 'remote.commands') return options.remoteCommands
      return undefined
    }),
    get remote(): never {
      throw new Error('cannot get property "remote" without inject')
    },
    _sessionSnapshot: sessionSnapshot,
    _fakeSession: fakeSession,
    _configForms: configForms,
    _effects: effects,
    _slots: slots,
    _injectedSlots: injectedSlots,
    provide,
  }

  return ctx
}

/** 可摘除的注入面替身：dispose 既回收条目注册、也从注入清单移除（用于数活动注册条数）。 */
function installRemovableSlotInject(ctx: ReturnType<typeof createFakeCtx>): void {
  ;(ctx.slots as { inject: unknown }).inject = vi.fn((slot: string, register: () => unknown) => {
    let inner: (() => void) | undefined
    let item: { slot: string; register: () => unknown; dispose: ReturnType<typeof vi.fn> }
    const invoke = (): unknown => {
      const result = register()
      if (typeof result === 'function') inner = result as () => void
      return result
    }
    const dispose = vi.fn((): void => {
      inner?.()
      inner = undefined
      const index = ctx._injectedSlots.indexOf(item)
      if (index >= 0) ctx._injectedSlots.splice(index, 1)
    })
    item = { slot, register: invoke, dispose }
    ctx._injectedSlots.push(item)
    return dispose
  })
}

/** hero 槽注入面（要求 apply 已在同一 ctx 上跑过）：注册条目后取 `panelPropsOf(sessionId, t)`。 */
function heroPanelPropsOf(
  ctx: ReturnType<typeof createFakeCtx>,
  sessionId: string,
  t: (key: string) => string = ctx.locale.bind(NS),
): WorktreePanelProps {
  const effect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)
  expect(effect).toBeDefined()
  effect!.cb()
  const injected = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT)
  expect(injected).toBeDefined()
  injected!.register()
  const entry = ctx._slots.find((s) => (s.meta as { name?: string }).name === CONVERSATION_HERO_OPTIONS_SLOT)
  expect(entry).toBeDefined()
  return (entry!.meta.inject as () => HeroArmingSlotInjected)().panelPropsOf(sessionId, t)
}

/** apply + 字典 + hero 槽条目：旧 DOM 注入夹具捕获面板 props 的替代入口。 */
function captureHeroPanel(
  ctx: ReturnType<typeof createFakeCtx>,
  sessionId: string,
  t: (key: string) => string = ctx.locale.bind(NS),
): WorktreePanelProps {
  apply(ctx)
  ctx._effects[0].cb() // 注册 locale 字典
  return heroPanelPropsOf(ctx, sessionId, t)
}

describe('client index (apply)', () => {
  it('exports inject = [slots, locale, sessions, workspaces, configForms, uiWorkspace]', async () => {
    const mod = await import('../src/client/index.ts')
    expect(mod.inject).toEqual(['slots', 'locale', 'sessions', 'workspaces', 'configForms', 'uiWorkspace'])
    expect(mod.inject).toContain('uiWorkspace')
    expect(mod.inject).not.toContain('contextMenus')
  })

  it('apply() registers the manager modal overlay effect (shell.overlay 条目)', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const labels = ctx._effects.map((e) => e.label)
    expect(labels).toContain('dsh-git-worktree: manager modal overlay')
  })

  it('apply() wires the official settings card effect (任务 08)', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    expect(ctx._effects.map((e) => e.label)).toContain(`${NS}: settings card`)
  })

  it('apply() registers worktreeSessionLookup effect (06 service)', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    expect(ctx._effects.map((e) => e.label)).toContain(`${NS}: worktreeSessionLookup service`)
  })

  it('service effect provides the frozen face and returns the cordis disposer', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const service = ctx._effects.find((e) => e.label === `${NS}: worktreeSessionLookup service`)
    expect(service).toBeDefined()

    const disposer = service!.cb()

    expect(ctx.provide).toHaveBeenCalledTimes(1)
    expect(ctx.provide).toHaveBeenCalledWith('worktreeSessionLookup', { pathOf: expect.any(Function) })
    expect(typeof disposer).toBe('function')
  })

  it('apply() 不在顶层注入任何槽（探针已删除、徽章移入 effect、卡槽在 effect 内）', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    expect(ctx.slots.inject).not.toHaveBeenCalled()
    const badgeEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    expect(badgeEffect).toBeDefined()
    badgeEffect!.cb()
    expect(ctx.slots.inject).toHaveBeenCalledTimes(1)
    expect(ctx._injectedSlots.some((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toBe(true)
  })

  it('apply() 的 settings card effect 把卡注册进宿主按包配置槽（旧聚合子槽零注册）', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const card = ctx._effects.find((e) => e.label === `${NS}: settings card`)
    expect(card).toBeDefined()
    card!.cb()
    expect(ctx._injectedSlots.filter((s) => s.slot === PLUGINS_BUNDLE_CONFIG_SLOT)).toHaveLength(1)
    expect(ctx._injectedSlots.map((s) => s.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(ctx._effects.map((e) => e.label)).toContain(`${NS}: settings card`)
  })

  it('apply() 注册 hero 武装槽 effect（旧 DOM 注入 effect 已移除）', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    expect(ctx._effects.map((e) => e.label)).toContain(HERO_EFFECT_LABEL)
  })

  it('徽章 effect 执行后注入 conversation.session.header.actions with order -30', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const badgeEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    expect(badgeEffect).toBeDefined()
    badgeEffect!.cb()
    const headerSlot = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)
    expect(headerSlot).toBeDefined()
    headerSlot!.register()
    const entry = ctx._slots.find((s) => s.meta.name === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)
    expect(entry!.meta.id).toBe('worktree-badge')
    expect(entry!.meta.order).toBe(-30)
  })

  it('apply() registers locale dictionary (NS = dsh-git-worktree)', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const firstEffect = ctx._effects[0]
    firstEffect.cb()
    expect(ctx.locale.register).toHaveBeenCalledWith(
      NS,
      expect.objectContaining({
        zh: expect.any(Object),
        en: expect.any(Object),
      }),
    )
  })
})

describe('armWorktreeMode（v4：name 必填 + baseCommit 透传，04 模块）', () => {
  // degrade: git-worktree-remote.commands
  it('具名 + baseCommit：命令行为 `/worktree mode-on worktree/a --base feat/x` + declare', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await armWorktreeMode('worktree/a', 'feat/x')
    expect(ctx._fakeSession.command).toHaveBeenCalledTimes(1)
    expect(ctx._fakeSession.command).toHaveBeenCalledWith('/worktree mode-on worktree/a --base feat/x')
    expect(store.stateOf('sess-1').name).toBe('worktree/a')
    expect(store.stateOf('sess-1').worktree).toBe(true)
  })

  it('具名 + 无 base：命令行为 `/worktree mode-on worktree/a`（不带 --base）', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode } = captureHeroPanel(ctx, 'sess-1')
    await armWorktreeMode('worktree/a')
    expect(ctx._fakeSession.command).toHaveBeenCalledWith('/worktree mode-on worktree/a')
  })

  it('baseCommit 空串视为无 base（不拼 --base）', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode } = captureHeroPanel(ctx, 'sess-1')
    await armWorktreeMode('worktree/a', '')
    expect(ctx._fakeSession.command).toHaveBeenCalledWith('/worktree mode-on worktree/a')
  })

  it('command ok:false → reject，store 不 declare', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    ctx._fakeSession.command.mockResolvedValueOnce({ ok: false, value: { matched: false } })
    const { armWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(armWorktreeMode('worktree/a')).rejects.toThrow('armCommandFailed')
    expect(store.stateOf('sess-1').worktree).toBe(false)
  })

  it('无会话绑定 → reject armNoSession（没有可注入的对话）', async () => {
    const ctx = createFakeCtx()
    ;(ctx.sessions as unknown as { binding: unknown }).binding = vi.fn(() => undefined)
    const { armWorktreeMode } = captureHeroPanel(ctx, 'sess-1')
    await expect(armWorktreeMode('worktree/a')).rejects.toThrow('armNoSession')
  })
})

describe('armReuseMode（v3 复用武装，03 模块）', () => {
  it('happy path: mode-on reuse 行恰一次 + store.declare(name)', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armReuseMode, store } = captureHeroPanel(ctx, 'sess-1')
    await armReuseMode('/repo/.dsh/worktree/login', 'login')
    expect(ctx._fakeSession.command).toHaveBeenCalledTimes(1)
    expect(ctx._fakeSession.command).toHaveBeenCalledWith('/worktree mode-on reuse login /repo/.dsh/worktree/login')
    const state = store.stateOf('sess-1')
    expect(state.name).toBe('login')
    expect(state.worktree).toBe(true)
  })

  it('含空格路径：命令行整行原样保真', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armReuseMode } = captureHeroPanel(ctx, 'sess-1')
    await armReuseMode('/Users/My Repo/.dsh/worktree/login', 'login')
    expect(ctx._fakeSession.command).toHaveBeenCalledWith(
      '/worktree mode-on reuse login /Users/My Repo/.dsh/worktree/login',
    )
  })

  it('command ok:false → armReuseMode reject，store 不 declare', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    ctx._fakeSession.command.mockResolvedValueOnce({ ok: false, value: { matched: false } })
    const { armReuseMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(armReuseMode('/repo/.dsh/worktree/login', 'login')).rejects.toThrow('armCommandFailed')
    expect(store.stateOf('sess-1')).toEqual({
      name: undefined,
      worktree: false,
      reuseStaged: null,
      branch: null,
      base: null,
    })
  })

  it('command matched:false → reject，store 不 declare', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    ctx._fakeSession.command.mockResolvedValueOnce({ ok: true, value: { matched: false } })
    const { armReuseMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(armReuseMode('/repo/.dsh/worktree/login', 'login')).rejects.toThrow('armCommandFailed')
    expect(store.stateOf('sess-1').worktree).toBe(false)
  })
})

describe('arm / disarm via remote.commands（2.6：handler 级失败可见）', () => {
  it('remote handler error → reject 失败原因，store 不 declare', async () => {
    const execute = vi.fn().mockResolvedValueOnce({
      ok: true,
      value: {
        commandId: 'cmd-1',
        result: { kind: 'error', text: 'cannot bind the main checkout; reuse requires a task worktree checkout' },
      },
    })
    const ctx = createFakeCtx({ remoteCommands: { execute } })
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(armWorktreeMode('worktree/a')).rejects.toThrow(
      'cannot bind the main checkout; reuse requires a task worktree checkout',
    )
    expect(execute).toHaveBeenCalledWith('sess-1', '/worktree mode-on worktree/a', [])
    expect(ctx._fakeSession.command).not.toHaveBeenCalled()
    expect(store.stateOf('sess-1').worktree).toBe(false)
  })

  it('remote success → declare，且不再经 session.command', async () => {
    const execute = vi.fn().mockResolvedValueOnce({
      ok: true,
      value: { commandId: 'cmd-2', result: { kind: 'success', text: 'Worktree 模式已启用' } },
    })
    const ctx = createFakeCtx({ remoteCommands: { execute } })
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await armWorktreeMode('worktree/a', 'feat/x')
    expect(execute).toHaveBeenCalledWith('sess-1', '/worktree mode-on worktree/a --base feat/x', [])
    expect(ctx._fakeSession.command).not.toHaveBeenCalled()
    expect(store.stateOf('sess-1').name).toBe('worktree/a')
    expect(store.stateOf('sess-1').worktree).toBe(true)
  })

  it('remote matched undefined → reject armCommandFailed，不 declare', async () => {
    const execute = vi.fn().mockResolvedValueOnce({ ok: true, value: undefined })
    const ctx = createFakeCtx({ remoteCommands: { execute } })
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(armWorktreeMode('worktree/a')).rejects.toThrow('armCommandFailed')
    expect(store.stateOf('sess-1').worktree).toBe(false)
  })

  it('disarm remote handler error → reject 失败原因，store 保持原武装态', async () => {
    const execute = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, value: { commandId: 'cmd-3', result: { kind: 'success' } } })
      .mockResolvedValueOnce({
        ok: true,
        value: { commandId: 'cmd-4', result: { kind: 'error', text: 'mode-off failed' } },
      })
    const ctx = createFakeCtx({ remoteCommands: { execute } })
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const { armWorktreeMode, disarmWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await armWorktreeMode('worktree/a')
    await expect(disarmWorktreeMode()).rejects.toThrow('mode-off failed')
    expect(execute).toHaveBeenLastCalledWith('sess-1', '/worktree mode-off', [])
    expect(store.stateOf('sess-1').worktree).toBe(true)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const zhT = (key: string): string => zh[key as keyof typeof zh] ?? key

const ITEM: WorktreeListItem = {
  name: 'x',
  path: '/repo/.dsh/worktree/x',
  branch: 'x',
  head: 'abc',
  exists: true,
  dirty: false,
  state: 'working',
  managed: true,
  baseCommit: null,
  createdAt: null,
  createdBy: null,
}

describe('worktreeApi.fetchWorktrees（块 A）', () => {
  it('F-A1: 成功 — POST 到 GIT_WORKTREE_API.worktrees，body={cwd}', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [ITEM] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const list = await fetchWorktrees('/repo', zhT)
    expect(list).toEqual([ITEM])
    expect(fetchMock.mock.calls[0]![0]).toBe(GIT_WORKTREE_API.worktrees)
    const init = fetchMock.mock.calls[0]![1] as { method: string; headers: Record<string, string>; body: string }
    expect(init.method).toBe('POST')
    expect(String(init.body)).toBe(JSON.stringify({ cwd: '/repo' }))
  })

  it('F-A2: 空列表 → resolve []', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchWorktrees('/repo', zhT)).resolves.toEqual([])
  })

  it('F-A3: 成功信封坏字段 → resolve []（不抛）', async () => {
    for (const payload of [{ result: {} }, {}]) {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => payload })
      vi.stubGlobal('fetch', fetchMock)
      await expect(fetchWorktrees('/repo', zhT)).resolves.toEqual([])
    }
  })

  it('F-A4: 错误信封有 code → reject 本地化文案', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchWorktrees('/repo', zhT)).rejects.toThrow('目录不存在: /nope')
  })

  it('F-A5: 信封无 code / 非法 JSON → reject HTTP 兜底', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new SyntaxError('bad')
      },
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchWorktrees('/repo', zhT)).rejects.toThrow('请求失败（HTTP 500）')
  })

  it('F-A6: 网络错误 → 原样透传 TypeError', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchWorktrees('/repo', zhT)).rejects.toThrow('Failed to fetch')
  })
})

describe('refreshWorktrees（块 B，经 apply + dock props）', () => {
  it('F-B1: 无 cwd → resolve []，fetch 未调用，缓存保持空', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
    expect(store.getList()).toEqual({ worktreeList: [], listError: null })
  })

  it('F-B2: 成功 → resolve [item]，缓存进 store', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [ITEM] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([ITEM])
    expect(store.getList()).toEqual({ worktreeList: [ITEM], listError: null })
  })

  it('F-B3: 空列表成功 → resolve []，listError null', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { worktrees: [] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([])
    expect(store.getList().worktreeList).toEqual([])
    expect(store.getList().listError).toBeNull()
  })

  it('F-B4: 错误信封 → 本地化 listError', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx.locale.bind.mockReturnValue(zhT)
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([])
    expect(store.getList()).toEqual({ worktreeList: [], listError: '目录不存在: /nope' })
  })

  it('F-B5: 403 loopback-denied → 本地化 listError', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: { code: 'loopback-denied' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx.locale.bind.mockReturnValue(zhT)
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([])
    expect(store.getList().listError).toBe('该操作仅允许本机调用')
  })

  it('F-B6: 网络错误 → listError = 异常消息', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshWorktrees()).resolves.toEqual([])
    expect(store.getList().listError).toBe('Failed to fetch')
  })

  it('F-B7: busy 态 — in-flight 去重，同一 promise；完成后可再次请求', async () => {
    let resolveFetch!: (v: { ok: boolean; json: () => Promise<unknown> }) => void
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((r) => {
          resolveFetch = r
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshWorktrees, store } = captureHeroPanel(ctx, 'sess-1')

    const p1 = refreshWorktrees()
    const p2 = refreshWorktrees()
    expect(p1).toBe(p2) // 同一 promise
    expect(fetchMock).toHaveBeenCalledTimes(1)

    resolveFetch({ ok: true, json: async () => ({ result: { worktrees: [ITEM] } }) })
    await expect(p1).resolves.toEqual([ITEM])
    await expect(p2).resolves.toEqual([ITEM])
    expect(store.getList().worktreeList).toEqual([ITEM])

    const p3 = refreshWorktrees()
    expect(p3).not.toBe(p1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

const BRANCH = { name: 'main', tip: 'c6bbd13', current: true, checkedOut: true }

describe('worktreeApi.fetchBranches（块 C，v4）', () => {
  it('成功 — POST 到 GIT_WORKTREE_API.branches，body={cwd}', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { repoRoot: '/repo', branches: [BRANCH] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const list = await fetchBranches('/repo', zhT)
    expect(list).toEqual([BRANCH])
    expect(fetchMock.mock.calls[0]![0]).toBe(GIT_WORKTREE_API.branches)
    const init = fetchMock.mock.calls[0]![1] as { method: string; headers: Record<string, string>; body: string }
    expect(init.method).toBe('POST')
    expect(String(init.body)).toBe(JSON.stringify({ cwd: '/repo' }))
  })

  it('成功信封缺/坏 branches 字段 → resolve []（不抛）', async () => {
    for (const payload of [{ result: {} }, {}]) {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => payload })
      vi.stubGlobal('fetch', fetchMock)
      await expect(fetchBranches('/repo', zhT)).resolves.toEqual([])
    }
  })

  it('错误信封有 code → reject 本地化文案', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 'not-a-git-repo', detail: { cwd: '/nope' } } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchBranches('/repo', zhT)).rejects.toThrow('不是 git 仓库: /nope')
  })

  it('网络错误 → 原样透传 TypeError', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchBranches('/repo', zhT)).rejects.toThrow('Failed to fetch')
  })
})

describe('refreshBranches（块 D，v4：经 apply + dock props）', () => {
  it('无 cwd → resolve []，fetch 未调用，缓存保持空', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    const { refreshBranches, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshBranches()).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
    expect(store.getBranches()).toEqual({ branches: [], branchesError: null })
  })

  it('成功 → resolve [branch]，缓存进 store', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: { repoRoot: '/repo', branches: [BRANCH] } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshBranches, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshBranches()).resolves.toEqual([BRANCH])
    expect(store.getBranches()).toEqual({ branches: [BRANCH], branchesError: null })
  })

  it('错误信封 → branchesError 本地化；列表 []', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 'dir-missing', detail: { cwd: '/nope' } } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx.locale.bind.mockReturnValue(zhT)
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshBranches, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(refreshBranches()).resolves.toEqual([])
    expect(store.getBranches()).toEqual({ branches: [], branchesError: '目录不存在: /nope' })
  })

  it('in-flight 去重 — 同一 promise；完成后可再次请求', async () => {
    let resolveFetch!: (v: { ok: boolean; json: () => Promise<unknown> }) => void
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((r) => {
          resolveFetch = r
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo' }
    const { refreshBranches } = captureHeroPanel(ctx, 'sess-1')

    const p1 = refreshBranches()
    const p2 = refreshBranches()
    expect(p1).toBe(p2)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    resolveFetch({ ok: true, json: async () => ({ result: { branches: [BRANCH] } }) })
    await expect(p1).resolves.toEqual([BRANCH])
    const p3 = refreshBranches()
    expect(p3).not.toBe(p1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('badge subscribe propagation（04 模块）', () => {
  function captureHeader(ctx: ReturnType<typeof createFakeCtx>) {
    apply(ctx)
    ctx._effects[0].cb() // 注册 locale 字典
    const badgeEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    badgeEffect!.cb()
    const headerSlot = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)!
    headerSlot.register() // 触发 fake slots.register → 捕获 component 工厂
    const el = ctx._slots.find((s) => s.meta.id === 'worktree-badge')!.component() as unknown as {
      props: {
        sessionList?: { subscribe?(listener: () => void): () => void }
      }
    }
    return el.props
  }

  it('sessions.list 有 subscribe → sessionList.subscribe 透传到 badge props', () => {
    const ctx = createFakeCtx()
    const subscribeMock = vi.fn().mockReturnValue(vi.fn())
    ctx.sessions.list.subscribe = subscribeMock
    const props = captureHeader(ctx)
    expect(props.sessionList).toBeDefined()
    expect(typeof props.sessionList!.subscribe).toBe('function')
  })

  it('sessions.list 无 subscribe（legacy fake ctx）→ sessionList.subscribe 为 undefined，守卫不抛', () => {
    const ctx = createFakeCtx()
    const props = captureHeader(ctx)
    expect(props.sessionList).toBeDefined()
    expect(props.sessionList!.subscribe).toBeUndefined()
  })
})

describe('管理弹窗浮层槽（shell.overlay，真实 apply + 替身 ctx）', () => {
  const MENU_SERVICE = 'openInEditorMenu'
  const OVERLAY_EFFECT = 'dsh-git-worktree: manager modal overlay'

  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  interface WiringOptions {
    face?: unknown
    resolveFace?: () => unknown
  }

  /** 真实 apply + 替身 ctx：`get` 按服务名分流（菜单服务与对端浮层服务各一路）。 */
  function createWiringCtx(options: WiringOptions = {}) {
    const menus = makeFakeContextMenus()
    const base = createFakeCtx({ contextMenus: menus.impl })
    const get = vi.fn((name: string): unknown => {
      if (name === MENU_SERVICE) return options.resolveFace !== undefined ? options.resolveFace() : options.face
      if (name === 'contextMenus') return menus.impl
      return undefined
    })
    return Object.assign(base, {
      locale: { register: base.locale.register, bind: vi.fn(() => zhT) },
      get,
      _get: get,
      _menus: menus,
    })
  }

  type WiringCtx = ReturnType<typeof createWiringCtx>

  /** 跑浮层 effect，交回它的 disposer（真实宿主形态：一次注入面 + 一次注册）。 */
  function runOverlayEffect(ctx: WiringCtx): () => void {
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === OVERLAY_EFFECT)
    expect(effect).toBeDefined()
    return effect!.cb() as () => void
  }

  /** 执行注入面拿回注册条目，再按宿主形态取出注入 props 与组件。 */
  function overlayFace(ctx: WiringCtx): {
    entry: { meta: Record<string, unknown>; component: (...args: never[]) => unknown }
    face: { state: ManagerModalState; resolveOpenInAppMenu: () => unknown }
  } {
    const injected = ctx._injectedSlots.find((s) => s.slot === SHELL_OVERLAY_SLOT)
    expect(injected).toBeDefined()
    injected!.register()
    const entry = ctx._slots.find((s) => s.meta.name === SHELL_OVERLAY_SLOT)
    expect(entry).toBeDefined()
    const face = (
      entry!.meta.inject as () => {
        state: ManagerModalState
        resolveOpenInAppMenu: () => unknown
      }
    )()
    return { entry: entry!, face }
  }

  /** 走前置工作区贡献动作（真实入口）：resolve → run。 */
  async function triggerManage(ctx: WiringCtx, path: string): Promise<void> {
    if (!ctx._menus.registrations.some((r) => r.contribution.target === 'workspace')) {
      const effect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: workspace menu contribution')
      expect(effect).toBeDefined()
      effect!.cb()
    }
    const registration = ctx._menus.registrations.find((r) => r.contribution.target === 'workspace')
    expect(registration).toBeDefined()
    const actions = await registration!.contribution.resolve(
      { workspaceId: 'w1', path, displayTitle: 'repo' },
      new AbortController().signal,
    )
    expect(actions).toHaveLength(1)
    await actions[0]!.run?.()
  }

  it('槽注册 meta：name / id / order / locale 按 design 契约，注入面只带 state 与惰性解析', () => {
    const Stub = (): null => null
    const ctx = createWiringCtx({ face: { OpenInAppMenu: Stub } })
    const cleanup = runOverlayEffect(ctx)
    const { entry, face } = overlayFace(ctx)

    expect(entry.meta).toMatchObject({
      name: SHELL_OVERLAY_SLOT,
      id: 'worktree-manager-modal',
      order: 100,
      locale: NS,
    })
    expect(Object.keys(face).sort()).toEqual(['resolveOpenInAppMenu', 'state'])
    expect(face.state.getSnapshot()).toBeNull()
    expect(face.resolveOpenInAppMenu()).toBe(Stub)
    expect(typeof entry.component).toBe('function')
    cleanup()
  })

  it('openManagerFor 只写状态：工作区动作 → 快照携带 path；关闭后回 null 且无 body 挂载', async () => {
    const ctx = createWiringCtx()
    const cleanup = runOverlayEffect(ctx)
    const { face } = overlayFace(ctx)

    await triggerManage(ctx, '/projects/demo')
    expect(face.state.getSnapshot()).toEqual({ path: '/projects/demo' })
    face.state.close()
    expect(face.state.getSnapshot()).toBeNull()
    expect(document.querySelector('[data-dsh-git-worktree-modal]')).toBeNull()
    cleanup()
  })

  it('OpenInAppMenu 每个渲染现取：服务面变化后新组件可见，缺席为 undefined 不抛', () => {
    const StubA = (): null => null
    const StubB = (): null => null
    let current: unknown = { OpenInAppMenu: StubA }
    const ctx = createWiringCtx({ resolveFace: () => current })
    const cleanup = runOverlayEffect(ctx)
    const { face } = overlayFace(ctx)

    expect(face.resolveOpenInAppMenu()).toBe(StubA)
    expect(ctx._get).toHaveBeenCalledWith(MENU_SERVICE)
    current = { OpenInAppMenu: StubB }
    expect(face.resolveOpenInAppMenu()).toBe(StubB)
    for (const absent of [undefined, null, 'nope', { OpenInAppMenu: 'not-a-function' }]) {
      current = absent
      expect(face.resolveOpenInAppMenu()).toBeUndefined()
    }
    cleanup()
  })

  it('不向 body 自建 root：apply + 注册全程零 appendChild、无 holder 挂载节点与 Toast', () => {
    const Stub = (): null => null
    const ctx = createWiringCtx({ face: { OpenInAppMenu: Stub } })
    const append = vi.spyOn(document.body, 'appendChild')
    const cleanup = runOverlayEffect(ctx)
    overlayFace(ctx)

    expect(append).not.toHaveBeenCalled()
    expect(document.querySelector('[data-dsh-git-worktree-modal]')).toBeNull()
    expect(document.querySelector('[data-testid="ui-toast"]')).toBeNull()
    append.mockRestore()
    cleanup()
  })

  it('卸载清理幂等：重复调用 disposer 不抛错，槽条目已回收', () => {
    const ctx = createWiringCtx()
    const cleanup = runOverlayEffect(ctx)
    overlayFace(ctx)
    expect(ctx._slots.some((s) => s.meta.id === 'worktree-manager-modal')).toBe(true)

    cleanup()
    expect(ctx._slots.some((s) => s.meta.id === 'worktree-manager-modal')).toBe(false)
    expect(() => cleanup()).not.toThrow()
  })

  it('ctx.configForms 缺省（宿主裁剪 ui-settings）→ apply 不抛，浮层注册照常', () => {
    const Stub = (): null => null
    const ctx = createWiringCtx({ face: { OpenInAppMenu: Stub } })
    delete (ctx as { configForms?: unknown }).configForms
    expect(() => runOverlayEffect(ctx)).not.toThrow()
    const { face } = overlayFace(ctx)
    expect(face.resolveOpenInAppMenu()).toBe(Stub)
  })
})
describe('v0.11.0 装配（任务 08：04/05 模块接线）', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  function createAssemblyCtx() {
    const effects: Array<{ cb: () => unknown; label?: string }> = []
    const slots: Array<{ meta: Record<string, unknown>; component: (...args: never[]) => unknown }> = []
    const injected: Array<{ slot: string; register: () => unknown }> = []
    const menus = makeFakeContextMenus()
    const sessionSnapshot = {
      ids: ['s1'] as string[],
      byId: { s1: { cwd: '/repo', blank: false } } as Record<
        string,
        { cwd?: string; blank?: boolean; retainedBy?: Record<string, number> }
      >,
    }
    // rc.2 导航语义：新会话落进快照并成为主视图保留行（`retainedBy.mainView`）。
    const uiWorkspace = {
      openWorkspace: vi.fn(async (_workspaceId: string, beforeOpen?: (id: string) => void) => {
        beforeOpen?.('blank-1')
        if (!sessionSnapshot.ids.includes('blank-1')) sessionSnapshot.ids.push('blank-1')
        sessionSnapshot.byId['blank-1'] = { cwd: '/repo', blank: true, retainedBy: { mainView: 1 } }
      }),
      openSession: vi.fn(),
    }
    const items: Array<{ workspaceId: string; path: string; title: string; sessionIds?: string[] }> = [
      { workspaceId: 'w1', path: '/repo', title: 'repo', sessionIds: ['s1'] },
    ]
    return {
      effect: vi.fn((cb: () => unknown, label?: string) => {
        effects.push({ cb, label })
      }),
      locale: {
        register: vi.fn(),
        bind: vi.fn((ns: string) => (ns === NS ? zhT : (key: string) => key)),
      },
      slots: {
        spec: vi.fn(() => undefined),
        inject: vi.fn((slot: string, register: () => unknown) => {
          injected.push({ slot, register })
          return () => {}
        }),
        register: vi.fn((meta: Record<string, unknown>, component: (...args: never[]) => unknown) => {
          slots.push({ meta, component })
          return vi.fn(() => {})
        }),
      },
      sessions: {
        list: { getSnapshot: vi.fn(() => sessionSnapshot) },
        binding: vi.fn().mockReturnValue(undefined),
        fork: vi.fn(async () => 'child-1'),
      },
      workspaces: {
        list: { getSnapshot: () => ({ items, archivedSessionIds: [] }) },
        create: vi.fn(async (input: { path: string }): Promise<Record<string, unknown>> => {
          const hit = items.find((row) => row.path === input.path)
          if (hit !== undefined) {
            return {
              workspaceId: hit.workspaceId,
              path: hit.path,
              title: hit.path.split('/').pop() ?? hit.path,
              sessionIds: hit.sessionIds ?? [],
            }
          }
          const row = {
            workspaceId: `ws-${items.length + 1}`,
            path: input.path,
            title: input.path.split('/').pop() ?? input.path,
            sessionIds: [] as string[],
          }
          items.push(row)
          return {
            workspaceId: row.workspaceId,
            path: row.path,
            title: row.path.split('/').pop() ?? row.path,
            sessionIds: [],
          }
        }),
      },
      uiWorkspace,
      get: vi.fn((name: string) => {
        if (name === 'contextMenus') return menus.impl
        return undefined
      }),
      provide: vi.fn(() => () => {}),
      _effects: effects,
      _slots: slots,
      _injected: injected,
      _menus: menus,
      _sessionSnapshot: sessionSnapshot,
    }
  }

  type AssemblyCtx = ReturnType<typeof createAssemblyCtx>

  function runForkContributionEffect(ctx: AssemblyCtx): () => void {
    const effect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: fork entry contribution')
    expect(effect).toBeDefined()
    return effect!.cb() as () => void
  }

  function forkContribution(ctx: AssemblyCtx): CapturedContribution {
    const registration = ctx._menus.registrations.find((r) => r.contribution.target === 'sessionHeader')
    expect(registration).toBeDefined()
    return registration!.contribution
  }

  async function resolveForkActions(ctx: AssemblyCtx, sessionId = 's1'): Promise<readonly CapturedAction[]> {
    return await forkContribution(ctx).resolve({ sessionId }, new AbortController().signal)
  }

  function jsonResponse(body: unknown): Response {
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }

  function stubLookupOnly(path: string | null): ReturnType<typeof vi.fn> {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === GIT_WORKTREE_API.lookup) {
        return jsonResponse({
          result: path === null ? { isWorktree: false } : { isWorktree: true, path },
        })
      }
      if (url === GIT_WORKTREE_API.worktrees) return jsonResponse({ result: { worktrees: [] } })
      if (url === GIT_WORKTREE_API.activate) {
        return jsonResponse({ result: { sessionId: 'child-1', name: 'wt-1', path: path ?? '', appended: true } })
      }
      throw new Error(`未预期的端点：${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('缝 1：apply 不再注册会话头 utilities 探针槽', () => {
    const ctx = createAssemblyCtx()
    apply(ctx)
    expect(ctx._injected.find((s) => s.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toBeUndefined()
    expect(ctx._slots.some((s) => s.meta.id === 'fork-entry-session-probe')).toBe(false)
  })

  it('缝 2：effect 注册发生，且执行后注册 sessionHeader 分叉贡献并交回 disposer', () => {
    const ctx = createAssemblyCtx()
    apply(ctx)
    expect(ctx._effects.map((e) => e.label)).toContain('dsh-git-worktree: fork entry contribution')
    expect(ctx._menus.registrations).toHaveLength(0)
    const dispose = runForkContributionEffect(ctx)
    expect(typeof dispose).toBe('function')
    expect(ctx._menus.registrations).toHaveLength(1)
    expect(forkContribution(ctx)).toMatchObject({
      id: FORK_ENTRY_CONTRIBUTION_ID,
      target: 'sessionHeader',
      order: FORK_ENTRY_CONTRIBUTION_ORDER,
    })
    dispose()
    expect(ctx._menus.registrations).toHaveLength(0)
  })

  it('缝 3：inject 列表含 uiWorkspace 且不含 contextMenus', async () => {
    const mod = await import('../src/client/index.ts')
    expect(mod.inject).toContain('uiWorkspace')
    expect(mod.inject).not.toContain('contextMenus')
  })

  it('缝 4：分叉动作经贡献 resolve 返回有序两行并按顺序执行', async () => {
    const ctx = createAssemblyCtx()
    const legacyOpen = vi.fn()
    Object.assign(ctx.sessions, { open: legacyOpen })
    apply(ctx)
    runForkContributionEffect(ctx)
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === GIT_WORKTREE_API.lookup) {
        return jsonResponse({ result: { isWorktree: true, path: '/repo/.dsh/worktree/wt-1' } })
      }
      if (url === GIT_WORKTREE_API.worktrees) return jsonResponse({ result: { worktrees: [] } })
      if (url === GIT_WORKTREE_API.activate) {
        return jsonResponse({
          result: {
            sessionId: 'blank-1',
            worktree: { name: 'wt-1', path: '/repo/.dsh/worktree/wt-1' },
            appended: false,
          },
        })
      }
      throw new Error(`未预期的端点：${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    const actions = await resolveForkActions(ctx)
    expect(actions.map((a) => a.id)).toEqual(['fork-new', 'fork-current'])
    expect(actions[0]!.label).toBe(zhT('menuForkNew'))
    expect(actions[1]!.label).toBe(zhT('menuForkCurrent'))
    expect(actions[0]!.icon?.key).toBe(FORK_ENTRY_MENU_ICON_KEY)
    expect(actions[1]!.icon?.key).toBe(FORK_ENTRY_MENU_ICON_KEY)

    await actions[1]!.run?.()
    await vi.waitFor(() => {
      expect(ctx.sessions.fork).toHaveBeenCalledTimes(1)
    })
    expect(ctx.sessions.fork).toHaveBeenCalledWith({ sessionId: 's1', increaseTitle: true })
    expect(ctx.uiWorkspace.openSession).toHaveBeenCalledWith('child-1')
    expect(legacyOpen).not.toHaveBeenCalled()

    await actions[0]!.run?.()
    await vi.waitFor(() => {
      expect(ctx.uiWorkspace.openWorkspace).toHaveBeenCalledTimes(1)
    })
    expect(fetchMock.mock.calls.find((c) => c[0] === GIT_WORKTREE_API.activate)).toBeDefined()
    expect(ctx.uiWorkspace.openWorkspace).toHaveBeenCalledWith('w1', expect.any(Function))
    expect(ctx.workspaces.create).not.toHaveBeenCalled()
    expect(ctx.workspaces.list.getSnapshot().items).toHaveLength(1)
    const blankRow = Object.values(ctx._sessionSnapshot.byId).find((row) => row.blank === true)
    expect(blankRow).toMatchObject({ blank: true, retainedBy: { mainView: 1 } })
  })

  it('缝 5：分片对齐真实路径 —— 分叉新会话后，面板按槽 sessionId 读到三态（复用 + 选中）', async () => {
    const ctx = createAssemblyCtx()
    apply(ctx)
    runForkContributionEffect(ctx)

    const rows = [
      {
        name: 'worktree/auto-1',
        path: '/repo/.dsh/worktree/wt-1',
        branch: 'wt',
        head: 'abc1234',
        exists: true,
        dirty: false,
        state: 'working',
        managed: true,
        baseCommit: null,
        createdAt: '2026-09-20T13:27:00Z',
        createdBy: 's1',
      },
    ]
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url === GIT_WORKTREE_API.lookup) {
          return jsonResponse({ result: { isWorktree: true, path: '/repo/.dsh/worktree/wt-1' } })
        }
        if (url === GIT_WORKTREE_API.worktrees) {
          return jsonResponse({ result: { worktrees: rows } })
        }
        if (url === GIT_WORKTREE_API.activate) {
          return jsonResponse({
            result: {
              sessionId: 'blank-1',
              worktree: { name: 'worktree/auto-1', path: '/repo/.dsh/worktree/wt-1' },
              appended: false,
            },
          })
        }
        throw new Error(`未预期的端点：${url}`)
      }),
    )

    const actions = await resolveForkActions(ctx)
    await actions[0]!.run?.()
    await vi.waitFor(() => {
      expect(ctx.uiWorkspace.openWorkspace).toHaveBeenCalledTimes(1)
    })

    const heroEffect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)
    expect(heroEffect).toBeDefined()
    heroEffect!.cb()
    const heroInject = ctx._injected.find((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT)
    expect(heroInject).toBeDefined()
    heroInject!.register()
    const heroEntry = ctx._slots.find((s) => (s.meta as { name?: string }).name === CONVERSATION_HERO_OPTIONS_SLOT)
    expect(heroEntry).toBeDefined()
    const panelProps = (heroEntry!.meta.inject as () => HeroArmingSlotInjected)().panelPropsOf('blank-1', zhT)
    const panelStore = panelProps.store
    render(createElement(WorktreePanel, panelProps))

    await vi.waitFor(() => {
      expect(panelStore.getList().worktreeList.some((w) => w.path === '/repo/.dsh/worktree/wt-1')).toBe(true)
    })

    await vi.waitFor(() => {
      const modeSwitch = screen.getByRole('switch', { name: zhT('worktreeModeLabel') })
      expect(modeSwitch.getAttribute('aria-checked')).toBe('true')
    })
    expect(screen.getByRole('radio', { name: zhT('reuse') }).getAttribute('aria-checked')).toBe('true')
    const reuseTrigger = await screen.findByTestId('reuse-select')
    expect((reuseTrigger as HTMLInputElement).value).toBe(`worktree/auto-1（/repo/.dsh/worktree/wt-1）`)
  })

  it('缝 4b：分叉失败经 contextMenus.notify 提示（不再自渲染 Toast）', async () => {
    const ctx = createAssemblyCtx()
    ctx.sessions.fork.mockRejectedValueOnce(new Error('boom'))
    apply(ctx)
    runForkContributionEffect(ctx)
    stubLookupOnly('/repo/.dsh/worktree/wt-1')
    const actions = await resolveForkActions(ctx)
    await actions[1]!.run?.()
    await vi.waitFor(() => {
      expect(ctx._menus.notify).toHaveBeenCalledWith(zhT('errorForkFailed'))
    })
    expect(document.querySelector('[data-testid="ui-toast"]')).toBeNull()
  })

  it('缝 6：uiWorkspace 是 inject 的必需服务，导航不经 ctx.get 解析、不回落旧打开方法', async () => {
    const ctx = createAssemblyCtx()
    // 宿主按 inject 注入 ctx.uiWorkspace：即使 ctx.get 解析不到该服务，导航也不受影响。
    ctx.get.mockImplementation((name: string) => (name === 'contextMenus' ? ctx._menus.impl : undefined))
    const legacyOpen = vi.fn()
    Object.assign(ctx.sessions, { open: legacyOpen })
    apply(ctx)
    runForkContributionEffect(ctx)
    stubLookupOnly('/repo/.dsh/worktree/wt-1')
    const actions = await resolveForkActions(ctx)
    await actions[1]!.run?.()
    await vi.waitFor(() => {
      expect(ctx.uiWorkspace.openSession).toHaveBeenCalledWith('child-1')
    })
    expect(legacyOpen).not.toHaveBeenCalled()
  })
})

describe('rc.2 会话语义（当前会话解析）', () => {
  function badgePropsOf(ctx: ReturnType<typeof createFakeCtx>): {
    sessionIdOf: () => string | undefined
    currentCwd: () => string | undefined
  } {
    const effect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    expect(effect).toBeDefined()
    effect!.cb()
    const injected = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)
    expect(injected).toBeDefined()
    injected!.register()
    const entry = ctx._slots.find((s) => (s.meta as { id?: string }).id === 'worktree-badge')
    expect(entry).toBeDefined()
    const render = entry!.component as unknown as () => {
      props: { sessionIdOf: () => string | undefined; currentCwd: () => string | undefined }
    }
    return render().props
  }

  it('A1：行带 retainedBy.mainView → 当前会话按引用计数解析（id / cwd）', () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId = {
      s1: { cwd: '/repo', blank: false, retainedBy: { mainView: 1 } },
      s2: { cwd: '/other', blank: true, retainedBy: {} },
    }
    apply(ctx)
    const props = badgePropsOf(ctx)
    expect(props.sessionIdOf()).toBe('s1')
    expect(props.currentCwd()).toBe('/repo')
  })

  it('A2：hero 新建页（无 mainView 引用）→ 当前会话为空，不误判', () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId = { s1: { cwd: '/repo', blank: false, retainedBy: {} } }
    apply(ctx)
    const props = badgePropsOf(ctx)
    expect(props.sessionIdOf()).toBeUndefined()
    expect(props.currentCwd()).toBeUndefined()
  })

  it('A3：快照残留 current 字段也不影响结果——仍按 retainedBy.mainView 取行', () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.current = 's2'
    ctx._sessionSnapshot.byId = {
      s1: { cwd: '/repo', blank: false, retainedBy: { mainView: 2 } },
      s2: { cwd: '/other', blank: true },
    }
    apply(ctx)
    const props = badgePropsOf(ctx)
    expect(props.sessionIdOf()).toBe('s1')
    expect(props.currentCwd()).toBe('/repo')
  })
})

describe('开关门控装配（v0.12.0）', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  function installRemovableInject(ctx: ReturnType<typeof createFakeCtx>): void {
    const injected = ctx._injectedSlots
    ;(ctx.slots as { inject: unknown }).inject = vi.fn((slot: string, register: () => unknown) => {
      const dispose = vi.fn()
      const item = { slot, register, dispose }
      injected.push(item)
      dispose.mockImplementation(() => {
        const i = injected.indexOf(item)
        if (i >= 0) injected.splice(i, 1)
      })
      return dispose
    })
  }

  it('顶层取值恰一次 + 注册器自取一次：两处按同一 NS 各取一次（entryId = profile 条目 id）', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const card = ctx._effects.find((e) => e.label === `${NS}: settings card`)
    expect(card).toBeDefined()
    card!.cb()
    expect(ctx._configForms.calls).toEqual([NS, NS])
    expect(NS).toBe('heavenzhen999-dsh-git-worktree')
    expect(ctx._configForms.instances).toHaveLength(2)
    expect(ctx._configForms.instances[0]).toBe(ctx._configForms.instances[1])
  })

  it('关掉 showSessionBadge → header.actions 不注册；重开 → 重新注册（订阅重挂）', () => {
    const ctx = createFakeCtx()
    installRemovableInject(ctx)
    const scoped = fakeConfigForms({ showSessionBadge: false })
    ctx.configForms = scoped.forms
    apply(ctx)
    const badgeEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    expect(badgeEffect).toBeDefined()
    const dispose = badgeEffect!.cb() as () => void

    expect(ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toBeUndefined()
    expect(ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toBeUndefined()

    scoped.push({ showSessionBadge: true })
    expect(ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toBeDefined()

    scoped.push({ showSessionBadge: false })
    expect(ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toBeUndefined()
    dispose()
  })

  it('scope 通知但开关值未变 → 徽章槽不重挂（配置保存不再无谓重挂重取数）', () => {
    const ctx = createFakeCtx()
    installRemovableInject(ctx)
    const scoped = fakeConfigForms({ showSessionBadge: true })
    ctx.configForms = scoped.forms
    apply(ctx)
    const badgeEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')
    const dispose = badgeEffect!.cb() as () => void
    const injectMock = ctx.slots.inject as unknown as ReturnType<typeof vi.fn>
    const badgeInjectCalls = (): number =>
      injectMock.mock.calls.filter((call) => call[0] === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT).length
    expect(badgeInjectCalls()).toBe(1)

    scoped.push({ showSessionBadge: true })

    expect(badgeInjectCalls()).toBe(1)
    expect(ctx._injectedSlots.filter((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toHaveLength(1)
    dispose()
  })

  it('关掉 showForkEntries → 分叉贡献不注册；重开 → 注册（订阅重挂）', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    const scoped = fakeConfigForms({ showForkEntries: false })
    ctx.configForms = scoped.forms
    apply(ctx)
    const forkEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: fork entry contribution')
    expect(forkEffect).toBeDefined()
    const dispose = forkEffect!.cb() as () => void

    expect(menus.registrations.some((r) => r.contribution.target === 'sessionHeader')).toBe(false)
    expect(ctx._injectedSlots.find((s) => s.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toBeUndefined()

    scoped.push({ showForkEntries: true })
    expect(menus.registrations.some((r) => r.contribution.target === 'sessionHeader')).toBe(true)
    dispose()
    expect(menus.registrations).toHaveLength(0)
  })
})

describe('上下文菜单接线（4.4）', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('服务存在：读取 contextMenus 一次，注册图标槽、工作区贡献与分叉贡献 effect', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    apply(ctx)
    expect(ctx.get).toHaveBeenCalledWith('contextMenus')
    const labels = ctx._effects.map((e) => e.label)
    expect(labels).toContain('dsh-git-worktree: context menu icons')
    expect(labels).toContain('dsh-git-worktree: workspace menu contribution')
    expect(labels).toContain('dsh-git-worktree: fork entry contribution')

    const iconEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: context menu icons')!
    iconEffect.cb()
    const iconInject = ctx._injectedSlots.find((s) => s.slot === CONTEXT_MENU_ICON_SLOT)
    expect(iconInject).toBeDefined()
    const disposers = [...(iconInject!.register() as Iterable<unknown>)]
    expect(disposers).toHaveLength(2)
    const iconRegistrations = ctx._slots.filter((s) => s.meta.name === CONTEXT_MENU_ICON_SLOT)
    expect(iconRegistrations.map((s) => s.meta.key)).toEqual([WORKSPACE_MANAGE_MENU_ICON_KEY, FORK_ENTRY_MENU_ICON_KEY])

    const workspaceEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: workspace menu contribution')!
    workspaceEffect.cb()
    const forkEffect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: fork entry contribution')!
    forkEffect.cb()
    expect(menus.registrations.map((r) => r.contribution.id)).toEqual([
      WORKSPACE_MENU_CONTRIBUTION_ID,
      FORK_ENTRY_CONTRIBUTION_ID,
    ])
    expect(menus.registrations[0]!.contribution).toMatchObject({
      target: 'workspace',
      order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    })
    expect(menus.registrations[1]!.contribution).toMatchObject({
      target: 'sessionHeader',
      order: FORK_ENTRY_CONTRIBUTION_ORDER,
    })
  })

  it('服务缺失或残缺：跳过菜单贡献与图标槽，其余注册照常', () => {
    for (const contextMenus of [undefined, null, {}, { register: () => () => {} }, { notify: () => {} }]) {
      const ctx = createFakeCtx({ contextMenus })
      apply(ctx)
      const labels = ctx._effects.map((e) => e.label)
      expect(labels).not.toContain('dsh-git-worktree: context menu icons')
      expect(labels).not.toContain('dsh-git-worktree: workspace menu contribution')
      expect(labels).not.toContain('dsh-git-worktree: fork entry contribution')
      expect(labels).toEqual(
        expect.arrayContaining([
          `${NS}: dictionaries`,
          `${NS}: worktreeSessionLookup service`,
          `${NS}: settings card`,
          'dsh-git-worktree: session badge slot',
          'dsh-git-worktree: manager modal overlay',
          HERO_EFFECT_LABEL,
        ]),
      )
      ctx._effects.find((e) => e.label === `${NS}: settings card`)!.cb()
      ctx._effects.find((e) => e.label === 'dsh-git-worktree: session badge slot')!.cb()
      expect(ctx._injectedSlots.some((s) => s.slot === PLUGINS_BUNDLE_CONFIG_SLOT)).toBe(true)
      expect(ctx._injectedSlots.some((s) => s.slot === CONVERSATION_SESSION_HEADER_ACTIONS_SLOT)).toBe(true)
      expect(ctx._injectedSlots.some((s) => s.slot === CONTEXT_MENU_ICON_SLOT)).toBe(false)
    }
  })

  it('工作区贡献开关：关闭不注册、重开关按新状态注册、卸载清理且重复注销幂等', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    const scoped = fakeConfigForms({ showWorkspaceMenuRow: false })
    ctx.configForms = scoped.forms
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: workspace menu contribution')!
    const dispose = effect.cb() as () => void
    expect(menus.registrations).toHaveLength(0)

    scoped.push({ showWorkspaceMenuRow: true })
    expect(menus.registrations).toHaveLength(1)
    const registration = menus.registrations[0]!
    expect(registration.contribution.id).toBe(WORKSPACE_MENU_CONTRIBUTION_ID)

    scoped.push({ showWorkspaceMenuRow: false })
    expect(registration.dispose).toHaveBeenCalledTimes(1)
    expect(menus.registrations).toHaveLength(0)

    scoped.push({ showWorkspaceMenuRow: true })
    expect(menus.registrations).toHaveLength(1)
    const second = menus.registrations[0]!
    expect(second.contribution.id).toBe(WORKSPACE_MENU_CONTRIBUTION_ID)
    expect(registration.dispose).toHaveBeenCalledTimes(1)

    dispose()
    dispose()
    expect(second.dispose).toHaveBeenCalledTimes(1)
    expect(menus.registrations).toHaveLength(0)
  })

  it('分叉贡献开关：关闭不注册、重开关按新状态注册、卸载清理且重复注销幂等', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    const scoped = fakeConfigForms({ showForkEntries: false })
    ctx.configForms = scoped.forms
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === 'dsh-git-worktree: fork entry contribution')!
    const dispose = effect.cb() as () => void
    expect(menus.registrations).toHaveLength(0)

    scoped.push({ showForkEntries: true })
    expect(menus.registrations).toHaveLength(1)
    const registration = menus.registrations[0]!
    expect(registration.contribution.id).toBe(FORK_ENTRY_CONTRIBUTION_ID)

    scoped.push({ showForkEntries: false })
    expect(registration.dispose).toHaveBeenCalledTimes(1)
    expect(menus.registrations).toHaveLength(0)

    scoped.push({ showForkEntries: true })
    expect(menus.registrations).toHaveLength(1)
    const second = menus.registrations[0]!
    expect(second.contribution.id).toBe(FORK_ENTRY_CONTRIBUTION_ID)
    expect(registration.dispose).toHaveBeenCalledTimes(1)

    dispose()
    dispose()
    expect(second.dispose).toHaveBeenCalledTimes(1)
    expect(menus.registrations).toHaveLength(0)
  })
})

describe('上下文菜单测试补齐（4.5）', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('服务存在：徽章槽、hero 武装、设置卡与浮层条目照常执行', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    apply(ctx)
    const disposers: Array<() => void> = []
    for (const label of [
      `${NS}: settings card`,
      'dsh-git-worktree: session badge slot',
      'dsh-git-worktree: manager modal overlay',
      HERO_EFFECT_LABEL,
    ]) {
      const effect = ctx._effects.find((e) => e.label === label)
      expect(effect).toBeDefined()
      const ret = effect!.cb()
      if (typeof ret === 'function') disposers.push(ret as () => void)
    }
    expect(ctx._injectedSlots.map((s) => s.slot)).toEqual([
      PLUGINS_BUNDLE_CONFIG_SLOT,
      CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
      SHELL_OVERLAY_SLOT,
      CONVERSATION_HERO_OPTIONS_SLOT,
    ])
    for (const injected of ctx._injectedSlots) injected.register()
    expect(ctx._slots.some((s) => s.meta.id === 'worktree-badge')).toBe(true)
    expect(ctx._slots.some((s) => s.meta.id === 'worktree-manager-modal')).toBe(true)
    expect(ctx._slots.some((s) => s.meta.id === 'worktree-arming-panel')).toBe(true)
    for (const dispose of disposers) dispose()
  })

  it('工作区贡献动作经 apply 把打开目标写进浮层状态源', async () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    apply(ctx)
    const overlayDispose = ctx._effects
      .find((e) => e.label === 'dsh-git-worktree: manager modal overlay')!
      .cb() as () => void
    const workspaceDispose = ctx._effects
      .find((e) => e.label === 'dsh-git-worktree: workspace menu contribution')!
      .cb() as () => void
    const injected = ctx._injectedSlots.find((s) => s.slot === SHELL_OVERLAY_SLOT)
    expect(injected).toBeDefined()
    injected!.register()
    const entry = ctx._slots.find((s) => s.meta.name === SHELL_OVERLAY_SLOT)
    expect(entry).toBeDefined()
    const face = (entry!.meta.inject as () => { state: ManagerModalState })()
    expect(face.state.getSnapshot()).toBeNull()

    const registration = menus.registrations.find((r) => r.contribution.id === WORKSPACE_MENU_CONTRIBUTION_ID)
    expect(registration).toBeDefined()
    const actions = await registration!.contribution.resolve(
      { workspaceId: 'workspace-1', path: '/projects/demo', displayTitle: 'demo' },
      new AbortController().signal,
    )
    expect(actions).toHaveLength(1)
    await actions[0]!.run?.()
    expect(face.state.getSnapshot()).toEqual({ path: '/projects/demo' })
    workspaceDispose()
    overlayDispose()
  })

  it('开关连续切换重挂不触发重复 id 抛错（严格宿主），清理后订阅已回收且不再重挂', () => {
    const menus = makeFakeContextMenus()
    const ctx = createFakeCtx({ contextMenus: menus.impl })
    const scoped = fakeConfigForms({ showWorkspaceMenuRow: true, showForkEntries: true })
    ctx.configForms = scoped.forms
    apply(ctx)
    const workspaceDispose = ctx._effects
      .find((e) => e.label === 'dsh-git-worktree: workspace menu contribution')!
      .cb() as () => void
    const forkDispose = ctx._effects
      .find((e) => e.label === 'dsh-git-worktree: fork entry contribution')!
      .cb() as () => void
    expect(menus.registrations.map((r) => r.contribution.id)).toEqual([
      WORKSPACE_MENU_CONTRIBUTION_ID,
      FORK_ENTRY_CONTRIBUTION_ID,
    ])

    expect(() => {
      for (let i = 0; i < 3; i++) {
        scoped.push({ showWorkspaceMenuRow: false, showForkEntries: false })
        scoped.push({ showWorkspaceMenuRow: true, showForkEntries: true })
      }
    }).not.toThrow()
    expect(menus.registrations.map((r) => r.contribution.id)).toEqual([
      WORKSPACE_MENU_CONTRIBUTION_ID,
      FORK_ENTRY_CONTRIBUTION_ID,
    ])

    workspaceDispose()
    forkDispose()
    workspaceDispose()
    forkDispose()
    expect(menus.registrations).toHaveLength(0)
    expect(scoped.listeners).toHaveLength(0)
    expect(() => scoped.push({ showWorkspaceMenuRow: true, showForkEntries: true })).not.toThrow()
    expect(menus.registrations).toHaveLength(0)
  })

  // degrade: git-worktree-context-menus
  it('contextMenus 缺失：apply 不抛错、不注册菜单贡献与图标槽、不注入菜单 DOM，设置卡/徽章/hero 武装/服务出口照常', () => {
    const ctx = createFakeCtx({ contextMenus: undefined })
    document.body.innerHTML = ''
    expect(() => apply(ctx)).not.toThrow()

    expect(ctx.get).toHaveBeenCalledWith('contextMenus')
    const labels = ctx._effects.map((e) => e.label)
    expect(labels).not.toContain('dsh-git-worktree: context menu icons')
    expect(labels).not.toContain('dsh-git-worktree: workspace menu contribution')
    expect(labels).not.toContain('dsh-git-worktree: fork entry contribution')

    const disposers: Array<() => void> = []
    for (const label of [
      `${NS}: dictionaries`,
      `${NS}: worktreeSessionLookup service`,
      `${NS}: settings card`,
      'dsh-git-worktree: session badge slot',
      'dsh-git-worktree: manager modal overlay',
      HERO_EFFECT_LABEL,
    ]) {
      const effect = ctx._effects.find((e) => e.label === label)
      expect(effect).toBeDefined()
      const ret = effect!.cb()
      if (typeof ret === 'function') disposers.push(ret as () => void)
    }

    expect(ctx.locale.register).toHaveBeenCalled()
    expect(ctx.provide).toHaveBeenCalledWith(WORKTREE_SESSION_LOOKUP_SERVICE, expect.anything())
    expect(ctx._injectedSlots.map((s) => s.slot)).toEqual([
      PLUGINS_BUNDLE_CONFIG_SLOT,
      CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
      SHELL_OVERLAY_SLOT,
      CONVERSATION_HERO_OPTIONS_SLOT,
    ])
    for (const injected of ctx._injectedSlots) injected.register()
    expect(ctx._slots.map((s) => s.meta.id)).toContain('worktree-badge')
    expect(ctx._slots.map((s) => s.meta.id)).toContain('worktree-arming-panel')
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.body.innerHTML).not.toContain('data-dsh-git-worktree-ws')
    expect(document.body.innerHTML).not.toContain('ui-toast')

    expect(() => {
      for (const dispose of disposers) dispose()
      for (const dispose of disposers) dispose()
    }).not.toThrow()
    expect(document.querySelector('[data-dsh-git-worktree-modal]')).toBeNull()
  })
})

describe('hero 武装槽（conversation.hero.options）', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  function heroEntry(ctx: ReturnType<typeof createFakeCtx>): {
    dispose: () => void
    entry: { meta: Record<string, unknown>; component: (...args: never[]) => unknown }
  } {
    const effect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)
    expect(effect).toBeDefined()
    const dispose = effect!.cb() as () => void
    const injected = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT)
    expect(injected).toBeDefined()
    injected!.register()
    const entry = ctx._slots.find((s) => (s.meta as { name?: string }).name === CONVERSATION_HERO_OPTIONS_SLOT)
    expect(entry).toBeDefined()
    return { dispose, entry: entry! }
  }

  it('注册 meta：槽名 / id worktree-arming-panel / order 100 / locale NS / inject 只暴露 panelPropsOf', () => {
    const ctx = createFakeCtx()
    apply(ctx)
    const { entry } = heroEntry(ctx)
    expect(entry.meta).toEqual({
      name: CONVERSATION_HERO_OPTIONS_SLOT,
      id: 'worktree-arming-panel',
      order: 100,
      locale: NS,
      inject: expect.any(Function),
    })
    const face = (entry.meta.inject as () => HeroArmingSlotInjected)()
    expect(Object.keys(face)).toEqual(['panelPropsOf'])
    expect(entry.component).toBe(HeroArmingSlot)
  })

  it('注入面按槽传入的 sessionId 与 t 合成面板 props（会话分片、cwd/blank、文案同源）', () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-a'] = { cwd: '/repo-a', blank: true }
    apply(ctx)
    const { entry } = heroEntry(ctx)
    const tFn = (key: string): string => `zh:${key}`
    const props = (entry.meta.inject as () => HeroArmingSlotInjected)().panelPropsOf('sess-a', tFn)
    expect(props.sessionIdOf()).toBe('sess-a')
    expect(props.t).toBe(tFn)
    expect(props.currentCwd()).toBe('/repo-a')
    expect(props.currentBlank()).toBe(true)
  })

  it('showArmingPanel 关 → 零注册；开 → 注册一条；再关 → 回收；effect disposer 幂等并退订', () => {
    const ctx = createFakeCtx()
    installRemovableSlotInject(ctx)
    const scoped = fakeConfigForms({ showArmingPanel: false })
    ctx.configForms = scoped.forms
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)!
    const dispose = effect.cb() as () => void
    const active = (): number => ctx._injectedSlots.filter((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT).length

    expect(active()).toBe(0)

    scoped.push({ showArmingPanel: true })
    expect(active()).toBe(1)
    ctx._injectedSlots.find((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT)!.register()
    expect(ctx._slots.filter((s) => (s.meta as { id?: string }).id === 'worktree-arming-panel')).toHaveLength(1)

    scoped.push({ showArmingPanel: false })
    expect(active()).toBe(0)
    expect(ctx._slots).toHaveLength(0)

    dispose()
    dispose()
    expect(scoped.listeners).toHaveLength(0)
    expect(active()).toBe(0)
  })

  it('开关连续翻转：活动注册恒 ≤1 且旧注册被回收（不产生重复 id）', () => {
    const ctx = createFakeCtx()
    installRemovableSlotInject(ctx)
    const scoped = fakeConfigForms({ showArmingPanel: true })
    ctx.configForms = scoped.forms
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)!
    const dispose = effect.cb() as () => void
    const active = (): number => ctx._injectedSlots.filter((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT).length

    expect(active()).toBe(1)
    expect(() => {
      for (let i = 0; i < 3; i++) {
        scoped.push({ showArmingPanel: false })
        expect(active()).toBe(0)
        scoped.push({ showArmingPanel: true })
        expect(active()).toBe(1)
      }
    }).not.toThrow()

    dispose()
    expect(active()).toBe(0)
  })

  it('传入 sessionId 与快照当前会话（retainedBy 命中行）不同 → 武装/解除都按传入会话，store 分片不串', async () => {
    const ctx = createFakeCtx()
    const heroSession = { command: vi.fn().mockResolvedValue({ ok: true, value: { matched: true } }) }
    const otherSession = { command: vi.fn().mockResolvedValue({ ok: true, value: { matched: true } }) }
    const bindings: Record<string, { session: typeof heroSession }> = {
      'sess-hero': { session: heroSession },
      'sess-other': { session: otherSession },
    }
    ;(ctx.sessions as unknown as { binding: unknown }).binding = vi.fn((id: string) => bindings[id])
    ctx._sessionSnapshot.byId = {
      'sess-other': { cwd: '/repo-other', blank: true, retainedBy: { mainView: 1 } },
      'sess-hero': { cwd: '/repo-hero', blank: true },
    }

    const props = captureHeroPanel(ctx, 'sess-hero')
    expect(props.sessionIdOf()).toBe('sess-hero')
    expect(props.currentCwd()).toBe('/repo-hero')
    expect(props.currentBlank()).toBe(true)

    await props.armWorktreeMode('worktree/a', 'feat/x')
    expect(heroSession.command).toHaveBeenCalledWith('/worktree mode-on worktree/a --base feat/x')
    expect(otherSession.command).not.toHaveBeenCalled()
    expect(props.store.stateOf('sess-hero').worktree).toBe(true)
    expect(props.store.stateOf('sess-other').worktree).toBe(false)

    await props.disarmWorktreeMode()
    expect(heroSession.command).toHaveBeenLastCalledWith('/worktree mode-off')
    expect(otherSession.command).not.toHaveBeenCalled()
    expect(props.store.stateOf('sess-hero').worktree).toBe(false)
    expect(props.store.stateOf('sess-hero').name).toBeUndefined()
  })

  it('零 DOM 注入残留：无 MutationObserver / 无 body 追加 / 旧 legacy 目录已删除', () => {
    const observer = vi.fn()
    vi.stubGlobal('MutationObserver', observer)
    const appendChild = vi.spyOn(document.body, 'appendChild')
    const ctx = createFakeCtx()
    apply(ctx)
    const effect = ctx._effects.find((e) => e.label === HERO_EFFECT_LABEL)!
    effect.cb()
    const injected = ctx._injectedSlots.find((s) => s.slot === CONVERSATION_HERO_OPTIONS_SLOT)!
    injected.register()
    const entry = ctx._slots.find((s) => (s.meta as { name?: string }).name === CONVERSATION_HERO_OPTIONS_SLOT)!
    void (entry.meta.inject as () => HeroArmingSlotInjected)().panelPropsOf('sess-1', (key) => key)
    appendChild.mockRestore()

    expect(observer).not.toHaveBeenCalled()
    expect(appendChild).not.toHaveBeenCalled()
    expect(document.body.innerHTML).toBe('')
    expect(existsSync(LEGACY_DIR)).toBe(false)
  })
})

describe('disarmWorktreeMode（经 hero 槽注入面：解除武装 + 清空该会话分片）', () => {
  it('command 成功 → `/worktree mode-off` 恰一次，store.clear 该会话', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const props = captureHeroPanel(ctx, 'sess-1')
    await props.armWorktreeMode('worktree/a')
    expect(props.store.stateOf('sess-1').worktree).toBe(true)

    await props.disarmWorktreeMode()
    expect(ctx._fakeSession.command).toHaveBeenLastCalledWith('/worktree mode-off')
    expect(props.store.stateOf('sess-1')).toEqual({
      name: undefined,
      worktree: false,
      reuseStaged: null,
      branch: null,
      base: null,
    })
  })

  it('command 失败 → reject armCommandFailed，store 分片保持原武装态', async () => {
    const ctx = createFakeCtx()
    ctx._sessionSnapshot.byId['sess-1'] = { cwd: '/repo', blank: true }
    const props = captureHeroPanel(ctx, 'sess-1')
    await props.armWorktreeMode('worktree/a')
    ctx._fakeSession.command.mockResolvedValueOnce({ ok: false, value: { matched: false } })

    await expect(props.disarmWorktreeMode()).rejects.toThrow('armCommandFailed')
    expect(props.store.stateOf('sess-1').worktree).toBe(true)
    expect(props.store.stateOf('sess-1').name).toBe('worktree/a')
  })

  it('无会话绑定 → reject armNoSession，不写 store', async () => {
    const ctx = createFakeCtx()
    ;(ctx.sessions as unknown as { binding: unknown }).binding = vi.fn(() => undefined)
    const { disarmWorktreeMode, store } = captureHeroPanel(ctx, 'sess-1')
    await expect(disarmWorktreeMode()).rejects.toThrow('armNoSession')
    expect(store.stateOf('sess-1').worktree).toBe(false)
  })
})
