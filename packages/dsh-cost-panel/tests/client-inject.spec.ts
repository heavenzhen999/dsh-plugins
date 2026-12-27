/**
 * 注入守卫 + locale 契约：apply 体内访问的每个 ctx 服务都必须出现在 `inject` 数组里，缺一个在真实 fiber 链抛错、client 半区整体加载失败；故正负用例都走真实 cordis `Context`，并加两道静态扫描锁防接线时漏改。
 *
 * @module dsh-cost-panel/tests/client/client-inject
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import { NS, en, zh, type CostPanelKey } from '../src/client/i18n/index.ts'
import type { CostPanelState, CostPanelStore } from '../src/client/behaviors/store.ts'
import { getApi, getStore } from '../src/client/behaviors/runtime.ts'
import type { StripQuotaReading } from '../src/client/behaviors/instance-quota.ts'
import type { ProviderState } from '../src/shared/protocol.ts'
import { makeInstance } from './stubs/strip-fixtures.ts'

const CORDIS_CORE = new Set([
  'effect',
  'on',
  'off',
  'once',
  'get',
  'set',
  'provide',
  'plugin',
  'inject',
  'logger',
  'fiber',
  'scope',
  'dispose',
  'root',
  'reflect',
  'start',
  'stop',
  'update',
])

/**
 * ctx 服务 → 提供它的平台包；表内没有的服务（如 core 提供的 slots / runtime）只要求出现在 `inject` 数组，可达性由真实 fiber 用例证明。
 */
const SERVICE_PACKAGE: Record<string, string> = {
  locale: '@deepseek-ai/dsh-client-locale',
  configForms: '@deepseek-ai/dsh-client-ui-settings',
  sessions: '@deepseek-ai/dsh-client-ui-conversation',
}

function packageInjectList(): string[] {
  const raw = readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  const pkg = JSON.parse(raw) as { dsh?: { client?: { inject?: unknown } } }
  const inject = pkg.dsh?.client?.inject
  return Array.isArray(inject) ? inject.filter((item): item is string => typeof item === 'string') : []
}

/** 去掉块注释与行注释（注释里举例的 `ctx.slots` 不算访问，否则接线说明会被误判成已声明服务）。 */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, ''))
    .join('\n')
}

function usedContextServices(): string[] {
  const source = stripComments(readFileSync(new URL('../src/client/index.ts', import.meta.url), 'utf8'))
  const used = new Set<string>()
  for (const match of source.matchAll(/\bctx\.([A-Za-z_$][\w$]*)/g)) {
    const member = match[1]
    if (member !== undefined && !CORDIS_CORE.has(member)) used.add(member)
  }
  return [...used].sort()
}

function fakeLocale(): {
  impl: { register: (ns: string, dicts: unknown) => () => void; bind: () => (key: string) => string }
  calls: Array<{ ns: string; dicts: unknown }>
} {
  const calls: Array<{ ns: string; dicts: unknown }> = []
  return {
    impl: {
      register: (ns: string, dicts: unknown) => {
        calls.push({ ns, dicts })
        return () => {}
      },
      bind: () => (key: string) => key,
    },
    calls,
  }
}

/**
 * fake slots 服务：`inject` 记录槽名并触发注册回调，`register` 捕获 options 供 G7 读取注入面 deps。
 */
interface CapturedSlotOptions {
  id?: string
  inject?: () => Record<string, unknown>
}

function fakeSlots(): {
  impl: {
    inject: (slot: string, callback?: () => unknown) => () => void
    register: (options?: CapturedSlotOptions, component?: unknown) => () => void
  }
  injectCalls: string[]
  registrations: CapturedSlotOptions[]
} {
  const injectCalls: string[] = []
  const registrations: CapturedSlotOptions[] = []
  return {
    impl: {
      inject: (slot: string, callback?: () => unknown) => {
        injectCalls.push(slot)
        callback?.()
        return () => {}
      },
      register: (options?: CapturedSlotOptions) => {
        if (options !== undefined) registrations.push(options)
        return () => {}
      },
    },
    injectCalls,
    registrations,
  }
}

/**
 * fake configForms 服务：注册期就会 `new SettingsFormModel(scope, …)` 并 `bind`，故必须给齐 `getSnapshot` / `subscribe` / `mutate` 三个读写面。
 */
function fakeConfigForms(): { get: () => unknown } {
  return {
    get: () => ({
      getSnapshot: () => ({ status: 'ready', value: {}, base: {}, user: {}, writable: true, revision: 0 }),
      subscribe: () => () => undefined,
      mutate: async () => true,
    }),
  }
}

/**
 * 在真实 cordis 树上挂载：提供方 fiber 先激活，再挂我们的 apply；`declaredInject` 供负向用例故意缺项。
 */
/**
 * fake 会话列表服务：只实现本插件消费的两面（`list.getSnapshot().current` 与 `list.subscribe`）。
 */
function fakeSessions(): {
  impl: { list: { getSnapshot: () => { current?: string | undefined }; subscribe: (fn: () => void) => () => void } }
  setCurrent: (id: string | undefined) => void
  listeners: () => number
} {
  let current: string | undefined
  const fns = new Set<() => void>()
  return {
    impl: {
      list: {
        getSnapshot: () => ({ current }),
        subscribe: (fn) => {
          fns.add(fn)
          return () => {
            fns.delete(fn)
          }
        },
      },
    },
    setCurrent: (id) => {
      current = id
      for (const fn of fns) fn()
    },
    listeners: () => fns.size,
  }
}

async function mountPlugin(
  declaredInject: readonly string[],
  extraServices: Record<string, unknown> = {},
): Promise<{
  root: Context
  locale: ReturnType<typeof fakeLocale>
  slots: ReturnType<typeof fakeSlots>
  sessions: ReturnType<typeof fakeSessions>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const locale = fakeLocale()
  const slots = fakeSlots()
  const sessions = fakeSessions()
  await root.plugin({
    name: 'fake-locale',
    inject: [],
    apply: (ctx: Context) => ctx.provide('locale', locale.impl),
  })
  await root.plugin({
    name: 'fake-slots',
    inject: [],
    apply: (ctx: Context) => ctx.provide('slots', slots.impl),
  })
  await root.plugin({
    name: 'fake-config-forms',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', fakeConfigForms()),
  })
  await root.plugin({
    name: 'fake-sessions',
    inject: [],
    apply: (ctx: Context) => ctx.provide('sessions', sessions.impl),
  })
  for (const [service, impl] of Object.entries(extraServices)) {
    await root.plugin({
      name: `fake-${service}`,
      inject: [],
      apply: (ctx: Context) => ctx.provide(service, impl),
    })
  }
  const client = await import('../src/client/index.ts')
  const fiber = root.plugin({
    name: 'ui-dsh-cost-panel',
    inject: [...declaredInject],
    apply: (ctx: Context) => client.apply(ctx),
  })
  return { root, locale, slots, sessions, fiber }
}

describe('06 · client inject 契约与守卫', () => {
  it('G1 正向: inject 精确等于 W6 接线后 apply 与槽注册帮助函数消费的服务集合', async () => {
    const client = await import('../src/client/index.ts')
    // 顺序 = inject 声明顺序；slots/configForms 由 register 帮助函数消费，静态扫描不可见。
    expect(client.inject).toEqual(['locale', 'slots', 'configForms'])
    // 静态扫描只见 index.ts 自身的 ctx.* 访问 → 必须是 inject 的子集（漏一项即红）。
    expect(usedContextServices()).toEqual(['locale'])
    for (const service of usedContextServices()) expect(client.inject).toContain(service)
  })

  it('G1b 正向: 访问的服务其提供包已在 package.json dsh.client.inject 列表内', async () => {
    const client = await import('../src/client/index.ts')
    const list = packageInjectList()
    expect(list).toContain('@deepseek-ai/dsh-client-locale')
    for (const service of client.inject) {
      const pkg = SERVICE_PACKAGE[service]
      if (pkg === undefined) continue // core 提供（slots/runtime 等），由 G2 可达性证明
      expect(list, `service "${service}" 的提供包 ${pkg} 不在 dsh.client.inject`).toContain(pkg)
    }
  })

  it('G2 正向: 真实 fiber 链上 apply 注册字典并装配 store 单例，dispose 后卸载', async () => {
    const client = await import('../src/client/index.ts')
    const { root, locale, slots, fiber } = await mountPlugin(client.inject)
    await fiber

    expect(locale.calls).toHaveLength(1)
    expect(locale.calls[0]?.ns).toBe(NS)
    expect(locale.calls[0]?.dicts).toEqual({ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } })
    // 接线证据：面板槽 + 按包配置槽各一次（顺序 = apply 内调用顺序）；
    expect(slots.injectCalls).toEqual(['sidebar.footer.action', 'plugins.bundle.config'])
    expect(getStore()).toBeDefined()
    expect(typeof getApi().getState).toBe('function')

    await root.fiber.dispose()
    expect(getStore()).toBeUndefined()
  })

  it('G2b 负向: inject 缺 locale → 复现线上事故（cannot get property ... without inject）', async () => {
    const client = await import('../src/client/index.ts')
    const buggy = client.inject.filter((service) => service !== 'locale')
    const { root, locale, fiber } = await mountPlugin(buggy)

    await expect(fiber).rejects.toThrow('cannot get property "locale" without inject')
    expect(locale.calls).toHaveLength(0) // apply 首行即抛：字典未注册
    expect(getStore()).toBeUndefined() // store 也未装配
    await root.fiber.dispose()
  })

  it('G3 locales: NS 固定；zh/en 键集完全一致且值类型为 string（真翻译，非同文）', () => {
    expect(NS).toBe('heavenzhen999-dsh-cost-panel')
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(zhKeys).toEqual(enKeys)
    expect(zhKeys.length).toBeGreaterThan(20)
    for (const key of zhKeys) {
      expect(typeof en[key as CostPanelKey]).toBe('string')
    }
  })

  it('生产接线（7.2/8.2/9.1）: 面板注入面带 getStore / quotaOf / openSettings，读数取自 store 快照', async () => {
    const client = await import('../src/client/index.ts')
    const { root, slots, fiber } = await mountPlugin(client.inject)
    await fiber

    // ——host 的取数缓存键已由 provider 改成实例，读数随实例投影下发，故三个键都在。
    const panel = slots.registrations.find((entry) => entry.id === 'cost-panel-balance')
    const face = panel?.inject?.() as unknown as {
      getStore: () => unknown
      openSettings?: unknown
      quotaOf?: unknown
      getCardConfig?: unknown
      getTier?: unknown
    }
    expect(typeof face.getStore).toBe('function')
    expect(typeof face.openSettings).toBe('function')
    expect(typeof face.quotaOf).toBe('function')
    expect(face.getCardConfig).toBeUndefined()
    expect(face.getTier).toBeUndefined()

    const { setCostPanelStore, EMPTY_STATE } = await import('../src/client/behaviors/store.ts')
    const row: ProviderState = {
      providerId: 'opencode-go',
      usable: true,
      credential: { ref: 'env:OPENCODE_GO_API_KEY', configured: true, writable: false, masked: 'sk-***0001' },
      cardConfig: {
        warnThreshold: 12.5,
        lowThresholdPercent: 40,
        progress: { dimension: 'monthly' },
      },
      tier: 'offPeak',
      balance: { providerId: 'opencode-go', currency: null, status: 'error', fetchedAt: 0 },
    }
    const state: CostPanelState = { ...EMPTY_STATE, providers: [row], providerById: new Map([[row.providerId, row]]) }
    const store: CostPanelStore = {
      subscribe: () => () => undefined,
      getState: () => state,
      getVersion: () => 0,
      refreshNow: async () => undefined,
      refreshProvider: async () => undefined,
      reload: async () => undefined,
      dropInstance: () => {},
      start: () => undefined,
      stop: () => undefined,
    }
    setCostPanelStore(store)

    expect((face.getStore() as CostPanelStore).getState()).toBe(state)

    const quotaOf = face.quotaOf as (instanceId: string) => StripQuotaReading | undefined
    expect(quotaOf('inst-a')).toBeUndefined()
    const withQuota: CostPanelState = {
      ...state,
      instances: [
        makeInstance({
          id: 'inst-a',
          quota: { status: 'ok', fetchedAt: 1, windows: [{ dimension: 'rolling', remainingPercent: 80 }] },
        }),
      ],
    }
    setCostPanelStore({ ...store, getState: () => withQuota })
    const reading = quotaOf('inst-a')
    expect(reading?.status).toBe('ok')
    expect(reading?.windows).toEqual([{ dimension: 'rolling', remainingPercent: 80 }])
    expect(quotaOf('inst-unknown')).toBeUndefined()

    await root.fiber.dispose()
  })

  it('G6 数据桥: apply 装配的 store 暴露 v0.2.0 增量字段（无 host 数据时回落默认）', async () => {
    const client = await import('../src/client/index.ts')
    const { root, fiber } = await mountPlugin(client.inject)
    await fiber

    const snapshot = getStore()?.getState()
    expect(snapshot?.providers).toEqual([])
    expect(snapshot?.providerById.size).toBe(0)
    expect(snapshot?.presets).toEqual([])

    await root.fiber.dispose()
  })

  // degrade: cost-panel-plugin-navigation
  it('降级（8.2）: pluginNavigation 服务缺席 → 「前往设置」是 no-op，不抛错', async () => {
    const client = await import('../src/client/index.ts')
    const { root, slots, fiber } = await mountPlugin(client.inject)
    await fiber

    const panel = slots.registrations.find((entry) => entry.id === 'cost-panel-balance')
    const face = panel?.inject?.() as unknown as { openSettings: () => void }
    // 导航口退化为「点了不动」，绝不以非空断言把缺席变成 TypeError。
    expect(() => face.openSettings()).not.toThrow()

    await root.fiber.dispose()
  })

  it('判别力对照（8.2）: pluginNavigation 在场 → 「前往设置」按本包名打开设置面', async () => {
    const client = await import('../src/client/index.ts')
    const openBundle = vi.fn()
    const { root, slots, fiber } = await mountPlugin(client.inject, { pluginNavigation: { openBundle } })
    await fiber

    const panel = slots.registrations.find((entry) => entry.id === 'cost-panel-balance')
    const face = panel?.inject?.() as unknown as { openSettings: () => void }
    face.openSettings()
    expect(openBundle).toHaveBeenCalledWith('@heavenzhen999/dsh-cost-panel')

    await root.fiber.dispose()
  })
})
