// @vitest-environment jsdom
/**
 * Client entry smoke：入口只做三件事——注册字典、按快照挂样式、注册设置卡；
 * 不注入会话头槽、不注册 `model-badge`、不读模型目录与 `ctx.remote`。
 */
import { Context } from '@deepseek-ai/cordis'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PLUGINS_BUNDLE_CONFIG_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import * as host from '../src/host/index.ts'
import * as rootProxy from '../src/index.ts'
import { ARMED_CLASS } from '../src/client/behaviors/styles.ts'
import { apply } from '../src/client/index.ts'
import { NS } from '../src/client/i18n/index.ts'
import { PLUGIN_PACKAGE_NAME } from '../src/client/components/settings/register.ts'
import { CONFIG_DEFAULTS } from '../src/shared/config.ts'
import type { ConfigValues } from '../src/shared/types/index.ts'

const INJECTABLE_SERVICES = ['slots', 'locale', 'configForms']

/** 徽章下线后入口不得再向会话头注册的条目 id。 */
const RETIRED_REGISTRATION_IDS = ['model-badge']

interface Registered {
  meta: Record<string, unknown>
  component: unknown
}

interface ScopeLike {
  getSnapshot(): { status: string; revision?: number; value?: Partial<ConfigValues> }
  subscribe?(listener: () => void): () => void
}

function makeScope(value: Partial<ConfigValues> = {}): ScopeLike {
  let current = value
  const listeners: Array<() => void> = []
  return {
    getSnapshot: () => ({ status: 'ready' as const, revision: 1, value: current }),
    subscribe: (listener: () => void) => {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      }
    },
  }
}

function makePendingScope(): ScopeLike {
  return {
    // `SettingsFormModel` 构造时会订阅 scope，故未就绪的快照也要给可用的 `subscribe`。
    getSnapshot: () => ({ status: 'loading' }),
    subscribe: () => () => {},
  }
}

interface FakeOptions {
  /** 是否提供 locale 服务（缺省提供；`false` 走「可选服务缺席」分支）。 */
  readonly locale?: boolean
}

function createFakeContext(scope: ScopeLike | undefined, options: FakeOptions = {}) {
  const disposers: Array<() => void> = []
  const registered: Registered[] = []
  const injected: string[] = []
  // 槽注入的注销轨迹：卸载时宿主据此判断本包没有留下注册项。
  const unregistered: string[] = []
  const dictionaries: string[] = []
  const effect = (setup: () => unknown): (() => void) => {
    const result = setup()
    const disposer = typeof result === 'function' ? (result as () => void) : () => {}
    disposers.push(disposer)
    return disposer
  }
  // cordis 的 fiber 门控注入：依赖齐全时回调立即执行。徽章下线后入口不应再调用它。
  const fiberInject = vi.fn((_deps: readonly string[], callback: (scope: unknown) => void) => {
    callback({ effect })
  })
  const services: Record<string, unknown> = {
    ...(options.locale === false
      ? {}
      : {
          locale: {
            register: (namespace: string) => {
              dictionaries.push(namespace)
            },
            bind: () => (key: string) => key,
          },
        }),
    ...(scope === undefined ? {} : { configForms: { get: () => scope } }),
    slots: {
      spec: () => undefined,
      inject: (slot: string, register: () => unknown) => {
        injected.push(slot)
        register()
        return () => {
          unregistered.push(slot)
        }
      },
      register: (meta: Record<string, unknown>, component: unknown) => {
        registered.push({ meta, component })
        return meta
      },
    },
  }
  const queried: string[] = []
  const ctx = {
    effect,
    inject: fiberInject,
    // 必选服务按属性暴露（服务级 inject 保证就绪）；`get` 只记录轨迹，本包不应再经它取服务。
    get: (name: string): unknown => {
      queried.push(name)
      return Reflect.get(services, name)
    },
    ...services,
  } as unknown as Context
  return { ctx, disposers, registered, injected, unregistered, dictionaries, fiberInject, queried }
}

function readInject(entry: object): readonly unknown[] | undefined {
  const declared: unknown = Reflect.get(entry, 'inject')
  return declared === undefined ? undefined : (declared as readonly unknown[])
}

function cardOf(registered: readonly Registered[]): Registered | undefined {
  return registered.find((entry) => entry.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
}

beforeEach(() => {
  document.documentElement.classList.remove(ARMED_CLASS)
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

describe('host entry (src/host/index.ts)', () => {
  it('applies as a no-work function on a service-less ctx', () => {
    const minimalCtx = new Context()
    expect(host.apply(minimalCtx, { enabled: { get: () => false } })).toBeUndefined()
  })

  it('根代理 src/index.ts 与 src/host/index.ts 导出逐项一致', () => {
    expect(Object.keys(rootProxy).sort()).toEqual(Object.keys(host).sort())
    expect(rootProxy.Config).toBe(host.Config)
    expect(rootProxy.apply).toBe(host.apply)
  })
})

describe('client entry (src/client/index.ts)', () => {
  it('declares an inject array whose every member is answerable', async () => {
    const clientEntry = await import('../src/client/index.ts')
    const injected = readInject(clientEntry)
    expect(injected).toEqual(INJECTABLE_SERVICES)
    for (const service of injected ?? []) {
      expect(INJECTABLE_SERVICES).toContain(service)
    }
    // 三者都是必选服务：写进服务级 inject，Cordis 在服务就绪后才执行 apply。
  })

  it('必选服务按属性读取：apply 不经 ctx.get 取 locale / configForms', () => {
    const { ctx, registered, dictionaries, queried } = createFakeContext(makeScope({ enabled: true }))

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    // 属性读取承担装配；`ctx.get` 一旦被用来取这两个服务，本断言立刻变红。
    expect(queried).toEqual([])
    expect(dictionaries).toEqual([NS])
    expect(cardOf(registered)).toBeDefined()
  })

  it('never injects the client runtime service (boot-safety, kept from the old red line)', async () => {
    const clientEntry = await import('../src/client/index.ts')
    const injected = readInject(clientEntry) ?? []
    expect(injected).not.toContain('runtime')
  })

  it('registers the dictionary, arms the sheet and registers the card', () => {
    const { ctx, registered, dictionaries, injected } = createFakeContext(makeScope({ enabled: true }))

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    expect(dictionaries).toEqual([NS])
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)
    expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const card = cardOf(registered)
    expect(card).toBeDefined()
    expect(card!.meta.key).toBe(PLUGIN_PACKAGE_NAME)
    expect(card!.meta.locale).toBe(NS)
  })

  it('开关关闭时入口不挂激活类名（按初始快照决定）', () => {
    const { ctx, registered } = createFakeContext(makeScope({ enabled: false }))

    apply(ctx)

    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(false)
    expect(cardOf(registered)).toBeDefined()
  })

  it('缺 configForms 时不抛错、仍注册配置页，并按默认值挂样式', () => {
    const { ctx, registered } = createFakeContext(undefined)

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    const card = cardOf(registered)
    expect(card).toBeDefined()
    expect(card!.meta.key).toBe(PLUGIN_PACKAGE_NAME)
    expect(card!.meta.locale).toBe(NS)
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(CONFIG_DEFAULTS.enabled)
  })

  it('缺 locale 时不抛错、跳过字典注册，仍注册配置页并按默认值挂样式', () => {
    const { ctx, registered, dictionaries } = createFakeContext(undefined, { locale: false })

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    expect(dictionaries).toEqual([])
    const card = cardOf(registered)
    expect(card).toBeDefined()
    expect(card!.meta.key).toBe(PLUGIN_PACKAGE_NAME)
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(CONFIG_DEFAULTS.enabled)
  })
})

describe('入口对会话头槽零注入、零注册（需求 1.1 / 1.2 / 1.3）', () => {
  it('默认配置下不碰会话头槽，注册项恰为设置卡一条', () => {
    const { ctx, registered, injected } = createFakeContext(makeScope())

    apply(ctx)

    // 唯一允许的注入点是整包配置槽；会话头槽零注入由该等集白名单断言覆盖。
    expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(registered.map((entry) => entry.meta.id)).toEqual([undefined])
    expect(registered.filter((entry) => RETIRED_REGISTRATION_IDS.includes(String(entry.meta.id)))).toEqual([])
  })

  it('总闸关闭时同样零会话头注入', () => {
    const { ctx, registered, injected } = createFakeContext(makeScope({ enabled: false }))

    apply(ctx)

    expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(registered.some((entry) => RETIRED_REGISTRATION_IDS.includes(String(entry.meta.id)))).toBe(false)
  })

  it('入口不再走 ctx.inject 的依赖门控（徽章挂载链路已删）', () => {
    const { ctx, fiberInject } = createFakeContext(makeScope())

    apply(ctx)

    expect(fiberInject).not.toHaveBeenCalled()
  })

  it('卸载（跑完 effect disposer）后不残留会话头槽注册、样式与设置卡', () => {
    const { ctx, disposers, registered, injected, unregistered, dictionaries } = createFakeContext(
      makeScope({ enabled: true }),
    )

    apply(ctx)
    expect(disposers).toHaveLength(3)
    expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)

    for (const dispose of disposers) dispose()

    // 样式：卸载即撤回激活类名，`<html>` 上不留残影。
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(false)
    // 设置卡：注销函数被调用，本包在配置槽上的注册项随卸载消失。
    expect(unregistered).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    // 会话头槽：安装的注入点与卸载的注销点都只有配置槽，不曾出现会话头注册。
    expect(registered.map((entry) => entry.meta.id)).toEqual([undefined])
    expect(dictionaries).toEqual([NS])

    // 卸载后同一 ctx 可重新注册：共享注册表里的同包条目已被清掉（不残留旧卡）。
    apply(ctx)
    expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)
  })
})

describe('入口不依赖模型目录与 ctx.remote（需求 1.4）', () => {
  it('缺 modelDirectories / remote 时样式与设置卡照常，不抛错', () => {
    const { ctx, registered, dictionaries } = createFakeContext(makeScope({ enabled: true }))

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    expect(Reflect.get(ctx as object, 'modelDirectories')).toBeUndefined()
    expect(Reflect.get(ctx as object, 'remote')).toBeUndefined()
    expect(dictionaries).toEqual([NS])
    expect(cardOf(registered)).toBeDefined()
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)
  })

  it('快照未就绪时按默认值回落（fail-open）', () => {
    const { ctx, registered } = createFakeContext(makePendingScope())

    expect(() => {
      apply(ctx)
    }).not.toThrow()

    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(CONFIG_DEFAULTS.enabled)
    expect(cardOf(registered)).toBeDefined()
  })
})
