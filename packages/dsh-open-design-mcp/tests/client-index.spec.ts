/**
 * client 入口挂载段：`inject` 恰三项、`apply` 注册字典并把设置卡挂进宿主按包配置槽（槽 key 取包名、取数经 `configForms.get(NS)`）；正负向用例都走真实 cordis Context（fake ctx 暴露不了缺 inject 的线上事故）。
 *
 * @module dsh-open-design-mcp/tests/client/client-index
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { PLUGINS_BUNDLE_CONFIG_SLOT, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { NS, en, zh } from '../src/client/i18n/index.ts'
import { apply, inject } from '../src/client/index.ts'

interface Entry {
  meta: Record<string, unknown>
  component: unknown
}

function fakeLocale(): {
  impl: { register: (ns: string, dicts: unknown) => () => void; bind: () => (key: string) => string }
  calls: Array<{ ns: string; dicts: unknown }>
} {
  const calls: Array<{ ns: string; dicts: unknown }> = []
  return {
    impl: {
      register: (ns, dicts) => {
        calls.push({ ns, dicts })
        return () => {}
      },
      bind: () => (key: string) => key,
    },
    calls,
  }
}

function fakeSlots(): {
  impl: {
    inject: (name: string, callback: () => unknown) => () => void
    register: (meta: Record<string, unknown>, component: unknown) => () => void
  }
  entries: Entry[]
} {
  const entries: Entry[] = []
  return {
    impl: {
      inject: (_name, callback) => {
        callback()
        return () => {
          entries.length = 0
        }
      },
      register: (meta, component) => {
        entries.push({ meta, component })
        return () => {}
      },
    },
    entries,
  }
}

function fakeScope(): SettingsFormScope<Record<string, unknown>> {
  return {
    getSnapshot: () => ({
      status: 'ready' as const,
      value: { enabled: false, rawConfig: '' },
      base: {},
      user: {},
      writable: true,
      revision: 1,
    }),
    subscribe: () => () => {},
    mutate: () => Promise.resolve(true),
  }
}

function fakeConfigForms(scope: unknown): { impl: { get: (ns: string) => unknown }; reads: string[] } {
  const reads: string[] = []
  return {
    impl: {
      get: (ns) => {
        reads.push(ns)
        return scope
      },
    },
    reads,
  }
}

async function mountPlugin(
  declaredInject: readonly string[],
  scope: unknown = fakeScope(),
): Promise<{
  root: Context
  locale: ReturnType<typeof fakeLocale>
  slots: ReturnType<typeof fakeSlots>
  forms: ReturnType<typeof fakeConfigForms>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const locale = fakeLocale()
  const slots = fakeSlots()
  const forms = fakeConfigForms(scope)
  await root.plugin({ name: 'fake-locale', inject: [], apply: (ctx: Context) => ctx.provide('locale', locale.impl) })
  await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', slots.impl) })
  await root.plugin({
    name: 'fake-config-forms',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', forms.impl),
  })
  const fiber = root.plugin({
    name: 'ui-open-design-mcp',
    inject: [...declaredInject],
    apply: (ctx: Context) => apply(ctx),
  })
  return { root, locale, slots, forms, fiber }
}

function cardEntry(slots: ReturnType<typeof fakeSlots>): Entry {
  const card = slots.entries.find((entry) => entry.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
  if (card === undefined) throw new Error('配置页未注册进宿主按包配置槽')
  return card
}

describe('2.5 · client 入口挂载段（按包配置槽）', () => {
  it('inject 恰为 locale / slots / configForms', () => {
    expect(inject).toEqual(['locale', 'slots', 'configForms'])
  })

  it('真实 fiber 链上 apply 注册本包字典：NS 为条目 id，通用层垫底、本包字典覆盖它', async () => {
    const harness = await mountPlugin(inject)
    await harness.fiber

    const own = harness.locale.calls.find((call) => call.ns === NS)
    expect(own).toBeDefined()
    expect(own?.dicts).toEqual({ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } })
    await harness.root.fiber.dispose()
  })

  it('apply 把配置页挂进宿主按包配置槽：槽 key 取包名、locale 取本包 NS、不带卡序', async () => {
    const harness = await mountPlugin(inject)
    await harness.fiber

    const card = cardEntry(harness.slots)
    expect(card.meta.key).toBe('@heavenzhen999/dsh-open-design-mcp')
    expect(card.meta.locale).toBe(NS)
    expect(card.component).toBeTypeOf('function')
    expect(Object.hasOwn(card.meta, 'order')).toBe(false)
    expect(Object.hasOwn(card.meta, 'priority')).toBe(false)
    await harness.root.fiber.dispose()
  })

  it('取数仍走 profile 条目 id（NS），注册项不再携带旧 { scope } 注入面', async () => {
    const scope = fakeScope()
    const harness = await mountPlugin(inject, scope)
    await harness.fiber

    expect(harness.forms.reads.length).toBeGreaterThan(0)
    expect(new Set(harness.forms.reads)).toEqual(new Set([NS]))
    expect(Object.hasOwn(cardEntry(harness.slots).meta, 'inject')).toBe(false)
    await harness.root.fiber.dispose()
  })

  it('disposer 真卸条目：fiber 卸载后槽注册记录为空', async () => {
    const harness = await mountPlugin(inject)
    await harness.fiber

    expect(harness.slots.entries.length).toBe(1)
    await harness.root.fiber.dispose()
    expect(harness.slots.entries).toEqual([])
  })

  it('负向：inject 缺 locale 时真实 fiber 抛 cannot get property（缺项即整块加载失败）', async () => {
    const buggy = inject.filter((service) => service !== 'locale')
    const harness = await mountPlugin(buggy)

    await expect(harness.fiber).rejects.toThrow('cannot get property "locale" without inject')
    expect(harness.locale.calls).toHaveLength(0)
    await harness.root.fiber.dispose()
  })

  it('静态锁：源码里每个 ctx.<service> 访问都在 inject 数组内', () => {
    const source = readFileSync(new URL('../src/client/index.ts', import.meta.url), 'utf8')
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map((line) => line.replace(/\/\/.*$/, ''))
      .join('\n')
    const core = new Set([
      'effect',
      'on',
      'off',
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
    ])
    const accessed = new Set<string>()
    for (const match of code.matchAll(/\bctx\.([A-Za-z_$][\w$]*)/g)) {
      const member = match[1]
      if (member !== undefined && !core.has(member)) accessed.add(member)
    }
    expect([...accessed].sort()).toEqual(['locale'])
    for (const service of accessed) expect(inject).toContain(service)
  })
})
