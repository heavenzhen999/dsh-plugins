/**
 * 配置页注册在宿主按包配置槽 `plugins.bundle.config` 上：整包槽恰一条、`locale` = `ENTRY_ID` ≠ 槽 key `PLUGIN_PACKAGE_NAME`、字段表恰 `enabled`、包入口 inject 恰三项、`page` / `summary` 两分支。
 *
 * @module dsh-figma-mcp/tests/client/components/settings/register
 */
// @vitest-environment jsdom
import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CONFIG_PAGE_KEY,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  configPageText,
  type BundleConfigPageProps,
  type ConfigPageTranslate,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { inject } from '../../../../src/client/index.ts'
import { KEY, NS, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { PLUGIN_PACKAGE_NAME, registerSettingsCard } from '../../../../src/client/components/settings/register.ts'
import { ENTRY_ID } from '../../../../src/shared/config.ts'
import { PACKAGE_NAME } from '../../../../src/shared/identity.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const PACKAGE_LITERAL = '@heavenzhen999/dsh-figma-mcp'
const ROW_ID_LITERAL = 'heavenzhen999-dsh-figma-mcp'

const DICT_ZH: Readonly<Record<string, string>> = { ...zh }
const T_ZH: ConfigPageTranslate = (key) => DICT_ZH[key] ?? key

interface Entry {
  meta: Record<string, unknown>
  component: unknown
}

interface InjectRecord {
  slot: string
  factory: () => unknown
}

let container: HTMLDivElement
let root: Root | undefined

function unmountPage(): void {
  if (root === undefined) return
  const current = root
  root = undefined
  act(() => {
    current.unmount()
  })
}

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmountPage()
  container.remove()
})

async function renderPage(
  component: ComponentType<BundleConfigPageProps>,
  props: BundleConfigPageProps,
): Promise<void> {
  if (root === undefined) {
    let created: Root | undefined
    act(() => {
      created = createRoot(container)
    })
    if (created === undefined) throw new Error('createRoot 未返回 root')
    root = created
  }
  const mounted = root
  await act(async () => {
    mounted.render(createElement(component, props))
  })
}

function makeCtx(): {
  ctx: ConfigSlotContext
  injected: InjectRecord[]
  entries: Entry[]
  specCalls: string[]
} {
  const injected: InjectRecord[] = []
  const entries: Entry[] = []
  const specCalls: string[] = []
  const ctx: ConfigSlotContext = {
    slots: {
      spec: (slot: string): unknown => {
        specCalls.push(slot)
        return undefined
      },
      inject: (slot: string, factory: () => unknown): (() => void) => {
        injected.push({ slot, factory })
        return () => undefined
      },
      register: (meta: Readonly<Record<string, unknown>>, component: unknown): unknown => {
        entries.push({ meta: { ...meta }, component })
        return meta
      },
    } as ConfigSlotContext['slots'] & { spec: (slot: string) => unknown },
  }
  return { ctx, injected, entries, specCalls }
}

function fireLastRegister(injected: readonly InjectRecord[], entries: readonly Entry[]): Entry {
  const last = injected[injected.length - 1]
  if (last === undefined) throw new Error('没有发生 slots.inject 调用')
  last.factory()
  const entry = entries[entries.length - 1]
  if (entry === undefined) throw new Error('注册回调没有落地注册项')
  return entry
}

function sectionNames(): Array<string | null> {
  return [...container.querySelectorAll<HTMLElement>('[data-config-section]')].map((node) =>
    node.getAttribute('data-config-section'),
  )
}

describe('配置页注册（宿主按包配置槽 plugins.bundle.config）', () => {
  it('整包槽恰一条：key = 包名、locale = profile 条目 id，无 order / id / tab', () => {
    const { ctx, injected, entries } = makeCtx()
    const dispose = registerSettingsCard(ctx)
    expect(typeof dispose).toBe('function')

    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const entry = fireLastRegister(injected, entries)
    expect(entries).toHaveLength(1)

    expect(Object.keys(entry.meta).sort()).toEqual(['key', 'locale', 'name'])
    expect(entry.meta).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PACKAGE_LITERAL,
      locale: ROW_ID_LITERAL,
    })
    expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_LITERAL)
    expect(PACKAGE_NAME).toBe(PACKAGE_LITERAL)
    expect(ENTRY_ID).toBe(ROW_ID_LITERAL)
    expect(NS).toBe(ROW_ID_LITERAL)
    expect(entry.meta['locale']).toBe(ENTRY_ID)
    expect(entry.meta['locale']).not.toBe(PLUGIN_PACKAGE_NAME)
    expect(entry.meta['key']).not.toBe(entry.meta['locale'])
    for (const absent of ['id', 'order', 'priority', 'tab', 'tabKey']) {
      expect(Object.hasOwn(entry.meta, absent), absent).toBe(false)
    }
    expect(typeof entry.component).toBe('function')
  })

  it('字段表恰一项且为布尔：只登记 enabled、默认真', () => {
    expect(FIELDS).toHaveLength(1)
    const kinds = FIELDS.map((spec) => spec.kind)
    expect(kinds).toEqual(['boolean'])
    expect(FIELDS.map((spec) => spec.field)).toEqual(['enabled'])
    expect(FIELDS.map((spec) => (spec.kind === 'boolean' ? spec.defaultValue : undefined))).toEqual([true])
    expect(FIELDS.map((spec) => spec.labelKey)).toEqual([KEY.labelEnabled])
  })

  it("view: 'page' 渲染参数段与验证段（无提示块）；'summary' 只一行摘要", async () => {
    const { ctx, injected, entries } = makeCtx()
    registerSettingsCard(ctx)
    const entry = fireLastRegister(injected, entries)
    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const page = entry.component as ComponentType<BundleConfigPageProps>

    await renderPage(page, { view: 'page', t: T_ZH })

    expect(sectionNames()).toEqual(['params', 'verify'])
    expect(container.querySelector('[data-config-section="status"]')).toBeNull()
    const parts = [...container.querySelectorAll<HTMLElement>('[data-config-section],[data-guide]')].map(
      (node) => node.getAttribute('data-config-section') ?? 'guide',
    )
    expect(parts).toEqual(['params', 'verify'])
    expect(container.querySelector('[data-guide],[data-guide-title],[data-guide-body]')).toBeNull()
    const params = container.querySelector<HTMLElement>('[data-config-section="params"]')
    expect(params).not.toBeNull()
    expect(params?.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
    expect(params?.querySelector('[role="switch"]')?.getAttribute('aria-checked')).toBe('true')
    expect(container.querySelector('[data-figma-settings-card]')).not.toBeNull()

    await renderPage(page, { view: 'summary', t: T_ZH })
    expect(sectionNames()).toHaveLength(0)
    expect(container.textContent).toBe(configPageText(T_ZH, CONFIG_PAGE_KEY.summary))
  })

  it('包入口 inject 恰三项且含 slots；旧聚合子槽零探测', () => {
    expect(inject).toEqual(['locale', 'slots', 'configForms'])
    expect(inject).toContain('slots')

    const { ctx, injected, entries, specCalls } = makeCtx()
    registerSettingsCard(ctx)
    fireLastRegister(injected, entries)
    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(entries.map((entry) => entry.meta['name'])).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(specCalls).toEqual([])
  })
})
