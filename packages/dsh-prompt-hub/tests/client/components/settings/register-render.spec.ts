// @vitest-environment jsdom
/** dsh-prompt-hub 注册点的**渲染层级**。 */

import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  PLUGINS_BUNDLE_CONFIG_SLOT,
  type ConfigPageTranslate,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { registerSettingsCard } from '../../../../src/client/components/settings/register.ts'

const DICT: Readonly<Record<string, string>> = { ...zh }

/** 宿主注入的 `t`：缺键回退键名（与宿主口径一致，缺译文会以键名原样上屏）。 */
const translate: ConfigPageTranslate = (key) => DICT[key] ?? key

const SUMMARY_TEXT = DICT[KEY.settingsDescription] ?? ''

type RegisteredPage = ComponentType<{ view?: 'summary' | 'page'; t?: ConfigPageTranslate }>

interface Registered {
  readonly meta: Record<string, unknown>
  readonly component: RegisteredPage
}

interface Harness {
  readonly ctx: ConfigSlotContext
  readonly injected: string[]
  readonly registered: Registered[]
}

function fakeScope(initial: Readonly<Record<string, unknown>>): SettingsFormScope<Record<string, unknown>> {
  const listeners = new Set<() => void>()
  let value: Record<string, unknown> = { ...initial }
  let revision = 1
  return {
    getSnapshot: () => ({
      status: 'ready' as const,
      value: { ...value },
      base: { ...initial },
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
    mutate: (ops) => {
      const staged = { ...value }
      for (const op of ops) {
        const field = op.path[0]
        if (field === undefined) continue
        if (op.op === 'set') staged[field] = op.value
        else delete staged[field]
      }
      value = staged
      revision += 1
      for (const listener of [...listeners]) listener()
      return Promise.resolve(true)
    },
  }
}

function makeHarness(): Harness {
  const injected: string[] = []
  const registered: Registered[] = []
  const scope = fakeScope({ ...CONFIG_DEFAULTS })
  const ctx = {
    configForms: { get: () => scope },
    slots: {
      inject: (slot: string, register: () => unknown) => {
        injected.push(slot)
        register()
        return () => {
          /** 本文件不判注销顺序（6.2 已覆盖）。 */
        }
      },
      register: (meta: Readonly<Record<string, unknown>>, component: unknown) => {
        registered.push({ meta: { ...meta }, component: component as RegisteredPage })
        return () => {
          /* 同上 */
        }
      },
    },
  }
  return { ctx: ctx as unknown as ConfigSlotContext, injected, registered }
}

/** React 18 的 act 环境标记。 */
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement | undefined
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  if (root !== undefined) {
    const current = root
    root = undefined
    act(() => {
      current.unmount()
    })
  }
  container?.remove()
  container = undefined
})

function mount(harness: Harness, view: 'page' | 'summary'): void {
  const entry = harness.registered.find((candidate) => candidate.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
  if (entry === undefined) throw new Error('配置页未注册进宿主按包配置槽')
  const host = document.createElement('div')
  document.body.appendChild(host)
  container = host
  const created = createRoot(host)
  root = created
  act(() => {
    created.render(createElement(entry.component, { view, t: translate }))
  })
}

/** 当前挂载根（未挂载即抛，避免断言对着空集合通过）。 */
function host(): HTMLElement {
  if (container === undefined) throw new Error('页面未挂载')
  return container
}

function rows(): HTMLElement[] {
  return [...host().querySelectorAll<HTMLElement>('[data-settings-field-row]')]
}

function labels(): (string | null)[] {
  return [...host().querySelectorAll<HTMLElement>('[data-settings-field-label]')].map((node) => node.textContent)
}

function switches(): HTMLButtonElement[] {
  return [...host().querySelectorAll<HTMLButtonElement>('[role="switch"]')]
}

function resetButtons(): HTMLElement[] {
  return [...host().querySelectorAll<HTMLElement>('[data-settings-reset]')]
}

function saveButtons(): HTMLButtonElement[] {
  return [...host().querySelectorAll<HTMLButtonElement>('[data-host-form-footer] button')].filter(
    (button) => button.textContent === '保存',
  )
}

describe("渲染层级 · view: 'page'（整页字段齐出）", () => {
  it('三项字段齐出：两开关 + 一四向下拉，标签逐字取本包字典', () => {
    const harness = makeHarness()
    const dispose = registerSettingsCard(harness.ctx)
    mount(harness, 'page')

    expect(rows()).toHaveLength(3)
    expect(labels()).toEqual([
      zh[KEY.settingsRowPromptButton],
      zh[KEY.settingsClipButtonRow],
      zh[KEY.settingsClipAnchorRow],
    ])
    expect(switches()).toHaveLength(2)
    const select = host().querySelector<HTMLSelectElement>('[data-settings-select]')
    expect(select).not.toBeNull()
    expect([...(select?.options ?? [])].map((option) => option.value)).toEqual(['up', 'down', 'left', 'right'])
    expect(resetButtons()).toHaveLength(3)
    expect(host().querySelector('[data-prompt-hub-settings-card]')).not.toBeNull()

    dispose()
  })

  it('整页挂宿主表单：页脚恰一枚保存行（卡内不出第二枚）', () => {
    const harness = makeHarness()
    const dispose = registerSettingsCard(harness.ctx)
    mount(harness, 'page')

    expect(host().querySelector('[data-host-form="settings"]')).not.toBeNull()
    expect(saveButtons()).toHaveLength(1)

    dispose()
  })
})

describe("渲染层级 · view: 'summary'（只出摘要行）", () => {
  it('只有一行摘要：卡体、字段行与任何按钮都不出', () => {
    const harness = makeHarness()
    const dispose = registerSettingsCard(harness.ctx)
    mount(harness, 'summary')

    expect(SUMMARY_TEXT).not.toBe('')
    expect(host().textContent).toBe(SUMMARY_TEXT)
    expect(rows()).toHaveLength(0)
    expect(switches()).toHaveLength(0)
    expect(resetButtons()).toHaveLength(0)
    expect(host().querySelector('[data-prompt-hub-settings-card]')).toBeNull()
    expect(host().querySelector('[data-host-form="settings"]')).toBeNull()
    expect(host().querySelectorAll('button')).toHaveLength(0)

    dispose()
  })
})

describe('零第二入口（需求 1.1 / 4.4：设置弹窗面不出聚合页条目）', () => {
  it('同一 ctx 注册两次仍只落一条按包配置槽条目，聚合页槽零注入、零注册', () => {
    const harness = makeHarness()
    const first = registerSettingsCard(harness.ctx)
    // 宿主 keyed 槽对同 key 第二条注册直接抛错：去重必须在注册器里完成，第二次不得再落条目。
    const second = registerSettingsCard(harness.ctx)

    expect(harness.injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(harness.registered).toHaveLength(1)
    expect(harness.registered.map((entry) => entry.meta.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    // 第二处配置入口的运行时判据就是这两条计数：注入条数 = 1、注册条数 = 1，且槽名是按包配置槽。

    second()
    first()
  })
})
