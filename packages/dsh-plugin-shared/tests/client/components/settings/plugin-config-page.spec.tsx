/** `PluginConfigPage`· 缝 = 「宿主注入面 → 卡自有 props」「摘要 / 整页两个视图分支」与「卡片容器 → 标题首项」。 */
// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, createElement, type ComponentType } from 'react'
import type { JSX } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import type { SettingsFormModel, SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  registerBundleConfigPage,
  type ConfigSlotContext,
} from '../../../../src/client/behaviors/plugins-config-slot.ts'
import { SHELL_TEXT_ZH } from '../../../../src/client/i18n/shell-text.ts'
import {
  configPageModelOf,
  PluginConfigPage,
  projectConfigScope,
  type BundleConfigPageProps,
  type ConfigCardProps,
  type ConfigFieldSpec,
  type ConfigPageModel,
  type PluginConfigPageProps,
  type SavePreparation,
  type SavePreparer,
} from '../../../../src/client/components/settings/plugin-config-page.tsx'
import {
  CONFIG_PAGE_KEY,
  CONFIG_PAGE_TEXT_ZH,
  configPageText,
  type ConfigPageTranslate,
} from '../../../../src/client/i18n/plugin-config-page-text.ts'
import {
  SettingsFieldRow,
  type SettingsFieldRowLabels,
} from '../../../../src/client/components/settings/settings-field-row.tsx'
import {
  resetSettingsFormModelLog,
  SettingsFormModel as SettingsFormModelStub,
  settingsFormModelLog,
  type SettingsFieldSpecStub,
  type SettingsFormPathOpStub,
  type SettingsFormScopeSnapshotStub,
  type SettingsFormScopeStub,
} from '../../../stubs/ui-primitives.ts'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const FIELD_TEXT_ZH: Readonly<Record<string, string>> = {
  'settings.enabled': '启用',
  'settings.threshold': '阈值',
  'settings.advanced': '分组标题',
  'settings.version': '版本',
  'settings.refresh': '刷新频率',
  'settings.refresh5m': '5 分钟',
  'settings.refresh15m': '15 分钟',
}

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...CONFIG_PAGE_TEXT_ZH, ...FIELD_TEXT_ZH }
const t = (key: string): string => DICT[key] ?? key

const DICT_EN: Record<string, string> = Object.fromEntries(Object.keys(FIELD_TEXT_ZH).map((key) => [key, `en:${key}`]))
const tEn = (key: string): string => DICT_EN[key] ?? DICT[key] ?? key

const SAVE = CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.save]
const SAVE_FAILED = CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.saveFailed]
const SCOPE_SENTENCE = CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.unavailableScope]
const SUMMARY = CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.summary]

const PACKAGE_NAME = '@heavenzhen999/dsh-cost-panel'
const NAMESPACE = 'heavenzhen999-dsh-cost-panel'

const FIELDS: readonly ConfigFieldSpec[] = [
  { kind: 'boolean', field: 'enabled', labelKey: 'settings.enabled', defaultValue: true },
  { kind: 'number', field: 'threshold', labelKey: 'settings.threshold', defaultValue: 80, min: 0, max: 100 },
  { kind: 'group', labelKey: 'settings.advanced' },
  { kind: 'readonly', labelKey: 'settings.version' },
]

const FIELD_DEFAULTS = { enabled: true, threshold: 80 }

/** 与 {@link FIELDS} 对应的模型字段转换表（测试夹具，与宿主 `settingsNumberField` 同口径）。 */
const MODEL_SPECS: readonly SettingsFieldSpecStub[] = [
  {
    field: 'enabled',
    format: (value) => (value === undefined || value === null ? '' : String(value)),
    parse: (text) => (text === '' ? { kind: 'clear' } : { kind: 'set', value: text === 'true' }),
  },
  {
    field: 'threshold',
    format: (value) => (value === undefined || value === null ? '' : String(value)),
    parse: (text) => {
      if (text === '') return { kind: 'clear' }
      const value = Number(text)
      return Number.isFinite(value) ? { kind: 'set', value } : undefined
    },
  },
]

interface ScopeHandle {
  readonly scope: SettingsFormScopeStub<Record<string, unknown>>
  readonly state: SettingsFormScopeSnapshotStub<Record<string, unknown>>
}

function makeScope(
  options: {
    snapshot?: Partial<SettingsFormScopeSnapshotStub<Record<string, unknown>>>
    mutate?: (ops: readonly SettingsFormPathOpStub[], revision?: number) => Promise<boolean>
  } = {},
): ScopeHandle {
  const state: SettingsFormScopeSnapshotStub<Record<string, unknown>> = {
    status: 'ready',
    value: { enabled: true, threshold: 42 },
    base: {},
    user: {},
    writable: true,
    revision: 3,
    ...options.snapshot,
  }
  const scope: SettingsFormScopeStub<Record<string, unknown>> = {
    getSnapshot: () => state,
    subscribe: () => () => {},
    mutate: options.mutate ?? (async () => true),
  }
  return { scope, state }
}

function makeModel(
  scope: SettingsFormScopeStub<Record<string, unknown>>,
): SettingsFormModelStub<Record<string, unknown>> {
  return new SettingsFormModelStub<Record<string, unknown>>(scope, [...MODEL_SPECS])
}

function recordingCard(calls: ConfigCardProps[]): (props: ConfigCardProps) => JSX.Element {
  return function RecordingCard(props: ConfigCardProps): JSX.Element {
    calls.push(props)
    return createElement('div', { 'data-card': 'recording' }, props.state.status)
  }
}

function countOf(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}

function renderPage(props: PluginConfigPageProps): string {
  return renderToStaticMarkup(createElement(PluginConfigPage, props))
}

function configOf(
  model: SettingsFormModelStub<Record<string, unknown>>,
  scope: SettingsFormScopeStub<Record<string, unknown>>,
  fields: readonly ConfigFieldSpec[] = FIELDS,
): ConfigPageModel {
  return configPageModelOf(
    model as unknown as SettingsFormModel<Record<string, unknown>>,
    scope as unknown as SettingsFormScope<Record<string, unknown>>,
    fields,
  )
}

interface RegisteredPage {
  readonly component: ComponentType<BundleConfigPageProps>
  readonly meta: Readonly<Record<string, unknown>>
}

function registerPage(
  scope: SettingsFormScopeStub<Record<string, unknown>>,
  card: ComponentType<ConfigCardProps>,
  fields: readonly ConfigFieldSpec[] = FIELDS,
): RegisteredPage {
  const entries: { meta: Readonly<Record<string, unknown>>; component: unknown }[] = []
  const ctx: ConfigSlotContext = {
    slots: {
      inject: (_name, register) => {
        register()
        return () => {}
      },
      register: (meta, component) => {
        entries.push({ meta, component })
        return () => {}
      },
    },
    configForms: {
      get<T>(_namespace: string): SettingsFormScope<T> | undefined {
        return scope as unknown as SettingsFormScope<T>
      },
    },
  }
  registerBundleConfigPage(ctx, {
    packageName: PACKAGE_NAME,
    namespace: NAMESPACE,
    fields,
    card,
  })
  const entry = entries[0]
  if (entry === undefined) throw new Error('注册期没有落地注册项')
  return { component: entry.component as ComponentType<BundleConfigPageProps>, meta: entry.meta }
}

function modelOf(): SettingsFormModelStub<Record<string, unknown>> {
  const entry = settingsFormModelLog.at(-1)
  if (entry === undefined) throw new Error('注册期没有构造表单模型')
  return entry.model as unknown as SettingsFormModelStub<Record<string, unknown>>
}

interface MountedPage {
  readonly host: HTMLElement
  unmount(): void
}

/** 真实挂载一次（jsdom）：生命周期与草稿通路都只在挂载下可观察；`translate` 可换词典。 */
function mountPage(component: ComponentType<BundleConfigPageProps>, translate: ConfigPageTranslate = t): MountedPage {
  const host = document.createElement('div')
  const root = createRoot(host)
  act(() => {
    root.render(createElement(component, { view: 'page', t: translate }))
  })
  return {
    host,
    unmount: () => {
      act(() => {
        root.unmount()
      })
    },
  }
}

beforeEach(() => {
  resetSettingsFormModelLog()
})

describe('PluginConfigPage · 视图分支', () => {
  it('摘要视图只渲染一行摘要：不渲染卡、不带保存键', () => {
    const calls: ConfigCardProps[] = []
    const html = renderPage({ view: 'summary', t, fields: FIELDS, card: recordingCard(calls) })

    expect(calls).toHaveLength(0)
    expect(countOf(html, '<p')).toBe(1)
    expect(html).toContain(SUMMARY)
    expect(countOf(html, SAVE)).toBe(0)
  })

  it('摘要取词走宿主 `t`：解析成功时用 `t` 的结果而不是默认文案', () => {
    const html = renderPage({
      view: 'summary',
      t: (key) => (key === CONFIG_PAGE_KEY.summary ? '自定义摘要' : key),
      fields: FIELDS,
      card: recordingCard([]),
    })

    expect(html).toContain('自定义摘要')
    expect(html).not.toContain(SUMMARY)
  })
})

describe('PluginConfigPage · 整页就绪分支', () => {
  it('卡拿到注册期已保存取值；底部操作行由宿主表单渲染，全页只有一枚保存键', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope()
    const model = makeModel(scope)
    const html = renderPage({
      view: 'page',
      t,
      fields: FIELDS,
      card: recordingCard(calls),
      config: configOf(model, scope),
    })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.status).toBe('ready')
    expect(calls[0]!.state.value).toEqual({ enabled: true, threshold: 42 })
    expect(Object.keys(calls[0]!).sort()).toEqual(['actions', 'state', 't'])
    expect(html).toContain('data-host-form')
    expect(countOf(html, SAVE)).toBe(1)
  })

  it('启用字段为假时仍按已保存取值成页（插件停用不改配置页的可读性）', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { value: { enabled: false, threshold: 42 } } })
    const model = makeModel(scope)
    const html = renderPage({
      view: 'page',
      t,
      fields: FIELDS,
      card: recordingCard(calls),
      config: configOf(model, scope),
    })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.status).toBe('ready')
    expect(calls[0]!.state.value).toEqual({ enabled: false, threshold: 42 })
    expect(calls[0]!.state.writable, '停用态下配置页被锁成只读（需求 7.5：非启用字段仍须可编辑）').toBe(true)
    expect(countOf(html, SAVE)).toBe(1)
  })

  it('保存失败时失败文案出现在保存键左侧，且保存键仍然只有一枚', async () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ mutate: async () => false })
    const model = makeModel(scope)
    model.actions().edit('threshold', '60')
    await model.save()
    expect(model.shell().failed).toBe(true)

    const html = renderPage({
      view: 'page',
      t,
      fields: FIELDS,
      card: recordingCard(calls),
      config: configOf(model, scope),
    })

    const failedAt = html.indexOf(SAVE_FAILED)
    const saveAt = html.indexOf(SAVE)
    expect(failedAt).toBeGreaterThanOrEqual(0)
    expect(saveAt).toBeGreaterThanOrEqual(0)
    expect(failedAt).toBeLessThan(saveAt)
    expect(countOf(html, SAVE)).toBe(1)
  })
})

function mountConfigPage(options: {
  scope: SettingsFormScopeStub<Record<string, unknown>>
  model: SettingsFormModelStub<Record<string, unknown>>
  card: ComponentType<ConfigCardProps>
  prepareSave?: SavePreparer
}): MountedPage {
  const host = document.createElement('div')
  const root = createRoot(host)
  act(() => {
    root.render(
      createElement(PluginConfigPage, {
        view: 'page',
        t,
        fields: FIELDS,
        card: options.card,
        config: configOf(options.model, options.scope),
        ...(options.prepareSave === undefined ? {} : { prepareSave: options.prepareSave }),
      }),
    )
  })
  return {
    host,
    unmount: () => {
      act(() => {
        root.unmount()
      })
    },
  }
}

function saveButtonOf(host: HTMLElement): HTMLButtonElement {
  const button = host.querySelector<HTMLButtonElement>('[data-host-form-footer] button')
  if (button === null) throw new Error('找不到宿主保存键')
  return button
}

async function flushMicrotasks(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('PluginConfigPage · 保存前准备入口', () => {
  it('未提供 prepareSave 时保存流程与现状相同：点保存直接写入一次草稿', async () => {
    const mutations: (readonly SettingsFormPathOpStub[])[] = []
    const { scope } = makeScope({
      mutate: async (ops) => {
        mutations.push(ops)
        return true
      },
    })
    const model = makeModel(scope)
    const page = mountConfigPage({ scope, model, card: recordingCard([]) })

    act(() => {
      model.actions().edit('threshold', '60')
    })
    const button = saveButtonOf(page.host)
    expect(button.disabled).toBe(false)
    await act(async () => {
      button.click()
    })
    await flushMicrotasks()

    expect(mutations).toHaveLength(1)
    expect(mutations[0]).toEqual([{ op: 'set', path: ['threshold'], value: 60 }])
    page.unmount()
  })

  it('prepareSave 成功：先把返回的 edits 写进草稿再调用一次宿主保存', async () => {
    const events: string[] = []
    const observedTexts: Record<string, string>[] = []
    const { scope } = makeScope({
      mutate: async (ops) => {
        events.push(`mutate:${ops.length}`)
        observedTexts.push({ enabled: model.field('enabled').text, threshold: model.field('threshold').text })
        return true
      },
    })
    const model = makeModel(scope)
    const prepareSave: SavePreparer = async (): Promise<SavePreparation> => {
      events.push('prepare')
      return { proceed: true, edits: { enabled: 'false', threshold: '25' } }
    }
    const page = mountConfigPage({ scope, model, card: recordingCard([]), prepareSave })

    act(() => {
      model.actions().edit('threshold', '60')
    })
    await act(async () => {
      saveButtonOf(page.host).click()
    })
    await flushMicrotasks()

    expect(events).toEqual(['prepare', 'mutate:2'])
    expect(observedTexts).toEqual([{ enabled: 'false', threshold: '25' }])
    expect(model.field('enabled').invalid).toBe(false)
    page.unmount()
  })

  it('prepareSave 返回 proceed false：跳过宿主保存，写入调用为 0 次且可再次尝试', async () => {
    let mutations = 0
    const { scope } = makeScope({
      mutate: async () => {
        mutations += 1
        return true
      },
    })
    const model = makeModel(scope)
    let prepareCalls = 0
    const prepareSave: SavePreparer = async () => {
      prepareCalls += 1
      return { proceed: false }
    }
    const page = mountConfigPage({ scope, model, card: recordingCard([]), prepareSave })

    act(() => {
      model.actions().edit('threshold', '60')
    })
    await act(async () => {
      saveButtonOf(page.host).click()
    })
    await flushMicrotasks()

    expect(prepareCalls).toBe(1)
    expect(mutations).toBe(0)

    await act(async () => {
      saveButtonOf(page.host).click()
    })
    await flushMicrotasks()

    expect(prepareCalls).toBe(2)
    expect(mutations).toBe(0)
    page.unmount()
  })

  it('prepareSave 抛错：跳过宿主保存，写入调用为 0 次且可再次尝试', async () => {
    let mutations = 0
    const { scope } = makeScope({
      mutate: async () => {
        mutations += 1
        return true
      },
    })
    const model = makeModel(scope)
    let prepareCalls = 0
    const prepareSave: SavePreparer = async () => {
      prepareCalls += 1
      throw new Error('读取最新配置失败')
    }
    const page = mountConfigPage({ scope, model, card: recordingCard([]), prepareSave })

    act(() => {
      model.actions().edit('threshold', '60')
    })
    await act(async () => {
      saveButtonOf(page.host).click()
    })
    await flushMicrotasks()

    expect(prepareCalls).toBe(1)
    expect(mutations).toBe(0)

    await act(async () => {
      saveButtonOf(page.host).click()
    })
    await flushMicrotasks()

    expect(prepareCalls).toBe(2)
    expect(mutations).toBe(0)
    page.unmount()
  })

  it('准备阶段重复点击保存只触发一次准备与一次宿主保存', async () => {
    let mutations = 0
    const { scope } = makeScope({
      mutate: async () => {
        mutations += 1
        return true
      },
    })
    const model = makeModel(scope)
    let resolvePreparation: (preparation: SavePreparation) => void = () => {}
    const pending = new Promise<SavePreparation>((resolve) => {
      resolvePreparation = resolve
    })
    let prepareCalls = 0
    const prepareSave: SavePreparer = () => {
      prepareCalls += 1
      return pending
    }
    const page = mountConfigPage({ scope, model, card: recordingCard([]), prepareSave })

    act(() => {
      model.actions().edit('threshold', '60')
    })
    const button = saveButtonOf(page.host)
    act(() => {
      button.click()
      button.click()
    })
    expect(prepareCalls).toBe(1)

    await act(async () => {
      resolvePreparation({ proceed: true, edits: { threshold: '30' } })
    })
    await flushMicrotasks()

    expect(prepareCalls).toBe(1)
    expect(mutations).toBe(1)
    page.unmount()
  })
})

describe('PluginConfigPage · 命名空间不可用回退', () => {
  it('快照不可用时不早退：按字段默认值成页，并给出一句范围说明', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { status: 'unavailable', value: undefined, writable: false } })
    const model = makeModel(scope)

    const html = renderPage({
      view: 'page',
      t,
      fields: FIELDS,
      card: recordingCard(calls),
      config: configOf(model, scope),
    })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.status).toBe('unavailable')
    expect(calls[0]!.state.value).toEqual(FIELD_DEFAULTS)
    expect(html).toContain('data-card')
    expect(countOf(html, SCOPE_SENTENCE)).toBe(1)
    expect(countOf(html, SAVE)).toBe(0)
  })

  it('注册期就没有 configForms 时同样按默认值成页，不给空页面', () => {
    const calls: ConfigCardProps[] = []
    const html = renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard(calls) })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.status).toBe('unavailable')
    expect(calls[0]!.state.value).toEqual(FIELD_DEFAULTS)
    expect(html).toContain('data-card')
    expect(countOf(html, SCOPE_SENTENCE)).toBe(1)
    expect(countOf(html, SAVE)).toBe(0)
  })

  it('不整页只读：不可用分支里卡的 `edit` 改得动草稿（取值变、dirty 变真）', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { status: 'unavailable', value: undefined, writable: false } })
    function EditableCard(props: ConfigCardProps): JSX.Element {
      calls.push(props)
      return createElement(
        'button',
        {
          type: 'button',
          'data-edit': '',
          onClick: () => {
            props.actions.edit('threshold', 90)
          },
        },
        String(props.state.value['threshold']),
      )
    }
    const { component } = registerPage(scope, EditableCard)
    const mounted = mountPage(component)

    expect(mounted.host.querySelector('[data-edit]')?.textContent).toBe('80')
    expect(calls.at(-1)?.state.dirty).toBe(false)

    act(() => {
      mounted.host.querySelector<HTMLButtonElement>('[data-edit]')?.click()
    })

    expect(calls.at(-1)?.state.value['threshold']).toBe(90)
    expect(calls.at(-1)?.state.dirty).toBe(true)
    expect(mounted.host.querySelector('[data-edit]')?.textContent).toBe('90')
    mounted.unmount()
  })
})

describe('PluginConfigPage · 文案面', () => {
  it('缺键时回落到中文默认值：每个键都有非空默认文案，不把键名当文案渲染', () => {
    for (const key of Object.values(CONFIG_PAGE_KEY)) {
      expect(CONFIG_PAGE_TEXT_ZH[key].length).toBeGreaterThan(0)
      // 缺键时宿主 `t` 原样返回键：取词兜底必须给出默认文案而不是键名。
      const fallback = configPageText((input) => input, key)
      expect(fallback).toBe(CONFIG_PAGE_TEXT_ZH[key])
      expect(fallback).not.toBe(key)
    }
  })

  it('英文不靠兜底：`t` 解析出非键名时以 `t` 为准（各包字典的同名键即英文来源）', () => {
    const key = CONFIG_PAGE_KEY.save
    expect(configPageText((input) => (input === key ? 'Save' : input), key)).toBe('Save')
  })
})

describe('PluginConfigPage · 注册点接线', () => {
  it('注册入口落地的就是包装组件：槽 key 取包名，整页就绪时保存键恰好一枚', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope()
    const { component, meta } = registerPage(scope, recordingCard(calls))
    const html = renderToStaticMarkup(createElement(component, { view: 'page', t }))

    expect(meta.key).toBe(PACKAGE_NAME)
    expect(calls).toHaveLength(1)
    expect(html).toContain('data-host-form')
    expect(countOf(html, SAVE)).toBe(1)
    expect(modelOf().bindCount).toBe(1)
  })
})

describe('PluginConfigPage · 挂载生命周期', () => {
  it('两次挂载只绑定一次：`bind` 不随挂载增加，卸载后监听数回到注册期水平', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope()
    const { component } = registerPage(scope, recordingCard(calls))
    const model = modelOf()

    expect(model.bindCount).toBe(1)
    const atRegistration = model.listenerCount
    expect(atRegistration).toBe(1)

    for (let mounting = 1; mounting <= 2; mounting += 1) {
      const mounted = mountPage(component)
      expect(mounted.host.querySelector('[data-card]')).not.toBeNull()
      expect(mounted.host.querySelector('[data-host-form]')).not.toBeNull()
      mounted.unmount()
      expect(model.listenerCount).toBe(atRegistration)
    }

    expect(calls).toHaveLength(2)
    expect(model.bindCount).toBe(1)
  })
})

/** 行内文案（复位 / 非法 / 凭据）：与字段行测试同一份口径，取词交给 `t`。 */
const ROW_LABELS: SettingsFieldRowLabels = {
  reset: '恢复默认',
  invalid: '取值不合法',
  secretConfigured: '已配置',
  secretUnconfigured: '未配置',
  secretShow: '显示',
  secretHide: '隐藏',
}

function rowCard(fields: readonly ConfigFieldSpec[], calls: ConfigCardProps[] = []): ComponentType<ConfigCardProps> {
  return function RowCard(props: ConfigCardProps): JSX.Element {
    const { state, actions, t: translate } = props
    calls.push(props)
    return createElement(
      'div',
      { 'data-card': 'rows' },
      ...fields
        .filter((spec) => spec.kind !== 'group')
        .map((spec, index) => {
          const draft = spec.field === undefined ? undefined : state.field(spec.field)
          return createElement(SettingsFieldRow, {
            key: index,
            spec,
            value: spec.field === undefined ? undefined : state.value[spec.field],
            ...(draft === undefined ? {} : { text: draft.text, invalid: draft.invalid }),
            labels: ROW_LABELS,
            t: translate,
            onEdit: (value: unknown) => {
              if (spec.field !== undefined) actions.edit(spec.field, value)
            },
            onReset: () => {
              if (spec.field !== undefined) actions.reset(spec.field)
            },
          })
        }),
    )
  }
}

/** 改一个原生控件的取值并派发事件（与字段行用例同一口径：React 值追踪器要走原型 setter）。 */
function setControlValue(element: HTMLInputElement | HTMLSelectElement, value: string): void {
  act(() => {
    const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    if (setter === undefined) throw new Error('控件没有 value setter')
    setter.call(element, value)
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  })
}

describe('PluginConfigPage · 只读态', () => {
  it('宿主文档不可写时卡拿到的状态位为假', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { writable: false } })
    const model = makeModel(scope)
    renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard(calls), config: configOf(model, scope) })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.writable).toBe(false)
  })

  it('回退分支没有写入通道但字段仍须可编辑：状态位取真，不把整页渲染成只读', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { status: 'unavailable', value: undefined, writable: false } })
    const model = makeModel(scope)
    renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard(calls), config: configOf(model, scope) })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.state.writable).toBe(true)
  })

  it('宿主文档可写时状态位为真（卡据此决定是否禁用编辑类控件）', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope()
    const model = makeModel(scope)
    renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard(calls), config: configOf(model, scope) })

    expect(calls[0]!.state.writable).toBe(true)
  })
})

describe('PluginConfigPage · 逐字段草稿态', () => {
  /** 与 2.2 实测缺陷同形的夹具：数值下拉（存储成毫秒字符串）+ 一个有界数字。 */
  const DRAFT_FIELDS: readonly ConfigFieldSpec[] = [
    {
      kind: 'select',
      field: 'refreshMs',
      labelKey: 'settings.refresh',
      options: [
        { value: '300000', labelKey: 'settings.refresh5m' },
        { value: '900000', labelKey: 'settings.refresh15m' },
      ],
      defaultValue: '300000',
    },
    { kind: 'number', field: 'threshold', labelKey: 'settings.threshold', defaultValue: 80, min: 0, max: 100 },
  ]

  it('编辑后字段草稿文本立即变，`state.value` 仍是已保存叶值', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({
      snapshot: { value: { refreshMs: '300000', threshold: 42 }, base: { refreshMs: '300000', threshold: 80 } },
    })
    const { component } = registerPage(scope, rowCard(DRAFT_FIELDS, calls), DRAFT_FIELDS)
    const mounted = mountPage(component)

    const select = mounted.host.querySelector('[data-settings-select]') as HTMLSelectElement
    expect(select.value).toBe('300000')
    expect((mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)

    setControlValue(select, '900000')

    const state = calls.at(-1)!.state
    expect(state.field('refreshMs').text).toBe('900000')
    expect(state.field('refreshMs').overridden).toBe(true)
    expect(state.value).toEqual({ refreshMs: '300000', threshold: 42 })
    // 受控控件回显草稿，不再被打回旧值（2.2 实测：选 15m 后回弹 `300000`）。
    expect((mounted.host.querySelector('[data-settings-select]') as HTMLSelectElement).value).toBe('900000')
    // 草稿偏离默认值：复位按钮转可点（同刻实测曾仍为 `disabled`）。
    expect((mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)
    mounted.unmount()
  })

  it('复位后草稿文本回默认值、复位按钮转禁用，且不写盘', () => {
    const calls: ConfigCardProps[] = []
    const writes: (readonly SettingsFormPathOpStub[])[] = []
    const { scope } = makeScope({
      snapshot: { value: { refreshMs: '900000' }, base: { refreshMs: '300000' }, user: { refreshMs: '900000' } },
      mutate: async (ops) => {
        writes.push(ops)
        return true
      },
    })
    const { component } = registerPage(scope, rowCard(DRAFT_FIELDS, calls), DRAFT_FIELDS)
    const mounted = mountPage(component)

    const reset = mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement
    expect(reset.disabled).toBe(false)

    act(() => {
      reset.click()
    })

    expect(calls.at(-1)!.state.field('refreshMs').text).toBe('300000')
    expect(calls.at(-1)!.state.field('refreshMs').overridden).toBe(false)
    expect((mounted.host.querySelector('[data-settings-select]') as HTMLSelectElement).value).toBe('300000')
    expect((mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)
    expect(writes).toHaveLength(0)
    mounted.unmount()
  })

  it('越界输入该字段 `invalid` 为真，保存被阻塞', async () => {
    const calls: ConfigCardProps[] = []
    const writes: (readonly SettingsFormPathOpStub[])[] = []
    const { scope } = makeScope({
      snapshot: { value: { refreshMs: '300000', threshold: 42 }, base: {} },
      mutate: async (ops) => {
        writes.push(ops)
        return true
      },
    })
    const { component } = registerPage(scope, rowCard(DRAFT_FIELDS, calls), DRAFT_FIELDS)
    const mounted = mountPage(component)

    setControlValue(mounted.host.querySelector('[data-host-value-input]') as HTMLInputElement, '999')

    const state = calls.at(-1)!.state
    expect(state.field('threshold').invalid).toBe(true)
    expect(state.invalid).toBe(true)
    expect(mounted.host.querySelector('[data-host-value-hint]')?.textContent).toBe(ROW_LABELS.invalid)

    const save = mounted.host.querySelector('[data-host-form-footer] button') as HTMLButtonElement
    expect(save.disabled).toBe(true)
    await act(async () => {
      save.click()
    })

    expect(writes).toHaveLength(0)
    mounted.unmount()
  })

  it('回退分支的草稿文本取默认值的格式化文本，`overridden` / `invalid` 均为假', () => {
    const calls: ConfigCardProps[] = []
    renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard(calls) })

    expect(calls[0]!.state.field('threshold')).toEqual({ text: '80', overridden: false, invalid: false })
    expect(calls[0]!.state.field('enabled')).toEqual({ text: 'true', overridden: false, invalid: false })
  })

  it('回退分支里编辑后的草稿文本随草稿走，`overridden` / `invalid` 仍为假', () => {
    const calls: ConfigCardProps[] = []
    const { scope } = makeScope({ snapshot: { status: 'unavailable', value: undefined, writable: false } })
    const { component } = registerPage(scope, rowCard(DRAFT_FIELDS, calls), DRAFT_FIELDS)
    const mounted = mountPage(component)

    setControlValue(mounted.host.querySelector('[data-settings-select]') as HTMLSelectElement, '900000')

    expect(calls.at(-1)!.state.field('refreshMs').text).toBe('900000')
    expect(calls.at(-1)!.state.field('refreshMs').overridden).toBe(false)
    expect(calls.at(-1)!.state.field('refreshMs').invalid).toBe(false)
    mounted.unmount()
  })
})

describe('projectConfigScope · 深路径投影', () => {
  const MIXED_FIELDS: readonly ConfigFieldSpec[] = [
    {
      kind: 'boolean',
      field: 'completed',
      path: ['completed', 'enabled'],
      labelKey: 'settings.completed',
      defaultValue: false,
    },
    { kind: 'number', field: 'volume', labelKey: 'settings.volume', defaultValue: 50 },
  ]

  function projectedScope(
    snapshot: Partial<SettingsFormScopeSnapshotStub<Record<string, unknown>>>,
    handler?: (ops: readonly SettingsFormPathOpStub[], revision?: number) => Promise<boolean>,
  ): {
    readonly scope: SettingsFormScopeStub<Record<string, unknown>>
    readonly projected: SettingsFormScope<Record<string, unknown>>
  } {
    const { scope } = makeScope({ snapshot, ...(handler === undefined ? {} : { mutate: handler }) })
    return { scope, projected: projectConfigScope(scope, MIXED_FIELDS) }
  }

  it('快照把嵌套取值摊成模型可读的字段面：value / base / user 三处都摊', () => {
    const { scope, projected } = projectedScope({
      value: { completed: { enabled: true }, volume: 30 },
      base: { completed: { enabled: false } },
      user: { completed: { enabled: true } },
    })

    const snapshot = projected.getSnapshot()
    expect(snapshot.value).toEqual({ completed: true, volume: 30 })
    expect(snapshot.base).toEqual({ completed: false })
    expect(snapshot.user).toEqual({ completed: true })
    expect(snapshot.status).toBe('ready')
    expect(snapshot.writable).toBe(true)
    expect(snapshot.revision).toBe(scope.getSnapshot().revision)
  })

  it('叶值缺失时该字段在摊平面上缺席：不造出 `undefined` 的假项', () => {
    const { projected } = projectedScope({ value: { volume: 30 }, base: {}, user: {} })

    const snapshot = projected.getSnapshot()
    expect(snapshot.value).toEqual({ volume: 30 })
    expect(Object.hasOwn(snapshot.user ?? {}, 'completed')).toBe(false)
  })

  it('写入把单段 op 展开成深路径 op，浅路径与已深路径 op 原样交给真 scope', async () => {
    const seen: { ops: readonly SettingsFormPathOpStub[]; revision: number | undefined }[] = []
    const { scope, projected } = projectedScope({}, async (ops, revision) => {
      seen.push({ ops, revision })
      return true
    })

    const accepted = await projected.mutate(
      [
        { op: 'set', path: ['completed'], value: true },
        { op: 'set', path: ['volume'], value: 20 },
        { op: 'unset', path: ['completed'] },
      ],
      7,
    )

    expect(accepted).toBe(true)
    expect(seen).toHaveLength(1)
    expect(seen[0]!.ops).toEqual([
      { op: 'set', path: ['completed', 'enabled'], value: true },
      { op: 'set', path: ['volume'], value: 20 },
      { op: 'unset', path: ['completed', 'enabled'] },
    ])
    expect(seen[0]!.revision).toBe(7)
    expect(scope.getSnapshot().revision).toBe(3)
  })
})

describe('PluginConfigPage · 深路径字段的草稿与保存', () => {
  const NESTED_FIELD: ConfigFieldSpec = {
    kind: 'boolean',
    field: 'a',
    path: ['a', 'b', 'enabled'],
    labelKey: 'settings.nested',
    defaultValue: false,
  }
  const NESTED_FIELDS: readonly ConfigFieldSpec[] = [NESTED_FIELD]

  /** 记录写入并让 scope 读回新值：读回是宿主接受的唯一判据，投影层不自己改快照。 */
  function nestedScope(initial: boolean): {
    readonly scope: SettingsFormScopeStub<Record<string, unknown>>
    readonly writes: (readonly SettingsFormPathOpStub[])[]
  } {
    const writes: (readonly SettingsFormPathOpStub[])[] = []
    const handle = makeScope({
      snapshot: {
        value: { a: { b: { enabled: initial } } },
        base: { a: { b: { enabled: false } } },
        user: initial ? { a: { b: { enabled: initial } } } : {},
      },
      mutate: async (ops) => {
        writes.push(ops)
        return true
      },
    })
    return { scope: handle.scope, writes }
  }

  it('编辑只进草稿：点击开关后不写盘，草稿留在模型里、`dirty` 变真', () => {
    const { scope, writes } = nestedScope(false)
    const { component } = registerPage(scope, rowCard(NESTED_FIELDS), NESTED_FIELDS)
    const model = modelOf()
    const mounted = mountPage(component)

    const toggle = mounted.host.querySelector('[data-host-switch]')
    expect(toggle?.getAttribute('aria-checked')).toBe('false')
    expect((mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)

    act(() => {
      toggle?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(model.field('a').text).toBe('true')
    expect(writes).toHaveLength(0)
    expect(scope.getSnapshot().value).toEqual({ a: { b: { enabled: false } } })
    expect((mounted.host.querySelector('[data-host-form-footer] button') as HTMLButtonElement).disabled).toBe(false)
    mounted.unmount()
  })

  it('点保存才写入：一次 mutate，路径是完整深路径（a.b.enabled）而不是首段', async () => {
    const { scope, writes } = nestedScope(false)
    const { component } = registerPage(scope, rowCard(NESTED_FIELDS), NESTED_FIELDS)
    const mounted = mountPage(component)

    act(() => {
      mounted.host.querySelector('[data-host-switch]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(writes).toHaveLength(0)

    await act(async () => {
      ;(mounted.host.querySelector('[data-host-form-footer] button') as HTMLButtonElement).click()
    })

    expect(writes).toHaveLength(1)
    expect(writes[0]).toEqual([{ op: 'set', path: ['a', 'b', 'enabled'], value: true }])
    mounted.unmount()
  })

  it('复位只改草稿：偏离态点击后不写盘，保存时才以一次深路径 unset 落地', async () => {
    const { scope, writes } = nestedScope(true)
    const { component } = registerPage(scope, rowCard(NESTED_FIELDS), NESTED_FIELDS)
    const model = modelOf()
    const mounted = mountPage(component)

    const reset = mounted.host.querySelector('[data-settings-reset]') as HTMLButtonElement
    expect(reset.disabled).toBe(false)

    act(() => {
      reset.click()
    })

    expect(writes).toHaveLength(0)
    expect(model.shell().dirty).toBe(true)
    expect(model.field('a').overridden).toBe(false)

    await act(async () => {
      ;(mounted.host.querySelector('[data-host-form-footer] button') as HTMLButtonElement).click()
    })

    expect(writes).toHaveLength(1)
    expect(writes[0]).toEqual([{ op: 'unset', path: ['a', 'b', 'enabled'] }])
    mounted.unmount()
  })
  it('深路径项的草稿态按字段名暴露，`state.value` 仍是摊平后的叶值', () => {
    const calls: ConfigCardProps[] = []
    const { scope, writes } = nestedScope(false)
    const { component } = registerPage(scope, rowCard(NESTED_FIELDS, calls), NESTED_FIELDS)
    const mounted = mountPage(component)

    act(() => {
      mounted.host.querySelector('[data-host-switch]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(calls.at(-1)!.state.field('a').text).toBe('true')
    expect(calls.at(-1)!.state.value['a']).toBe(false)
    expect(writes).toHaveLength(0)
    mounted.unmount()
  })
})

describe('PluginConfigPage · 语言切换', () => {
  it('同一条注册项换成英文词典后，字段标签取到英文且不含中文字符', () => {
    const { scope } = makeScope()
    const { component } = registerPage(scope, rowCard(FIELDS))

    const zhMounted = mountPage(component)
    const zhLabels = [...zhMounted.host.querySelectorAll('[data-settings-field-label]')].map(
      (node) => node.textContent ?? '',
    )
    expect(zhLabels).toEqual(['启用', '阈值'])
    zhMounted.unmount()

    const enMounted = mountPage(component, tEn)
    const enLabels = [...enMounted.host.querySelectorAll('[data-settings-field-label]')].map(
      (node) => node.textContent ?? '',
    )
    expect(enLabels).toEqual(['en:settings.enabled', 'en:settings.threshold'])
    for (const label of enLabels) expect(label).not.toMatch(/[\u4e00-\u9fff]/)
    enMounted.unmount()
  })
})

describe('PluginConfigPage · 配置节卡片容器与标题', () => {
  const CSS_PATH = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../../../../src/client/components/settings/plugin-config-page.module.css',
  )
  const READ_ONLY = CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.readOnly]

  function parsed(html: string): HTMLElement {
    const host = document.createElement('div')
    host.innerHTML = html
    return host
  }

  function readyPage(options: { fields?: readonly ConfigFieldSpec[]; writable?: boolean } = {}): string {
    const fields = options.fields ?? FIELDS
    const { scope } = makeScope(options.writable === undefined ? {} : { snapshot: { writable: options.writable } })
    const model = makeModel(scope)
    return renderPage({ view: 'page', t, fields, card: recordingCard([]), config: configOf(model, scope, fields) })
  }

  it('有可显示项时页根是唯一卡片容器，卡内依次为配置标题与宿主表单页面', () => {
    const host = parsed(readyPage())
    const cards = host.querySelectorAll('[data-config-card]')
    expect(cards).toHaveLength(1)
    const card = cards[0] as HTMLElement
    expect(host.firstElementChild, '卡片不是配置节根节点').toBe(card)
    const title = card.firstElementChild
    expect(title?.hasAttribute('data-config-section-title'), '标题不是卡内首项').toBe(true)
    expect(title?.textContent).toBe('配置')
    expect(card.children, '卡内除标题外应恰有一个页面节点').toHaveLength(2)
    expect(card.lastElementChild?.hasAttribute('data-host-form'), '宿主表单不在卡内').toBe(true)
  })

  it('回退分支同样在卡片容器内：标题为首项，页面节点随后', () => {
    const host = parsed(renderPage({ view: 'page', t, fields: FIELDS, card: recordingCard([]) }))
    const card = host.querySelector('[data-config-card]')
    expect(card, '回退分支没有卡片容器').not.toBeNull()
    expect(host.firstElementChild).toBe(card)
    const element = card as HTMLElement
    expect(element.firstElementChild?.textContent).toBe('配置')
    expect(element.children).toHaveLength(2)
    expect(element.querySelector('[data-card]'), '插件卡不在卡内').not.toBeNull()
    expect(element.querySelector('[data-host-form]'), '回退分支不应挂宿主表单').toBeNull()
  })

  it('没有可显示配置项（字段为空或只有分组标题）时既无卡片也无标题', () => {
    const fieldSets: readonly (readonly ConfigFieldSpec[])[] = [[], [{ kind: 'group', labelKey: 'settings.advanced' }]]
    for (const fields of fieldSets) {
      const host = parsed(renderPage({ view: 'page', t, fields, card: recordingCard([]) }))
      expect(host.querySelector('[data-config-card]')).toBeNull()
      expect(host.querySelector('[data-config-section-title]')).toBeNull()
      expect(host.querySelector('[data-card]'), '无卡片的早退路径应直接输出页面节点').not.toBeNull()
    }
  })

  it('只读展示项属于可显示项：卡片与标题同样出现', () => {
    const host = parsed(readyPage({ fields: [{ kind: 'readonly', labelKey: 'settings.version' }] }))
    expect(host.querySelector('[data-config-card]')).not.toBeNull()
    expect(host.querySelector('[data-config-section-title]')?.textContent).toBe('配置')
  })

  it('整页恰有一个配置标题：文案走宿主 `t`，且标题在页内其它节点之前', () => {
    const host = parsed(readyPage())
    expect(host.querySelectorAll('[data-config-section-title]')).toHaveLength(1)
    const translated = parsed(
      renderPage({
        view: 'page',
        t: (key) => (key === 'settings.configSection' ? 'Configuration' : t(key)),
        fields: FIELDS,
        card: recordingCard([]),
      }),
    )
    const title = translated.querySelector('[data-config-section-title]')
    expect(title?.textContent).toBe('Configuration')
    const page = translated.querySelector('[data-card]')
    expect(page).not.toBeNull()
    expect(title!.compareDocumentPosition(page!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('摘要视图不套卡片、不带标题', () => {
    const host = parsed(renderPage({ view: 'summary', t, fields: FIELDS, card: recordingCard([]) }))
    expect(host.querySelector('[data-config-card]')).toBeNull()
    expect(host.querySelector('[data-config-section-title]')).toBeNull()
  })

  it('宿主表单的保存行与只读提示都在卡内（保存与只读分支不受容器影响）', () => {
    const writable = parsed(readyPage())
    expect(writable.querySelector('[data-config-card] [data-host-form-footer]'), '保存行不在卡内').not.toBeNull()
    const readOnlyHost = parsed(readyPage({ writable: false }))
    const notice = readOnlyHost.querySelector('[data-config-card] [role="status"]')
    expect(notice?.textContent, '只读提示不在卡内').toBe(READ_ONLY)
  })

  it('卡片与标题各用共享模块的独立类，样式只命中配置节自身', () => {
    expect(existsSync(CSS_PATH), '缺少配置页包装的共享样式表').toBe(true)
    const css = readFileSync(CSS_PATH, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const selectors: string[] = []
    const selectorPattern = /(?:^|\})([^{}]+)\{/g
    for (let match = selectorPattern.exec(css); match !== null; match = selectorPattern.exec(css)) {
      selectors.push(match[1]!.trim())
    }
    expect(selectors.length, '共享样式表未声明卡片与标题规则').toBeGreaterThanOrEqual(2)
    for (const selector of selectors) {
      expect(selector, `共享样式表出现会外溢到其它节点的选择器：${selector}`).toMatch(/^\.[A-Za-z][\w-]*$/)
    }
    const card = parsed(readyPage()).querySelector('[data-config-card]') as HTMLElement
    const title = card.firstElementChild as HTMLElement
    expect(title.className).not.toBe('')
    expect(title.className, '标题与卡片共用同一类，无法独立定档位').not.toBe(card.className)
  })
})
