// @vitest-environment jsdom
import { act, createElement, type ComponentType } from 'react'
import type { JSX } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import * as client from '../../../src/client/index.ts'
import {
  registerBundleConfigPage,
  type ConfigCardProps,
  type ConfigFieldSpec,
  type ConfigSlotContext,
} from '../../../src/client/behaviors/plugins-config-slot.ts'
import { PLUGINS_BUNDLE_CONFIG_SLOT } from '../../../src/client/contracts/slot-names.ts'
import {
  resetSettingsFormModelLog,
  settingsFormModelLog,
  type SettingsFormPathOpStub,
  type SettingsFormScopeSnapshotStub,
  type SettingsFormScopeStub,
} from '../../stubs/ui-primitives.ts'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const PACKAGE_NAME = '@heavenzhen999/dsh-cost-panel'
const NAMESPACE = 'heavenzhen999-dsh-cost-panel'

const FIELDS: readonly ConfigFieldSpec[] = [
  { kind: 'boolean', field: 'enabled', labelKey: 'settings.enabled', defaultValue: true },
  { kind: 'number', field: 'threshold', labelKey: 'settings.threshold', defaultValue: 80, min: 0, max: 100 },
  { kind: 'group', labelKey: 'settings.advanced' },
  { kind: 'readonly', labelKey: 'settings.version' },
]

interface SlotLogEntry {
  readonly meta: Readonly<Record<string, unknown>>
  readonly component: unknown
}

interface ContextHandle {
  readonly ctx: ConfigSlotContext
  readonly entries: SlotLogEntry[]
  readonly getCalls: string[]
  readonly scope: SettingsFormScopeStub<Record<string, unknown>>
}

function makeContext(
  snapshot: Partial<SettingsFormScopeSnapshotStub<Record<string, unknown>>> = {},
  mutate: (ops: readonly SettingsFormPathOpStub[], revision?: number) => Promise<boolean> = async () => true,
): ContextHandle {
  const entries: SlotLogEntry[] = []
  const getCalls: string[] = []
  const state: SettingsFormScopeSnapshotStub<Record<string, unknown>> = {
    status: 'ready',
    value: { enabled: true },
    base: {},
    user: {},
    writable: true,
    revision: 1,
    ...snapshot,
  }
  const scope: SettingsFormScopeStub<Record<string, unknown>> = {
    getSnapshot: () => state,
    subscribe: () => () => {},
    mutate,
  }
  const slots: ConfigSlotContext['slots'] = {
    inject(name, register) {
      if (name !== PLUGINS_BUNDLE_CONFIG_SLOT) throw new Error(`unexpected slot ${name}`)
      register()
      return () => {
        const index = entries.findIndex((entry) => entry.meta.key === PACKAGE_NAME)
        if (index >= 0) entries.splice(index, 1)
      }
    },
    register(meta, component) {
      if (entries.some((entry) => entry.meta.key === meta.key)) {
        throw new Error(`keyed slot already has an entry for key ${String(meta.key)}`)
      }
      entries.push({ meta, component })
      return () => {}
    },
  }
  const configForms: NonNullable<ConfigSlotContext['configForms']> = {
    get<T>(namespace: string): SettingsFormScope<T> | undefined {
      getCalls.push(namespace)
      return scope as unknown as SettingsFormScope<T>
    },
  }
  return { ctx: { slots, configForms }, entries, getCalls, scope }
}

function recordingCard(calls: ConfigCardProps[]): (props: ConfigCardProps) => JSX.Element {
  return function RecordingCard(props: ConfigCardProps): JSX.Element {
    calls.push(props)
    return createElement('div', { 'data-card': 'recording' }, props.state.status)
  }
}

beforeEach(() => {
  resetSettingsFormModelLog()
})

describe('registerBundleConfigPage · 槽 key 与取数命名空间', () => {
  it('槽 key 取包名、取数用 profile 条目 id，注册项不带排序字段', () => {
    const { ctx, entries, getCalls } = makeContext()

    registerBundleConfigPage(ctx, {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    })

    expect(entries).toHaveLength(1)
    const { meta } = entries[0]!
    expect(meta.name).toBe(PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(meta.key).toBe(PACKAGE_NAME)
    expect(meta.locale).toBe(NAMESPACE)
    expect(Object.hasOwn(meta, 'order')).toBe(false)
    expect(Object.hasOwn(meta, 'priority')).toBe(false)
    expect(getCalls).toEqual([NAMESPACE])
  })

  it('同包重复注册不产生第二条', () => {
    const { ctx, entries, getCalls } = makeContext()
    const options = {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    }

    registerBundleConfigPage(ctx, options)
    registerBundleConfigPage(ctx, options)

    expect(entries).toHaveLength(1)
    // 第二次连取数都不再发生（幂等发生在注册器的入口）。
    expect(getCalls).toEqual([NAMESPACE])
  })

  it('注册时用命名空间 scope 与字段表构造表单模型', () => {
    const { ctx, scope } = makeContext()

    registerBundleConfigPage(ctx, {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    })

    const model = settingsFormModelLog.at(-1)
    expect(model).toBeDefined()
    expect(model!.scope).not.toBe(scope)
    expect(model!.scope.getSnapshot()).toEqual(scope.getSnapshot())
    expect(model!.specs.map((spec) => spec.field)).toEqual(['enabled', 'threshold'])
  })

  it('映射：两个包各用各的槽 key 与命名空间，不串台', () => {
    const otherPackage = '@heavenzhen999/dsh-session-notification'
    const otherNamespace = 'heavenzhen999-dsh-session-notification'
    const { ctx, entries, getCalls } = makeContext()

    registerBundleConfigPage(ctx, {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    })
    registerBundleConfigPage(ctx, {
      packageName: otherPackage,
      namespace: otherNamespace,
      fields: FIELDS,
      card: recordingCard([]),
    })

    expect(entries.map((entry) => entry.meta.key)).toEqual([PACKAGE_NAME, otherPackage])
    expect(entries.map((entry) => entry.meta.locale)).toEqual([NAMESPACE, otherNamespace])
    expect(getCalls).toEqual([NAMESPACE, otherNamespace])
    expect(getCalls).not.toContain(PACKAGE_NAME)
    expect(getCalls).not.toContain(otherPackage)
  })
})

describe('registerBundleConfigPage · 幂等注销语义', () => {
  it('同包重复注册返回同一个注销函数', () => {
    const { ctx, entries } = makeContext()
    const options = {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    }

    const first = registerBundleConfigPage(ctx, options)
    const second = registerBundleConfigPage(ctx, options)

    expect(second).toBe(first)
    expect(entries).toHaveLength(1)
  })

  it('调用注销函数之后再注册：注入面重新出现且返回新的外层包装', () => {
    const { ctx, entries } = makeContext()
    const options = {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard([]),
    }

    const first = registerBundleConfigPage(ctx, options)
    const firstModel = settingsFormModelLog.at(-1)!.model
    expect(entries).toHaveLength(1)
    expect(firstModel.listenerCount).toBeGreaterThan(0)

    const repeated = registerBundleConfigPage(ctx, options)
    repeated()

    expect(entries).toHaveLength(0)
    expect(firstModel.listenerCount).toBe(0)

    const second = registerBundleConfigPage(ctx, options)

    expect(entries).toHaveLength(1)
    expect(second).not.toBe(first)
    expect(settingsFormModelLog).toHaveLength(2)
    const page = entries[0]!.component as ComponentType<{ view?: 'summary' | 'page'; t?: (key: string) => string }>
    const html = renderToStaticMarkup(createElement(page, { view: 'page', t: (key: string) => key }))
    expect(html).toContain('ready')
  })
})

describe('registerBundleConfigPage · 包装组件', () => {
  it('注册项包装卡组件：state 取自 scope，编辑只进草稿', () => {
    const calls: ConfigCardProps[] = []
    const { ctx, entries } = makeContext()

    registerBundleConfigPage(ctx, {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard(calls),
    })

    const page = entries[0]!.component as ComponentType<{
      view?: 'summary' | 'page'
      t?: (key: string) => string
    }>
    const html = renderToStaticMarkup(createElement(page, { view: 'page', t: (key: string) => key }))

    expect(html).toContain('ready')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.status).toBe('ready')
    expect(calls[0]!.state.value).toEqual({ enabled: true })
    expect(calls[0]!.state.dirty).toBe(false)

    calls[0]!.actions.edit('threshold', 42)
    const model = settingsFormModelLog.at(-1)!.model
    expect(model.shell().dirty).toBe(true)
    expect(model.field('threshold').text).toBe('42')
    expect(typeof calls[0]!.actions.save).toBe('function')
  })
})

describe('registerBundleConfigPage · 选项透传', () => {
  it('注册选项的 prepareSave 透传到页面包装：点保存前先等待准备，再把 edits 写进草稿并触发一次宿主保存', async () => {
    const mutations: (readonly SettingsFormPathOpStub[])[] = []
    const { ctx, entries } = makeContext({}, async (ops) => {
      mutations.push(ops)
      return true
    })
    const calls: ConfigCardProps[] = []
    let prepareCalls = 0
    registerBundleConfigPage(ctx, {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: FIELDS,
      card: recordingCard(calls),
      prepareSave: async () => {
        prepareCalls += 1
        return { proceed: true, edits: { threshold: '42' } }
      },
    })

    const page = entries[0]!.component as ComponentType<{
      view?: 'page' | 'summary'
      t?: (key: string) => string
    }>
    const host = document.createElement('div')
    const root = createRoot(host)
    act(() => {
      root.render(createElement(page, { view: 'page', t: (key: string) => key }))
    })
    act(() => {
      calls[0]!.actions.edit('threshold', 10)
    })
    const button = host.querySelector<HTMLButtonElement>('[data-host-form-footer] button')
    if (button === null) throw new Error('找不到宿主保存键')
    await act(async () => {
      button.click()
    })
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(prepareCalls).toBe(1)
    expect(mutations).toEqual([[{ op: 'set', path: ['threshold'], value: 42 }]])
    act(() => {
      root.unmount()
    })
  })
})

describe('共享包导出面', () => {
  it('新槽名常量与注册入口都可从共享包 client 入口取到', () => {
    expect(client.PLUGINS_BUNDLE_CONFIG_SLOT).toBe('plugins.bundle.config')
    expect(typeof client.registerBundleConfigPage).toBe('function')
    expect(typeof client.ActionRow).toBe('function')
    expect(typeof client.SettingsFieldRow).toBe('function')
    expect(typeof client.PluginConfigPage).toBe('function')
  })

  it('公开类型导出收口：动作行 split、滑块规格与保存前准备入口的签名从 client 入口可用', () => {
    expectTypeOf<client.ConfigFieldKind>().toEqualTypeOf<
      'boolean' | 'select' | 'text' | 'number' | 'slider' | 'multiline' | 'readonly' | 'group'
    >()
    expectTypeOf<client.SliderFieldSpec>().toMatchTypeOf<client.ConfigFieldSpec>()
    expectTypeOf<client.SliderFieldSpec['min']>().toEqualTypeOf<number>()
    expectTypeOf<client.SliderFieldSpec['max']>().toEqualTypeOf<number>()
    expectTypeOf<client.SliderFieldSpec['unit']>().toEqualTypeOf<string | undefined>()

    const slider: client.SliderFieldSpec = {
      kind: 'slider',
      field: 'volume',
      labelKey: 'settings.volume',
      defaultValue: 80,
      min: 0,
      max: 100,
      unit: '%',
    }
    expectTypeOf(slider).toMatchTypeOf<client.ConfigFieldSpec>()

    const split: client.ActionRowProps = {
      variant: 'split',
      title: '连接测试',
      description: '尚未测试。',
      statusTier: 'gray',
      action: { label: '测试', onClick: () => undefined },
    }
    expectTypeOf<Extract<client.ActionRowProps, { variant: 'split' }>>().toMatchTypeOf<client.ActionRowProps>()
    expectTypeOf(split.statusTier).toEqualTypeOf<client.StatusTier>()

    const preparation: client.SavePreparation = { proceed: true, edits: { volume: '60' } }
    const prepareSave: client.SavePreparer = async () => preparation
    const options: client.BundleConfigPageOptions = {
      packageName: PACKAGE_NAME,
      namespace: NAMESPACE,
      fields: [slider],
      card: () => null,
      prepareSave,
    }
    expectTypeOf(options.prepareSave).toEqualTypeOf<client.SavePreparer | undefined>()
    expectTypeOf<client.PluginConfigPageProps['prepareSave']>().toEqualTypeOf<client.SavePreparer | undefined>()
    expect(options.prepareSave).toBe(prepareSave)
  })
})
