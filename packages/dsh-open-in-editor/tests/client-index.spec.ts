// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { apply } from '../src/client/index.ts'
import { PLUGIN_PACKAGE_NAME } from '../src/client/components/settings/register.ts'
import {
  SHELL_TEXT_EN,
  SHELL_TEXT_ZH,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  CONTEXT_MENU_ICON_SLOT,
  type ContextMenuAction,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { OPEN_IN_EDITOR_MENU_SERVICE } from '../src/client/components/menu/service.ts'
import {
  SESSION_MENU_CONTRIBUTION_ID,
  SESSION_MENU_CONTRIBUTION_ORDER,
} from '../src/client/components/menu/session-menu-contribution.ts'
import {
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
} from '../src/client/components/menu/workspace-menu-contribution.ts'
import { resetEditorsApiCache } from '../src/client/components/menu/editors-api.ts'
import { OPEN_IN_EDITOR_API } from '../src/shared/protocol.ts'
import { en, NS, zh } from '../src/client/i18n/index.ts'
import { resolveWorkspacePath } from '../src/client/behaviors/session-path.ts'

const provideCalls: Array<{ name: string; face: unknown }> = []
const provideDisposers: Array<Mock<() => void>> = []
const ZH_TEXT: Readonly<Record<string, string>> = { ...zh }

afterEach(() => {
  resetEditorsApiCache()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

beforeEach(() => {
  provideCalls.length = 0
  provideDisposers.length = 0
})

interface InjectRecord {
  slot: string
  factory: () => () => void
  active: (() => void) | undefined
  dispose: Mock<() => void>
}

interface RegisterRecord {
  spec: Record<string, unknown>
  component: unknown
  dispose: Mock<() => void>
}

interface SessionListStub {
  readonly list: {
    getSnapshot: () => { readonly byId: Record<string, { readonly cwd?: string } | undefined> }
    subscribe: (listener: () => void) => () => void
  }
  readonly setCwd: (sessionId: string, cwd: string | undefined) => void
}

function makeSessionList(initial: Record<string, string | undefined> = {}): SessionListStub {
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
  const list: SessionListStub['list'] = {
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

function makeCtx(
  options: {
    configForms?: unknown
    services?: Record<string, unknown>
    sessions?: unknown
    omitSessions?: boolean
    slotsSpec?: Record<string, unknown>
    omitSlotsSpec?: boolean
    omitSlotsSubscribe?: boolean
    omitLocaleSubscribe?: boolean
  } = {},
): {
  ctx: Context
  injectCalls: InjectRecord[]
  registerCalls: RegisterRecord[]
  localeRegisterCalls: Array<{ ns: string; dicts: unknown }>
  effectDisposers: Array<() => void>
  effectNames: string[]
  getCalls: string[]
  localeSubscribers: Array<() => void>
} {
  const injectCalls: InjectRecord[] = []
  const registerCalls: RegisterRecord[] = []
  const localeRegisterCalls: Array<{ ns: string; dicts: unknown }> = []
  const effectDisposers: Array<() => void> = []
  const effectNames: string[] = []
  const getCalls: string[] = []
  const localeSubscribers: Array<() => void> = []
  const sessionsService = options.sessions ?? { list: makeSessionList().list }
  const ctx = Object.assign(new Context(), {
    configForms: options.configForms,
    get: (name: string): unknown => {
      getCalls.push(name)
      // 本包经 `ctx.get` 读取可选 configForms / sessions；其余服务走 services 表。
      if (name === 'configForms') return options.configForms
      if (name === 'sessions') return options.omitSessions === true ? undefined : sessionsService
      return options.services?.[name]
    },
    provide: (name: string, face: unknown): (() => void) => {
      const dispose = vi.fn((): void => {})
      provideCalls.push({ name, face })
      provideDisposers.push(dispose)
      return dispose
    },
    slots: {
      inject: (slot: string, factory: () => (() => void) | Iterable<() => void>): (() => void) => {
        const registered: Array<() => void> = []
        let active: (() => void) | undefined
        const record: InjectRecord = {
          slot,
          factory: () => {
            const effect = factory()
            if (typeof effect === 'function') {
              registered.push(effect)
            } else {
              for (const dispose of effect) registered.push(dispose)
            }
            const cleanup = (): void => {
              for (const dispose of registered.splice(0)) dispose()
            }
            active = cleanup
            record.active = cleanup
            return cleanup
          },
          active: undefined,
          dispose: vi.fn((): void => {}),
        }
        record.dispose.mockImplementation(() => {
          active?.()
        })
        injectCalls.push(record)
        return record.dispose
      },
      register: (spec: Record<string, unknown>, component: unknown): (() => void) => {
        const dispose = vi.fn((): void => {})
        registerCalls.push({ spec, component, dispose })
        return dispose
      },
      ...(options.omitSlotsSpec === true
        ? {}
        : {
            spec: (key: string): unknown => options.slotsSpec?.[key],
          }),
      ...(options.omitSlotsSubscribe === true
        ? {}
        : {
            subscribe:
              (_key: string, _fn: () => void): (() => void) =>
              () => {},
          }),
    },
    sessions: sessionsService,
    workspaces: { list: { getSnapshot: () => ({ items: [] }) } },
    locale: {
      register: (ns: string, dicts: unknown) => {
        localeRegisterCalls.push({ ns, dicts })
        return () => {}
      },
      bind: (ns: string) => (key: string) => (ns === NS ? (ZH_TEXT[key] ?? key) : key),
      getSnapshot: () => ({}),
      ...(options.omitLocaleSubscribe === true
        ? {}
        : {
            subscribe: (fn: () => void): (() => void) => {
              localeSubscribers.push(fn)
              return () => {
                const index = localeSubscribers.indexOf(fn)
                if (index >= 0) localeSubscribers.splice(index, 1)
              }
            },
          }),
    },
    effect: (fn: () => () => void, name?: string) => {
      const disposer = fn()
      if (typeof disposer === 'function') effectDisposers.push(disposer)
      effectNames.push(name ?? '')
      return disposer
    },
    inject:
      (_deps: readonly string[], _callback: (ctx: Context) => void): (() => void) =>
      () => {},
  })
  return {
    ctx,
    injectCalls,
    registerCalls,
    localeRegisterCalls,
    effectDisposers,
    effectNames,
    getCalls,
    localeSubscribers,
  }
}

function makeBindableScope(initial: Record<string, unknown> = {}) {
  let value = initial
  const listeners: Array<() => void> = []
  const scope = {
    getSnapshot: () => ({
      status: 'ready' as const,
      value,
      base: undefined,
      user: undefined,
      revision: 1,
      writable: true,
      mode: 'host' as const,
    }),
    subscribe: (listener: () => void) => {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      }
    },
    set: async () => {},
    unset: async () => {},
  }
  const get = vi.fn((_entryId: string) => scope)
  const binder = { get }
  return {
    binder,
    get,
    scope,
    setValue: (next: Record<string, unknown>) => {
      value = next
      for (const listener of listeners) listener()
    },
  }
}

interface FakeContribution {
  id: string
  target: string
  order: number
  observe?: () => readonly unknown[]
  resolve?: (
    target: unknown,
    signal: AbortSignal,
  ) => readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]>
}

interface ContextMenuRegistration {
  contribution: FakeContribution
  dispose: Mock<() => void>
}

interface ContextMenuFake {
  impl: { register: (contribution: unknown) => () => void; notify: (text: string, success?: boolean) => void }
  registrations: ContextMenuRegistration[]
  workspaceRegistrations: ContextMenuRegistration[]
  notify: Mock<(text: string, success?: boolean) => void>
  activeIds: () => string[]
  activeWorkspaceIds: () => string[]
}

function makeFakeContextMenus(): ContextMenuFake {
  const registrations: ContextMenuRegistration[] = []
  const workspaceRegistrations: ContextMenuRegistration[] = []
  const notify = vi.fn<(text: string, success?: boolean) => void>()
  const active = new Set<string>()
  return {
    impl: {
      register: (contribution: unknown): (() => void) => {
        const entry = contribution as FakeContribution
        const key = `${entry.target}:${entry.id}`
        if (active.has(key)) throw new Error(`重复的上下文菜单贡献：${key}`)
        active.add(key)
        const dispose = vi.fn((): void => {
          active.delete(key)
        })
        const record: ContextMenuRegistration = { contribution: entry, dispose }
        registrations.push(record)
        if (entry.target === 'workspace') workspaceRegistrations.push(record)
        return dispose
      },
      notify,
    },
    registrations,
    workspaceRegistrations,
    notify,
    activeIds: () => [...active],
    activeWorkspaceIds: () =>
      [...active].filter((key) => key.startsWith('workspace:')).map((key) => key.slice('workspace:'.length)),
  }
}

describe('· 字典注册', () => {
  it('apply 时 locale.register 以 NS + 通用层垫底后的 {zh, en} 调用（typed 双字典注册）', () => {
    const { ctx, localeRegisterCalls } = makeCtx()
    apply(ctx)
    expect(localeRegisterCalls).toHaveLength(1)
    expect(localeRegisterCalls[0]!.ns).toBe(NS)
    expect(localeRegisterCalls[0]!.dicts).toEqual({ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } })
  })
})

describe('服务出口 openInEditorMenu', () => {
  it('ctx.provide 以 OPEN_IN_EDITOR_MENU_SERVICE 注册 face（在早退之前）；出口为带 locale 文案坐席的包装层', () => {
    const { ctx } = makeCtx()
    apply(ctx)
    expect(OPEN_IN_EDITOR_MENU_SERVICE).toBe('openInEditorMenu')
    expect(provideCalls).toHaveLength(1)
    expect(provideCalls[0]!.name).toBe(OPEN_IN_EDITOR_MENU_SERVICE)
    // face 仍只暴露组件、不暴露内部实现；包装层在此注入 locale 文案坐席
    // （回归断言见 `menu/service-face.spec.tsx`）。
    const face = provideCalls[0]!.face as { OpenInAppMenu?: unknown } | undefined
    expect(typeof face?.OpenInAppMenu).toBe('function')
  })

  it('S6b: 无 configForms 也先 provide，且设置卡仍在早退之前注册（对端缺席不影响服务出口）', () => {
    const { ctx, injectCalls } = makeCtx()
    apply(ctx)
    expect(provideCalls).toHaveLength(1)
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
  })
})

describe('· 02 解析依赖装配（S7，02_session-path.md §3.4 ①）', () => {
  it('apply 安装 02 deps；worktree 服务的 ctx.get 惰性（安装期 0 次解析）→ 命中走对端 face；卸载后恒 resolve null', async () => {
    const pathOf = vi.fn(async (id: string) => (id === 's1' ? '/wt/p' : null))
    const { ctx, getCalls, effectDisposers } = makeCtx({ services: { worktreeSessionLookup: { pathOf } } })
    apply(ctx)
    // 惰性：安装期不解析 worktree 服务（服务名不进 inject；装载顺序不影响成败）
    expect(getCalls.filter((name) => name === 'worktreeSessionLookup')).toHaveLength(0)

    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/wt/p')
    expect(getCalls.filter((name) => name === 'worktreeSessionLookup')).toEqual(['worktreeSessionLookup'])
    expect(pathOf).toHaveBeenCalledWith('s1')

    for (const dispose of effectDisposers) dispose()
    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBeNull()
  })
})

describe('· 设置卡注册（宿主按包配置槽 plugins.bundle.config）', () => {
  it('按包槽恰一条：key = 包名、locale = 命名空间，无 order / id / tab', () => {
    const { binder } = makeBindableScope({})
    const { ctx, injectCalls, registerCalls } = makeCtx({ configForms: binder })
    apply(ctx)

    const slotsUsed = injectCalls.map((call) => call.slot)
    expect(slotsUsed.filter((slot) => slot === PLUGINS_BUNDLE_CONFIG_SLOT)).toHaveLength(1)
    expect(slotsUsed).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])

    const cardInject = injectCalls.find((call) => call.slot === PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(cardInject).toBeDefined()
    cardInject!.factory()
    expect(registerCalls).toHaveLength(1)
    const { spec, component } = registerCalls[0]!
    expect(spec).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: 'heavenzhen999-dsh-open-in-editor',
    })
    expect(spec.id).toBeUndefined()
    expect(spec.order).toBeUndefined()
    expect(spec.tab).toBeUndefined()
    expect(component).toBeTypeOf('function')
  })

  it('缺 configForms 时仍注册（不再由「取不到 scope」门控）', () => {
    const { ctx, injectCalls, registerCalls, effectDisposers } = makeCtx()
    expect(() => apply(ctx)).not.toThrow()

    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    injectCalls[0]!.factory()
    expect(registerCalls).toHaveLength(1)
    expect(registerCalls[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })
    expect(effectDisposers).toHaveLength(4)
  })
})

describe('· 上下文菜单服务接线', () => {
  it('服务存在：ctx.get(contextMenus) 读取一次，注册工作区贡献并注入图标槽（双开关默认先开后注册）', () => {
    const { binder } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, effectDisposers, effectNames, getCalls } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)

    expect(getCalls).toEqual(['configForms', 'sessions', 'contextMenus'])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    expect(fakeMenus.workspaceRegistrations[0]!.contribution).toMatchObject({
      id: WORKSPACE_MENU_CONTRIBUTION_ID,
      target: 'workspace',
      order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    })
    expect(effectDisposers).toHaveLength(7)
    expect(effectNames).toContain('dsh-open-in-editor: context menu icons')
    expect(effectNames).toContain('dsh-open-in-editor: workspace menu')

    const iconInjects = injectCalls.filter((call) => call.slot === CONTEXT_MENU_ICON_SLOT)
    expect(iconInjects).toHaveLength(1)
    iconInjects[0]!.factory()
  })

  it('图标槽 disposer 回收全部已注册 keyed 图标', () => {
    const { binder } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, registerCalls, effectDisposers, effectNames } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    const iconInject = injectCalls.find((call) => call.slot === CONTEXT_MENU_ICON_SLOT)!
    iconInject.factory()
    const iconRegistrations = registerCalls.filter((call) => call.spec.name === CONTEXT_MENU_ICON_SLOT)
    expect(iconRegistrations.length).toBeGreaterThan(0)
    for (const registration of iconRegistrations) expect(registration.dispose).not.toHaveBeenCalled()

    const iconEffectIndex = effectNames.indexOf('dsh-open-in-editor: context menu icons')
    effectDisposers[iconEffectIndex]!()
    for (const registration of iconRegistrations) expect(registration.dispose).toHaveBeenCalledTimes(1)
  })

  it('工作区贡献按「工作区开关 OR 复制行」挂载：只剩复制行仍注册，两者都关才注销，重开后重挂；旧第三配置键不参与门控', () => {
    const { binder, setValue } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    apply(ctx)
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    const first = fakeMenus.workspaceRegistrations[0]!

    setValue({ showWorkspaceMenu: false })
    expect(first.dispose).not.toHaveBeenCalled()
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showWorkspaceMenu: false, showCopyDirectory: false })
    expect(first.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])

    setValue({ showWorkspaceMenu: true, showCopyDirectory: true, showWorkspaceEditorRows: false })
    expect(fakeMenus.workspaceRegistrations).toHaveLength(2)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.workspaceRegistrations[1]!.contribution).toMatchObject({
      id: WORKSPACE_MENU_CONTRIBUTION_ID,
      target: 'workspace',
      order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    })
  })

  it('两开关独立：会话开关不重挂工作区整块贡献；清理停止订阅并幂等注销', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, effectDisposers, effectNames } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    const first = fakeMenus.workspaceRegistrations[0]!

    setValue({ showMenuItems: false, showWorkspaceMenu: true })
    expect(first.dispose).not.toHaveBeenCalled()
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    const workspaceEffectIndex = effectNames.indexOf('dsh-open-in-editor: workspace menu')
    const cleanup = effectDisposers[workspaceEffectIndex]!
    cleanup()
    expect(first.dispose).toHaveBeenCalledTimes(1)
    expect(() => {
      cleanup()
    }).not.toThrow()
    expect(first.dispose).toHaveBeenCalledTimes(1)

    setValue({ showMenuItems: true, showWorkspaceMenu: false })
    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
  })

  it('服务缺失：跳过菜单贡献与图标槽，设置卡与服务出口照常', () => {
    const { binder } = makeBindableScope({})
    const { ctx, injectCalls, effectDisposers, effectNames, getCalls } = makeCtx({ configForms: binder })
    expect(() => apply(ctx)).not.toThrow()

    expect(getCalls).toEqual(['configForms', 'sessions', 'contextMenus'])
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(effectDisposers).toHaveLength(4)
    expect(effectNames).not.toContain('dsh-open-in-editor: context menu icons')
    expect(effectNames).not.toContain('dsh-open-in-editor: session menu')
    expect(effectNames).not.toContain('dsh-open-in-editor: workspace menu')
    expect(provideCalls).toHaveLength(1)
  })

  it('开关连续切换与无关设置变化不触发重复 id 抛错，活动贡献始终与工作区 OR 门一致', () => {
    const { binder, setValue } = makeBindableScope({ showWorkspaceMenu: false, showCopyDirectory: false })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    expect(() => apply(ctx)).not.toThrow()
    expect(fakeMenus.workspaceRegistrations).toHaveLength(0)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])

    expect(() => setValue({ showWorkspaceMenu: true, showCopyDirectory: true })).not.toThrow()
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: true })).not.toThrow()
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: false, showCopyDirectory: false })).not.toThrow()
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: true })).not.toThrow()
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(2)
    expect(injectCalls.filter((call) => call.slot === CONTEXT_MENU_ICON_SLOT)).toHaveLength(1)
  })

  it('插件卸载：全部 effect 清理回收工作区贡献与图标槽注入，重复清理不抛错且后续设置变化不再重挂', () => {
    const { binder, setValue } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, effectDisposers } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    const iconInject = injectCalls.find((call) => call.slot === CONTEXT_MENU_ICON_SLOT)!
    const contribution = fakeMenus.workspaceRegistrations[0]!

    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
    expect(contribution.dispose).toHaveBeenCalledTimes(1)
    expect(iconInject.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])

    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
    expect(contribution.dispose).toHaveBeenCalledTimes(1)

    setValue({ showMenuItems: false, showWorkspaceMenu: false })
    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
  })

  it('服务残缺（非对象或缺少 register/notify）：视为缺失不抛错，其它注册照常', () => {
    for (const contextMenus of [null, {}, { register: () => () => {} }, { notify: () => {} }]) {
      const { binder } = makeBindableScope({})
      const { ctx, injectCalls, effectDisposers, effectNames } = makeCtx({
        configForms: binder,
        services: { contextMenus },
      })
      expect(() => apply(ctx)).not.toThrow()
      expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
      expect(effectDisposers).toHaveLength(4)
      expect(effectNames).not.toContain('dsh-open-in-editor: context menu icons')
      expect(effectNames).not.toContain('dsh-open-in-editor: session menu')
      expect(effectNames).not.toContain('dsh-open-in-editor: workspace menu')
    }
  })

  it('三开关全关：设置卡仍注册（早退前），两菜单都摘除；任一开关重新打开后各自恢复', () => {
    const { binder, setValue } = makeBindableScope({
      showMenuItems: false,
      showWorkspaceMenu: false,
      showCopyDirectory: false,
    })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, registerCalls, getCalls } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    expect(getCalls).toEqual(['configForms', 'sessions', 'contextMenus'])
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONTEXT_MENU_ICON_SLOT])
    expect(fakeMenus.registrations).toHaveLength(0)
    expect(fakeMenus.activeIds()).toEqual([])

    const cardInject = injectCalls.find((call) => call.slot === PLUGINS_BUNDLE_CONFIG_SLOT)!
    cardInject.factory()
    expect(registerCalls).toHaveLength(1)
    expect(registerCalls[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })

    setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])
    expect(fakeMenus.activeIds().sort()).toEqual(
      [`session:${SESSION_MENU_CONTRIBUTION_ID}`, `sessionHeader:${SESSION_MENU_CONTRIBUTION_ID}`].sort(),
    )
    setValue({ showMenuItems: true, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
  })

  it('两开关独立：一个开关只摘除自己的菜单，不影响另一个', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const { ctx } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    apply(ctx)
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: false, showWorkspaceMenu: true })
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.activeWorkspaceIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(fakeMenus.activeWorkspaceIds()).toEqual([])
    expect(fakeMenus.workspaceRegistrations).toHaveLength(1)
  })
})

describe('· 会话菜单贡献接线（默认注册、双开关、cwd 与生命周期）', () => {
  it('默认注册两个会话目标与工作区贡献，注入图标槽且不再使用旧会话头槽位', () => {
    const { binder } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, registerCalls, effectNames, effectDisposers } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)

    expect(
      fakeMenus.registrations.map(({ contribution }) => ({
        id: contribution.id,
        target: contribution.target,
        order: contribution.order,
      })),
    ).toEqual([
      { id: SESSION_MENU_CONTRIBUTION_ID, target: 'session', order: SESSION_MENU_CONTRIBUTION_ORDER },
      { id: SESSION_MENU_CONTRIBUTION_ID, target: 'sessionHeader', order: SESSION_MENU_CONTRIBUTION_ORDER },
      { id: WORKSPACE_MENU_CONTRIBUTION_ID, target: 'workspace', order: WORKSPACE_MENU_CONTRIBUTION_ORDER },
    ])
    expect(SESSION_MENU_CONTRIBUTION_ID).toBe('dsh-open-in-editor.openWith')
    expect(SESSION_MENU_CONTRIBUTION_ORDER).toBe(500)
    expect(effectNames).toContain('dsh-open-in-editor: session menu')
    expect(effectNames).toContain('dsh-open-in-editor: workspace menu')
    expect(effectNames).toContain('dsh-open-in-editor: context menu icons')

    const slots = injectCalls.map((call) => call.slot)
    expect(slots).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONTEXT_MENU_ICON_SLOT])
    expect(registerCalls.map((call) => call.spec.name)).toEqual([])

    for (const dispose of effectDisposers) dispose()
    expect(fakeMenus.registrations.map((record) => record.dispose.mock.calls.length)).toEqual([1, 1, 1])
    expect(fakeMenus.activeIds()).toEqual([])
  })

  it('会话贡献 observe 暴露 locale 与会话列表源；cwd 晚到后按最新快照解析并用于打开', async () => {
    const { binder } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const sessions = makeSessionList({})
    const fetchCalls: Array<{ url: string; init?: RequestInit }> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL, init?: RequestInit) => {
        const target = String(url)
        fetchCalls.push({ url: target, init })
        if (target.includes(OPEN_IN_EDITOR_API.editors)) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              editors: [{ id: 'vscode', name: 'vscode', resolved: '/usr/bin/code', default: true, icon: null }],
            }),
          } as unknown as Response
        }
        if (target.includes(OPEN_IN_EDITOR_API.openEditor)) {
          return { ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response
        }
        throw new Error(`unexpected fetch: ${target}`)
      }),
    )
    const { ctx } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
      sessions: { list: sessions.list },
    })
    apply(ctx)
    const byTarget = (target: 'session' | 'sessionHeader') => {
      const record = fakeMenus.registrations.find((candidate) => candidate.contribution.target === target)
      expect(record).toBeDefined()
      return record!.contribution
    }
    const observe = byTarget('session').observe?.() ?? []
    expect(observe).toContain(sessions.list)
    const hasSnapshotApi = (source: unknown): boolean =>
      typeof source === 'object' &&
      source !== null &&
      typeof (source as { getSnapshot?: unknown }).getSnapshot === 'function' &&
      typeof (source as { subscribe?: unknown }).subscribe === 'function'
    // locale + 会话列表 + 设置快照三个源都在：设置变化也要重新解析。
    expect(observe).toHaveLength(3)
    expect(observe.every((source) => source === sessions.list || hasSnapshotApi(source))).toBe(true)

    const resolve = (target: 'session' | 'sessionHeader') =>
      byTarget(target).resolve!(
        target === 'session' ? { sessionId: 's1', displayTitle: '会话 1' } : { sessionId: 's1' },
        new AbortController().signal,
      )
    await expect(resolve('session')).resolves.toEqual([])
    await expect(resolve('sessionHeader')).resolves.toEqual([])
    expect(fetchCalls).toHaveLength(0)

    sessions.setCwd('s1', '/ws/late')
    const actions = await resolve('session')
    expect(actions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    const children = actions[0]!.children ?? []
    expect(children.map((action) => action.id)).toEqual(['editor:vscode'])
    expect(actions[0]!.separatorBefore).toBeUndefined()
    expect(actions[1]!.separatorBefore).toBe(true)
    const headerActions = await resolve('sessionHeader')
    expect(headerActions.map((action) => action.id)).toEqual(['openWith', 'copy-path'])
    expect(headerActions[0]!.separatorBefore).toBe(true)
    expect(headerActions[0]!.children?.map((action) => action.id)).toEqual(['editor:vscode'])
    expect(headerActions[1]!.separatorBefore).toBe(true)
    expect(fetchCalls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.editors))).toHaveLength(1)

    await children[0]!.run?.()
    const openCalls = fetchCalls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))
    expect(openCalls).toHaveLength(1)
    expect(JSON.parse(String(openCalls[0]!.init?.body))).toEqual({ editorId: 'vscode', cwd: '/ws/late' })
  })

  it('会话开关独立摘挂两个会话目标（重开恢复），工作区开关不动会话；无关设置变化不触发重挂', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, registerCalls } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    const sessionKeys = [`session:${SESSION_MENU_CONTRIBUTION_ID}`, `sessionHeader:${SESSION_MENU_CONTRIBUTION_ID}`]
    const workspaceKey = `workspace:${WORKSPACE_MENU_CONTRIBUTION_ID}`
    expect(fakeMenus.activeIds().sort()).toEqual([...sessionKeys, workspaceKey].sort())
    expect(fakeMenus.registrations).toHaveLength(3)
    const [sessionFirst, headerFirst, workspaceFirst] = fakeMenus.registrations
    expect(sessionFirst!.contribution.target).toBe('session')
    expect(headerFirst!.contribution.target).toBe('sessionHeader')
    expect(workspaceFirst!.contribution.target).toBe('workspace')

    setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(workspaceFirst!.dispose).toHaveBeenCalledTimes(1)
    expect(sessionFirst!.dispose).not.toHaveBeenCalled()
    expect(headerFirst!.dispose).not.toHaveBeenCalled()
    expect(fakeMenus.activeIds().sort()).toEqual(sessionKeys.sort())

    setValue({ showMenuItems: false, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(sessionFirst!.dispose).toHaveBeenCalledTimes(1)
    expect(headerFirst!.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.registrations).toHaveLength(3)
    expect(fakeMenus.activeIds()).toEqual([])
    const cardInject = injectCalls.find((call) => call.slot === PLUGINS_BUNDLE_CONFIG_SLOT)!
    expect(cardInject.dispose).not.toHaveBeenCalled()
    cardInject.factory()
    expect(registerCalls).toHaveLength(1)
    expect(registerCalls[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })

    setValue({ showMenuItems: true, showWorkspaceMenu: false, showCopyDirectory: false })
    expect(fakeMenus.registrations).toHaveLength(5)
    expect(fakeMenus.activeIds().sort()).toEqual(sessionKeys.sort())
    const sessionSecond = fakeMenus.registrations.slice(3)
    expect(sessionSecond.map((record) => `${record.contribution.target}:${record.contribution.id}`).sort()).toEqual(
      sessionKeys.sort(),
    )

    setValue({
      showMenuItems: true,
      showWorkspaceMenu: false,
      showCopyDirectory: false,
      showWorkspaceEditorRows: false,
    })
    expect(fakeMenus.registrations).toHaveLength(5)
    for (const record of sessionSecond) expect(record.dispose).not.toHaveBeenCalled()

    setValue({ showMenuItems: true, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(fakeMenus.registrations).toHaveLength(6)
    expect(fakeMenus.activeIds().sort()).toEqual([...sessionKeys, workspaceKey].sort())
  })

  it('设置变化只重解析不重挂：resolve 读最新快照，复制行开关单独控制顶层复制行（OR 门）', async () => {
    const { binder, setValue } = makeBindableScope({
      showMenuItems: true,
      showWorkspaceMenu: true,
      showCopyDirectory: true,
    })
    const fakeMenus = makeFakeContextMenus()
    const sessions = makeSessionList({ s1: '/ws/session' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL) => {
        if (String(url).includes(OPEN_IN_EDITOR_API.editors)) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              editors: [{ id: 'vscode', name: 'vscode', resolved: '/usr/bin/code', default: true, icon: null }],
            }),
          } as unknown as Response
        }
        throw new Error(`unexpected fetch: ${String(url)}`)
      }),
    )
    const { ctx } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
      sessions: { list: sessions.list },
    })
    apply(ctx)
    const sessionRecord = fakeMenus.registrations.find((record) => record.contribution.target === 'session')!
    const resolve = (): readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]> =>
      sessionRecord.contribution.resolve!({ sessionId: 's1', displayTitle: '会话 1' }, new AbortController().signal)

    expect(((await resolve()) as readonly ContextMenuAction[]).map((action) => action.id)).toEqual([
      'openWith',
      'copy-path',
    ])

    setValue({ showMenuItems: true, showWorkspaceMenu: true, showCopyDirectory: false })
    expect(fakeMenus.registrations).toHaveLength(3)
    expect(sessionRecord.dispose).not.toHaveBeenCalled()
    expect(((await resolve()) as readonly ContextMenuAction[]).map((action) => action.id)).toEqual(['openWith'])

    setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: true })
    expect(fakeMenus.registrations).toHaveLength(3)
    expect(((await resolve()) as readonly ContextMenuAction[]).map((action) => action.id)).toEqual(['copy-path'])

    setValue({ showMenuItems: false, showWorkspaceMenu: true, showCopyDirectory: false })
    expect(sessionRecord.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.activeIds()).toEqual([`workspace:${WORKSPACE_MENU_CONTRIBUTION_ID}`])
  })

  it('卸载清理幂等：双会话目标回收、旧动作失效、后续设置变化不重挂', async () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const sessions = makeSessionList({ s1: '/ws/session' })
    const fetchCalls: Array<{ url: string; init?: RequestInit }> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL, init?: RequestInit) => {
        const target = String(url)
        fetchCalls.push({ url: target, init })
        if (target.includes(OPEN_IN_EDITOR_API.editors)) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              editors: [{ id: 'vscode', name: 'vscode', resolved: '/usr/bin/code', default: true, icon: null }],
            }),
          } as unknown as Response
        }
        if (target.includes(OPEN_IN_EDITOR_API.openEditor)) {
          return { ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response
        }
        throw new Error(`unexpected fetch: ${target}`)
      }),
    )
    const { ctx, effectDisposers, effectNames } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
      sessions: { list: sessions.list },
    })
    apply(ctx)
    const sessionContribution = fakeMenus.registrations.find(
      (record) => record.contribution.target === 'session',
    )!.contribution
    const actions = await sessionContribution.resolve!(
      { sessionId: 's1', displayTitle: '会话 1' },
      new AbortController().signal,
    )
    const editorAction = actions[0]!.children![0]!

    const sessionEffectIndex = effectNames.indexOf('dsh-open-in-editor: session menu')
    const sessionCleanup = effectDisposers[sessionEffectIndex]!
    expect(() => sessionCleanup()).not.toThrow()
    expect(fakeMenus.activeIds()).not.toContain(`session:${SESSION_MENU_CONTRIBUTION_ID}`)
    expect(fakeMenus.activeIds()).not.toContain(`sessionHeader:${SESSION_MENU_CONTRIBUTION_ID}`)
    await expect(
      sessionContribution.resolve!({ sessionId: 's1', displayTitle: '会话 1' }, new AbortController().signal),
    ).resolves.toEqual([])
    await editorAction.run?.()
    expect(fetchCalls.filter((call) => call.url.includes(OPEN_IN_EDITOR_API.openEditor))).toHaveLength(0)
    expect(fakeMenus.notify).not.toHaveBeenCalled()

    expect(() => {
      sessionCleanup()
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
    expect(fakeMenus.activeIds()).toEqual([])
    for (const record of fakeMenus.registrations) expect(record.dispose).toHaveBeenCalledTimes(1)

    setValue({ showMenuItems: false, showWorkspaceMenu: false })
    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.registrations).toHaveLength(3)
  })
})

describe('· 上下文菜单服务降级', () => {
  // degrade: open-in-editor-context-menus
  it('服务缺失：apply 不抛错、不注册菜单贡献与图标槽、不注入 DOM，设置卡与服务出口照常', () => {
    const { binder } = makeBindableScope({ showMenuItems: true })
    const { ctx, injectCalls, registerCalls, effectDisposers, effectNames, getCalls } = makeCtx({
      configForms: binder,
    })
    document.body.innerHTML = ''
    expect(() => apply(ctx)).not.toThrow()

    expect(getCalls).toEqual(['configForms', 'sessions', 'contextMenus'])
    expect(effectNames).not.toContain('dsh-open-in-editor: context menu icons')
    expect(effectNames).not.toContain('dsh-open-in-editor: workspace menu')
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(document.body.innerHTML).toBe('')

    for (const call of injectCalls) call.factory()
    expect(registerCalls).toHaveLength(1)
    expect(registerCalls[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })
    expect(provideCalls).toHaveLength(1)
    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
  })
})

describe('· fail-open', () => {
  // degrade: open-in-editor-config-forms
  it('无 configForms → 不抛错、服务出口仍在、设置卡仍注册，菜单接线整段不执行', () => {
    const { ctx, injectCalls, effectDisposers } = makeCtx()
    expect(() => apply(ctx)).not.toThrow()
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(effectDisposers).toHaveLength(4)
    expect(provideCalls).toHaveLength(1)
    expect(provideDisposers).toHaveLength(1)
  })

  // degrade: open-in-editor-sessions
  it('无 sessions → apply 不抛错，服务出口、设置卡与会话/工作区贡献照常，不注入会话列表观察源', () => {
    const { binder } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, effectDisposers } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
      omitSessions: true,
    })
    expect(() => apply(ctx)).not.toThrow()

    expect(provideCalls).toHaveLength(1)
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONTEXT_MENU_ICON_SLOT])
    expect(fakeMenus.registrations.map(({ contribution }) => contribution.target)).toEqual([
      'session',
      'sessionHeader',
      'workspace',
    ])
    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
  })
})
