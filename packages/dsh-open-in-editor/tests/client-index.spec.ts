// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { apply } from '../src/client/index.ts'
import { PLUGIN_PACKAGE_NAME } from '../src/client/components/settings/register.ts'
import {
  SHELL_TEXT_EN,
  SHELL_TEXT_ZH,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  CONTEXT_MENU_ICON_SLOT,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { OPEN_MENU_SLOT_ID, OPEN_MENU_SLOT_ORDER } from '../src/client/components/menu/register.ts'
import { OPEN_IN_EDITOR_MENU_SERVICE } from '../src/client/components/menu/service.ts'
import {
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
} from '../src/client/components/menu/workspace-menu-contribution.ts'
import { en, NS, zh } from '../src/client/i18n/index.ts'
import { resolveWorkspacePath } from '../src/client/behaviors/session-path.ts'

const provideCalls: Array<{ name: string; face: unknown }> = []
const provideDisposers: Array<Mock<() => void>> = []
const ZH_TEXT: Readonly<Record<string, string>> = { ...zh }

afterEach(() => {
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

function makeCtx(
  options: {
    configForms?: unknown
    services?: Record<string, unknown>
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
  const ctx = Object.assign(new Context(), {
    configForms: options.configForms,
    get: (name: string): unknown => {
      getCalls.push(name)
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
    sessions: { list: { getSnapshot: () => ({ items: [] }) } },
    workspaces: { list: { getSnapshot: () => ({ items: [] }) } },
    locale: {
      register: (ns: string, dicts: unknown) => {
        localeRegisterCalls.push({ ns, dicts })
        return () => {}
      },
      bind: (ns: string) => (key: string) => (ns === NS ? (ZH_TEXT[key] ?? key) : key),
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

interface ContextMenuFake {
  impl: { register: (contribution: unknown) => () => void; notify: (text: string, success?: boolean) => void }
  registrations: Array<{
    contribution: { id: string; target: string; order: number }
    dispose: Mock<() => void>
  }>
  notify: Mock<(text: string, success?: boolean) => void>
  activeIds: () => string[]
}

function makeFakeContextMenus(): ContextMenuFake {
  const registrations: ContextMenuFake['registrations'] = []
  const notify = vi.fn<(text: string, success?: boolean) => void>()
  const active = new Set<string>()
  return {
    impl: {
      register: (contribution: unknown): (() => void) => {
        const entry = contribution as { id: string; target: string; order: number }
        if (active.has(entry.id)) throw new Error(`重复的上下文菜单贡献 id：${entry.id}`)
        active.add(entry.id)
        const dispose = vi.fn((): void => {
          active.delete(entry.id)
        })
        registrations.push({ contribution: entry, dispose })
        return dispose
      },
      notify,
    },
    registrations,
    notify,
    activeIds: () => [...active],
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
  it('apply 安装 02 deps；ctx.get 惰性（安装期 0 调用）→ 命中走对端 face；卸载后恒 resolve null', async () => {
    const pathOf = vi.fn(async (id: string) => (id === 's1' ? '/wt/p' : null))
    const { ctx, getCalls, effectDisposers } = makeCtx({ services: { worktreeSessionLookup: { pathOf } } })
    apply(ctx)
    // 惰性：安装期不解析服务（服务名不进 inject；装载顺序不影响成败）
    expect(getCalls).toHaveLength(0)

    await expect(resolveWorkspacePath({ sessionId: 's1' })).resolves.toBe('/wt/p')
    expect(getCalls).toEqual(['worktreeSessionLookup'])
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
    expect(slotsUsed).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONVERSATION_SESSION_HEADER_UTILITIES_SLOT])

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

describe('· 头部自建打开菜单槽位注册（S2-S5）', () => {
  it('conversation.session.header.utilities register spec = 新 id/order/locale + inject 面（scope 直出）', () => {
    const { binder, scope } = makeBindableScope({ showMenuItems: true })
    const { ctx, injectCalls, registerCalls } = makeCtx({ configForms: binder })
    apply(ctx)
    expect(NS).toBe('heavenzhen999-dsh-open-in-editor')
    const menuInject = injectCalls.find((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)
    expect(menuInject).toBeDefined()
    menuInject!.factory()
    expect(registerCalls).toHaveLength(1)
    const { spec, component } = registerCalls[0]!
    expect(spec).toMatchObject({
      name: CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
      id: OPEN_MENU_SLOT_ID,
      order: OPEN_MENU_SLOT_ORDER,
      locale: NS,
    })
    expect(OPEN_MENU_SLOT_ID).toBe('dsh-open-in-editor-open-menu')
    expect(OPEN_MENU_SLOT_ORDER).toBe(0)
    expect(spec.inject).toBeTypeOf('function')
    expect((spec.inject as () => { openInEditorSettings: unknown })()).toEqual({ openInEditorSettings: scope })
    expect(component).toBeTypeOf('function')
  })

  it('设置变更 → 菜单槽位 dispose（旧注册回收）+ 重新 inject/register', () => {
    const { binder, get, setValue } = makeBindableScope({ showMenuItems: true })
    const { ctx, injectCalls, registerCalls } = makeCtx({ configForms: binder })
    apply(ctx)
    expect(get).toHaveBeenCalledTimes(2)
    expect(get).toHaveBeenNthCalledWith(1, NS)
    expect(get).toHaveBeenNthCalledWith(2, NS)
    const first = injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)[0]!
    first.factory()
    expect(registerCalls).toHaveLength(1)
    const firstRegisterDispose = registerCalls[0]!.dispose

    setValue({ showMenuItems: false })
    expect(first.dispose).toHaveBeenCalledTimes(1)
    expect(firstRegisterDispose).toHaveBeenCalledTimes(1)
    expect(injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toHaveLength(1)

    setValue({ showMenuItems: true })
    const menuInjects = injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)
    expect(menuInjects).toHaveLength(2)
    menuInjects[1]!.factory()
    expect(registerCalls).toHaveLength(2)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('S3b: showMenuItems === undefined / 非 ready → 视为开启（注册）', () => {
    const { binder } = makeBindableScope({})
    const { ctx, injectCalls, registerCalls } = makeCtx({ configForms: binder })
    apply(ctx)
    expect(injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toHaveLength(1)
    injectCalls.find((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)!.factory()
    expect(registerCalls).toHaveLength(1)
  })

  it('fiber teardown → 聚合 disposer 回收（字典 + 服务 provide + 菜单槽位/订阅），订阅不再触发重注册', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true })
    const { ctx, injectCalls, registerCalls, effectDisposers } = makeCtx({ configForms: binder })
    apply(ctx)
    expect(effectDisposers).toHaveLength(5)
    const menuInject = injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)[0]!
    menuInject.factory()
    expect(registerCalls).toHaveLength(1)

    for (const dispose of effectDisposers) dispose()
    expect(provideDisposers).toHaveLength(1)
    expect(provideDisposers[0]).toHaveBeenCalledTimes(1)
    expect(menuInject.dispose).toHaveBeenCalledTimes(1)
    expect(registerCalls[0]!.dispose).toHaveBeenCalledTimes(1)

    setValue({ showMenuItems: false })
    setValue({ showMenuItems: true })
    expect(injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toHaveLength(1)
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

    expect(getCalls).toEqual(['contextMenus'])
    expect(fakeMenus.registrations).toHaveLength(1)
    expect(fakeMenus.registrations[0]!.contribution).toMatchObject({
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

  it('工作区菜单开关关闭先注销整块贡献且不再注册，重开后按新状态重新注册；旧第三配置键不参与门控', () => {
    const { binder, setValue } = makeBindableScope({})
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    apply(ctx)
    expect(fakeMenus.registrations).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    const first = fakeMenus.registrations[0]!
    const headerInject = injectCalls.find((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)!

    setValue({ showWorkspaceMenu: false })
    expect(first.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.registrations).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([])
    expect(headerInject.dispose).not.toHaveBeenCalled()

    setValue({ showWorkspaceMenu: true, showWorkspaceEditorRows: false })
    expect(fakeMenus.registrations).toHaveLength(2)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.registrations[1]!.contribution).toMatchObject({
      id: WORKSPACE_MENU_CONTRIBUTION_ID,
      target: 'workspace',
      order: WORKSPACE_MENU_CONTRIBUTION_ORDER,
    })
    expect(headerInject.dispose).not.toHaveBeenCalled()
  })

  it('两开关独立：覆盖会话开关只控头部槽，不重挂工作区整块贡献；清理停止订阅并幂等注销', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, effectDisposers, effectNames, injectCalls } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    expect(fakeMenus.registrations).toHaveLength(1)
    const first = fakeMenus.registrations[0]!
    const headerInject = injectCalls.find((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)!

    setValue({ showMenuItems: false, showWorkspaceMenu: true })
    expect(headerInject.dispose).toHaveBeenCalledTimes(1)
    expect(first.dispose).not.toHaveBeenCalled()
    expect(fakeMenus.registrations).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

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
    expect(fakeMenus.registrations).toHaveLength(1)
  })

  it('服务缺失：跳过菜单贡献与图标槽，自建菜单槽/设置卡/服务出口照常', () => {
    const { binder } = makeBindableScope({})
    const { ctx, injectCalls, effectDisposers, getCalls } = makeCtx({ configForms: binder })
    expect(() => apply(ctx)).not.toThrow()

    expect(getCalls).toEqual(['contextMenus'])
    expect(injectCalls.map((call) => call.slot)).toEqual([
      PLUGINS_BUNDLE_CONFIG_SLOT,
      CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
    ])
    expect(effectDisposers).toHaveLength(5)
    expect(provideCalls).toHaveLength(1)
  })

  it('开关连续切换与无关设置变化不触发重复 id 抛错，活动贡献始终与工作区开关一致', () => {
    const { binder, setValue } = makeBindableScope({ showWorkspaceMenu: false })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    expect(() => apply(ctx)).not.toThrow()
    expect(fakeMenus.registrations).toHaveLength(0)
    expect(fakeMenus.activeIds()).toEqual([])

    expect(() => setValue({ showWorkspaceMenu: true })).not.toThrow()
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.registrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: true })).not.toThrow()
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.registrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: false })).not.toThrow()
    expect(fakeMenus.activeIds()).toEqual([])
    expect(fakeMenus.registrations).toHaveLength(1)

    expect(() => setValue({ showMenuItems: false, showWorkspaceMenu: true })).not.toThrow()
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(fakeMenus.registrations).toHaveLength(2)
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
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    const iconInject = injectCalls.find((call) => call.slot === CONTEXT_MENU_ICON_SLOT)!
    const contribution = fakeMenus.registrations[0]!

    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
    expect(contribution.dispose).toHaveBeenCalledTimes(1)
    expect(iconInject.dispose).toHaveBeenCalledTimes(1)
    expect(fakeMenus.activeIds()).toEqual([])

    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
    expect(contribution.dispose).toHaveBeenCalledTimes(1)

    setValue({ showMenuItems: false, showWorkspaceMenu: false })
    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.registrations).toHaveLength(1)
  })

  it('服务残缺（非对象或缺少 register/notify）：视为缺失不抛错，其它注册照常', () => {
    for (const contextMenus of [null, {}, { register: () => () => {} }, { notify: () => {} }]) {
      const { binder } = makeBindableScope({})
      const { ctx, injectCalls, effectDisposers } = makeCtx({
        configForms: binder,
        services: { contextMenus },
      })
      expect(() => apply(ctx)).not.toThrow()
      expect(injectCalls.map((call) => call.slot)).toEqual([
        PLUGINS_BUNDLE_CONFIG_SLOT,
        CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
      ])
      expect(effectDisposers).toHaveLength(5)
    }
  })

  it('两开关均关闭：设置卡仍注册（早退前），两菜单都摘除；开关重新打开后各自恢复', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: false, showWorkspaceMenu: false })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls, registerCalls, getCalls } = makeCtx({
      configForms: binder,
      services: { contextMenus: fakeMenus.impl },
    })
    apply(ctx)
    expect(getCalls).toEqual(['contextMenus'])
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

    setValue({ showMenuItems: true, showWorkspaceMenu: false })
    expect(injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([])
    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])
    expect(injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)).toHaveLength(1)
  })

  it('两开关独立：一个开关只摘除自己的菜单，不影响另一个', () => {
    const { binder, setValue } = makeBindableScope({ showMenuItems: true, showWorkspaceMenu: true })
    const fakeMenus = makeFakeContextMenus()
    const { ctx, injectCalls } = makeCtx({ configForms: binder, services: { contextMenus: fakeMenus.impl } })
    apply(ctx)
    const headers = () => injectCalls.filter((call) => call.slot === CONVERSATION_SESSION_HEADER_UTILITIES_SLOT)
    expect(headers()).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: false, showWorkspaceMenu: true })
    expect(headers()[0]!.dispose).toHaveBeenCalledTimes(1)
    expect(headers()).toHaveLength(1)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: true, showWorkspaceMenu: true })
    expect(headers()).toHaveLength(2)
    expect(fakeMenus.activeIds()).toEqual([WORKSPACE_MENU_CONTRIBUTION_ID])

    setValue({ showMenuItems: true, showWorkspaceMenu: false })
    expect(fakeMenus.activeIds()).toEqual([])
    expect(fakeMenus.registrations).toHaveLength(1)
    expect(headers()[1]!.dispose).not.toHaveBeenCalled()
  })
})

describe('· 上下文菜单服务降级', () => {
  // degrade: open-in-editor-context-menus
  it('服务缺失：apply 不抛错、不注册菜单贡献与图标槽、不注入 DOM，设置卡与自建菜单槽/服务出口照常', () => {
    const { binder } = makeBindableScope({ showMenuItems: true })
    const { ctx, injectCalls, registerCalls, effectDisposers, effectNames, getCalls } = makeCtx({
      configForms: binder,
    })
    document.body.innerHTML = ''
    expect(() => apply(ctx)).not.toThrow()

    expect(getCalls).toEqual(['contextMenus'])
    expect(effectNames).not.toContain('dsh-open-in-editor: context menu icons')
    expect(effectNames).not.toContain('dsh-open-in-editor: workspace menu')
    expect(injectCalls.map((call) => call.slot)).toEqual([
      PLUGINS_BUNDLE_CONFIG_SLOT,
      CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
    ])
    expect(document.body.innerHTML).toBe('')

    for (const call of injectCalls) call.factory()
    expect(registerCalls).toHaveLength(2)
    expect(registerCalls[0]!.spec).toMatchObject({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PLUGIN_PACKAGE_NAME,
      locale: NS,
    })
    expect(registerCalls[1]!.spec).toMatchObject({
      name: CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
      id: OPEN_MENU_SLOT_ID,
    })
    expect(provideCalls).toHaveLength(1)
    expect(() => {
      for (const dispose of effectDisposers) dispose()
    }).not.toThrow()
  })
})

describe('· fail-open', () => {
  it('无 configForms → 不抛错、服务出口仍在、设置卡仍注册，菜单接线整段不执行', () => {
    const { ctx, injectCalls, effectDisposers } = makeCtx()
    expect(() => apply(ctx)).not.toThrow()
    expect(injectCalls.map((call) => call.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(effectDisposers).toHaveLength(4)
    expect(provideCalls).toHaveLength(1)
    expect(provideDisposers).toHaveLength(1)
  })
})
