/**
 * 损坏态自动恢复的**三面**验收面：设置卡 / 额度条挂载面 / 详情弹层在「损坏 → 恢复」中同步换形态，且全程零写。
 *
 * 判据是**三面互比**（不是各自比字面量）：损坏态的徽标 / 读数位 / 写操作面在三面同时缺席，恢复后同时回位。
 */
// @vitest-environment jsdom
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { SHELL_TEXT_ZH, type ConfigCardActions, type ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues, ConfigProviderInstance } from '../src/shared/types/index.ts'
import { CONFIG_DEFAULTS } from '../src/shared/config.ts'
import type { InstanceQuotaView } from '../src/shared/protocol.ts'
import { KEY, zh } from '../src/client/i18n/index.ts'
import { makeRoutes } from '../src/host/routes/index.ts'
import { createConfigProvidersWriter } from '../src/host/behaviors/config-write.ts'
import type { CostPanelRoutesDeps } from '../src/host/routes/route-face.ts'
import { createApiClient, type ApiClient } from '../src/client/behaviors/api.ts'
import { createCostPanelStore, setCostPanelStore, type CostPanelStore } from '../src/client/behaviors/store.ts'
import { instanceReadingOf } from '../src/client/behaviors/instance-quota.ts'
import { SettingsCard } from '../src/client/components/settings/settings-card.tsx'
import { SidebarStripPanel } from '../src/client/components/panels/sidebar-strip-panel.tsx'
import type { WebRoute } from './stubs/dsh-host-webserver.ts'

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

const DASH = zh[KEY.panelUnavailable]
const BROKEN = zh[KEY.instanceBroken]
const BROKEN_NOTE = zh[KEY.instanceBrokenNote]

const REFRESH_MS = 30_000

interface Exchange {
  status: number
  body: string
}

function providerRows(): ConfigValues['providers'] {
  const row = (): ConfigValues['providers'][keyof ConfigValues['providers']] => ({
    warnThreshold: 0,
    lowThresholdPercent: 30,
    progress: { dimension: 'rolling' },
  })
  return { deepseek: row(), 'opencode-go': row(), openrouter: row(), 'command-code': row(), 'open-design': row() }
}

function makeRes(): { captured: Exchange; res: ServerResponse } {
  const captured: Exchange = { status: 0, body: '' }
  const res = {
    writeHead(status: number): unknown {
      captured.status = status
      return res
    },
    end(body?: unknown): void {
      captured.body = typeof body === 'string' ? body : String(body ?? '')
    },
  } as unknown as ServerResponse
  return { captured, res }
}

function makeReq(init: { method: string; url: string; body?: unknown }): IncomingMessage {
  const payload = init.body === undefined ? '' : JSON.stringify(init.body)
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: init.method,
    url: init.url,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  }) as unknown as IncomingMessage
}

function routeFor(routes: readonly WebRoute[], url: string): WebRoute {
  const path = url.split('?')[0] ?? url
  const exact = routes.find((route) => route.kind === 'exact' && route.path === path)
  if (exact !== undefined) return exact
  const prefix = routes.find((route) => route.kind === 'prefix' && path.startsWith(`${route.path}/`))
  if (prefix === undefined) throw new Error(`route not registered: ${url}`)
  return prefix
}

interface RequestLogEntry {
  method: string
  url: string
}

/** 链路口句：真 store + 真 api 管道 + 两张可改写的「host 侧数据面」。 */
interface Chain {
  store: CostPanelStore
  api: ApiClient
  setDiscovered(providerIds: readonly string[]): void
  setCredential(providerIds: readonly string[]): void
  /** 改写该实例本轮读数（= host 侧调度器下一轮取数的结果）。 */
  setQuota(instanceId: string, quota: InstanceQuotaView): void
  /** 迄今经过本链路的所有请求（顺序）。 */
  requests(): readonly RequestLogEntry[]
  persisted(): ConfigProviderInstance[]
}

/**
 * 起一条真实链路：`makeRoutes` × `createApiClient` × `createCostPanelStore`。
 * host 侧只有三处替身：发现结果（可变集合）、逐实例读数（可变 map）、配置写缝的内存落点。
 */
function bootChain(seed: readonly ConfigProviderInstance[]): Chain {
  let instances: ConfigProviderInstance[] = structuredClone([...seed])
  let discovered: string[] = []
  let credentialed: string[] | undefined
  const quotas = new Map<string, InstanceQuotaView>()
  const log: RequestLogEntry[] = []
  let seq = 0

  /** 领域存储替身：写面只消费 `writeConfigProviders`（成功才改 `instances`，失败一个字节都不动）；本链路不写路由。 */
  const writeStore = {
    async writeConfigProviders(next: ConfigProviderInstance[]): Promise<void> {
      instances = structuredClone(next)
    },
    async writeRoute(): Promise<void> {},
  }

  const deps: CostPanelRoutesDeps = {
    getConfig: () => ({
      providers: providerRows(),
      configProviders: instances,
      refreshMs: REFRESH_MS,
      route: { entries: [], limitModeByInstance: {} },
    }),
    // 损坏判据的唯一来源：`/state` 的候选表 = 本集合的形状投影。
    getActive: () => ({
      // 全量路由 = 被发现的家本身（不可选条目以全量路由为源）；通道集合 = 同一份发现结果的通道投影（不与预置名单求交）。两者同源于 `discovered`。
      activeRoutes: [...discovered],
      activeChannels: discovered.map((id) => ({ id, baseUrl: null, account: false })),
    }),
    getCredentialState: (providerId) => ({
      configured: (credentialed ?? discovered).includes(providerId),
      ref: `env:${providerId}`,
      source: 'env',
      masked: 'sk-***0000',
      writable: true,
    }),
    getInstanceQuota: (instanceId) => quotas.get(instanceId),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    writeConfigProviders: createConfigProvidersWriter({ store: writeStore }),
    newInstanceId: () => {
      seq += 1
      return `inst-${seq}`
    },
  }
  const routes = makeRoutes(deps).routes

  const exchange = async (init: { method: string; url: string; body?: unknown }): Promise<Exchange> => {
    const route = routeFor(routes, init.url)
    const { captured, res } = makeRes()
    await route.handler(makeReq(init), res)
    return captured
  }

  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? `${input.pathname}${input.search}` : input.url
    const method = init?.method ?? 'GET'
    log.push({ method, url })
    const raw = init?.body
    const captured = await exchange({
      method,
      url,
      ...(typeof raw === 'string' ? { body: JSON.parse(raw) as unknown } : {}),
    })
    return {
      ok: captured.status >= 200 && captured.status < 300,
      status: captured.status,
      json: async () => JSON.parse(captured.body) as unknown,
    } as unknown as Response
  }

  const api = createApiClient({ fetchImpl })
  const store = createCostPanelStore(api)
  setCostPanelStore(store)
  return {
    store,
    api,
    setDiscovered: (providerIds) => {
      discovered = [...providerIds]
    },
    setCredential: (providerIds) => {
      credentialed = [...providerIds]
    },
    setQuota: (instanceId, quota) => {
      quotas.set(instanceId, quota)
    },
    requests: () => [...log],
    persisted: () => structuredClone(instances),
  }
}

function cardState(): ConfigCardState {
  return {
    status: 'ready',
    value: structuredClone(CONFIG_DEFAULTS) as unknown as Record<string, unknown>,
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field) => {
      const leaf = (CONFIG_DEFAULTS as unknown as Record<string, unknown>)[field]
      return { text: leaf === undefined || leaf === null ? '' : String(leaf), overridden: false, invalid: false }
    },
  }
}

const NOOP_ACTIONS: ConfigCardActions = {
  edit: () => {},
  reset: () => {},
  save: () => {},
}

function percentInstance(id: string, label: string): ConfigProviderInstance {
  return {
    id,
    label,
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
  }
}

function threeWindows(rolling = 8): InstanceQuotaView {
  return {
    status: 'ok',
    fetchedAt: Date.UTC(2026, 10, 17, 6, 5),
    windows: [
      { dimension: 'rolling', remainingPercent: rolling },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
  }
}

/** 损坏实例本轮「没有发起请求」的读数（host 的 `disabled` 占位）。 */
function disabledQuota(): InstanceQuotaView {
  return { status: 'disabled', fetchedAt: 0 }
}

function mountFaces(chain: Chain): void {
  render(<SettingsCard state={cardState()} actions={NOOP_ACTIONS} api={chain.api} t={t} />)
  render(
    <SidebarStripPanel
      wide
      t={t}
      getStore={() => chain.store}
      quotaOf={(instanceId) => instanceReadingOf(t, chain.store.getState().instances, instanceId)}
    />,
  )
}

function openDetail(): void {
  fireEvent.click(stripRoot())
  if (document.querySelector('[role="dialog"][aria-modal="true"]') === null) {
    throw new Error('详情弹层没有打开（宿主弹窗节点缺失）')
  }
}

function cardOf(id: string): Element {
  const card = document.querySelector(`[data-instance="${id}"]`)
  if (card === null) throw new Error(`设置卡没渲染出实例 ${id}`)
  return card
}

function stripRoot(): HTMLElement {
  const node = document.querySelector<HTMLElement>('[data-strip="quota"]')
  if (node === null) throw new Error('槽位里没有额度条（data-strip="quota" 缺失）')
  return node
}

function dialogItemOf(id: string): Element {
  const item = document.querySelector(`[data-dialog-item="${id}"]`)
  if (item === null) throw new Error(`详情弹层没渲染出实例 ${id}`)
  return item
}

const COLUMN_OF_FIELD: Record<string, string> = {
  rollingMinAvailablePercent: 'rolling',
  weeklyMinAvailablePercent: 'weekly',
  monthlyMinAvailablePercent: 'monthly',
  balance: 'balance',
}

function settingsReadoutOf(id: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const cell of cardOf(id).querySelectorAll('[data-thr-cell]')) {
    const dimension = COLUMN_OF_FIELD[cell.getAttribute('data-thr-cell') ?? '']
    if (dimension === undefined) continue
    out[dimension] = cell.querySelector('[data-thr-value]')?.textContent ?? ''
  }
  return out
}

function windowTextsOf(scope: Element): Record<string, string> {
  const out: Record<string, string> = {}
  for (const cell of scope.querySelectorAll('[data-window]')) {
    const value = cell.querySelector('b')
    if (value === null) continue
    out[cell.getAttribute('data-window') ?? ''] = value.textContent ?? ''
  }
  return out
}

function stripReason(): string {
  const node = stripRoot().querySelector('[data-strip-reason]')
  if (node === null) throw new Error('额度条没有原因位（data-strip-reason 缺失）')
  return node.textContent ?? ''
}

function dialogNoteOf(id: string): string {
  const node = dialogItemOf(id).querySelector('[data-dialog-note]')
  if (node === null) throw new Error(`详情段 ${id} 没有原因位（data-dialog-note 缺失）`)
  return node.textContent ?? ''
}

describe('10.2 损坏态自动恢复 · 三面', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    cleanup()
    setCostPanelStore(undefined)
    vi.useRealTimers()
  })

  it('C1 只靠一次轮询恢复：三面同时脱离损坏态，且恢复路径没有任何写请求', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')])
    // 损坏态：provider 不在发现结果里，host 也没发过请求（读数位 = `disabled` 占位）。
    chain.setDiscovered([])
    chain.setQuota('inst-a', disabledQuota())

    await act(async () => {
      chain.store.start()
      await vi.advanceTimersByTimeAsync(0)
    })
    mountFaces(chain)
    openDetail()

    expect(cardOf('inst-a').getAttribute('data-broken')).toBe('true')
    expect(cardOf('inst-a').querySelector('[data-head-part="broken"]')?.textContent).toBe(BROKEN)
    expect(cardOf('inst-a').querySelector(`[data-instance-broken-note="inst-a"]`)?.textContent).toBe(BROKEN_NOTE)
    expect(settingsReadoutOf('inst-a')).toEqual({ rolling: DASH, weekly: DASH, monthly: DASH })

    expect(dialogItemOf('inst-a').getAttribute('data-dialog-broken')).toBe('true')
    expect(dialogItemOf('inst-a').querySelector('[data-dialog-broken-badge]')?.textContent).toBe(BROKEN)

    expect(windowTextsOf(stripRoot())).toEqual({})
    expect(stripReason()).toBe(DASH)

    // ② 恢复：DSH 侧把 provider 加回（发现结果变化）+ host 下一轮取数成功。
    chain.setDiscovered(['opencode-go'])
    chain.setQuota('inst-a', threeWindows(8))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(REFRESH_MS)
    })

    expect(cardOf('inst-a').getAttribute('data-broken')).toBe('false')
    expect(cardOf('inst-a').querySelector('[data-head-part="broken"]')).toBeNull()
    expect(cardOf('inst-a').querySelector(`[data-instance-broken-note="inst-a"]`)).toBeNull()
    expect(dialogItemOf('inst-a').getAttribute('data-dialog-broken')).toBe('false')
    expect(dialogItemOf('inst-a').querySelector('[data-dialog-broken-badge]')).toBeNull()

    const settings = settingsReadoutOf('inst-a')
    const strip = windowTextsOf(stripRoot())
    const dialog = windowTextsOf(dialogItemOf('inst-a'))
    expect(settings).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(strip).toEqual(settings)
    expect(dialog).toEqual(settings)

    const requests = chain.requests()
    expect(requests.length).toBeGreaterThan(0)
    expect(requests.filter((entry) => entry.method !== 'GET')).toEqual([])
    expect(requests.filter((entry) => entry.url.includes('/instances'))).toEqual([])
    expect(chain.persisted()).toEqual([percentInstance('inst-a', '个人')])
  })

  it('C2 恢复瞬间（已被发现但本轮尚未取到数）：三面一致写破折号，不出数值也不出旧值', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')])
    // host 侧：实例已**不是**损坏态（在发现结果里），但这一轮还没取到数 → 读数仍是
    // `disabled` 占位（上一轮损坏时留下的那一条）。这是恢复与取数之间的真实时间窗。
    chain.setDiscovered(['opencode-go'])
    chain.setQuota('inst-a', disabledQuota())
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(cardOf('inst-a').getAttribute('data-broken')).toBe('false')
    expect(cardOf('inst-a').querySelector('[data-head-part="broken"]')).toBeNull()
    expect(dialogItemOf('inst-a').getAttribute('data-dialog-broken')).toBe('false')

    expect(settingsReadoutOf('inst-a')).toEqual({ rolling: DASH, weekly: DASH, monthly: DASH })
    expect(stripReason()).toBe(DASH)
    expect(dialogNoteOf('inst-a')).toBe(DASH)

    const readoutTexts = [
      Object.values(settingsReadoutOf('inst-a')).join('|'),
      Object.values(windowTextsOf(stripRoot())).join('|'),
      dialogNoteOf('inst-a'),
    ]
    for (const text of readoutTexts) {
      expect(text).not.toMatch(/\d/)
    }
  })

  it('C3 零写配置：损坏 → 恢复全程实例快照的凭据引用与阈值逐字不变', async () => {
    const seed = percentInstance('inst-a', '个人')
    const chain = bootChain([seed])
    chain.setDiscovered([])
    chain.setQuota('inst-a', disabledQuota())
    await chain.store.reload()
    mountFaces(chain)

    const afterBroken = chain.requests()
    expect(afterBroken.filter((entry) => entry.method !== 'GET')).toEqual([])

    // 恢复一轮（发现结果 + 读数一起变，等价于 host 下一轮 tick 自己完成取数）。
    chain.setDiscovered(['opencode-go'])
    chain.setQuota('inst-a', threeWindows(8))
    await chain.store.reload()

    const all = chain.requests()
    expect(all.filter((entry) => entry.method !== 'GET')).toEqual([])
    expect(all.filter((entry) => entry.url.includes('/instances'))).toEqual([])
    // 落盘面逐字不变：关联 provider / 额度类型 / 阈值都在（恢复不得改写实例配置）。
    expect(chain.persisted()).toEqual([seed])
    expect(chain.persisted()[0]?.sourceProviderId).toBe(seed.sourceProviderId)
    expect(chain.persisted()[0]?.kind).toBe(seed.kind)
    expect(chain.persisted()[0]?.thresholds).toEqual(seed.thresholds)
  })
})

describe('14.3 损坏态只跟随「存在」集合（凭据不参与判定）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    cleanup()
    setCostPanelStore(undefined)
    vi.useRealTimers()
  })

  it('C11 provider 仍在配置里、凭据被移除 → 三面都不损坏且读数照常；候选表与说明行同源', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')])
    chain.setDiscovered(['opencode-go'])
    chain.setCredential([])
    chain.setQuota('inst-a', threeWindows(8))
    await act(async () => {
      chain.store.start()
      await vi.advanceTimersByTimeAsync(0)
    })
    mountFaces(chain)
    openDetail()

    // ① host 侧三处读同一份发现结果：候选表不含它、不可选条目说明「凭据不可解析」、
    const state = chain.store.getState()
    expect(state.providerCandidates).toEqual([])
    expect(state.providerUnavailable).toEqual([
      { providerId: 'opencode-go', label: 'OpenCode Go', reason: 'no-credentials' },
    ])
    expect(state.instances[0]?.broken).toBe(false)

    expect(cardOf('inst-a').getAttribute('data-broken')).toBe('false')
    expect(cardOf('inst-a').querySelector('[data-head-part="broken"]')).toBeNull()
    expect(cardOf('inst-a').querySelector(`[data-instance-broken-note="inst-a"]`)).toBeNull()
    expect(dialogItemOf('inst-a').getAttribute('data-dialog-broken')).toBe('false')
    expect(dialogItemOf('inst-a').querySelector('[data-dialog-broken-badge]')).toBeNull()

    const settings = settingsReadoutOf('inst-a')
    expect(settings).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(windowTextsOf(stripRoot())).toEqual(settings)
    expect(windowTextsOf(dialogItemOf('inst-a'))).toEqual(settings)
  })

  it('C12 通道从 DSH 配置里移除 → 三面同时转为损坏态（凭据还在也没用）', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')])
    // 凭据面还在，但「存在」集合空了：唯一判据是存在集合，故仍判损坏。
    chain.setDiscovered([])
    chain.setCredential(['opencode-go'])
    chain.setQuota('inst-a', disabledQuota())
    await act(async () => {
      chain.store.start()
      await vi.advanceTimersByTimeAsync(0)
    })
    mountFaces(chain)
    openDetail()

    expect(chain.store.getState().instances[0]?.broken).toBe(true)
    expect(cardOf('inst-a').getAttribute('data-broken')).toBe('true')
    expect(cardOf('inst-a').querySelector(`[data-instance-broken-note="inst-a"]`)?.textContent).toBe(BROKEN_NOTE)
    expect(dialogItemOf('inst-a').getAttribute('data-dialog-broken')).toBe('true')
    expect(windowTextsOf(stripRoot())).toEqual({})
    expect(stripReason()).toBe(DASH)
  })
})
