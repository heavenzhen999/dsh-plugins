/**
 * 设置卡用例（实例化形态）：渲染单位是 store 的 `instances` 数组，条目数由实例数组长度决定；实例卡次行是「窗口名 + 当前值 + 阈值输入」三列网格，写面载荷只带目标实例的 `thresholds`。
 *
 * @module dsh-cost-panel/tests/client/components/settings/settings
 */
// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Context } from '@deepseek-ai/cordis'
import {
  CONFIG_PAGE_KEY,
  CONFIG_PAGE_TEXT_ZH,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  SHELL_KEY,
  SHELL_TEXT_EN,
  SHELL_TEXT_ZH,
  type ConfigCardState,
  type SettingsPathOp,
  type SettingsScopeFace,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type {
  CreateInstancePayload,
  InstanceStateView,
  ProviderCandidate,
  ProviderState,
  QuickAddSuggestion,
  UpdateInstancePayload,
} from '../../../../src/shared/protocol.ts'
import { CHANNEL_LABELS, PROVIDER_LABELS } from '../../../../src/shared/constants.ts'
import type { ApiClient } from '../../../../src/client/behaviors/api.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import type { ConfigValues, PanelProviderId, ProviderQuotaConfig } from '../../../../src/shared/types/index.ts'
import { KEY, NS, en, zh } from '../../../../src/client/i18n/index.ts'
import {
  EMPTY_STATE,
  getCostPanelStore,
  setCostPanelStore,
  type CostPanelState,
  type CostPanelStore,
} from '../../../../src/client/behaviors/store.ts'
import { SidebarStripPanel } from '../../../../src/client/components/panels/sidebar-strip-panel.tsx'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import type { RouteApiClient, RouteReadResponse } from '../../../../src/client/behaviors/route-api.ts'
import type { LimitMode, RouteEntry, RouteSkipReason, RouteVerdict } from '../../../../src/shared/route.ts'
import {
  FIELDS,
  INSTANCE_NAME_FIELD,
  LIMIT_MODE_FIELD,
  REFRESH_SELECT_FIELD,
  THRESHOLD_FIELDS,
  thresholdFieldOf,
} from '../../../../src/client/components/settings/fields.ts'
import { registerSettingsCard } from '../../../../src/client/components/settings/register.ts'
import { fill } from '../../../../src/client/components/settings/settings-model.ts'
import type { ComponentType } from 'react'

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
})

/** 查表翻译替身（本包字典 + 通用层垫底）：壳的 chrome 文案由 shared 通用层自持，故必须像 `registerPluginLocale` 那样把通用层垫在底下。 */
const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

/** 壳 chrome 文案：通用层是本包唯一真源。 */
const UPDATED_LABEL = SHELL_TEXT_ZH[SHELL_KEY.updated]

const QUOTA_KEYS = [KEY.settingsQuotaRolling, KEY.settingsQuotaWeekly, KEY.settingsQuotaMonthly] as const

/** 三窗口阈值字段名（顺序 = 卡面行序）。 */
const QUOTA_FIELDS = ['rollingMinAvailablePercent', 'weeklyMinAvailablePercent', 'monthlyMinAvailablePercent'] as const

/** 刷新频率下拉的选项文案（顺序 = `REFRESH_MS_OPTIONS`）。 */
const REFRESH_OPTION_LABELS = [
  KEY.settingsRefresh30s,
  KEY.settingsRefresh1m,
  KEY.settingsRefresh5m,
  KEY.settingsRefresh15m,
  KEY.settingsRefresh30m,
  KEY.settingsRefresh1h,
].map((key) => zh[key])

function chooseRefresh(label: string): void {
  const select = screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
  fireEvent.change(select, { target: { value: label } })
}

function saveButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: '保存' }) as HTMLButtonElement
}

/** host 语义深合并（dsh-settings `mergeLayers` 同构：base 在下、user 在上）。 */
function mergeDeep(under: unknown, over: unknown): unknown {
  if (over === undefined) return under
  const plainUnder = typeof under === 'object' && under !== null && !Array.isArray(under)
  const plainOver = typeof over === 'object' && over !== null && !Array.isArray(over)
  if (!plainUnder || !plainOver) return over
  const merged: Record<string, unknown> = { ...(under as Record<string, unknown>) }
  for (const [key, value] of Object.entries(over as Record<string, unknown>)) {
    merged[key] = key in merged ? mergeDeep(merged[key], value) : value
  }
  return merged
}

/** `applyPathOp`（对齐 dsh-settings host 语义：整节点替换 / 任意深度 / unset 删除）。 */
function applyPathOp(section: Record<string, unknown>, op: SettingsPathOp): Record<string, unknown> {
  const [head, ...rest] = [...op.path]
  if (head === undefined) {
    return op.op === 'unset' ? {} : { ...(op.value as Record<string, unknown>) }
  }
  if (rest.length === 0) {
    if (op.op === 'set') return { ...section, [head]: structuredClone(op.value) }
    const { [head]: _removed, ...kept } = section
    return kept
  }
  const child = section[head]
  if (typeof child !== 'object' || child === null || Array.isArray(child)) {
    if (op.op === 'unset') return section
    return { ...section, [head]: applyPathOp({}, { ...op, path: rest }) }
  }
  return { ...section, [head]: applyPathOp(child as Record<string, unknown>, { ...op, path: rest }) }
}

/** 模拟 host `redactSecrets`：剥掉 schema 以 `role('secret')` 声明的 apiKey。 */
function redact(section: Record<string, unknown>): Record<string, unknown> {
  const providers = section['providers']
  if (typeof providers !== 'object' || providers === null || Array.isArray(providers)) return section
  const rebuilt: Record<string, unknown> = {}
  for (const [id, row] of Object.entries(providers as Record<string, unknown>)) {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) {
      rebuilt[id] = row
      continue
    }
    const { apiKey: _secret, ...rest } = row as Record<string, unknown>
    rebuilt[id] = rest
  }
  return { ...section, providers: rebuilt }
}

interface FakeSnapshot {
  status: 'loading' | 'ready' | 'unavailable'
  revision: number
  writable: boolean
  value?: ConfigValues
  base?: unknown
  user?: unknown
}

interface FakeScope {
  scope: SettingsScopeFace<ConfigValues>
  setCalls: Array<{ field: string; value: unknown }>
  mutateCalls: Array<{ ops: readonly SettingsPathOp[] }>
  resolved(): ConfigValues
}

/** host 语义 fake scope：`set` 按顶层字段整体替换、`mutate` 按路径逐条应用、快照值按 secret 规则脱敏。 */
function makeScope(
  options: {
    user?: Record<string, unknown>
    status?: 'loading' | 'ready'
    /** 宿主写面是否可写（假 = 卡体收敛到不可编辑态，`disabled` 恒真）。 */
    writable?: boolean
    onSet?: (field: string, value: unknown) => Promise<boolean | void>
    onMutate?: (ops: readonly SettingsPathOp[]) => Promise<boolean | void>
  } = {},
): FakeScope {
  let user = structuredClone(options.user ?? {})
  let revision = 1
  const status = options.status ?? 'ready'
  const listeners = new Set<() => void>()
  const setCalls: FakeScope['setCalls'] = []
  const mutateCalls: FakeScope['mutateCalls'] = []

  const resolve = (): ConfigValues =>
    redact(mergeDeep(structuredClone(CONFIG_DEFAULTS), user) as Record<string, unknown>) as unknown as ConfigValues

  const writable = options.writable ?? true
  let cache: FakeSnapshot = {
    status,
    revision,
    writable,
    value: status === 'ready' ? resolve() : undefined,
    base: status === 'ready' ? resolve() : {},
    user,
  }
  const publish = (): void => {
    revision += 1
    cache = {
      status,
      revision,
      writable,
      value: status === 'ready' ? resolve() : undefined,
      base: status === 'ready' ? resolve() : {},
      user,
    }
    for (const listener of [...listeners]) listener()
  }

  const set = async (field: string, value: unknown): Promise<boolean | void> => {
    setCalls.push({ field, value })
    if (options.onSet !== undefined) {
      const accepted = await options.onSet(field, value)
      if (accepted !== true) return accepted
    }
    user = applyPathOp(user, { op: 'set', path: [field], value })
    publish()
    return true
  }

  const mutate = async (ops: readonly SettingsPathOp[]): Promise<boolean | void> => {
    mutateCalls.push({ ops })
    if (options.onMutate !== undefined) {
      const accepted = await options.onMutate(ops)
      if (accepted !== true) return accepted
    }
    for (const op of ops) user = applyPathOp(user, op)
    publish()
    return true
  }

  return {
    scope: {
      getSnapshot: () => cache,
      subscribe: (listener: () => void) => {
        listeners.add(listener)
        return (): void => {
          listeners.delete(listener)
        }
      },
      set,
      mutate,
    },
    setCalls,
    mutateCalls,
    resolved: () => cache.value as ConfigValues,
  }
}

type UpdateRecord = { id: string; payload: UpdateInstancePayload }

type CreateRecord = CreateInstancePayload

/** 假 REST client（默认全部成功）：`updateInstance` 按 host 语义合并目标实例并返回整张列表；`fail` 为真时抛 `ApiError` 形状的拒绝（供行内失败态用例）。 */
function makeApi(
  options: {
    instances?: readonly InstanceStateView[]
    fail?: boolean
    records?: UpdateRecord[]
    removed?: string[]
    postRefresh?: () => Promise<{ ok: true; balances: [] }>
    created?: CreateRecord[]
    onCreate?: (payload: CreateInstancePayload) => Promise<{ instances: InstanceStateView[] }>
  } = {},
): ApiClient {
  let current = [...(options.instances ?? [])]
  const updateInstance = vi.fn(async (id: string, payload: UpdateInstancePayload) => {
    options.records?.push({ id, payload })
    if (options.fail === true) throw Object.assign(new Error('nope'), { code: 'write-failed' })
    current = current.map((instance) =>
      instance.id === id ? { ...instance, thresholds: payload.thresholds ?? instance.thresholds } : instance,
    )
    return { instances: current }
  })
  return {
    getState: vi.fn(),
    postRefresh: vi.fn(options.postRefresh ?? (async () => ({ ok: true as const, balances: [] }))),
    createInstance: vi.fn(async (payload: CreateInstancePayload) => {
      options.created?.push(payload)
      if (options.onCreate !== undefined) return options.onCreate(payload)
      return { instances: current }
    }),
    updateInstance,
    removeInstance: vi.fn(async (id: string) => {
      options.removed?.push(id)
      return { instances: current.filter((instance) => instance.id !== id) }
    }),
  } as unknown as ApiClient
}

const NOOP_ACTIONS = {
  edit: () => undefined,
  reset: () => undefined,
  save: () => undefined,
}

/** 经真实注册路径取回共享包装页（页面组件的唯一来源）。 */
function pageOf(
  fake: FakeScope,
  api: ApiClient = makeApi(),
  route?: RouteApiClient,
): ComponentType<{ view?: 'page' | 'summary'; t?: (key: string) => string }> {
  const components: unknown[] = []
  const ctx = {
    slots: {
      inject: (_slot: string, callback: () => void) => {
        callback()
        return (): void => {}
      },
      register: (_meta: Record<string, unknown>, component: unknown) => {
        components.push(component)
        return (): void => {}
      },
    },
    configForms: { get: () => fake.scope },
  } as unknown as Context
  registerSettingsCard(ctx, route === undefined ? { getApi: () => api } : { getApi: () => api, getRoute: () => route })
  return components[0] as ComponentType<{ view?: 'page' | 'summary'; t?: (key: string) => string }>
}

function renderCard(
  fake: FakeScope,
  api: ApiClient = makeApi(),
  options: { t?: (key: string) => string; route?: RouteApiClient } = {},
): void {
  const Page = pageOf(fake, api, options.route)
  render(<Page view="page" t={options.t ?? t} />)
}

function renderDirectCard(
  options: {
    api?: ApiClient
    route?: RouteApiClient
    t?: (key: string) => string
    writable?: boolean
    value?: ConfigValues
  } = {},
): void {
  const saved = (options.value ?? CONFIG_DEFAULTS) as unknown as Record<string, unknown>
  const state: ConfigCardState = {
    status: 'ready',
    value: saved,
    writable: options.writable ?? true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field) => {
      const leaf = saved[field]
      return { text: leaf === undefined || leaf === null ? '' : String(leaf), overridden: false, invalid: false }
    },
  }
  render(
    <SettingsCard
      state={state}
      actions={NOOP_ACTIONS}
      t={options.t ?? t}
      api={options.api ?? makeApi()}
      route={options.route}
    />,
  )
}

function mountState(
  instances: readonly InstanceStateView[] = [],
  extra: {
    providerCandidates?: readonly ProviderCandidate[]
    providerRows?: readonly ProviderState[]
    reload?: () => Promise<void>
    quickAddSuggestions?: readonly QuickAddSuggestion[]
  } = {},
): void {
  const providerRows = extra.providerRows ?? []
  const snapshot = {
    ...EMPTY_STATE,
    instances,
    providers: providerRows,
    providerById: new Map(providerRows.map((row) => [row.providerId, row])),
    providerCandidates: extra.providerCandidates ?? candidatesOf(instances),
    quickAddSuggestions: extra.quickAddSuggestions ?? [],
  } as CostPanelState
  const store: CostPanelStore = {
    subscribe: () => () => {},
    getState: () => snapshot,
    getVersion: () => 1,
    refreshNow: async () => {},
    refreshProvider: async () => {},
    reload: extra.reload ?? (async () => {}),
    dropInstance: () => {},
    start: () => {},
    stop: () => {},
  }
  setCostPanelStore(store)
}

/** 逐家状态替身（只填本文件消费的字段）：`credential.configured` 曾是旧形态里「该 provider 凭据可解析」的唯一判据，卡面此后不再按它派生任何结构。 */
function providerRowOf(configured: boolean, providerId: PanelProviderId = 'opencode-go'): ProviderState {
  return {
    providerId,
    usable: configured,
    credential: { ref: '', configured, writable: false, masked: null },
    cardConfig: { warnThreshold: 0, lowThresholdPercent: 30, progress: { dimension: 'rolling' } },
    tier: 'flat',
    balance: { providerId, currency: null, status: 'error', fetchedAt: 0 },
  }
}

/** 实例数组 → 它自己关联 provider 的候选表（去重、保持出现顺序；label 取品牌名真源）。 */
function candidatesOf(instances: readonly InstanceStateView[]): ProviderCandidate[] {
  const seen = new Set<string>()
  const out: ProviderCandidate[] = []
  for (const instance of instances) {
    if (seen.has(instance.sourceProviderId)) continue
    seen.add(instance.sourceProviderId)
    out.push({
      providerId: instance.sourceProviderId,
      label: CHANNEL_LABELS[instance.sourceProviderId] ?? instance.sourceProviderId,
    })
  }
  return out
}

function makeInstance(overrides: Partial<InstanceStateView> = {}): InstanceStateView {
  return {
    id: 'inst-a',
    label: '',
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...overrides,
  }
}

const PERCENT = { sourceProviderId: 'opencode-go', kind: 'opencode-go' } as const

function cardOf(id: string): HTMLElement {
  const card = document.querySelector(`[data-instance="${id}"]`)
  if (card === null) throw new Error(`实例卡 ${id} 未渲染`)
  return card as HTMLElement
}

function instanceInputOf(id: string, label: string): HTMLInputElement {
  return within(cardOf(id)).getByLabelText(label) as HTMLInputElement
}

function instanceNameInputOf(id: string): HTMLInputElement {
  return within(cardOf(id)).getByLabelText(zh[KEY.instanceName]) as HTMLInputElement
}

/** 字段行输入：改文本 + 失焦（失焦是文本 / 数字字段唯一的提交时机）。 */
function typeAndBlur(input: HTMLInputElement, text: string): void {
  fireEvent.change(input, { target: { value: text } })
  fireEvent.focusOut(input)
}

describe('09 SettingsCard — 渲染（卡壳 + 实例列表）', () => {
  it('R1 字段齐：刷新频率字段行（下拉）+ 刷新；卡内无第二枚保存键', () => {
    mountState([makeInstance()])
    renderCard(makeScope())

    const refresh = screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
    expect(refresh.tagName).toBe('SELECT')
    expect([...refresh.options].map((option) => option.textContent)).toEqual(REFRESH_OPTION_LABELS)
    expect(refresh.value).toBe(String(CONFIG_DEFAULTS.refreshMs))
    const row = refresh.closest('[data-settings-field-row]') as HTMLElement
    expect(row.querySelector('[data-settings-reset]')).not.toBeNull()

    // 刷新区置顶 —— DOM 顺序上早于第一条实例卡。
    const firstCard = document.querySelector('[data-instance]') as HTMLElement
    expect(row.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    expect(screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] })).toBeTruthy()

    // 卡内没有第二枚保存 / 放弃键（唯一保存行由宿主表单渲染）。
    const card = document.querySelector('[data-cost-panel-card]') as HTMLElement
    for (const label of ['保存', '放弃修改', '未保存']) {
      expect(within(card).queryByRole('button', { name: label })).toBeNull()
    }
  })

  it('R2 渲染条目数由实例数组长度决定：0 / 1 / 3 逐档随之变化，且不再是固定 5 张', () => {
    mountState([])
    renderCard(makeScope())
    expect(document.querySelectorAll('[data-instance]')).toHaveLength(0)
    expect(screen.getByText(zh[KEY.instanceEmpty])).toBeTruthy()
    // 旧渲染路径（按 provider 枚举）的痕迹在**每一档**都必须为 0：0 档最易漏（空态分支
    expect(document.querySelectorAll('[data-provider]')).toHaveLength(0)
    cleanup()

    mountState([makeInstance()])
    renderCard(makeScope())
    expect(document.querySelectorAll('[data-instance]')).toHaveLength(1)
    expect(screen.queryByText(zh[KEY.instanceEmpty])).toBeNull()
    expect(document.querySelectorAll('[data-provider]')).toHaveLength(0)
    cleanup()

    const three = [
      makeInstance({ id: 'inst-a' }),
      makeInstance({ id: 'inst-b', label: '备用', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
      makeInstance({ id: 'inst-c', sourceProviderId: 'openrouter', kind: 'openrouter' }),
    ]
    mountState(three)
    renderCard(makeScope())
    const cards = document.querySelectorAll('[data-instance]')
    expect(cards).toHaveLength(3)
    expect(cards).toHaveLength(three.length)
    expect(document.querySelectorAll('[data-provider]')).toHaveLength(0)
    expect([...cards].map((card) => card.getAttribute('data-instance'))).toEqual(['inst-a', 'inst-b', 'inst-c'])
  })

  it('R3 status=loading：壳渲染 loading 占位，不 mount 卡体', () => {
    mountState([makeInstance()])
    renderCard(makeScope({ status: 'loading' }))

    expect(screen.getByText(SHELL_TEXT_ZH[SHELL_KEY.loading])).toBeTruthy()
    expect(document.querySelector('[data-instance]')).toBeNull()
  })

  it('R4 实例卡：订阅窗口类出三窗口阈值字段行，无密钥 / 网关输入框', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())

    const card = cardOf('inst-a')
    // 三个阈值输入都是数字提示的字段控件（宿主 SettingsValueField + numeric）。
    for (const key of QUOTA_KEYS) {
      const input = instanceInputOf('inst-a', zh[key])
      expect(input.inputMode).toBe('numeric')
      const row = input.closest('[data-settings-field-row]') as HTMLElement
      expect(row.querySelector('[data-settings-reset]')).not.toBeNull()
    }
    // 初值取实例阈值（缺省 = 值面 20 / 10 / 10），三行按 5h / 周 / 月的顺序。
    expect(
      QUOTA_FIELDS.map((field) => instanceInputOf('inst-a', zh[QUOTA_KEYS[QUOTA_FIELDS.indexOf(field)]]).value),
    ).toEqual([
      String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent),
      String(DEFAULT_QUOTA_CONFIG.weeklyMinAvailablePercent),
      String(DEFAULT_QUOTA_CONFIG.monthlyMinAvailablePercent),
    ])
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(0)
    expect(within(card).queryByLabelText('API Key')).toBeNull()
    expect(within(card).queryByLabelText('Base URL')).toBeNull()
  })

  it('R6 实例卡结构：首行只有状态与身份类元素，字段区承载全部输入', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())

    const card = cardOf('inst-a')
    const head = card.querySelector('[data-instance-head]') as HTMLElement
    const fields = card.querySelector('[data-instance-fields]') as HTMLElement
    expect(head).not.toBeNull()
    expect(fields).not.toBeNull()
    expect(head.querySelectorAll('input, select, textarea')).toHaveLength(0)
    const rows = [...fields.querySelectorAll('[data-settings-field-row]')]
    expect(rows).toHaveLength(5)
    expect(fields.querySelectorAll('[data-settings-reset]')).toHaveLength(5)
  })

  it('R5 实例名与额度类型：名字是字段行取值；空名不伪造展示名，额度类型按 kind 取词', () => {
    mountState([
      makeInstance({ id: 'inst-a', label: '' }),
      makeInstance({ id: 'inst-b', label: '个人订阅', sourceProviderId: 'opencode-go', kind: 'opencode-go' }),
    ])
    renderCard(makeScope())

    // 未命名 = 字段值空串（空名回落通道名由说明位说明，不再伪造一个展示名）。
    expect(instanceNameInputOf('inst-a').value).toBe('')
    expect(instanceNameInputOf('inst-b').value).toBe('个人订阅')
    expect(cardOf('inst-a').querySelector('[data-instance-provider]')?.textContent).toBe('deepseek')
    expect(cardOf('inst-b').querySelector('[data-instance-provider]')?.textContent).toBe('OpenCode Go')

    expect(cardOf('inst-a').querySelector('[data-instance-kind="deepseek"]')?.textContent).toBe(
      zh[KEY.instanceKindBalance],
    )
    expect(cardOf('inst-b').querySelector('[data-instance-kind="opencode-go"]')?.textContent).toBe(
      zh[KEY.instanceKindSubscription],
    )
  })
})

describe('需求 1.9 / 2.2 / 2.3 — 写面分流与实例级写入', () => {
  it('W1 改 refreshMs：先进宿主草稿，点保存才写一次 set（数字形态）+ updateInstance 不增', () => {
    mountState([makeInstance()])
    const fake = makeScope()
    const api = makeApi()
    renderCard(fake, api)

    chooseRefresh(String(900_000))
    expect(fake.mutateCalls).toHaveLength(0)
    expect(fake.setCalls).toHaveLength(0)
    expect(api.updateInstance).not.toHaveBeenCalled()
    const refreshRow = screen
      .getByLabelText(zh[KEY.settingsRefreshMs])
      .closest('[data-settings-field-row]') as HTMLElement
    expect((screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement).value).toBe(String(900_000))
    expect((refreshRow.querySelector('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)
    const save = saveButton()
    expect(save.disabled).toBe(false)

    fireEvent.click(save)
    return waitFor(() => {
      expect(fake.mutateCalls).toHaveLength(1)
    }).then(() => {
      expect(fake.mutateCalls[0]?.ops).toEqual([{ op: 'set', path: ['refreshMs'], value: 900_000 }])
      expect(fake.resolved().refreshMs).toBe(900_000)
      expect(fake.setCalls).toHaveLength(0)
      expect(api.updateInstance).not.toHaveBeenCalled()
    })
  })

  it('W1b 复位只改草稿：控件回默认档、复位转禁用、保存转禁用，全程零写入', () => {
    mountState([makeInstance()])
    const fake = makeScope()
    const api = makeApi()
    renderCard(fake, api)

    chooseRefresh(String(900_000))
    const refresh = (): HTMLSelectElement => screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
    const reset = refresh()
      .closest('[data-settings-field-row]')
      ?.querySelector('[data-settings-reset]') as HTMLButtonElement
    expect(reset.disabled).toBe(false)

    fireEvent.click(reset)

    expect(refresh().value).toBe(String(CONFIG_DEFAULTS.refreshMs))
    expect(reset.disabled).toBe(true)
    expect(saveButton().disabled).toBe(true)
    expect(fake.mutateCalls).toHaveLength(0)
    expect(fake.setCalls).toHaveLength(0)
    expect(api.updateInstance).not.toHaveBeenCalled()
  })

  it('W2 同值不发写：阈值填回当前值 → updateInstance 一次都不调用（需求 5.5 口径）', () => {
    mountState([makeInstance({ ...PERCENT })])
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }))

    typeAndBlur(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), '20')
    expect(records).toHaveLength(0)
  })

  it('W3 改阈值只进草稿，点保存 → api.updateInstance(id, { thresholds }) 一次；绝不写 providers.* 深路径', async () => {
    mountState([makeInstance({ ...PERCENT })])
    const records: UpdateRecord[] = []
    const fake = makeScope()
    renderCard(fake, makeApi({ records }))

    fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
    expect(records).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.id).toBe('inst-a')
    expect(records[0]?.payload).toEqual({
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 9 },
    })
    expect(Object.keys(records[0]?.payload ?? {})).toEqual(['thresholds'])
    expect(Object.keys(records[0]?.payload.thresholds ?? {})).toEqual([...QUOTA_FIELDS])
    expect(fake.setCalls).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)
    expect(JSON.stringify(records[0]?.payload)).not.toContain('providers')
  })

  it('W4 清空阈值拒交并保留已保存值；点恢复默认再保存才写默认值', async () => {
    mountState([makeInstance({ ...PERCENT, thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 12 } })])
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }))
    const input = (): HTMLInputElement => instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling])
    expect(input().value).toBe('12')

    fireEvent.change(input(), { target: { value: '' } })
    expect(within(cardOf('inst-a')).getByText(zh[KEY.settingsInvalidValue])).toBeTruthy()
    expect(saveButton().disabled).toBe(true)
    fireEvent.click(saveButton())
    expect(records).toHaveLength(0)

    const reset = input()
      .closest('[data-settings-field-row]')
      ?.querySelector('[data-settings-reset]') as HTMLButtonElement
    expect(reset.disabled).toBe(false)
    fireEvent.click(reset)
    expect(input().value).toBe(String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent))
    expect(records).toHaveLength(0)
    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    const thresholds = records[0]?.payload.thresholds as ProviderQuotaConfig
    expect(thresholds.rollingMinAvailablePercent).toBe(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent)
  })

  it('W5 只作用于目标实例：改 inst-a 并保存后 inst-b 的输入值不变，载荷 id 只有 inst-a', async () => {
    mountState([
      makeInstance({
        id: 'inst-a',
        ...PERCENT,
        thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 20 },
      }),
      makeInstance({
        id: 'inst-b',
        label: '备用',
        sourceProviderId: 'opencode-go',
        kind: 'opencode-go',
        thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 33 },
      }),
    ])
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }))

    fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
    expect(records).toHaveLength(0)
    fireEvent.click(saveButton())

    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records.map((record) => record.id)).toEqual(['inst-a'])
    expect(instanceInputOf('inst-b', zh[KEY.settingsQuotaRolling]).value).toBe('33')
  })

  it('W6 保存后行内两态：成功 role=status「已更新」；失败 role=alert 含原因码且不冒泡成异常', async () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope(), makeApi({ instances: [makeInstance({ ...PERCENT })] }))
    fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
    fireEvent.click(saveButton())
    const saved = await screen.findByText(UPDATED_LABEL)
    expect(saved.getAttribute('role')).toBe('status')
    cleanup()

    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope(), makeApi({ fail: true }))
    fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
    fireEvent.click(saveButton())
    const failed = await screen.findByText('保存失败：write-failed')
    expect(failed.getAttribute('role')).toBe('alert')
    expect(screen.queryByText(UPDATED_LABEL)).toBeNull()
  })

  it('W8 保存成功「已更新」驻留 2 秒后自动回 idle（共享卡壳 SAVED_HOLD_MS 同款纪律）', async () => {
    vi.useFakeTimers()
    try {
      mountState([makeInstance({ ...PERCENT })])
      renderCard(makeScope(), makeApi({ instances: [makeInstance({ ...PERCENT })] }))

      fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
      fireEvent.click(saveButton())

      // 假定时器回调里的状态更新须在 `act` 内 flush，否则 React 19 下断言读到的仍是旧快照。
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(screen.getByText(UPDATED_LABEL)).toBeTruthy()

      // 2 秒内仍在（1960ms 不能提前清）。
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1960)
      })
      expect(screen.getByText(UPDATED_LABEL)).toBeTruthy()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60)
      })
      expect(screen.queryByText(UPDATED_LABEL)).toBeNull()
      expect(screen.queryByRole('alert')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('W9 失败态 `error` 不设驻留：不随定时器回 idle（留到下次改动）', async () => {
    vi.useFakeTimers()
    try {
      mountState([makeInstance({ ...PERCENT })])
      renderCard(makeScope(), makeApi({ fail: true }))

      fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
      fireEvent.click(saveButton())

      await vi.advanceTimersByTimeAsync(0)
      expect(screen.getByText('保存失败：write-failed')).toBeTruthy()
      await vi.advanceTimersByTimeAsync(5000)
      expect(screen.getByText('保存失败：write-failed')).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('W10 改第二个实例的阈值并保存 → 载荷 id 与值都指向它；首个实例的投影与卡面逐字节不变', async () => {
    const records: UpdateRecord[] = []
    const first = makeInstance({ id: 'inst-a', ...PERCENT })
    mountState([first, makeInstance({ id: 'inst-b', label: '团队', ...PERCENT })])
    const firstBefore = JSON.stringify(first)
    renderCard(makeScope(), makeApi({ records }))

    fireEvent.change(instanceInputOf('inst-b', zh[KEY.settingsQuotaRolling]), { target: { value: '7' } })
    expect(records).toHaveLength(0)
    fireEvent.click(saveButton())

    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    // 变异「写面恒定落到列表首位」在此转红：id 必须是 inst-b、值必须是它自己的阈值组。
    expect(records[0]?.id).toBe('inst-b')
    expect(records[0]?.payload).toEqual({
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 7 },
    })
    expect(JSON.stringify(first)).toBe(firstBefore)
    expect(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]).value).toBe(
      String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent),
    )
  })

  it('W11 改 inst-a 阈值并保存：inst-b 的卡面 DOM 与投影逐字节不变（同屏两实例）', async () => {
    const records: UpdateRecord[] = []
    const a = makeInstance({ id: 'inst-a', ...PERCENT })
    const b = makeInstance({ id: 'inst-b', label: '团队', ...PERCENT })
    mountState([a, b])
    const bBefore = JSON.stringify(b)
    renderCard(makeScope(), makeApi({ records }))
    const bDomBefore = cardOf('inst-b').outerHTML

    fireEvent.change(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]), { target: { value: '9' } })
    expect(records).toHaveLength(0)
    fireEvent.click(saveButton())

    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records.map((record) => record.id)).toEqual(['inst-a'])
    // ② inst-b 的卡面 DOM 逐字节不变（多一个「已更新」提示、多一格乐观值都会红）。
    expect(cardOf('inst-b').outerHTML).toBe(bDomBefore)
    expect(JSON.stringify(b)).toBe(bBefore)
    // ④ 反向自证：inst-a 的卡面确实变了 —— 否则「整体不重渲染」的实现也满足上面两条。
    expect(instanceInputOf('inst-a', zh[KEY.settingsQuotaRolling]).value).toBe('9')
  })

  it('W7 卡内没有第二枚保存 / 放弃键（唯一保存行由宿主表单渲染）', () => {
    mountState([makeInstance()])
    renderCard(makeScope())

    const card = document.querySelector('[data-cost-panel-card]') as HTMLElement
    for (const label of ['保存', '放弃', '确认', '取消']) {
      expect(within(card).queryByRole('button', { name: label })).toBeNull()
    }
    // 反向自证：宿主表单那一枚保存键确实在页面上（否则上一条恒真）。
    expect(saveButton()).toBeTruthy()
  })
})

describe('需求 1.6 / 1.7 — 实例改名（字段行，只写 label）', () => {
  it('S1 改名只进草稿；点保存 → updateInstance(id, { label })；载荷键集恰好只有 label，另一实例原值逐字节不变', async () => {
    const records: UpdateRecord[] = []
    const other = makeInstance({ id: 'inst-b', label: '团队' })
    mountState([makeInstance({ id: 'inst-a', label: '个人' }), other])
    const otherBefore = JSON.stringify(other)
    renderCard(makeScope(), makeApi({ records }))

    const input = instanceNameInputOf('inst-a')
    fireEvent.change(input, { target: { value: '工作账号' } })
    fireEvent.focusOut(input)
    expect(records).toHaveLength(0)
    expect(input.value).toBe('工作账号')
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.id).toBe('inst-a')
    expect(Object.keys(records[0]?.payload ?? {})).toEqual(['label'])
    expect(records[0]?.payload.label).toBe('工作账号')
    expect(JSON.stringify(other)).toBe(otherBefore)
    expect(cardOf('inst-a').querySelector('[data-instance-provider]')?.textContent).toBe('deepseek')
    expect(instanceNameInputOf('inst-a').value).toBe('工作账号')
    expect(instanceNameInputOf('inst-b').value).toBe('团队')
  })

  it('S1b 改名第二个实例并保存 → 载荷 id 是第二个实例（不是列表首位）；首个实例逐字节不变', async () => {
    const records: UpdateRecord[] = []
    const first = makeInstance({ id: 'inst-a', label: '个人' })
    mountState([first, makeInstance({ id: 'inst-b', label: '团队', ...PERCENT })])
    const firstBefore = JSON.stringify(first)
    renderCard(makeScope(), makeApi({ records }))

    const input = instanceNameInputOf('inst-b')
    fireEvent.change(input, { target: { value: '工作' } })
    fireEvent.focusOut(input)
    expect(records).toHaveLength(0)
    fireEvent.click(saveButton())

    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.id).toBe('inst-b')
    expect(records[0]?.payload).toEqual({ label: '工作' })
    expect(JSON.stringify(first)).toBe(firstBefore)
    expect(instanceNameInputOf('inst-a').value).toBe('个人')
  })

  it('S2 改名同值不发写：原样失焦 → updateInstance 一次都不调用', async () => {
    const records: UpdateRecord[] = []
    mountState([makeInstance({ id: 'inst-a', label: '个人' })])
    renderCard(makeScope(), makeApi({ records }))

    fireEvent.focusOut(instanceNameInputOf('inst-a'))

    await Promise.resolve()
    expect(records).toHaveLength(0)
  })

  it('S3 改名保存失败 → 保留草稿，行内 `alert` 显示失败原因码', async () => {
    mountState([makeInstance({ id: 'inst-a', label: '个人' })])
    renderCard(makeScope(), makeApi({ fail: true }))

    const input = instanceNameInputOf('inst-a')
    fireEvent.change(input, { target: { value: '改坏了' } })
    fireEvent.focusOut(input)
    expect(input.value).toBe('改坏了')
    fireEvent.click(saveButton())

    const failed = await screen.findByText('保存失败：write-failed')
    expect(failed.getAttribute('role')).toBe('alert')
    expect(input.value).toBe('改坏了')
  })
})

describe('需求 3.1（接线部分）— 删除按钮 → api.removeInstance', () => {
  it('S4 点删除 → 只对目标实例 id 调一次 removeInstance，其他实例不参与', async () => {
    const removed: string[] = []
    mountState([makeInstance({ id: 'inst-a' }), makeInstance({ id: 'inst-b', label: '团队' })])
    renderCard(makeScope(), makeApi({ removed }))

    const target = cardOf('inst-b').querySelector('[data-head-part="delete"]') as HTMLButtonElement
    fireEvent.click(target)

    await waitFor(() => {
      expect(removed).toEqual(['inst-b'])
    })
    expect(removed).toHaveLength(1)
  })
})

describe('09 SettingsCard — 刷新（非写通道，不受实时写入影响）', () => {
  it('F1 成功：进行中 disable，完成后轻提示（role=status）', async () => {
    let resolveRefresh: ((value: { ok: true; balances: [] }) => void) | undefined
    const postRefresh = vi.fn(
      () =>
        new Promise<{ ok: true; balances: [] }>((resolve) => {
          resolveRefresh = resolve
        }),
    )
    mountState([makeInstance()])
    renderCard(makeScope(), makeApi({ postRefresh }))

    const button = screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] })
    fireEvent.click(button)

    expect(postRefresh).toHaveBeenCalledTimes(1)
    expect((button as HTMLButtonElement).disabled).toBe(true)
    resolveRefresh?.({ ok: true, balances: [] })
    const note = await screen.findByText(zh[KEY.settingsRefreshDone])
    expect(note.closest('[data-action-row-result]')?.getAttribute('role')).toBe('status')
    expect((button as HTMLButtonElement).disabled).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('F2 失败：提示含错误码（非 alert）', async () => {
    const postRefresh = vi.fn(async () => {
      throw Object.assign(new Error('nope'), { code: 'timeout' })
    })
    mountState([makeInstance()])
    renderCard(makeScope(), makeApi({ postRefresh }))

    fireEvent.click(screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] }))

    const note = await screen.findByText('刷新失败：timeout')
    expect(note.closest('[data-action-row-result]')?.getAttribute('role')).toBe('status')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('F3 刷新成功后路由列表重读一次：新结论随刷新落到行（需求 5.3）', async () => {
    mountState([makeInstance({ id: 'inst-a' })])
    const routeEntry: RouteEntry = { id: 'e1', instanceId: 'inst-a', model: 'model-a', window: 'both' }
    const read1: RouteReadResponse = {
      config: { entries: [routeEntry], limitModeByInstance: {} },
      verdict: {
        tier: 'peak',
        entriesEmpty: false,
        recommended: { entryId: 'e1', instanceLabel: '个人', model: 'model-a' },
        skipped: [],
      },
      tier: 'peak',
      models: [],
      instances: [{ id: 'inst-a', label: '个人', sourceProviderId: 'deepseek', kind: 'deepseek', broken: false }],
    }
    const read2: RouteReadResponse = {
      ...read1,
      verdict: { tier: 'peak', entriesEmpty: false, skipped: [{ entryId: 'e1', skipReason: 'unavailable' }] },
    }
    let calls = 0
    const route: RouteApiClient = {
      getRoute: vi.fn(async () => (calls++ === 0 ? read1 : read2)),
      postEntry: vi.fn(),
      postLimitMode: vi.fn(async () => ({ config: read2.config, verdict: read2.verdict })),
    }
    renderDirectCard({ route })

    await waitFor(() => {
      expect(document.querySelector('[data-route-recommended]')).not.toBeNull()
    })
    expect(route.getRoute).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] }))
    await screen.findByText(zh[KEY.settingsRefreshDone])
    await waitFor(() => {
      expect(document.querySelector('[data-route-recommended]')).toBeNull()
    })
    expect(route.getRoute).toHaveBeenCalledTimes(3)
    const row = document.querySelector('[data-route-row]') as HTMLElement
    expect(row.textContent).toContain(zh[KEY.routeSkipUnavailable])
  })
})

/** 取一份 CSS 源里某条类规则的大括号内容：jsdom 不载 CSS module 规则，声明层只能读源判。 */
function cssBlockOf(source: string, className: string): string {
  const match = new RegExp('(^|\\n)\\s*\\.' + className + '\\s*\\{([\\s\\S]*?)\\n\\}').exec(source)
  expect(match, `样式源里找不到 .${className} 规则`).not.toBeNull()
  return match?.[2] ?? ''
}

describe('任务 7 — 运行期动作行复用共享 ActionRow', () => {
  it('W1 卡内恰一个 [data-action-row]：无标题节点 + 行首唯一按钮「刷新」，卡内不再自建行', () => {
    mountState([makeInstance()])
    renderCard(makeScope())
    const card = document.querySelector('[data-cost-panel-card]') as HTMLElement
    // 形态由共享 `ActionRow` 唯一产出——DOM 锚点恰一处，旧自建行已撤。
    expect(document.querySelectorAll('[data-action-row]')).toHaveLength(1)
    expect(card.querySelectorAll('[data-action-row]')).toHaveLength(1)
    expect(card.querySelector('[data-refresh-action]')).toBeNull()

    const row = card.querySelector('[data-action-row]') as HTMLElement
    expect(row.querySelector('[data-action-row-title]')).toBeNull()
    expect(row.textContent).not.toContain(zh[KEY.settingsRefreshTitle])
    expect(zh[KEY.settingsRefreshTitle]).toBe('额度刷新')
    expect(zh[KEY.settingsRefreshNow]).toBe('刷新')
    expect(row.querySelector('[data-action-row-description]')).toBeNull()
    expect(row.querySelector('[data-action-row-result]')).toBeNull()
    expect(row.firstElementChild?.tagName).toBe('BUTTON')
    const buttons = [...row.querySelectorAll('button')]
    expect(buttons).toHaveLength(1)
    expect(buttons[0]?.textContent).toBe(zh[KEY.settingsRefreshNow])
    expect(buttons[0]?.getAttribute('type')).toBe('button')
    expect(screen.queryByRole('button', { name: zh[KEY.settingsRefreshTitle] })).toBeNull()
  })

  it('W2 刷新状态落结果行：状态点 + 结果句带 role=status，按钮文案不随状态变', async () => {
    let resolveRefresh: ((value: { ok: true; balances: [] }) => void) | undefined
    const postRefresh = vi.fn(
      () =>
        new Promise<{ ok: true; balances: [] }>((resolve) => {
          resolveRefresh = resolve
        }),
    )
    mountState([makeInstance()])
    renderCard(makeScope(), makeApi({ postRefresh }))
    const button = screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] })
    fireEvent.click(button)

    expect((button as HTMLButtonElement).disabled).toBe(true)
    expect(button.textContent).toBe(zh[KEY.settingsRefreshNow])
    expect(document.querySelector('[data-action-row-description]')).toBeNull()
    expect(document.querySelector('[data-action-row-result]')).toBeNull()

    resolveRefresh?.({ ok: true, balances: [] })
    const result = await waitFor(() => {
      const node = document.querySelector<HTMLElement>('[data-action-row-result]')
      expect(node, '刷新成功后结果行未出现').not.toBeNull()
      return node as HTMLElement
    })
    // 状态点与结果句都在结果行内（成功落绿档 → 宿主 `done`）。
    expect(result.getAttribute('role')).toBe('status')
    expect(result.closest('[data-action-row-description]')).toBeNull()
    expect(result.textContent).toBe(zh[KEY.settingsRefreshDone])
    expect(result.querySelector('[data-state]')?.getAttribute('data-state')).toBe('done')
    expect(button.textContent).toBe(zh[KEY.settingsRefreshNow])
    expect((button as HTMLButtonElement).disabled).toBe(false)
  })

  it('W3 刷新失败：结果行状态点落红档（error）且带 role=status，按钮仍只写动作词', async () => {
    const postRefresh = vi.fn(async () => {
      throw Object.assign(new Error('nope'), { code: 'timeout' })
    })
    mountState([makeInstance()])
    renderCard(makeScope(), makeApi({ postRefresh }))
    const button = screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] })
    fireEvent.click(button)

    const result = await waitFor(() => {
      const node = document.querySelector<HTMLElement>('[data-action-row-result]')
      expect(node, '刷新失败后结果行未出现').not.toBeNull()
      return node as HTMLElement
    })
    expect(result.getAttribute('role')).toBe('status')
    expect(result.textContent).toBe(zh[KEY.settingsRefreshFailed].replace('{code}', 'timeout'))
    expect(result.querySelector('[data-state]')?.getAttribute('data-state')).toBe('error')
    expect(button.textContent).toBe(zh[KEY.settingsRefreshNow])
  })

  it('W4 字典：新词两侧齐备、旧词在 src/client 与本用例文件零命中', () => {
    expect(zh[KEY.settingsRefreshTitle]).toBe('额度刷新')
    expect(en[KEY.settingsRefreshTitle].trim()).not.toBe('')
    expect(en[KEY.settingsRefreshNow]).toBe('Refresh')
    const LEGACY = ['立', '即', '刷', '新'].join('')
    const roots = [
      resolve(process.cwd(), 'src/client'),
      resolve(process.cwd(), 'tests/client/components/settings/settings.spec.tsx'),
    ]
    const offenders: string[] = []
    const scan = (path: string): void => {
      if (statSync(path).isDirectory()) {
        for (const entry of readdirSync(path)) scan(resolve(path, entry))
        return
      }
      if (readFileSync(path, 'utf8').includes(LEGACY)) offenders.push(path)
    }
    for (const root of roots) scan(root)
    expect(offenders).toEqual([])
  })
})

describe('任务 7 — 三类非布尔行回归与区块边界', () => {
  it('W5 number / select / text 三类行仍在旧形态：标签与控件在字段壳内、复位键在行根末位', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())
    const controls = new Map<string, HTMLElement>([
      ['number', instanceInputOf('inst-a', zh[QUOTA_KEYS[0]])],
      ['select', within(cardOf('inst-a')).getByLabelText(zh[KEY.limitModeLabel]) as HTMLElement],
      ['text', instanceNameInputOf('inst-a')],
    ])
    for (const [kind, control] of controls) {
      const row = control.closest('[data-settings-field-row]') as HTMLElement
      expect(row, `${kind} 行未落在字段行上`).not.toBeNull()
      const shell = row.firstElementChild as HTMLElement
      expect(shell.contains(control), `${kind} 行控件不在首个字段壳内`).toBe(true)
      expect(shell.querySelector('label[for]'), `${kind} 行标签不在字段壳内`).not.toBeNull()
      const reset = row.querySelector('[data-settings-reset]') as HTMLElement
      expect(reset, `${kind} 行缺复位键`).not.toBeNull()
      expect(shell.contains(reset), `${kind} 行复位键被挪进字段壳`).toBe(false)
      expect(row.lastElementChild?.contains(reset), `${kind} 行复位键不在行根末位`).toBe(true)
      expect(row.lastElementChild, `${kind} 行末位节点就是字段壳（少了复位壳）`).not.toBe(shell)
    }
  })

  it('W6 共享字段行对非布尔行的落点未变：72px 右内衬 + 复位键绝对定位', () => {
    // 只有 `kind === 'boolean'` 加修饰类与自带头行；本包三类非布尔行继续吃 `.row` 的 72px 右内衬与 `.reset` 的绝对定位。声明层读共享源码（jsdom 不载规则）。
    const sharedCss = readFileSync(
      resolve(process.cwd(), '../dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css'),
      'utf8',
    )
    expect(cssBlockOf(sharedCss, 'row')).toMatch(/padding-right:\s*72px/)
    expect(cssBlockOf(sharedCss, 'reset')).toMatch(/position:\s*absolute/)
    expect(cssBlockOf(sharedCss, 'rowIsBoolean')).toMatch(/padding-right:\s*0/)
  })

  it('W7 分组边界靠标题承载：字段区与路由区的横线撤除，列表分隔线与弹层头脚线保留', () => {
    const cardCss = readFileSync(
      resolve(process.cwd(), 'src/client/components/settings/settings-card.module.css'),
      'utf8',
    )
    // `.instanceFields` 的字段区横线是区块边界 → 撤；间距保留。
    expect(cssBlockOf(cardCss, 'instanceFields')).not.toMatch(/border-top/)
    expect(cssBlockOf(cardCss, 'instanceFields')).toMatch(/padding-top/)

    const routeCss = readFileSync(
      resolve(process.cwd(), 'src/client/components/settings/route-panel.module.css'),
      'utf8',
    )
    // `.panel` 是带标题的区块（`.head` + `.title`）→ 分组边界撤除，间距保留。
    expect(cssBlockOf(routeCss, 'panel')).not.toMatch(/border-top/)
    expect(cssBlockOf(routeCss, 'panel')).toMatch(/padding-top/)
    // 以下三处不是分组边界：列表行分隔线、弹层头分隔线、弹层脚分隔线，逐处保留。
    expect(cssBlockOf(routeCss, 'row')).toMatch(/border-top:\s*1px solid var\(--dcp-line-soft\)/)
    expect(cssBlockOf(routeCss, 'sheetHead')).toMatch(/border-bottom:\s*1px solid var\(--dcp-line\)/)
    expect(cssBlockOf(routeCss, 'foot')).toMatch(/border-top:\s*1px solid var\(--dcp-line\)/)
  })

  it('W8 顶层刷新区分隔线只落一处：刷新频率字段与动作行之间一条，复合块内外不叠新线', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())

    const card = document.querySelector('[data-cost-panel-card]') as HTMLElement
    // ① DOM：动作行仍是卡顶层子节点（字段行之后），卡内恰一个，无新壳层。
    const fieldRow = card.children[0] as HTMLElement
    const actionRow = card.children[1] as HTMLElement
    expect(fieldRow.hasAttribute('data-settings-field-row')).toBe(true)
    expect(actionRow.hasAttribute('data-action-row')).toBe(true)
    expect(card.querySelectorAll('[data-action-row]')).toHaveLength(1)
    // ② 复合块是卡顶层兄弟：实例列表与额度路由不在动作行内，也不被额外壳层包住。
    expect(actionRow.querySelector('[data-instance-list]')).toBeNull()
    expect(actionRow.querySelector('[data-route-panel]')).toBeNull()
    expect([...card.children].some((child) => child.hasAttribute('data-instance-list'))).toBe(true)
    expect([...card.children].some((child) => child.hasAttribute('data-route-panel'))).toBe(true)

    const cardCss = readFileSync(
      resolve(process.cwd(), 'src/client/components/settings/settings-card.module.css'),
      'utf8',
    )
    const stripped = cardCss.replace(/\/\*[\s\S]*?\*\//g, '')
    // ③ 线只此一条：本模块唯一的 border-top 就挂在顶层动作行上（实例卡 / 字段区 / 空态等复合块不叠线）。
    expect(stripped.match(/border-top/g) ?? []).toHaveLength(1)
    const dividerRule = /\.card > \[data-action-row\]\s*\{([^}]*)\}/.exec(stripped)?.[1] ?? ''
    expect(dividerRule).toMatch(/border-top:\s*0\.5px solid var\(--dsw-alias-border-l2\)/)
    expect(dividerRule).toMatch(/margin-top:\s*calc\(-1 \* var\(--dcp-sp-4\)\)/)
    // ④ 属性选择器必须由本模块哈希类限定（裸属性选择器在 CSS Modules 下原样输出会全局外溢；深色主题选择器为既有例外）。
    const selectors = [...stripped.matchAll(/(^|\})\s*([^{}]+)\{/g)].map((match) => (match[2] ?? '').trim())
    expect(selectors).toContain('.card > [data-action-row]')
    const unqualified = selectors.filter(
      (selector) => selector.includes('[') && selector !== 'body[data-ds-dark-theme]' && !selector.includes('.'),
    )
    expect(unqualified, '属性选择器必须由模块哈希类限定').toEqual([])
    // ⑤ 真实量纲（内容到线）：字段壳下内衬 + 卡级间距 − 负外边距 = 动作行上内衬 = 稿面 12 / 12；
    //    24 / 12（多加一份字段壳）或 16 / 12（不抵消卡级间距）都会转红。
    const cardGap = Number(/gap:\s*(\d+)px/.exec(cssBlockOf(cardCss, 'card'))?.[1])
    const cancel = Number(/calc\(-1 \* var\(--dcp-sp-(\d+)\)\)/.exec(dividerRule)?.[1])
    const sharedDir = resolve(process.cwd(), '../dsh-plugin-shared/src/client/components/settings')
    const fieldCss = readFileSync(resolve(sharedDir, 'settings-field-row.module.css'), 'utf8')
    const actionCss = readFileSync(resolve(sharedDir, 'action-row.module.css'), 'utf8')
    const fieldInset = Number(/padding:\s*(\d+)px 0/.exec(cssBlockOf(fieldCss, 'fieldFallback'))?.[1])
    const actionInset = Number(/padding:\s*(\d+)px 0/.exec(cssBlockOf(actionCss, 'row'))?.[1])
    expect(fieldInset).toBe(12)
    expect(actionInset).toBe(12)
    expect(fieldInset + cardGap - cancel, '线上留白应等于线下留白').toBe(actionInset)
    // ⑥ 额度路由（复合块）不引共享层边界色：分隔线只在本卡刷新动作行上出现一次。
    const routeCss = readFileSync(
      resolve(process.cwd(), 'src/client/components/settings/route-panel.module.css'),
      'utf8',
    )
    expect(routeCss).not.toMatch(/--dsw-alias-border-l2/)
  })
})

describe('09 registerSettingsCard — 宿主按包配置槽注册（切槽）', () => {
  const PACKAGE_NAME = '@heavenzhen999/dsh-cost-panel'

  /** 最小 slots / configForms 替身：`withConfigForms: false` 模拟宿主不提供该命名空间（新注册面在这种情形下仍要注册，页面按不可用回退）。 */
  function makeCtx(options: { withConfigForms?: boolean; scope?: FakeScope } = {}): {
    ctx: Context
    injectCalls: string[]
    registered: Array<Record<string, unknown>>
    components: unknown[]
    slotDispose: ReturnType<typeof vi.fn>
    get: ReturnType<typeof vi.fn>
  } {
    const fake = options.scope ?? makeScope()
    const injectCalls: string[] = []
    const registered: Array<Record<string, unknown>> = []
    const components: unknown[] = []
    const slotDispose = vi.fn()
    const get = vi.fn(() => fake.scope)
    const ctx = {
      slots: {
        inject: vi.fn((slot: string, callback: () => void) => {
          injectCalls.push(slot)
          callback()
          return slotDispose
        }),
        register: vi.fn((meta: Record<string, unknown>, component: unknown) => {
          registered.push(meta)
          components.push(component)
          return (): void => {}
        }),
      },
      ...(options.withConfigForms === false ? {} : { configForms: { get } }),
    } as unknown as Context
    return { ctx, injectCalls, registered, components, slotDispose, get }
  }

  it('G1 落宿主按包槽：槽 key = 包名、取数用 NS、注册项无 order，且只落一条', () => {
    const harness = makeCtx()
    const dispose = registerSettingsCard(harness.ctx, { getApi: () => makeApi() })

    expect(typeof dispose).toBe('function')
    expect(harness.injectCalls).toEqual(['plugins.bundle.config'])
    expect(harness.get).toHaveBeenCalledTimes(1)
    expect(harness.get).toHaveBeenCalledWith(NS)
    expect(harness.registered).toHaveLength(1)
    const meta = harness.registered[0] as Record<string, unknown>
    expect(meta['name']).toBe('plugins.bundle.config')
    expect(meta['key']).toBe(PACKAGE_NAME)
    expect(meta['locale']).toBe(NS)
    // 卡序由宿主决定：注册项不带 order / priority，也不再有聚合条目的 id。
    expect(meta).not.toHaveProperty('order')
    expect(meta).not.toHaveProperty('priority')
    expect(meta).not.toHaveProperty('id')
    expect(harness.components).toHaveLength(1)

    dispose()
    expect(harness.slotDispose).toHaveBeenCalledTimes(1)
  })

  it('G2 页面组件：缺命名空间时仍成页（不可用回退），卡按字段默认值渲染', () => {
    const harness = makeCtx({ withConfigForms: false })
    registerSettingsCard(harness.ctx, { getApi: () => makeApi() })
    expect(harness.registered).toHaveLength(1) // 不再是「缺 configForms 就跳过注册」

    const Page = harness.components[0] as ComponentType<Record<string, unknown>>
    render(<Page view="page" t={t} />)

    expect(screen.getByRole('status').textContent).toBe(CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.unavailableScope])
    // 回退分支不挂宿主表单（没有写入通道），但卡**仍要成页**：刷新频率字段行按默认值渲染。
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull()
    expect((screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement).value).toBe(
      String(CONFIG_DEFAULTS.refreshMs),
    )
    expect(screen.getByRole('button', { name: zh[KEY.settingsRefreshNow] })).toBeTruthy()
  })

  it('G2b 就绪 + page：挂上宿主表单，且卡收到 state / actions / t', async () => {
    const harness = makeCtx()
    registerSettingsCard(harness.ctx, { getApi: () => makeApi() })

    const Page = harness.components[0] as ComponentType<Record<string, unknown>>
    render(<Page view="page" t={t} />)

    // 宿主表单挂上了（模型存在 → 就绪分支；抽掉模型会退到回退分支、这里转红）。
    // 真机可观察面是宿主表单页脚那枚保存键（宿主 `SettingsForm` 不挂 `data-*`）。
    expect(saveButton()).toBeTruthy()
    const select = screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
    expect(select.value).toBe(String(CONFIG_DEFAULTS.refreshMs))
    expect(saveButton().disabled).toBe(true)
    fireEvent.change(select, { target: { value: String(900_000) } })
    expect(saveButton().disabled).toBe(false)
  })

  it('G2c 就绪 + page：框架文案按包字典取词，en 下保存键显示 Save（不落共享包的中文兜底）', () => {
    const harness = makeCtx()
    registerSettingsCard(harness.ctx, { getApi: () => makeApi() })
    const dict: Record<string, string> = { ...SHELL_TEXT_EN, ...en }
    const enT = (key: string): string => dict[key] ?? key

    const Page = harness.components[0] as ComponentType<Record<string, unknown>>
    render(<Page view="page" t={enT} />)

    // 期望值写死字面量 `Save`（不从包字典取值，避免输入与期望同源）：若页面仍用共享包的中文默认值，
    // 这里取到的是「保存」；若包字典的 en 被改成中文，这里取到的也是中文——两种写法都会红。
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
  })

  it('G2d 已保存值偏离默认：刷新频率读已保存值（不是默认值）、控件未被禁用', () => {
    // 取证链：宿主模型按已保存值造草稿文本，字段行渲染的就是该文本（`state.value` 只喂凭据已配置位
    // 与只读展示，改它不会让这条红——变异复核实测）；插件行的启用态宿主不下发（见 4.5 第 11 项），
    const harness = makeCtx({ scope: makeScope({ user: { refreshMs: 900_000 } }) })
    registerSettingsCard(harness.ctx, { getApi: () => makeApi() })

    const Page = harness.components[0] as ComponentType<Record<string, unknown>>
    render(<Page view="page" t={t} />)

    expect(saveButton()).toBeTruthy()
    const select = screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
    expect(select.value, '停用态下读取的是默认值而不是已保存值（需求 7.5）').toBe('900000')
    expect(select.disabled, '停用态下刷新频率被锁成只读（需求 7.5：非启用字段仍须可编辑）').toBe(false)
  })

  it('G3 摘要视图只渲染一行摘要', () => {
    const harness = makeCtx()
    registerSettingsCard(harness.ctx, { getApi: () => makeApi() })

    const Page = harness.components[0] as ComponentType<Record<string, unknown>>
    render(<Page view="summary" t={t} />)

    // 摘要视图的文案走宿主合成的 `t`：本包字典命中 `settings.description` 时以它为整句。
    expect(screen.getByText(t(CONFIG_PAGE_KEY.summary))).toBeTruthy()
  })

  it('G4 并存校验：按包配置槽一条、聚合子槽零注册且零读声明（同一配置项只渲染一处）', () => {
    const injectCalls: string[] = []
    const specCalls: string[] = []
    const registered: Array<Record<string, unknown>> = []
    const { scope } = makeScope()
    const ctx = {
      slots: {
        spec: (slot: string) => {
          specCalls.push(slot)
          return undefined
        },
        inject: (slot: string, callback: () => void) => {
          injectCalls.push(slot)
          callback()
          return () => {}
        },
        register: (meta: Record<string, unknown>) => {
          registered.push(meta)
          return () => {}
        },
      },
      configForms: { get: () => scope },
    } as unknown as Context

    registerSettingsCard(ctx, { getApi: () => makeApi() })

    expect(injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(registered.map((meta) => meta['name'])).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(registered[0]).toMatchObject({ key: PACKAGE_NAME, locale: 'heavenzhen999-dsh-cost-panel' })
    expect(specCalls).toEqual([])
  })
})

describe('需求 3 — 文案两层化（本包只持自定义层）', () => {
  it('L1 KEY 的每个取值都在 zh / en 里，且两段键集相等', () => {
    const values = Object.values(KEY)
    expect(values.length).toBeGreaterThan(20)
    expect(new Set(values).size).toBe(values.length)
    expect(new Set(Object.keys(zh))).toEqual(new Set(values))
    expect(new Set(Object.keys(en))).toEqual(new Set(values))
    for (const key of values) {
      expect(zh[key as keyof typeof zh]).toBeTruthy()
      expect(en[key as keyof typeof en]).toBeTruthy()
    }
  })

  it('L2 不含壳 chrome 键（通用层自持），且标题/描述覆盖通用层占位', () => {
    // chrome 三键由 shared 通用层提供，本包不得再抄一份。
    for (const key of [SHELL_KEY.updated, SHELL_KEY.updateFailed, SHELL_KEY.loading]) {
      expect(Object.keys(zh)).not.toContain(key)
      expect(Object.keys(en)).not.toContain(key)
    }
    // 按包配置页的五个框架键属当前形态（底部保存行由宿主 `SettingsForm` 渲染）：它们必须在包字典里，取词才不会落到共享包的中文兜底。
    for (const key of [
      'settings.namespaceUnavailable',
      'settings.readOnly',
      'settings.saveFailed',
      'settings.save',
      'settings.saving',
    ]) {
      expect(Object.keys(zh)).toContain(key)
      expect(Object.keys(en)).toContain(key)
    }
    // 其余保存/放弃类历史键（实时写入形态已无 Save / Discard）仍不得出现。
    for (const key of [
      'settings.discard',
      'settings.unsaved',
      'settings.saveSucceeded',
      'settings.saveRejected',
      'settings.saveFailedMark',
    ]) {
      expect(Object.keys(zh)).not.toContain(key)
    }
    // `settings.title` / `settings.description` 必须写真实文案：否则 9 张卡卡头一模一样。
    expect(zh[KEY.title]).not.toBe(SHELL_TEXT_ZH[SHELL_KEY.title])
    expect(zh[KEY.description]).not.toBe(SHELL_TEXT_ZH[SHELL_KEY.description])
    expect(en[KEY.title]).not.toBe(SHELL_TEXT_ZH[SHELL_KEY.title])
  })
})

const zhText = (key: string): string | undefined => (zh as Record<string, string>)[key]
const enText = (key: string): string | undefined => (en as Record<string, string>)[key]

/** 样式表允许的类名全集：只有块级布局、网格、间距与文本节点的字色字号；白名单而非黑名单，新增布局类要在这里补一行——这是有意的摩擦。 */
const LAYOUT_CLASSES = [
  'addSlot',
  'brokenNote',
  'card',
  'empty',
  'groupTitle',
  'instanceBroken',
  'instanceCard',
  'instanceFields',
  'instanceHead',
  'instanceList',
  'instanceProvider',
  'listNote',
  'readoutCell',
  'readoutGrid',
  'readoutGridSingle',
  'readoutLabel',
  'readoutValue',
  'rowNote',
] as const

describe('任务 2.2 — 四个配置项各成一行且各带「恢复默认」', () => {
  it('P1 刷新频率 / 实例名 / 限制模式 / 三窗口阈值都落在字段行上，复位按钮与字段行同数', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())

    const card = document.querySelector('[data-cost-panel-card]') as HTMLElement
    const refresh = screen.getByLabelText(zh[KEY.settingsRefreshMs]) as HTMLSelectElement
    expect(refresh.tagName).toBe('SELECT')
    expect(refresh.closest('[data-settings-field-row]')).not.toBeNull()
    const instanceRows = [...card.querySelectorAll('[data-instance="inst-a"] [data-settings-field-row]')]
    expect(instanceRows).toHaveLength(5)
    expect(within(cardOf('inst-a')).getByLabelText(zh[KEY.instanceName]).tagName).toBe('INPUT')
    expect(within(cardOf('inst-a')).getByLabelText(zh[KEY.limitModeLabel]).tagName).toBe('SELECT')
    for (const key of QUOTA_KEYS) {
      expect(within(cardOf('inst-a')).getByLabelText(zh[key]).inputMode).toBe('numeric')
    }
    // 标签取真机可观察面：宿主字段的 `label[for]` + 本包自绘段控件 / 下拉的 `data-settings-field-label`。
    const labelNodes = [...card.querySelectorAll('[data-settings-field-row]')].flatMap((row) => [
      ...row.querySelectorAll('label[for], [data-settings-field-label]'),
    ])
    expect(labelNodes).toHaveLength(6)
    expect(card.querySelectorAll('[data-settings-reset]')).toHaveLength(6)
    // 页面无「已覆盖」徽章：真机上该分支渲染宿主 `Tag`（`span[data-tone]`），
    expect(card.querySelectorAll('[data-settings-field-row] [data-tone]')).toHaveLength(0)
  })

  it('P2 分组标题只在所辖字段超过五个时出现（单实例 5 个不出现，多实例合计 7 个出现）', () => {
    mountState([makeInstance({ ...PERCENT })])
    renderCard(makeScope())
    expect(document.querySelector('[data-group-title]')).toBeNull()
    cleanup()

    mountState([
      makeInstance({ id: 'inst-a', ...PERCENT }),
      makeInstance({ id: 'inst-b', sourceProviderId: 'deepseek', kind: 'deepseek' }),
    ])
    renderCard(makeScope())
    const title = document.querySelector('[data-group-title]')
    expect(title?.textContent).toBe(zh[KEY.settingsProvidersTitle])
  })

  it('P3 字段规格里不出现成品文案：标签 / 说明 / 下拉项 / 占位一律是键', () => {
    const specs = [
      REFRESH_SELECT_FIELD,
      INSTANCE_NAME_FIELD,
      LIMIT_MODE_FIELD,
      ...THRESHOLD_FIELDS.map((entry) => thresholdFieldOf(entry, entry.field)),
    ]
    for (const spec of specs) {
      expect(Object.hasOwn(spec, 'label')).toBe(false)
      expect(Object.hasOwn(spec, 'hint')).toBe(false)
      expect(Object.hasOwn(spec, 'placeholder')).toBe(false)
      expect(zhText(spec.labelKey)).toBeTruthy()
      expect(enText(spec.labelKey)).toBeTruthy()
      if (spec.hintKey !== undefined) {
        expect(zhText(spec.hintKey)).toBeTruthy()
        expect(enText(spec.hintKey)).toBeTruthy()
      }
      if (spec.kind === 'select') {
        for (const option of spec.options) {
          expect(Object.hasOwn(option, 'label')).toBe(false)
          expect(zhText(option.labelKey)).toBeTruthy()
          expect(enText(option.labelKey)).toBeTruthy()
        }
      }
    }
    for (const spec of FIELDS) {
      expect(Object.hasOwn(spec, 'label')).toBe(false)
      expect(zhText(spec.labelKey)).toBeTruthy()
    }
  })

  it('P4 样式表与引用面双向一致：CSS 类名集合 ⇄ 共享该 module 的 TSX `css.*` 引用集合', () => {
    // 读**源**而不是编译产物：类名收口是源文件的性状（vitest 的 jsdom 环境给
    const settingsDir = resolve(process.cwd(), 'src/client/components/settings')
    const moduleFile = 'settings-card.module.css'
    const cssText = readFileSync(resolve(settingsDir, moduleFile), 'utf8')
    const declared = new Set<string>()
    for (const match of cssText.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([A-Za-z_][\w-]*)/g)) {
      const name = match[1]
      if (name !== undefined) declared.add(name)
    }
    const consumers = readdirSync(settingsDir).filter(
      (name) => name.endsWith('.tsx') && readFileSync(resolve(settingsDir, name), 'utf8').includes(`./${moduleFile}`),
    )
    expect(consumers.length).toBeGreaterThan(0)
    const referenced = new Set<string>()
    for (const name of consumers) {
      const source = readFileSync(resolve(settingsDir, name), 'utf8')
      for (const match of source.matchAll(/\bcss\.([A-Za-z_][\w]*)/g)) {
        const used = match[1]
        if (used !== undefined) referenced.add(used)
      }
      for (const match of source.matchAll(/\bcss\[\s*['"]([A-Za-z_][\w]*)['"]\s*\]/g)) {
        const used = match[1]
        if (used !== undefined) referenced.add(used)
      }
    }
    // ① JSX 侧的 `css.x` 必须有声明：悬空引用 = 把退场类名写回 JSX（M3 形态）。
    expect([...referenced].filter((name) => !declared.has(name))).toEqual([])
    // ② 声明的类必须被引用：死类 = 把退场类名写回 CSS（M6 形态）。
    expect([...declared].filter((name) => !referenced.has(name))).toEqual([])
    // ③ 白名单：只允许现存的布局 / 文本类；两侧同时回流也拦得住（双向一致 ≠ 允许旧形态）。
    expect([...declared].sort()).toEqual([...LAYOUT_CLASSES].sort())
    // ④ 没有对原生控件元素的选择器（字段几何归宿主字段行）。
    expect(cssText).not.toMatch(/(^|\})\s*(input|select|textarea|button)\b/)
  })
})

function listOf(): HTMLElement {
  const list = document.querySelector('[data-instance-list]')
  if (list === null) throw new Error('实例列表区域未渲染')
  return list as HTMLElement
}

/** 列表里条目节点的**绝对 DOM 顺序**（实例卡 / 空态 / 入口行内的两枚入口）：只收集带标记的节点，区块标题 `h3` 与说明行不参与。 */
function entryOrderOf(list: HTMLElement): string[] {
  const tagOf = (element: Element): string | null => {
    const instance = element.getAttribute('data-instance')
    if (instance !== null) return instance
    if (element.hasAttribute('data-instance-empty')) return '<empty>'
    if (element.hasAttribute('data-instance-add')) return '<add>'
    if (element.hasAttribute('data-instance-quick-add')) return '<quick-add>'
    return null
  }
  return [...list.children].flatMap((element) => {
    // 入口行本身不参与排序：它内部的两枚按钮按行内顺序展开，末位仍是入口行。
    const members = element.hasAttribute('data-instance-actions') ? [...element.children] : [element]
    return members.flatMap((member) => {
      const tag = tagOf(member)
      return tag === null ? [] : [tag]
    })
  })
}

describe('5.5 新增入口与空态（需求 1.1 / 3.2）', () => {
  it('A1 新增行恒在列表末尾：0 / 1 / 3 三档下条目绝对顺序都是「…实例卡、新增行」', () => {
    const tiers: readonly { readonly instances: InstanceStateView[]; readonly order: readonly string[] }[] = [
      { instances: [], order: ['<empty>', '<add>', '<quick-add>'] },
      { instances: [makeInstance({ id: 'inst-a' })], order: ['inst-a', '<add>', '<quick-add>'] },
      {
        instances: [
          makeInstance({ id: 'inst-a' }),
          makeInstance({ id: 'inst-b', label: '备用', ...PERCENT }),
          makeInstance({ id: 'inst-c', sourceProviderId: 'openrouter', kind: 'openrouter' }),
        ],
        order: ['inst-a', 'inst-b', 'inst-c', '<add>', '<quick-add>'],
      },
    ]

    for (const tier of tiers) {
      mountState(tier.instances)
      renderCard(makeScope())
      const list = listOf()

      expect(entryOrderOf(list)).toEqual([...tier.order])
      // 末位子节点就是入口行本身（行内第一枚是手动新增入口）：插到列表首位、或插在标题与列表之间都会在此转红。
      expect(list.lastElementChild?.hasAttribute('data-instance-actions')).toBe(true)
      expect(list.lastElementChild?.firstElementChild?.hasAttribute('data-instance-add')).toBe(true)
      expect(list.lastElementChild?.firstElementChild?.textContent).toBe(zh[KEY.instanceAdd])
      cleanup()
    }
  })

  it('A2 零实例：只出现空态说明与新增行（实例卡 0 张、空态文案逐字等于 instanceEmpty）', () => {
    mountState([])
    renderCard(makeScope())
    const list = listOf()

    // ① 一张实例卡都不渲染（空态不得以占位卡顶替）。
    expect(list.querySelectorAll('[data-instance]')).toHaveLength(0)
    // ② 空态说明逐字等于词典键（不是「包含」，也不得自拼文案）。
    const empty = list.querySelector('[data-instance-empty]')
    expect(empty?.textContent).toBe(zh[KEY.instanceEmpty])
    // ③ 列表里只有空态说明与入口行，且顺序为空态在前。
    expect(entryOrderOf(list)).toEqual(['<empty>', '<add>', '<quick-add>'])
  })

  it('A4 不可编辑态（宿主写面关闭）：新增行禁用且点不开弹窗；可写时同一位置可点', () => {
    mountState([makeInstance()])
    renderCard(makeScope({ writable: false }))
    const locked = document.querySelector('[data-instance-add]') as HTMLButtonElement
    expect(locked.disabled).toBe(true)
    fireEvent.click(locked)
    expect(screen.queryByRole('dialog')).toBeNull()
    cleanup()

    // 反向自证：可写时同一个选择器命中的按钮是可点的，点了就开（不然上面的断言恒真）。
    mountState([makeInstance()])
    renderCard(makeScope())
    const open = document.querySelector('[data-instance-add]') as HTMLButtonElement
    expect(open.disabled).toBe(false)
    fireEvent.click(open)
    expect(screen.queryByRole('dialog')).not.toBeNull()
  })

  it('A5 新增弹窗不落在配置条目子树内：宿主弹窗门户到 frame 根，卡内不再有自绘遮罩层', () => {
    mountState([makeInstance()])
    renderCard(makeScope())
    openAddDialog()

    const dialog = screen.getByRole('dialog')
    // 宿主弹窗的可观察面：aria-modal + 门户到 body 的直接孙节点。
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.parentElement?.parentElement).toBe(document.body)
    const card = document.querySelector('[data-cost-panel-card]')
    expect(card?.contains(dialog)).toBe(false)
    expect(dialog.closest('[data-cost-panel-card]')).toBeNull()
    expect(document.querySelector('[data-add-dialog]')).toBeNull()
  })

  it('A7 侧栏额度条不在配置页 DOM 子树内：两条注册面各挂各的树（按祖先关系判，不按位置猜）', () => {
    mountState([makeInstance()])
    const Page = pageOf(makeScope())
    render(
      <>
        <section data-plugin-config="">
          <Page view="page" t={t} />
        </section>
        <aside data-sidebar-footer-action="">
          <SidebarStripPanel wide t={t} getStore={getCostPanelStore} />
        </aside>
      </>,
    )

    const entry = document.querySelector('[data-plugin-config]')
    const strip = document.querySelector('[data-strip="quota"]')
    expect(entry, '配置页子树没有渲染（下面的零命中会因此恒真）').not.toBeNull()
    expect(strip, '侧栏槽位没有渲染额度条').not.toBeNull()
    expect(entry?.querySelector('[data-cost-panel-card]'), '配置页没有渲染出配置卡').not.toBeNull()
    expect(entry?.contains(strip as Node), '额度条落在配置页子树内').toBe(false)
    expect(strip?.closest('[data-plugin-config]'), '额度条的祖先链上有配置页').toBeNull()
    expect(entry?.querySelector('[data-strip]'), '配置页子树里出现了额度条节点').toBeNull()
    expect(document.querySelector('[data-sidebar-footer-action]')?.contains(strip as Node)).toBe(true)
  })

  it('A6 新增弹窗的两条关闭出口各关一次：Esc 与遮罩点击（改宿主弹窗后不退化）', () => {
    mountState([makeInstance()])
    renderCard(makeScope())
    const add = document.querySelector('[data-instance-add]') as HTMLButtonElement

    fireEvent.click(add)
    expect(screen.queryByRole('dialog')).not.toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog'), 'Esc 没有关掉宿主弹窗').toBeNull()

    fireEvent.click(add)
    const dialog = screen.getByRole('dialog')
    const mask = [...(dialog.parentElement?.children ?? [])].find(
      (node) => node !== dialog && node.getAttribute('aria-hidden') === 'true',
    )
    if (mask === undefined) throw new Error('宿主弹窗缺遮罩层')
    fireEvent.click(mask)
    expect(screen.queryByRole('dialog'), '点遮罩没有关掉宿主弹窗').toBeNull()
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(1)
  })

  it('A3 弹窗开关由设置卡持有：开 → 关 → 再开 → 再关 → 仍能开（受控状态，不是一次性渲染）', () => {
    // 弹窗标题必须取 `instanceAddTitle`，误取 `instanceAdd` 会在此转红。
    const tagged = (key: string): string => (key === KEY.instanceAddTitle ? `${t(key)}:title` : t(key))
    mountState([makeInstance()])
    renderCard(makeScope(), makeApi(), { t: tagged })

    expect(screen.queryByRole('dialog')).toBeNull()
    const label = tagged(KEY.instanceAdd)

    // 三轮「开 → 关」：一次性渲染（只在首次点击时开）的实现会在第二轮转红。
    for (const round of [1, 2, 3]) {
      fireEvent.click(screen.getByRole('button', { name: label }))
      const dialog = screen.getByRole('dialog')
      expect(dialog.getAttribute('aria-label'), `第 ${round} 轮：弹窗标题取 instanceAddTitle`).toBe(
        tagged(KEY.instanceAddTitle),
      )
      expect(dialog.querySelector('h2')?.textContent).toBe(tagged(KEY.instanceAddTitle))

      const close = screen.getByRole('button', { name: tagged(KEY.instanceCancel) })
      expect(dialog.contains(close)).toBe(true)
      fireEvent.click(close)
      expect(screen.queryByRole('dialog'), `第 ${round} 轮：关闭后弹窗消失`).toBeNull()
    }
  })
})

const ADD_PROVIDERS: readonly ProviderCandidate[] = [
  { providerId: 'deepseek', label: PROVIDER_LABELS.deepseek ?? 'deepseek' },
  { providerId: 'open-design', label: PROVIDER_LABELS['open-design'] ?? 'open-design' },
]

/** 新实例（确认新增后由 host 落盘、重读时回到 client 的那一条）。 */
const CREATED_INSTANCE = makeInstance({ id: 'inst-new', sourceProviderId: 'open-design', kind: 'deepseek' })

/** 可变 store 替身：`push()` 换快照并通知（模拟 `reload()` 之后 store 落新列表）；与 `mountState` 的定值替身不同，这里才能观察「重读 → 列表变长 → 弹窗关闭」的顺序。 */
function mountMutable(
  initial: readonly InstanceStateView[],
  options: {
    /** `reload()` 替身：拿到 `push` 后自行决定何时落新列表；重读同步完成时「先关窗 / 先重读」结果一样，这条顺序断言即退化成空。 */
    reload?: (push: (next: readonly InstanceStateView[]) => void) => Promise<void>
  } = {},
): {
  push(next: readonly InstanceStateView[]): void
} {
  // 快照必须**引用稳定**到下次 `push`：`useSyncExternalStore` 逐次比较 `getState()` 的返回值，
  // 每次新建对象会让它判定「一直在变」而无限重渲染（实测触发 Maximum update depth exceeded）。
  let snapshot = {
    ...EMPTY_STATE,
    instances: [...initial],
    providerCandidates: ADD_PROVIDERS,
  } as CostPanelState
  const listeners = new Set<() => void>()
  function push(next: readonly InstanceStateView[]): void {
    snapshot = { ...EMPTY_STATE, instances: [...next], providerCandidates: ADD_PROVIDERS } as CostPanelState
    for (const listener of [...listeners]) listener()
  }
  const store: CostPanelStore = {
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return (): void => {
        listeners.delete(listener)
      }
    },
    getState: () => snapshot,
    getVersion: () => 1,
    refreshNow: async () => {},
    refreshProvider: async () => {},
    reload: options.reload === undefined ? async () => {} : async () => options.reload?.(push),
    dropInstance: () => {},
    start: () => {},
    stop: () => {},
  }
  setCostPanelStore(store)
  return { push }
}

function openAddDialog(): void {
  const add = document.querySelector('[data-instance-add]') as HTMLButtonElement
  fireEvent.click(add)
}

function pickBothLevels(providerLabel: string, kindLabel: string): void {
  fireEvent.click(screen.getByTestId('add-dialog-provider'))
  fireEvent.click(screen.getByRole('menuitem', { name: providerLabel }))
  fireEvent.click(screen.getByTestId('add-dialog-kind'))
  fireEvent.click(screen.getByRole('menuitem', { name: kindLabel }))
}

describe('6.1 确认新增链路（需求 1.1 / 1.2 / 1.4）', () => {
  it('D1 未选额度类型时确认钮为关态，点击既不建实例也不关窗', async () => {
    mountMutable([makeInstance({ id: 'inst-a' })])
    const created: CreateInstancePayload[] = []
    const api = makeApi({ created })
    renderCard(makeScope(), api)
    openAddDialog()

    const providerLabel = ADD_PROVIDERS[0].label
    fireEvent.click(screen.getByTestId('add-dialog-provider'))
    fireEvent.click(screen.getByRole('menuitem', { name: providerLabel }))

    const confirm = document.querySelector('[data-add-dialog-action="confirm"]') as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    fireEvent.click(confirm)

    expect(created).toHaveLength(0)
    expect(api.createInstance).toHaveBeenCalledTimes(0)
    expect(screen.queryByRole('dialog')).not.toBeNull()
  })

  it('D2 两项齐备后：创建恰 1 次、载荷只含两项不可变键，重读完成后才关窗，新卡落在列表末尾', async () => {
    const order: string[] = []
    let release: (() => void) | undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    mountMutable([makeInstance({ id: 'inst-a' })], {
      reload: async (push) => {
        order.push('reload')
        await gate
        order.push('reload-done')
        push([makeInstance({ id: 'inst-a' }), CREATED_INSTANCE])
      },
    })
    const created: CreateInstancePayload[] = []
    const api = makeApi({
      created,
      onCreate: async () => {
        order.push('create')
        return { instances: [makeInstance({ id: 'inst-a' })] }
      },
    })
    renderCard(makeScope(), api)
    openAddDialog()

    pickBothLevels(ADD_PROVIDERS[1].label, PROVIDER_LABELS.deepseek ?? 'deepseek')
    const confirm = document.querySelector('[data-add-dialog-action="confirm"]') as HTMLButtonElement
    expect(confirm.disabled).toBe(false)
    fireEvent.click(confirm)

    expect(screen.queryByRole('dialog')).not.toBeNull()

    await waitFor(() => {
      expect(order).toEqual(['create', 'reload'])
    })
    expect(api.createInstance).toHaveBeenCalledTimes(1)
    expect(created).toEqual([{ sourceProviderId: 'open-design', kind: 'deepseek' }])
    expect(Object.keys(created[0]).sort()).toEqual(['kind', 'sourceProviderId'])

    // ③ 重读**尚未**完成：弹窗仍在（「先关窗再重读」的实现会在这里转红）。
    expect(screen.queryByRole('dialog')).not.toBeNull()

    release?.()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(order).toEqual(['create', 'reload', 'reload-done'])

    const list = listOf()
    expect(entryOrderOf(list)).toEqual(['inst-a', 'inst-new', '<add>', '<quick-add>'])
    expect(list.lastElementChild?.hasAttribute('data-instance-actions')).toBe(true)
    expect(list.lastElementChild?.firstElementChild?.hasAttribute('data-instance-add')).toBe(true)
  })

  it('D3 首次创建失败不关窗不重读；同一弹窗内重试成功后重读恰 1 次才关窗', async () => {
    let reloads = 0
    mountMutable([makeInstance({ id: 'inst-a' })], {
      reload: async (push) => {
        reloads += 1
        push([makeInstance({ id: 'inst-a' }), CREATED_INSTANCE])
      },
    })
    let attempts = 0
    const api = makeApi({
      onCreate: async () => {
        attempts += 1
        if (attempts === 1) throw Object.assign(new Error('nope'), { code: 'write-failed' })
        return { instances: [makeInstance({ id: 'inst-a' })] }
      },
    })
    renderCard(makeScope(), api)
    openAddDialog()
    pickBothLevels(ADD_PROVIDERS[0].label, PROVIDER_LABELS.deepseek ?? 'deepseek')

    const confirm = document.querySelector('[data-add-dialog-action="confirm"]') as HTMLButtonElement
    fireEvent.click(confirm)

    await waitFor(() => {
      expect(api.createInstance).toHaveBeenCalledTimes(1)
    })
    expect(screen.queryByRole('dialog')).not.toBeNull()
    const after = document.querySelector('[data-add-dialog-action="confirm"]') as HTMLButtonElement
    expect(after.disabled).toBe(false)
    expect(screen.getByTestId('add-dialog-provider').textContent).toBe(ADD_PROVIDERS[0].label)
    expect(screen.getByTestId('add-dialog-kind').textContent).toBe(PROVIDER_LABELS.deepseek ?? 'deepseek')
    expect(reloads).toBe(0)

    // 若 `reload` 没接线，上面那条 `toBe(0)` 会恒真；这条把计数证明成「会动」。
    fireEvent.click(after)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(attempts).toBe(2)
    expect(reloads).toBe(1)
    expect(entryOrderOf(listOf())).toEqual(['inst-a', 'inst-new', '<add>', '<quick-add>'])
  })

  it('D4 候选为空时弹窗内点名缺哪一项并保持关态（provider 空 → 不出现额度类型的假选项）', () => {
    mountState([makeInstance({ id: 'inst-a' })], { providerCandidates: [] })
    // 用真字典比对时，写死一摸一样的中文与它等值，断言恒真（6.1 评审 B1）。
    const sentinel = (key: string): string => `⟦${key}⟧`
    renderCard(makeScope(), makeApi(), { t: sentinel })
    openAddDialog()

    const dialog = screen.getByRole('dialog')
    const note = dialog.querySelector('[data-add-dialog-missing="providers"]')
    expect(note?.textContent).toBe(`⟦${KEY.instanceNoProviders}⟧`)
    // 额度类型那级候选是常量表，非空 → 不得出现它的缺项说明（两级缺项不得混写）。
    expect(dialog.querySelector('[data-add-dialog-missing="kinds"]')).toBeNull()
    const confirm = dialog.querySelector('[data-add-dialog-action="confirm"]') as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
  })
})

/**
 * 卡面「凭据面」的完整落点集合：入口按钮、弹层触发点、凭据状态标记；选择器刻意写宽，任一命中即红。
 * `[data-credential-*]` 是旧入口与旧状态标记，`[data-head-part="credential-missing"]` 是旧头部位。
 */
const CREDENTIAL_FACE_SELECTOR = [
  '[data-credential-missing]',
  '[data-credential-state]',
  '[data-head-part="credential-missing"]',
  '[aria-haspopup="dialog"]',
  '[class*="cred"]',
].join(', ')

describe('设置卡 — 卡面无凭据面（需求 2.6）', () => {
  function expectNoCredentialFace(): void {
    for (const selector of CREDENTIAL_FACE_SELECTOR.split(', ')) {
      expect(document.querySelectorAll(selector), `卡面不该有凭据面落点：${selector}`).toHaveLength(0)
    }
  }

  it('E1 凭据未配置：设置卡渲染后仍查不到凭据入口、弹层触发点与凭据状态标记', () => {
    // 判别力：`provider.credential.configured === false` 是旧形态里**唯一**会点亮卡面
    // 这一行必须挂在实例自己的方案上（旧形态的 provider 行按读数方案枚举，通道标识
    // 已放宽成任意 DSH provider id、不再是方案键），否则喂进去的 `configured === false`
    // 落不到被渲染的实例上，断言就退化成恒真。
    const instance = makeInstance()
    const dead = providerRowOf(false, instance.kind)
    mountState([instance], { providerRows: [dead] })
    renderCard(makeScope())

    expectNoCredentialFace()
    // 两个已退场文案键的**逐字值**不得再出现在卡上（键已从字典删除，此处钉死值，防复活）。
    expect(screen.queryByRole('button', { name: '凭据' })).toBeNull()
    expect(screen.queryByText('未配置凭据')).toBeNull()
    // 反向自证：选择器确实能命中旧形态，否则上面的 toHaveLength(0) 恒真。
    const probe = document.createElement('div')
    probe.innerHTML =
      '<button data-credential-missing="true" aria-haspopup="dialog" class="credButton">凭据</button>' +
      '<span data-head-part="credential-missing"></span><span data-credential-state="missing"></span>'
    for (const selector of CREDENTIAL_FACE_SELECTOR.split(', ')) {
      expect(probe.querySelectorAll(selector).length, `选择器应能命中旧凭据面：${selector}`).toBeGreaterThan(0)
    }
  })

  it('E2 设置卡不再持有凭据弹层开关：实例卡在屏上却没有可打开的 dialog，且零写调用', () => {
    mountState([makeInstance()])
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }))

    expect(document.querySelectorAll('[data-instance]')).toHaveLength(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    for (const button of [...document.querySelectorAll<HTMLElement>('[data-instance] button')]) {
      fireEvent.click(button)
      expect(screen.queryByRole('dialog')).toBeNull()
    }
    expect(records, '卡面交互不得写实例配置').toEqual([])
  })
})

describe('需求 10 — 实例字段草稿语义（10.1–10.6）', () => {
  function typeInto(input: HTMLInputElement, value: string): void {
    fireEvent.change(input, { target: { value } })
  }

  function thresholdInputOf(id: string, key: (typeof KEY)[keyof typeof KEY]): HTMLInputElement {
    return instanceInputOf(id, zh[key])
  }

  function resetButtonOf(input: HTMLInputElement): HTMLButtonElement {
    const row = input.closest('[data-settings-field-row]') as HTMLElement
    return row.querySelector('[data-settings-reset]') as HTMLButtonElement
  }

  function makeRouteClient(initial: LimitMode = 'threshold'): RouteApiClient {
    let limitMode = initial
    const read = (): RouteReadResponse => ({
      config: { entries: [], limitModeByInstance: { 'inst-a': limitMode } },
      verdict: { tier: 'flat', entriesEmpty: true, skipped: [] },
      tier: 'flat',
      models: [],
      instances: [],
    })
    const postLimitMode = vi.fn(async (input: { instanceId: string; mode: LimitMode }) => {
      limitMode = input.mode
      const next = read()
      return { config: next.config, verdict: next.verdict }
    })
    return {
      getRoute: vi.fn(async () => read()),
      postEntry: vi.fn(async () => {
        const next = read()
        return { config: next.config, verdict: next.verdict }
      }),
      postLimitMode,
    }
  }

  it('D1 编辑实例名 / 阈值只改草稿：不调用 updateInstance、不触发宿主 mutate，保存键转可点', () => {
    mountState([makeInstance({ ...PERCENT })])
    const fake = makeScope()
    const records: UpdateRecord[] = []
    renderCard(fake, makeApi({ records }))

    expect(saveButton().disabled).toBe(true)
    typeInto(instanceNameInputOf('inst-a'), '工作账号')
    typeInto(thresholdInputOf('inst-a', KEY.settingsQuotaRolling), '9')

    expect(instanceNameInputOf('inst-a').value).toBe('工作账号')
    expect(thresholdInputOf('inst-a', KEY.settingsQuotaRolling).value).toBe('9')
    expect(records).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)
    expect(fake.setCalls).toHaveLength(0)
    expect(saveButton().disabled).toBe(false)
  })

  it('D2 点保存按实例聚合一次 updateInstance：实例名与阈值同一约束只写一次', async () => {
    mountState([makeInstance({ ...PERCENT })])
    const fake = makeScope()
    const records: UpdateRecord[] = []
    renderCard(fake, makeApi({ records }))

    typeInto(instanceNameInputOf('inst-a'), '工作账号')
    typeInto(thresholdInputOf('inst-a', KEY.settingsQuotaRolling), '9')
    fireEvent.click(saveButton())

    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.id).toBe('inst-a')
    expect(records[0]?.payload).toEqual({
      label: '工作账号',
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 9 },
    })
    expect(fake.mutateCalls).toHaveLength(0)
  })

  it('D2b 限制模式同走草稿：切换只改下拉，点保存才 POST limit-mode 一次', async () => {
    mountState([makeInstance({ id: 'inst-a' })])
    const route = makeRouteClient()
    const api = makeApi()
    renderCard(makeScope(), api, { route })

    const select = cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement
    expect(select.value).toBe('threshold')
    fireEvent.change(select, { target: { value: 'unavailable' } })
    expect(select.value).toBe('unavailable')
    expect(vi.mocked(route.postLimitMode)).not.toHaveBeenCalled()
    expect(api.updateInstance).not.toHaveBeenCalled()
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledTimes(1)
    })
    expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledWith({ instanceId: 'inst-a', mode: 'unavailable' })
    expect(api.updateInstance).not.toHaveBeenCalled()
  })

  it('D2c 一次保存写入全部草稿改动：实例名与阈值合并一次 updateInstance，限制模式一次 POST limit-mode', async () => {
    mountState([makeInstance({ ...PERCENT, label: '个人' })])
    const route = makeRouteClient()
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }), { route })

    typeInto(instanceNameInputOf('inst-a'), '工作账号')
    typeInto(thresholdInputOf('inst-a', KEY.settingsQuotaRolling), '9')
    const select = cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement
    fireEvent.change(select, { target: { value: 'unavailable' } })

    expect(records).toHaveLength(0)
    expect(vi.mocked(route.postLimitMode)).not.toHaveBeenCalled()
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
      expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledTimes(1)
    })
    expect(records[0]?.payload).toEqual({
      label: '工作账号',
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 9 },
    })
    expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledWith({ instanceId: 'inst-a', mode: 'unavailable' })
  })

  it('D3 恢复默认只改草稿、不写盘；保存后才写入默认值', async () => {
    mountState([
      makeInstance({
        ...PERCENT,
        thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 33 },
      }),
    ])
    const fake = makeScope()
    const records: UpdateRecord[] = []
    renderCard(fake, makeApi({ records }))

    const input = thresholdInputOf('inst-a', KEY.settingsQuotaRolling)
    expect(input.value).toBe('33')
    fireEvent.click(resetButtonOf(input))
    expect(input.value).toBe(String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent))
    expect(records).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.payload).toEqual({ thresholds: { ...DEFAULT_QUOTA_CONFIG } })
  })

  it('D3b 实例名 / 限制模式复位只改各自草稿、不写盘；保存才写入默认值', async () => {
    mountState([makeInstance({ id: 'inst-a', label: '个人' })])
    const route = makeRouteClient('unavailable')
    const records: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records }), { route })

    const select = cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement
    await waitFor(() => {
      expect(select.value).toBe('unavailable')
    })
    typeInto(instanceNameInputOf('inst-a'), '只改名草稿')
    const limitReset = select
      .closest('[data-settings-field-row]')
      ?.querySelector('[data-settings-reset]') as HTMLButtonElement
    fireEvent.click(limitReset)
    expect(select.value).toBe('threshold')
    expect(instanceNameInputOf('inst-a').value).toBe('只改名草稿')
    expect(records).toHaveLength(0)
    expect(vi.mocked(route.postLimitMode)).not.toHaveBeenCalled()

    fireEvent.click(resetButtonOf(instanceNameInputOf('inst-a')))
    expect(instanceNameInputOf('inst-a').value).toBe('')
    expect(records).toHaveLength(0)
    expect(vi.mocked(route.postLimitMode)).not.toHaveBeenCalled()
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
      expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledTimes(1)
    })
    expect(records[0]?.payload).toEqual({ label: '' })
    expect(vi.mocked(route.postLimitMode)).toHaveBeenCalledWith({ instanceId: 'inst-a', mode: 'threshold' })
  })

  it('D4 越界 / 空阈值草稿拒绝提交并保留已保存值，行内提示且恢复默认可点', () => {
    mountState([makeInstance({ ...PERCENT })])
    const fake = makeScope()
    const records: UpdateRecord[] = []
    renderCard(fake, makeApi({ records }))

    const input = thresholdInputOf('inst-a', KEY.settingsQuotaRolling)
    typeInto(input, '101')
    expect(within(cardOf('inst-a')).getByText(zh[KEY.settingsInvalidValue])).toBeTruthy()
    expect(resetButtonOf(input).disabled).toBe(false)
    expect(saveButton().disabled).toBe(true)
    fireEvent.click(saveButton())
    expect(records).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)

    fireEvent.click(resetButtonOf(input))
    expect(input.value).toBe(String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent))
    cleanup()

    mountState([makeInstance({ ...PERCENT })])
    const records2: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records: records2 }))
    const emptyInput = thresholdInputOf('inst-a', KEY.settingsQuotaRolling)
    typeInto(emptyInput, '')
    expect(within(cardOf('inst-a')).getByText(zh[KEY.settingsInvalidValue])).toBeTruthy()
    expect(saveButton().disabled).toBe(true)
    fireEvent.click(saveButton())
    expect(records2).toHaveLength(0)
    expect(resetButtonOf(emptyInput).disabled).toBe(false)
    fireEvent.click(resetButtonOf(emptyInput))
    expect(emptyInput.value).toBe(String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent))
    expect(records2).toHaveLength(0)
  })

  it('D4b 非法草稿不覆盖已保存值：保存被拒后卸载重挂仍显示已保存阈值', () => {
    const saved = makeInstance({
      ...PERCENT,
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 33 },
    })
    mountState([saved])
    const fake = makeScope()
    const records: UpdateRecord[] = []
    renderCard(fake, makeApi({ records }))

    const input = thresholdInputOf('inst-a', KEY.settingsQuotaRolling)
    expect(input.value).toBe('33')
    typeInto(input, '101')
    expect(saveButton().disabled).toBe(true)
    fireEvent.click(saveButton())
    expect(records).toHaveLength(0)
    expect(fake.mutateCalls).toHaveLength(0)
    cleanup()

    mountState([saved])
    const records2: UpdateRecord[] = []
    renderCard(makeScope(), makeApi({ records: records2 }))
    expect(thresholdInputOf('inst-a', KEY.settingsQuotaRolling).value).toBe('33')
    expect(records2).toHaveLength(0)
  })

  it('D5 离开页面未保存草稿失效：重新进入显示已保存值', () => {
    mountState([makeInstance({ ...PERCENT })])
    const api = makeApi()
    const route = makeRouteClient()
    const Page = pageOf(makeScope(), api, route)
    const view = render(<Page view="page" t={t} />)
    typeInto(instanceNameInputOf('inst-a'), '草稿名')
    typeInto(thresholdInputOf('inst-a', KEY.settingsQuotaRolling), '9')
    const select = cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement
    fireEvent.change(select, { target: { value: 'unavailable' } })
    expect(select.value).toBe('unavailable')
    view.unmount()

    render(<Page view="page" t={t} />)
    expect(instanceNameInputOf('inst-a').value).toBe('')
    expect(thresholdInputOf('inst-a', KEY.settingsQuotaRolling).value).toBe(
      String(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent),
    )
    expect((cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement).value).toBe(
      'threshold',
    )
    expect(api.updateInstance).not.toHaveBeenCalled()
    expect(vi.mocked(route.postLimitMode)).not.toHaveBeenCalled()
  })

  it('D6 保存失败保留草稿并在行内显示原因码，再次保存可重试', async () => {
    mountState([makeInstance({ ...PERCENT })])
    const records: UpdateRecord[] = []
    let attempts = 0
    const api = {
      ...makeApi(),
      updateInstance: vi.fn(async (id: string, payload: UpdateInstancePayload) => {
        attempts += 1
        if (attempts === 1) throw Object.assign(new Error('nope'), { code: 'write-failed' })
        records.push({ id, payload })
        return { instances: [makeInstance({ ...PERCENT })] }
      }),
    } as unknown as ApiClient
    renderCard(makeScope(), api)

    const input = thresholdInputOf('inst-a', KEY.settingsQuotaRolling)
    typeInto(input, '9')
    fireEvent.click(saveButton())

    const failed = await screen.findByText('保存失败：write-failed')
    expect(failed.getAttribute('role')).toBe('alert')
    expect(input.value).toBe('9')
    expect(saveButton().disabled).toBe(false)
    expect(records).toHaveLength(0)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(records).toHaveLength(1)
    })
    expect(records[0]?.payload).toEqual({
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 9 },
    })
    await waitFor(() => {
      expect(screen.queryByText('保存失败：write-failed')).toBeNull()
    })
  })
})

describe('卡壳 — 实例限制模式：先写配置，再取新结论（任务 3.3 / 需求 3.1）', () => {
  function makeRouteRead(options: {
    limitModeByInstance?: Record<string, LimitMode>
    recommended?: { entryId: string; instanceLabel: string; model: string }
    skipped?: readonly { entryId: string; skipReason: RouteSkipReason }[]
  }): RouteReadResponse {
    const entry: RouteEntry = { id: 'e1', instanceId: 'inst-a', model: 'model-a', window: 'both' }
    const verdict: RouteVerdict = {
      tier: 'peak',
      entriesEmpty: false,
      ...(options.recommended === undefined ? {} : { recommended: options.recommended }),
      skipped: [...(options.skipped ?? [])],
    }
    return {
      config: { entries: [entry], limitModeByInstance: options.limitModeByInstance ?? {} },
      verdict,
      tier: 'peak',
      models: [],
      instances: [{ id: 'inst-a', label: '个人', sourceProviderId: 'deepseek', kind: 'deepseek', broken: false }],
    }
  }

  function limitSelectOf(): HTMLSelectElement {
    return cardOf('inst-a').querySelector('[data-instance-limit-mode] select') as HTMLSelectElement
  }

  function chooseLimitMode(mode: LimitMode): void {
    fireEvent.change(limitSelectOf(), { target: { value: mode } })
  }

  function pressedLimitModeOf(): LimitMode {
    return limitSelectOf().value as LimitMode
  }

  it('F1 切换只改草稿；点保存才 POST limit-mode 落配置 → 响应映射下发到卡面 → 路由列表按新结论重读', async () => {
    mountState([makeInstance({ id: 'inst-a' })])
    const log: string[] = []
    const read1 = makeRouteRead({ recommended: { entryId: 'e1', instanceLabel: '个人', model: 'model-a' } })
    const read2 = makeRouteRead({
      limitModeByInstance: { 'inst-a': 'unavailable' },
      skipped: [{ entryId: 'e1', skipReason: 'unavailable' }],
    })
    // 挂载期有两次读（卡壳取映射 + 路由列表取结论），两次都必须拿到同一份**旧**口径；
    // 切换落库之后的读才给新口径——否则「新结论」会从挂载那次读里偷跑出来。
    let written = false
    const route: RouteApiClient = {
      getRoute: vi.fn(async () => {
        log.push('getRoute')
        return written ? read2 : read1
      }),
      postEntry: vi.fn(async () => ({ config: read1.config, verdict: read1.verdict })),
      postLimitMode: vi.fn(async () => {
        log.push('postLimitMode')
        written = true
        return { config: read2.config, verdict: read2.verdict }
      }),
    }
    renderCard(makeScope(), makeApi(), { route })

    expect(pressedLimitModeOf()).toBe('threshold')
    await waitFor(() => {
      expect(document.querySelector('[data-route-row]')).not.toBeNull()
    })
    expect(document.querySelector('[data-route-recommended]')).not.toBeNull()

    chooseLimitMode('unavailable')
    expect(pressedLimitModeOf()).toBe('unavailable')
    expect(route.postLimitMode).not.toHaveBeenCalled()
    expect(log).not.toContain('postLimitMode')
    expect(saveButton().disabled).toBe(false)

    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(route.postLimitMode).toHaveBeenCalledTimes(1)
    })
    expect(route.postLimitMode).toHaveBeenCalledWith({ instanceId: 'inst-a', mode: 'unavailable' })

    await waitFor(() => {
      expect(log[log.length - 1]).toBe('getRoute')
    })
    expect(log[log.length - 2]).toBe('postLimitMode')
    expect(log.filter((entry) => entry === 'getRoute')).toHaveLength(3)

    await waitFor(() => {
      expect(document.querySelector('[data-route-recommended]')).toBeNull()
    })
    const row = document.querySelector('[data-route-row]') as HTMLElement
    expect(row.textContent).toContain(zh[KEY.routeSkipUnavailable])
    expect(row.textContent).not.toContain(zh[KEY.routeRecommended])
  })

  it('F2 保存失败：草稿保留并显示原因码，不触发取新结论（可重试）', async () => {
    mountState([makeInstance({ id: 'inst-a' })])
    const log: string[] = []
    const read1 = makeRouteRead({ recommended: { entryId: 'e1', instanceLabel: '个人', model: 'model-a' } })
    const route: RouteApiClient = {
      getRoute: vi.fn(async () => {
        log.push('getRoute')
        return read1
      }),
      postEntry: vi.fn(async () => ({ config: read1.config, verdict: read1.verdict })),
      postLimitMode: vi.fn(async () => {
        log.push('postLimitMode')
        throw Object.assign(new Error('nope'), { code: 'write-failed' })
      }),
    }
    renderCard(makeScope(), makeApi(), { route })
    await waitFor(() => {
      expect(document.querySelector('[data-route-row]')).not.toBeNull()
    })

    chooseLimitMode('unavailable')
    expect(pressedLimitModeOf()).toBe('unavailable')
    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(log).toContain('postLimitMode')
    })
    const failed = await screen.findByText('保存失败：write-failed')
    expect(failed.getAttribute('role')).toBe('alert')
    expect(pressedLimitModeOf()).toBe('unavailable')
    expect(log.filter((entry) => entry === 'getRoute')).toHaveLength(2)
    expect(document.querySelector('[data-route-recommended]')).not.toBeNull()
  })
})

/** 快速添加候选样张（弹窗唯一数据源 = store 的 `quickAddSuggestions`）。 */
const QUICK_SUGGESTIONS: readonly QuickAddSuggestion[] = [
  { providerId: 'deepseek', label: 'DeepSeek', kind: 'deepseek' },
  { providerId: 'opencode-go', label: 'OpenCode Go', kind: 'opencode-go' },
  { providerId: 'openrouter', label: 'OpenRouter', kind: 'openrouter' },
]

interface QuickAddPatch {
  instances?: readonly InstanceStateView[]
  suggestions?: readonly QuickAddSuggestion[]
  status?: 'ready' | 'error'
}

interface QuickAddHost {
  /** `reload()` 被调用过几次（用例据此判「开窗前刷新」「全部成功只重读一次」）。 */
  reloads(): number
  /** 换快照并通知：模拟 host 在 `reload()` 之后回灌的新实例 / 新候选 / 失败态。 */
  publish(patch: QuickAddPatch): void
  state(): CostPanelState
}

/**
 * 快速添加链路的可变 store 替身：`reload()` 只计数，回灌什么由用例在 `onReload` 里决定；
 * 快照引用稳定到下次 `publish`（`useSyncExternalStore` 逐次比较引用）。
 */
function mountQuickAdd(options: {
  instances?: readonly InstanceStateView[]
  suggestions: readonly QuickAddSuggestion[]
  onReload?: (host: QuickAddHost) => void | Promise<void>
}): QuickAddHost {
  let snapshot = {
    ...EMPTY_STATE,
    status: 'ready',
    instances: [...(options.instances ?? [])],
    providerCandidates: ADD_PROVIDERS,
    quickAddSuggestions: [...options.suggestions],
  } as CostPanelState
  const listeners = new Set<() => void>()
  let reloads = 0
  const publish = (patch: QuickAddPatch): void => {
    snapshot = {
      ...snapshot,
      ...(patch.instances === undefined ? {} : { instances: [...patch.instances] }),
      ...(patch.suggestions === undefined ? {} : { quickAddSuggestions: [...patch.suggestions] }),
      ...(patch.status === undefined
        ? {}
        : { status: patch.status, lastError: patch.status === 'error' ? { code: 'reload-failed' } : null }),
    } as CostPanelState
    for (const listener of [...listeners]) listener()
  }
  const host: QuickAddHost = { reloads: () => reloads, publish, state: () => snapshot }
  const store: CostPanelStore = {
    subscribe: (listener) => {
      listeners.add(listener)
      return (): void => {
        listeners.delete(listener)
      }
    },
    getState: () => snapshot,
    getVersion: () => 1,
    refreshNow: async () => {},
    refreshProvider: async () => {},
    reload: async () => {
      reloads += 1
      await options.onReload?.(host)
    },
    dropInstance: () => {},
    start: () => {},
    stop: () => {},
  }
  setCostPanelStore(store)
  return host
}

function quickAddButton(): HTMLButtonElement {
  const button = document.querySelector('[data-instance-quick-add]')
  if (button === null) throw new Error('快速添加入口未渲染')
  return button as HTMLButtonElement
}

/** 某条候选行的复选框：按行钩子取（下标会随候选增删漂移）。 */
function quickCheckboxOf(providerId: string): HTMLInputElement {
  const row = document.querySelector(`[data-quick-add-row="${providerId}"]`)
  if (row === null) throw new Error(`候选行未渲染：${providerId}`)
  const box = row.querySelector('input[type="checkbox"]')
  if (box === null) throw new Error(`候选行缺复选框：${providerId}`)
  return box as HTMLInputElement
}

function quickRowIds(): string[] {
  return [...document.querySelectorAll('[data-quick-add-row]')].map(
    (row) => row.getAttribute('data-quick-add-row') ?? '',
  )
}

function quickAddConfirmButton(): HTMLButtonElement {
  const button = document.querySelector('[data-quick-add-action="confirm"]')
  if (button === null) throw new Error('弹窗确认钮未渲染')
  return button as HTMLButtonElement
}

async function openQuickAddDialog(): Promise<void> {
  fireEvent.click(quickAddButton())
  await waitFor(() => {
    expect(document.querySelector('[data-quick-add-list], [data-quick-add-empty]')).not.toBeNull()
  })
}

describe('快速添加入口与创建编排（需求 1.1 / 1.3 / 1.4 / 4.1–4.6）', () => {
  it('Q1 入口并存：手动新增与快速添加同处实例区入口行，文案各归其位，入口不依赖候选', () => {
    mountState([makeInstance({ id: 'inst-a' })])
    renderCard(makeScope())

    const list = listOf()
    const row = list.lastElementChild
    expect(row?.hasAttribute('data-instance-actions')).toBe(true)
    const manual = row?.querySelector('[data-instance-add]')
    const quick = row?.querySelector('[data-instance-quick-add]')
    expect(manual?.textContent).toBe(zh[KEY.instanceAdd])
    expect(quick?.textContent).toBe(zh[KEY.quickAdd])
    expect(manual?.hasAttribute('disabled')).toBe(false)
    // ① 同处一行且都在实例列表之内：两枚按钮是同一父节点的子节点。
    expect(quick?.parentElement).toBe(row)
    expect(manual?.parentElement).toBe(row)
    // ② 入口行位于实例列表之后、额度路由段之前（列表在文档顺序上先于路由面板）。
    const sections = [...(list.parentElement?.children ?? [])].map((child) =>
      child.hasAttribute('data-instance-list') ? 'list' : child.hasAttribute('data-route-panel') ? 'route' : 'other',
    )
    expect(sections.indexOf('list')).toBeGreaterThanOrEqual(0)
    expect(sections.indexOf('route')).toBeGreaterThan(sections.indexOf('list'))
    cleanup()

    // ③ 零候选时入口仍在、仍可点：不靠候选决定是否渲染。
    mountState([], { quickAddSuggestions: [] })
    renderCard(makeScope())
    expect(quickAddButton().disabled).toBe(false)
    cleanup()

    // ④ 宿主写面关闭时与手动入口同样禁用（创建属于写面）。
    mountState([makeInstance({ id: 'inst-a' })])
    renderCard(makeScope({ writable: false }))
    expect(quickAddButton().disabled).toBe(true)
    expect((document.querySelector('[data-instance-add]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('Q2 点快速添加先重读再开窗；取消不创建实例、不改实例列表', async () => {
    let release: (() => void) | undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const created: CreateInstancePayload[] = []
    const host = mountQuickAdd({
      instances: [makeInstance({ id: 'inst-a' })],
      suggestions: QUICK_SUGGESTIONS,
      onReload: () => gate,
    })
    renderCard(makeScope(), makeApi({ created }))

    fireEvent.click(quickAddButton())
    expect(host.reloads()).toBe(1)
    // 重读未回来之前不开窗：「先开窗、后补读」的实现会在这里转红。
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    release?.()
    await waitFor(() => {
      expect(document.querySelector('[data-quick-add-list]')).not.toBeNull()
    })
    fireEvent.click(screen.getByRole('button', { name: zh[KEY.quickAddCancel] }))

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(created).toHaveLength(0)
    expect(host.state().instances.map((instance) => instance.id)).toEqual(['inst-a'])
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(1)
  })

  it('Q3 确认后按候选顺序只创建选中项；全部成功重读一次、关窗并让新实例回到同一列表', async () => {
    const created: CreateInstancePayload[] = []
    const host = mountQuickAdd({
      instances: [makeInstance({ id: 'inst-a' })],
      suggestions: QUICK_SUGGESTIONS,
      onReload: (self) => {
        if (created.length === 0) return
        self.publish({
          instances: [
            ...self.state().instances,
            ...created.map((payload, index) =>
              makeInstance({ id: `inst-new-${index}`, sourceProviderId: payload.sourceProviderId, kind: payload.kind }),
            ),
          ],
          suggestions: self
            .state()
            .quickAddSuggestions.filter(
              (item) => !created.some((payload) => payload.sourceProviderId === item.providerId),
            ),
        })
      },
    })
    const api = makeApi({ created })
    renderCard(makeScope(), api)

    await openQuickAddDialog()
    const untouched = cardOf('inst-a').outerHTML
    // 取消第二条：确认只交回仍勾选的两项。
    fireEvent.click(quickCheckboxOf('opencode-go'))
    fireEvent.click(quickAddConfirmButton())

    await waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
    expect(created).toEqual([
      { sourceProviderId: 'deepseek', kind: 'deepseek' },
      { sourceProviderId: 'openrouter', kind: 'openrouter' },
    ])
    expect(api.createInstance).toHaveBeenCalledTimes(2)
    // 开窗前一次 + 全部成功后一次：不多读也不少读。
    expect(host.reloads()).toBe(2)
    expect(api.updateInstance).toHaveBeenCalledTimes(0)
    // 新实例回到同一个实例列表；既有实例卡逐字节未被改写。
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(3)
    expect(cardOf('inst-a').outerHTML).toBe(untouched)
  })

  it('Q4 部分失败：保留弹窗并点名失败通道，成功项离开候选；再次确认只提交失败项', async () => {
    const created: CreateInstancePayload[] = []
    let failing = new Set(['opencode-go'])
    const succeeded = new Set<string>()
    const host = mountQuickAdd({
      instances: [makeInstance({ id: 'inst-a' })],
      suggestions: QUICK_SUGGESTIONS,
      onReload: (self) => {
        // 真实 host 会在重读成功时回灌「已排除已建实例」的新候选：本地兜底集合据此退场。
        if (succeeded.size === 0) return
        self.publish({
          suggestions: self.state().quickAddSuggestions.filter((item) => !succeeded.has(item.providerId)),
        })
      },
    })
    const api = makeApi({
      created,
      onCreate: async (payload) => {
        if (failing.has(payload.sourceProviderId)) throw Object.assign(new Error('nope'), { code: 'create-failed' })
        succeeded.add(payload.sourceProviderId)
        return { instances: [...host.state().instances] }
      },
    })
    renderCard(makeScope(), api)

    await openQuickAddDialog()
    fireEvent.click(quickAddConfirmButton())
    await waitFor(() => {
      expect(document.querySelector('[data-quick-add-failure]')).not.toBeNull()
    })

    const alert = document.querySelector('[data-quick-add-failure]')
    expect(alert?.getAttribute('role')).toBe('alert')
    expect(alert?.textContent).toBe(
      fill(zh[KEY.quickAddPartialFailure], { added: 2, failed: 1, channels: 'OpenCode Go' }),
    )
    // 成功项立即离开当前候选，失败项保留勾选并带「失败」标记。
    expect(quickRowIds()).toEqual(['opencode-go'])
    expect(document.querySelector('[data-quick-add-failed-tag]')?.textContent).toBe(zh[KEY.quickAddFailedTag])
    expect(quickCheckboxOf('opencode-go').checked).toBe(true)
    expect(host.reloads()).toBe(2)

    failing = new Set()
    fireEvent.click(quickAddConfirmButton())
    await waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
    // 第一轮三条各试一次；重试只再试失败的那一条，已成功通道没有被第二次提交。
    expect(created.map((payload) => payload.sourceProviderId)).toEqual([
      'deepseek',
      'opencode-go',
      'openrouter',
      'opencode-go',
    ])
  })

  it('Q5 全部失败：实例列表不变、不重读，弹窗提示全部失败且可再次确认', async () => {
    const created: CreateInstancePayload[] = []
    const host = mountQuickAdd({
      instances: [makeInstance({ id: 'inst-a' })],
      suggestions: QUICK_SUGGESTIONS,
    })
    const api = makeApi({
      created,
      onCreate: async () => {
        throw Object.assign(new Error('nope'), { code: 'create-failed' })
      },
    })
    renderCard(makeScope(), api)
    const untouched = cardOf('inst-a').outerHTML

    await openQuickAddDialog()
    fireEvent.click(quickAddConfirmButton())
    await waitFor(() => {
      expect(document.querySelector('[data-quick-add-failure]')).not.toBeNull()
    })

    expect(document.querySelector('[data-quick-add-failure]')?.textContent).toBe(
      fill(zh[KEY.quickAddAllFailed], { failed: 3, channels: 'DeepSeek · OpenCode Go · OpenRouter' }),
    )
    // 一条都没成功：候选全保留、实例列表原样、创建后不触发重读。
    expect(quickRowIds()).toEqual(['deepseek', 'opencode-go', 'openrouter'])
    expect(host.reloads()).toBe(1)
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(1)
    expect(cardOf('inst-a').outerHTML).toBe(untouched)
    expect(quickAddConfirmButton().disabled).toBe(false)
  })

  it('Q6 重读失败：本地成功集合仍把成功项剔出候选，重试不重复创建，并按既有口径提示重读失败', async () => {
    const created: CreateInstancePayload[] = []
    let failing = new Set(['openrouter'])
    const host = mountQuickAdd({
      instances: [makeInstance({ id: 'inst-a' })],
      suggestions: QUICK_SUGGESTIONS,
      onReload: (self) => {
        // 重读失败：host 没有回灌新候选，快照落 error，候选停留在旧值（三条）。
        if (created.length > 0) self.publish({ status: 'error' })
      },
    })
    const api = makeApi({
      created,
      onCreate: async (payload) => {
        if (failing.has(payload.sourceProviderId)) throw Object.assign(new Error('nope'), { code: 'create-failed' })
        return { instances: [...host.state().instances] }
      },
    })
    renderCard(makeScope(), api)

    await openQuickAddDialog()
    fireEvent.click(quickAddConfirmButton())
    await waitFor(() => {
      expect(document.querySelector('[data-quick-add-failure]')).not.toBeNull()
    })

    // store 的候选仍是旧的三条（重读失败），但当前弹窗里只剩失败项。
    expect(host.state().quickAddSuggestions.map((item) => item.providerId)).toEqual([
      'deepseek',
      'opencode-go',
      'openrouter',
    ])
    expect(quickRowIds()).toEqual(['openrouter'])
    expect(document.querySelector('[data-instance-delete-note]')?.textContent).toContain('重读失败：reload-failed')

    failing = new Set()
    fireEvent.click(quickAddConfirmButton())
    await waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
    // 已成功创建的通道各自只提交过一次；失败通道在重试里再提交一次。
    const attemptsOf = (id: string): number => created.filter((payload) => payload.sourceProviderId === id).length
    expect([attemptsOf('deepseek'), attemptsOf('opencode-go'), attemptsOf('openrouter')]).toEqual([1, 1, 2])
  })

  it('Q7 提交期间连点确认不重复创建：一轮只创建一次', async () => {
    const created: CreateInstancePayload[] = []
    let release: (() => void) | undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    mountQuickAdd({ instances: [makeInstance({ id: 'inst-a' })], suggestions: QUICK_SUGGESTIONS.slice(0, 1) })
    const api = makeApi({
      created,
      onCreate: async () => {
        await gate
        return { instances: [makeInstance({ id: 'inst-a' })] }
      },
    })
    renderCard(makeScope(), api)

    await openQuickAddDialog()
    fireEvent.click(quickAddConfirmButton())
    expect(quickAddConfirmButton().disabled).toBe(true)
    fireEvent.click(quickAddConfirmButton())
    release?.()
    await waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    })
    expect(created).toHaveLength(1)
  })
})
