// @vitest-environment jsdom
/** ui-plus 单字段配置页的注册与保存（宿主按包配置槽）。 */
import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PLUGINS_BUNDLE_CONFIG_SLOT, type ConfigSlotContext } from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormPathOp, SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { KEY, NS, zh } from '../../../../src/client/i18n/index.ts'
import { PLUGIN_PACKAGE_NAME, registerSettingsCard } from '../../../../src/client/components/settings/register.ts'

const PACKAGE_NAME = '@heavenzhen999/dsh-ui-plus'

const PACKAGE_NS = 'heavenzhen999-dsh-ui-plus'

interface Registered {
  meta: Record<string, unknown>
  component: unknown
}

interface ScopeState {
  readonly enabled: boolean
}

interface FakeScope {
  scope: SettingsFormScope<Record<string, unknown>>
  ops: SettingsFormPathOp[][]
  read(): ScopeState
}

function fakeScope(initial: ScopeState): FakeScope {
  const listeners = new Set<() => void>()
  const ops: SettingsFormPathOp[][] = []
  let value: ScopeState = { ...initial }
  let revision = 1
  const scope: SettingsFormScope<Record<string, unknown>> = {
    getSnapshot: () => ({
      status: 'ready' as const,
      value: { ...value },
      base: {},
      user: {},
      writable: true,
      revision,
    }),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    mutate: (next) => {
      ops.push([...next])
      const staged = { ...value } as Record<string, unknown>
      for (const op of next) {
        const field = op.path[0]
        if (field === undefined) continue
        if (op.op === 'set') staged[field] = op.value
        else delete staged[field]
      }
      value = staged as unknown as ScopeState
      revision += 1
      for (const listener of [...listeners]) listener()
      return Promise.resolve(true)
    },
  }
  return { scope, ops, read: () => ({ ...value }) }
}

function makeCtx(scope: SettingsFormScope<Record<string, unknown>> | undefined): {
  ctx: ConfigSlotContext
  injected: string[]
  registered: Registered[]
} {
  const injected: string[] = []
  const registered: Registered[] = []
  const configForms = scope === undefined ? undefined : { get: (): unknown => scope }
  const ctx = {
    ...(configForms === undefined ? {} : { configForms }),
    slots: {
      inject: (slot: string, register: () => unknown) => {
        injected.push(slot)
        register()
        return () => {
          /** 替身不追踪注销顺序，用例只在「重复注册」那条里观察条数 */
        }
      },
      register: (meta: Readonly<Record<string, unknown>>, component: unknown) => {
        registered.push({ meta: { ...meta }, component })
        return () => {}
      },
    },
  } as unknown as ConfigSlotContext
  return { ctx, injected, registered }
}

function pageOf(registered: readonly Registered[]): ComponentType<{ view?: 'page'; t?: (key: string) => string }> {
  const entry = registered.find((candidate) => candidate.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
  if (entry === undefined) throw new Error('配置页未注册进宿主按包配置槽')
  return entry.component as ComponentType<{ view?: 'page'; t?: (key: string) => string }>
}

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

function makeRowSwitch(initial: boolean): {
  read(): boolean
  toggle(): void
  writes(): number
} {
  let value = initial
  let writes = 0
  return {
    read: () => value,
    toggle: () => {
      value = !value
      writes += 1
    },
    writes: () => writes,
  }
}

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement | undefined
let root: Root | undefined
let disposeCard: (() => void) | undefined

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  unmountPage()
  disposeCard?.()
  disposeCard = undefined
})

function mountPage(registered: readonly Registered[]): void {
  const host = document.createElement('div')
  document.body.appendChild(host)
  container = host
  const created = createRoot(host)
  root = created
  act(() => {
    created.render(createElement(pageOf(registered), { view: 'page', t: translate }))
  })
}

function unmountPage(): void {
  if (root === undefined) return
  const current = root
  root = undefined
  act(() => {
    current.unmount()
  })
  container?.remove()
  container = undefined
}

function host(): HTMLElement {
  if (container === undefined) throw new Error('页面未挂载')
  return container
}

function fieldRows(): HTMLElement[] {
  return [...host().querySelectorAll<HTMLElement>('[data-settings-field-row]')]
}

function fieldLabels(): (string | null)[] {
  return [...host().querySelectorAll<HTMLElement>('[data-settings-field-label]')].map((node) => node.textContent)
}

function selects(): HTMLSelectElement[] {
  return [...host().querySelectorAll<HTMLSelectElement>('select')]
}

function switches(): HTMLButtonElement[] {
  return [...host().querySelectorAll<HTMLButtonElement>('[role="switch"]')]
}

function saveButton(): HTMLButtonElement {
  const button = [...host().querySelectorAll<HTMLButtonElement>('button')].find(
    (candidate) => candidate.textContent === '保存',
  )
  if (button === undefined) throw new Error('页面没有底部保存键')
  return button
}

function click(button: HTMLElement): void {
  act(() => {
    button.click()
  })
}

async function flush(): Promise<void> {
  await act(async () => {
    for (let index = 0; index < 8; index++) await Promise.resolve()
  })
}

describe('注册项形态（宿主按包配置槽）', () => {
  it('注册进宿主按包配置槽：槽 key = 包名、locale = NS、注册项恰三键且无 order', () => {
    const { scope } = fakeScope({ enabled: true })
    const harness = makeCtx(scope)
    disposeCard = registerSettingsCard(harness.ctx)

    expect(disposeCard).toBeTypeOf('function')
    expect(harness.injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(harness.registered).toHaveLength(1)

    expect(harness.registered[0]!.meta).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PACKAGE_NAME,
      locale: PACKAGE_NS,
    })
    expect(Object.hasOwn(harness.registered[0]!.meta, 'order')).toBe(false)
    expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_NAME)
    expect(PACKAGE_NAME).toBe('@heavenzhen999/dsh-ui-plus')
    expect(NS).toBe(PACKAGE_NS)
    expect(typeof harness.registered[0]!.component).toBe('function')
  })

  it('同一 ctx 重复注册幂等：同包只落一条，注销后可重新注册', () => {
    const { scope } = fakeScope({ enabled: true })
    const harness = makeCtx(scope)
    const first = registerSettingsCard(harness.ctx)
    const second = registerSettingsCard(harness.ctx)

    expect(second).toBeTypeOf('function')
    expect(harness.registered).toHaveLength(1)
    expect(harness.injected).toHaveLength(1)

    first()
    const third = registerSettingsCard(harness.ctx)
    expect(third).toBeTypeOf('function')
    expect(harness.registered).toHaveLength(2)
    expect(harness.injected).toHaveLength(2)
    third()
  })

  it('缺 configForms 时仍注册：走字段默认值成页的回退分支，不因取不到 scope 而缺席', () => {
    const harness = makeCtx(undefined)

    expect(() => {
      disposeCard = registerSettingsCard(harness.ctx)
    }).not.toThrow()

    expect(harness.injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(harness.registered[0]!.meta).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PACKAGE_NAME,
      locale: PACKAGE_NS,
    })
  })

  it('配置页只渲染 enabled 一行，且没有选择控件', () => {
    const { scope } = fakeScope({ enabled: true })
    const harness = makeCtx(scope)
    disposeCard = registerSettingsCard(harness.ctx)
    mountPage(harness.registered)

    expect(fieldRows()).toHaveLength(1)
    expect(fieldLabels()).toEqual([zh[KEY.enabledLabel]])
    expect(switches()).toHaveLength(1)
    expect(selects()).toHaveLength(0)
  })
})

describe('保存载荷（宿主表单模型的写入计划）', () => {
  it('未编辑任何字段：保存不产生写入计划，取值与控件状态不变', async () => {
    const { scope, ops, read } = fakeScope({ enabled: true })
    const harness = makeCtx(scope)
    disposeCard = registerSettingsCard(harness.ctx)
    mountPage(harness.registered)

    click(saveButton())
    await flush()

    expect(ops).toHaveLength(0)
    expect(read()).toEqual({ enabled: true })
    expect(switches()[0]!.getAttribute('aria-checked')).toBe('true')
  })

  it('编辑过启用字段：写入计划的 enabled 逐字等于草稿（两向各一遍，不是写死常量）', async () => {
    const on = fakeScope({ enabled: true })
    const onHarness = makeCtx(on.scope)
    const disposeOn = registerSettingsCard(onHarness.ctx)
    mountPage(onHarness.registered)

    click(switches()[0]!)
    expect(on.ops).toHaveLength(0)
    click(saveButton())
    await flush()

    expect(on.ops).toEqual([[{ op: 'set', path: ['enabled'], value: false }]])
    expect(on.read().enabled).toBe(false)
    disposeOn()
    unmountPage()

    const off = fakeScope({ enabled: false })
    const offHarness = makeCtx(off.scope)
    disposeCard = registerSettingsCard(offHarness.ctx)
    mountPage(offHarness.registered)

    click(switches()[0]!)
    click(saveButton())
    await flush()

    expect(off.ops).toEqual([[{ op: 'set', path: ['enabled'], value: true }]])
    expect(off.read().enabled).toBe(true)
  })
})

describe('两面互不写入（启用字段 × 插件行开关）', () => {
  it('切启用字段只改草稿，不动插件行开关；保存也只写本包命名空间', async () => {
    const { scope, ops, read } = fakeScope({ enabled: true })
    const row = makeRowSwitch(true)
    const harness = makeCtx(scope)
    disposeCard = registerSettingsCard(harness.ctx)
    mountPage(harness.registered)

    click(switches()[0]!)
    expect(ops).toHaveLength(0)
    expect(row.read()).toBe(true)
    expect(row.writes()).toBe(0)

    click(saveButton())
    await flush()

    expect(ops).toEqual([[{ op: 'set', path: ['enabled'], value: false }]])
    expect(read().enabled).toBe(false)
    expect(row.read()).toBe(true)
    expect(row.writes()).toBe(0)
  })

  it('切插件行开关不改字段取值、不清已有草稿，也不产生本包写入', async () => {
    const { scope, ops, read } = fakeScope({ enabled: true })
    const row = makeRowSwitch(false)
    const harness = makeCtx(scope)
    disposeCard = registerSettingsCard(harness.ctx)
    mountPage(harness.registered)

    click(switches()[0]!)
    row.toggle()

    expect(row.read()).toBe(true)
    expect(row.writes()).toBe(1)
    expect(ops).toHaveLength(0)
    expect(read().enabled).toBe(true)
    expect(switches()[0]!.getAttribute('aria-checked')).toBe('false')

    click(saveButton())
    await flush()
    expect(ops).toEqual([[{ op: 'set', path: ['enabled'], value: false }]])
    expect(read().enabled).toBe(false)
    expect(row.writes()).toBe(1)
    expect(row.read()).toBe(true)
  })
})
