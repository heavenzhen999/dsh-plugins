/**
 * 同一实例在**三面**上的一致：设置卡 / 额度条挂载面 / 详情弹层，三面取自同一条生产链（`/state` → store → 各面投影）。
 *
 * 失败原因的落点口径：与「有没有数」有关的结论三面同值（数值逐字相同 / 无数据一律 `—`）；失败原因文案只在额度条与详情两处逐字相同（同出 `stripReadoutOf`）；档位色只在有该槽位的两面出，设置卡按设计稿不染色。
 *
 * 判别力（勿削弱）：三面互比，不各自比字面量；每条用例另留一条字面量锚防「三处同错」。`beforeEach` 把 `document.hidden` 固定为 `true`，挂载面据此把 `carouselMs` 压成 `0`，否则 5s 轮播定时器在慢机上前进一次就能把断言翻面。
 */
// @vitest-environment jsdom
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { SHELL_TEXT_ZH, type ConfigCardActions, type ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues, ConfigProviderInstance } from '../src/shared/types/index.ts'
import { CONFIG_DEFAULTS } from '../src/shared/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../src/shared/config-runtime.ts'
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
import stripCss from '../src/client/components/panels/instance-strip-card.module.css'
import settingsCss from '../src/client/components/settings/settings-card.module.css'
import { toneClassOf } from '../src/client/components/panels/instance-strip-card.tsx'
import type { WebRoute } from './stubs/dsh-host-webserver.ts'

/**
 * 档位取色函数装一层 spy（`toneClassOf` = 详情弹层从额度条模块引的那个取色函数）。
 * C2b 用它做**不依赖任何类名**的结构判据：设置卡这一面渲染时不调用取色函数。
 */
vi.mock('../src/client/components/panels/instance-strip-card.tsx', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/client/components/panels/instance-strip-card.tsx')>()
  return { ...actual, toneClassOf: vi.fn(actual.toneClassOf) }
})

beforeEach(() => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
})

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

const DASH = zh[KEY.panelUnavailable]
const FAILED = zh[KEY.panelError]
const CURRENCY_CNY = zh[KEY.chipCurrencyCNY]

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

/** 请求替身：真可迭代的 body 流 + 方法/URL/loopback 三元组（与宿主路由前置守卫同形）。 */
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

/** 按 URL 选路由（exact 先命中，与宿主两张表的匹配顺序一致）。 */
function routeFor(routes: readonly WebRoute[], url: string): WebRoute {
  const path = url.split('?')[0] ?? url
  const exact = routes.find((route) => route.kind === 'exact' && route.path === path)
  if (exact !== undefined) return exact
  const prefix = routes.find((route) => route.kind === 'prefix' && path.startsWith(`${route.path}/`))
  if (prefix === undefined) throw new Error(`route not registered: ${url}`)
  return prefix
}

interface Chain {
  store: CostPanelStore
  api: ApiClient
  /** host 侧本轮取数结果的替身：`/state` 与 `/refresh` 都从这里取读数。 */
  setQuota(instanceId: string, quota: InstanceQuotaView): void
  persisted(): ConfigProviderInstance[]
}

/**
 * 起一条真实链路：`makeRoutes` × `createApiClient` × `createCostPanelStore`。
 * `seed` 是「磁盘」上已存在的实例，`quotas` 是逐实例读数表（`/state` 与 `/refresh` 都从这里取）。
 */
function bootChain(seed: readonly ConfigProviderInstance[], quotas: Map<string, InstanceQuotaView>): Chain {
  let instances: ConfigProviderInstance[] = structuredClone([...seed])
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
      refreshMs: 300_000,
      route: { entries: [], limitModeByInstance: {} },
    }),
    getActive: () => ({
      activeRoutes: ['deepseek-official'],
      activeChannels: [
        { id: 'deepseek', baseUrl: null, account: false },
        { id: 'opencode-go', baseUrl: null, account: false },
      ],
    }),
    getCredentialState: (providerId) => ({
      configured: providerId === 'deepseek' || providerId === 'opencode-go',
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
    const raw = init?.body
    const captured = await exchange({
      method: init?.method ?? 'GET',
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
    setQuota: (instanceId, quota) => {
      quotas.set(instanceId, quota)
    },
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
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
  }
}

function amountInstance(id: string, label: string): ConfigProviderInstance {
  return {
    id,
    label,
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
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

function mountSettingsCard(chain: Chain): void {
  render(<SettingsCard state={cardState()} actions={NOOP_ACTIONS} api={chain.api} t={t} />)
}

/**
 * 只渲染 Sidebar 额度条这一面：`quotaOf` 用生产同一个函数（`instanceReadingOf`）与同一份 store 快照，
 * 不在用例里复写「按 id 查一条读数」的逻辑——否则本文件量的是用例的接线而不是实现的接线。
 */
function mountStrip(chain: Chain): void {
  render(
    <SidebarStripPanel
      wide
      t={t}
      getStore={() => chain.store}
      quotaOf={(instanceId) => instanceReadingOf(t, chain.store.getState().instances, instanceId)}
    />,
  )
}

function mountFaces(chain: Chain): void {
  mountSettingsCard(chain)
  mountStrip(chain)
}

function openDetail(): void {
  fireEvent.click(stripRoot())
  if (document.querySelector('[role="dialog"][aria-modal="true"]') === null) {
    throw new Error('详情弹层没有打开（宿主弹窗节点缺失）')
  }
}

const COLUMN_OF_FIELD: Record<string, string> = {
  rollingMinAvailablePercent: 'rolling',
  weeklyMinAvailablePercent: 'weekly',
  monthlyMinAvailablePercent: 'monthly',
  balance: 'balance',
}

function cardIds(): string[] {
  return [...document.querySelectorAll('[data-instance-list] [data-instance]')].map(
    (node) => node.getAttribute('data-instance') ?? '',
  )
}

function cardOf(id: string): Element {
  const card = document.querySelector(`[data-instance="${id}"]`)
  if (card === null) throw new Error(`设置卡没渲染出实例 ${id}`)
  return card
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

function settingsCellOf(id: string, field: string): Element {
  const cell = cardOf(id).querySelector(`[data-thr-cell="${field}"] [data-thr-value]`)
  if (cell === null) throw new Error(`设置卡 ${id} 没有 ${field} 的当前值格`)
  return cell
}

function stripRoot(): HTMLElement {
  const node = document.querySelector<HTMLElement>('[data-strip="quota"]')
  if (node === null) throw new Error('槽位里没有额度条（data-strip="quota" 缺失）')
  return node
}

function stripInstanceId(): string {
  return stripRoot().getAttribute('data-instance-id') ?? ''
}

function stripCount(): number {
  return Number(stripRoot().getAttribute('data-instance-count') ?? '0')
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

function windowToneKeysOf(scope: Element): Record<string, string> {
  const out: Record<string, string> = {}
  for (const cell of scope.querySelectorAll('[data-window]')) {
    const value = cell.querySelector('b')
    if (value === null) continue
    out[cell.getAttribute('data-window') ?? ''] = `${value.getAttribute('data-window-tone') ?? ''}|${value.className}`
  }
  return out
}

function stripReason(): string {
  const node = stripRoot().querySelector('[data-strip-reason]')
  if (node === null) throw new Error('额度条没有原因位（data-strip-reason 缺失）')
  return node.textContent ?? ''
}

function dialogItemIds(): string[] {
  return [...document.querySelectorAll('[data-dialog-item]')].map((node) => node.getAttribute('data-dialog-item') ?? '')
}

function dialogItemOf(id: string): Element {
  const item = document.querySelector(`[data-dialog-item="${id}"]`)
  if (item === null) throw new Error(`详情弹层没渲染出实例 ${id}`)
  return item
}

function dialogNoteOf(id: string): string {
  const node = dialogItemOf(id).querySelector('[data-dialog-note]')
  if (node === null) throw new Error(`详情段 ${id} 没有原因位（data-dialog-note 缺失）`)
  return node.textContent ?? ''
}

function stripDot(): string {
  return stripRoot().querySelector('[data-dot-state]')?.getAttribute('data-dot-state') ?? ''
}

function dialogDotOf(id: string): string {
  return dialogItemOf(id).querySelector('[data-dialog-dot]')?.getAttribute('data-dialog-dot') ?? ''
}

describe('10.1 同一状态下三面显示同一结论', () => {
  it('C1 订阅窗口类：设置卡当前值列 / 额度条 / 详情段的窗口值逐字相同', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')], new Map([['inst-a', threeWindows(8)]]))
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    const settings = settingsReadoutOf('inst-a')
    const strip = windowTextsOf(stripRoot())
    const dialog = windowTextsOf(dialogItemOf('inst-a'))

    expect(strip).toEqual(settings)
    expect(dialog).toEqual(settings)
    expect(settings).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
  })

  it('C2 订阅窗口类：档位与色档在条 / 详情两面逐字相同，设置卡按设计稿不染色', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')], new Map([['inst-a', threeWindows(8)]]))
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    // 首列 8% 低于默认下限 20% → 档位 `warn`（条与详情必须是同一档，不是一暖一红）。
    expect(stripDot()).toBe('warn')
    expect(dialogDotOf('inst-a')).toBe(stripDot())
    expect(windowToneKeysOf(dialogItemOf('inst-a'))).toEqual(windowToneKeysOf(stripRoot()))

    // 设置卡不染色：判据取**设置卡自己模块**的类名集合、**逐字相等**而不是跨模块 `not.toContain`——两个 CSS module 的哈希不同域，跨模块比恒真。
    const cell = settingsCellOf('inst-a', 'rollingMinAvailablePercent')
    expect([...cell.classList]).toEqual([settingsCss.readoutValue])
    expect(cell.hasAttribute('data-window-tone')).toBe(false)
    expect(cell.getAttribute('style')).toBeNull()
    expect(cardOf('inst-a').querySelectorAll('[data-window-tone]')).toHaveLength(0)
    expect(cell.className).not.toContain(stripCss.quotaValue)
    expect(windowTextsOf(stripRoot()).rolling).toBe(cell.textContent)
  })

  it('C2b 设置卡这一面不经过档位取色函数（结构判据，不依赖任何类名）', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')], new Map([['inst-a', threeWindows(8)]]))
    await chain.store.reload()

    const spy = vi.mocked(toneClassOf)
    spy.mockClear()
    mountSettingsCard(chain)
    expect(settingsReadoutOf('inst-a').rolling).toBe('8%')
    expect(spy).toHaveBeenCalledTimes(0)

    // 对照：同一个 spy 在条 / 详情那一侧确实被调用过，否则「0 次」只说明这个函数没人调，
    mountStrip(chain)
    openDetail()
    expect(spy.mock.calls.length).toBeGreaterThan(0)
  })
})

describe('10.1 取数失败时三面显示同一失败结论', () => {
  it('C3 条与详情的原因文案逐字相同；设置卡三格写设计稿的无数据口径，不写 0', async () => {
    const chain = bootChain(
      [percentInstance('inst-a', '个人')],
      new Map([['inst-a', { status: 'error', fetchedAt: 0 }]]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    const stripReasonText = stripReason()
    expect(stripReasonText).toBe(dialogNoteOf('inst-a'))
    // 字面锚：原因不是破折号兜底，而是 host 降级码对应的字典文案。
    expect(stripReasonText).toBe(FAILED)

    const settings = settingsReadoutOf('inst-a')
    expect(Object.values(settings)).toEqual([DASH, DASH, DASH])
    for (const value of [
      ...Object.values(settings),
      ...Object.values(windowTextsOf(stripRoot())),
      ...Object.values(windowTextsOf(dialogItemOf('inst-a'))),
    ]) {
      expect(value).not.toMatch(/\d/)
    }
    expect(stripDot()).toBe('idle')
    expect(dialogDotOf('inst-a')).toBe(stripDot())
  })

  it('C3b 加载中（上一次成功的窗口位仍在）：三面都不把旧数值当成本轮读数', async () => {
    // 真实形态：本轮在飞、`windows` 保留上一次成功的三窗口值。三面必须一律写破折号——
    const chain = bootChain(
      [percentInstance('inst-a', '个人')],
      new Map([
        [
          'inst-a',
          {
            status: 'loading',
            fetchedAt: Date.UTC(2026, 10, 17, 6, 5),
            windows: [
              { dimension: 'rolling', remainingPercent: 72 },
              { dimension: 'weekly', remainingPercent: 57 },
              { dimension: 'monthly', remainingPercent: 33 },
            ],
          },
        ],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    const settings = settingsReadoutOf('inst-a')
    const strip = windowTextsOf(stripRoot())
    const dialog = windowTextsOf(dialogItemOf('inst-a'))

    expect(strip).toEqual(settings)
    expect(dialog).toEqual(settings)
    // ② 字面锚：一个数字都不许落地（旧的 72 / 57 / 33 不得冒充本轮读数）。
    expect(settings).toEqual({ rolling: DASH, weekly: DASH, monthly: DASH })
    for (const value of [...Object.values(strip), ...Object.values(dialog)]) {
      expect(value).not.toMatch(/\d/)
    }
  })

  it('C6 绝对金额类实例取数失败：设置卡写 `—`，原因在条与详情逐字相同，三面同结论', async () => {
    // 金额类通道（deepseek）的当前值列只有 `balance` 一列，且 host 上一次成功的金额仍
    // 随读数带着（`remaining: 82.4`）——失败态下这个旧金额不得冒充本轮读数，否则设置卡
    const chain = bootChain(
      [amountInstance('inst-a', '官方')],
      new Map([
        ['inst-a', { status: 'error', fetchedAt: Date.UTC(2026, 10, 17, 6, 5), remaining: 82.4, currency: 'CNY' }],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(settingsReadoutOf('inst-a')).toEqual({ balance: DASH })
    // ② 失败原因在条与详情两处逐字相同，且是字典文案而不是破折号兜底。
    const stripReasonText = stripReason()
    expect(stripReasonText).toBe(dialogNoteOf('inst-a'))
    expect(stripReasonText).toBe(FAILED)
    expect(stripRoot().querySelectorAll('[data-window]')).toHaveLength(0)
    expect(dialogItemOf('inst-a').querySelectorAll('[data-window]')).toHaveLength(0)
    for (const value of [...Object.values(settingsReadoutOf('inst-a')), stripReasonText]) {
      expect(value).not.toMatch(/\d/)
    }
    expect(stripDot()).toBe('idle')
    expect(dialogDotOf('inst-a')).toBe(stripDot())
  })
})

describe('10.1 单实例失败只影响该实例', () => {
  it('C4a 首条失败 + 次条正常：失败实例在三面同为无数据结论，正常实例在设置卡与详情同值', async () => {
    const chain = bootChain(
      [percentInstance('inst-a', '个人'), percentInstance('inst-b', '团队')],
      new Map([
        ['inst-a', { status: 'error', fetchedAt: 0 }],
        ['inst-b', threeWindows(8)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(stripInstanceId()).toBe('inst-a')
    expect(stripReason()).toBe(dialogNoteOf('inst-a'))
    expect(Object.values(settingsReadoutOf('inst-a'))).toEqual([DASH, DASH, DASH])
    expect(windowTextsOf(dialogItemOf('inst-b'))).toEqual(settingsReadoutOf('inst-b'))
    expect(settingsReadoutOf('inst-b')).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(stripCount()).toBe(2)
    expect(cardIds()).toEqual(['inst-a', 'inst-b'])
    expect(dialogItemIds()).toEqual(['inst-a', 'inst-b'])
  })

  it('C4b 正常那条排首位：同一实例在条 / 设置卡 / 详情三面取值与档位逐字相同', async () => {
    const chain = bootChain(
      [percentInstance('inst-b', '团队'), percentInstance('inst-a', '个人')],
      new Map([
        ['inst-a', { status: 'error', fetchedAt: 0 }],
        ['inst-b', threeWindows(8)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(stripInstanceId()).toBe('inst-b')
    const settings = settingsReadoutOf('inst-b')
    expect(windowTextsOf(stripRoot())).toEqual(settings)
    expect(windowTextsOf(dialogItemOf('inst-b'))).toEqual(settings)
    expect(dialogDotOf('inst-b')).toBe(stripDot())
    expect(Object.values(settingsReadoutOf('inst-a'))).toEqual([DASH, DASH, DASH])
    expect(dialogNoteOf('inst-a')).toBe(FAILED)
  })
})

describe('10.1 新增与删除各触发一次刷新后三面同步', () => {
  it('C5 新增 → 一次刷新三面同加一条；删除 → 一次刷新三面同减一条且读数同值', async () => {
    const chain = bootChain([percentInstance('inst-a', '个人')], new Map([['inst-a', threeWindows(8)]]))
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(cardIds()).toEqual(['inst-a'])
    expect(stripCount()).toBe(1)
    expect(dialogItemIds()).toEqual(['inst-a'])

    await chain.api.createInstance({ sourceProviderId: 'deepseek', kind: 'deepseek' })
    chain.setQuota('inst-1', {
      status: 'ok',
      fetchedAt: Date.UTC(2026, 10, 17, 7, 30),
      remaining: 82.4,
      currency: 'CNY',
    })
    await act(async () => {
      await chain.store.refreshNow()
    })

    expect(cardIds()).toEqual(['inst-a', 'inst-1'])
    expect(stripCount()).toBe(2)
    expect(dialogItemIds()).toEqual(['inst-a', 'inst-1'])
    expect(windowTextsOf(dialogItemOf('inst-1'))).toEqual(settingsReadoutOf('inst-1'))
    expect(settingsReadoutOf('inst-1')).toEqual({ balance: `${CURRENCY_CNY}82.40` })
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-a', 'inst-1'])
    expect(chain.store.getState().instances.map((instance) => instance.id)).toEqual(['inst-a', 'inst-1'])

    await chain.api.removeInstance('inst-a')
    await act(async () => {
      await chain.store.refreshNow()
    })

    expect(cardIds()).toEqual(['inst-1'])
    expect(stripCount()).toBe(1)
    expect(dialogItemIds()).toEqual(['inst-1'])
    expect(stripInstanceId()).toBe('inst-1')
    const settings = settingsReadoutOf('inst-1')
    expect(windowTextsOf(stripRoot())).toEqual(settings)
    expect(windowTextsOf(dialogItemOf('inst-1'))).toEqual(settings)
    expect(settings).toEqual({ balance: `${CURRENCY_CNY}82.40` })
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-1'])
  })
})

// 20.1 同 provider 多实例 · 三面一致性与独立阈值的回归断言（2.7 / 7.1 / 7.2）

/**
 * 同 provider（`opencode-go`）的一张实例，可覆盖阈值。
 *
 * 两张这样的实例在 `sourceProviderId` / `kind` 上完全相同——按 2.7，它们的凭据与读数
 * 来自同一份，差异只许出现在名称与阈值上。本节的用例把这条口径钉成断言。
 *
 * @param id - 实例 id。
 * @param label - 实例名。
 * @param overrides - 要覆盖的三窗口阈值（省略 = 全用缺省值）。
 * @returns 一张同 provider 的实例。
 */
function sameProviderInstance(
  id: string,
  label: string,
  overrides: Partial<ConfigProviderInstance['thresholds']> = {},
): ConfigProviderInstance {
  return { ...percentInstance(id, label), thresholds: { ...DEFAULT_QUOTA_CONFIG, ...overrides } }
}

describe('20.1 同 provider 多实例：各实例三面同结论、阈值各自独立', () => {
  it('D1 每张实例自己的三面逐字相同，档位各按自己的阈值判', async () => {
    const chain = bootChain(
      [
        sameProviderInstance('inst-a', '个人'),
        sameProviderInstance('inst-b', '团队', { rollingMinAvailablePercent: 5 }),
      ],
      new Map([
        ['inst-a', threeWindows(8)],
        // 两张实例喂同一份读数只是为了对齐阈值判档的对照组；读数粒度是实例（9.1 的既有契约），
        // 同 provider 是否同值取决于凭据是否同源，本用例不对跨实例数值作断言。
        ['inst-b', threeWindows(8)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    const settingsA = settingsReadoutOf('inst-a')
    const settingsB = settingsReadoutOf('inst-b')
    const dialogA = windowTextsOf(dialogItemOf('inst-a'))
    const dialogB = windowTextsOf(dialogItemOf('inst-b'))

    expect(stripInstanceId()).toBe('inst-a')
    expect(windowTextsOf(stripRoot())).toEqual(settingsA)
    expect(dialogA).toEqual(settingsA)
    // ② 另一张实例自己的三面也自洽；跨实例的数值关系不作约定（凭据是否同源属凭据面）。
    expect(dialogB).toEqual(settingsB)
    expect(settingsA).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(dialogDotOf('inst-a')).toBe('warn')
    expect(dialogDotOf('inst-b')).toBe('ok')
    expect(dialogDotOf('inst-a')).toBe(stripDot())
  })

  it('D2 条上轮播位落到第二张时，三面读的仍是它自己那份读数，不串到同 provider 的另一张', async () => {
    // 本节唯一一处刻意给两张实例**不同**读数：同 provider 的读数长期自然相等，但读数粒度
    // 是实例（9.1 的既有契约），不会因为 provider 相同就合并成一份。分开喂只是为了把
    const chain = bootChain(
      [
        sameProviderInstance('inst-b', '团队', { rollingMinAvailablePercent: 5 }),
        sameProviderInstance('inst-a', '个人'),
      ],
      new Map([
        ['inst-a', threeWindows(8)],
        ['inst-b', threeWindows(52)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(stripInstanceId()).toBe('inst-b')
    const settingsA = settingsReadoutOf('inst-a')
    const settingsB = settingsReadoutOf('inst-b')

    expect(windowTextsOf(stripRoot())).toEqual(settingsB)
    expect(windowTextsOf(dialogItemOf('inst-b'))).toEqual(settingsB)
    expect(settingsB).toEqual({ rolling: '52%', weekly: '57%', monthly: '33%' })
    expect(settingsA).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(windowTextsOf(dialogItemOf('inst-a'))).toEqual(settingsA)
    expect(settingsB).not.toEqual(settingsA)
    expect(dialogDotOf('inst-b')).toBe('ok')
    expect(dialogDotOf('inst-a')).toBe('warn')
    expect(dialogDotOf('inst-b')).toBe(stripDot())
  })

  it('D3 同 provider 一张失败一张正常：失败只落在它自己三面，另一张照常出数值', async () => {
    const chain = bootChain(
      [sameProviderInstance('inst-a', '个人'), sameProviderInstance('inst-b', '团队')],
      new Map([
        ['inst-a', threeWindows(8)],
        ['inst-b', { status: 'error', fetchedAt: 0 }],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(Object.values(settingsReadoutOf('inst-b'))).toEqual([DASH, DASH, DASH])
    expect(dialogNoteOf('inst-b')).toBe(FAILED)
    for (const value of [
      ...Object.values(settingsReadoutOf('inst-b')),
      ...Object.values(windowTextsOf(dialogItemOf('inst-b'))),
    ]) {
      expect(value).not.toMatch(/\d/)
    }
    expect(dialogDotOf('inst-b')).toBe('idle')
    const settingsA = settingsReadoutOf('inst-a')
    expect(settingsA).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(windowTextsOf(stripRoot())).toEqual(settingsA)
    expect(windowTextsOf(dialogItemOf('inst-a'))).toEqual(settingsA)
    expect(stripDot()).toBe('warn')
    expect(dialogDotOf('inst-a')).toBe(stripDot())
  })

  it('D4 改一张的阈值不影响另一张：一次刷新后只有目标实例的判档翻面，两张读数逐字不变', async () => {
    const seedA = sameProviderInstance('inst-a', '个人')
    const seedB = sameProviderInstance('inst-b', '团队')
    const chain = bootChain(
      [seedA, seedB],
      new Map([
        ['inst-a', threeWindows(8)],
        ['inst-b', threeWindows(8)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(dialogDotOf('inst-a')).toBe('warn')
    expect(dialogDotOf('inst-b')).toBe('warn')
    const settingsBefore = settingsReadoutOf('inst-b')

    await chain.api.updateInstance('inst-a', {
      thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 5 },
    })
    await act(async () => {
      await chain.store.refreshNow()
    })

    expect(dialogDotOf('inst-a')).toBe('ok')
    expect(chain.persisted().find((instance) => instance.id === 'inst-a')?.thresholds).toEqual({
      ...DEFAULT_QUOTA_CONFIG,
      rollingMinAvailablePercent: 5,
    })
    expect(chain.persisted().find((instance) => instance.id === 'inst-b')).toEqual(seedB)
    expect(dialogDotOf('inst-b')).toBe('warn')
    expect(settingsReadoutOf('inst-b')).toEqual(settingsBefore)
    expect(settingsReadoutOf('inst-a')).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
    expect(settingsReadoutOf('inst-b')).toEqual({ rolling: '8%', weekly: '57%', monthly: '33%' })
  })

  it('D5 同 provider 下新增与删除：各一次刷新三面同步加减，其余实例逐字不变', async () => {
    const chain = bootChain(
      [
        sameProviderInstance('inst-a', '个人'),
        sameProviderInstance('inst-b', '团队', { rollingMinAvailablePercent: 5 }),
      ],
      new Map([
        ['inst-a', threeWindows(8)],
        ['inst-b', threeWindows(8)],
      ]),
    )
    await chain.store.reload()
    mountFaces(chain)
    openDetail()

    expect(cardIds()).toEqual(['inst-a', 'inst-b'])
    expect(stripCount()).toBe(2)
    expect(dialogItemIds()).toEqual(['inst-a', 'inst-b'])
    const beforeA = settingsReadoutOf('inst-a')
    const beforeB = settingsReadoutOf('inst-b')

    const created = await chain.api.createInstance({ sourceProviderId: 'opencode-go', kind: 'opencode-go' })
    const newId = created.instances[created.instances.length - 1]?.id ?? ''
    expect(newId).toBe('inst-1')
    chain.setQuota(newId, threeWindows(60))
    await act(async () => {
      await chain.store.refreshNow()
    })

    expect(cardIds()).toEqual(['inst-a', 'inst-b', 'inst-1'])
    expect(stripCount()).toBe(3)
    expect(dialogItemIds()).toEqual(['inst-a', 'inst-b', 'inst-1'])
    expect(settingsReadoutOf('inst-1')).toEqual({ rolling: '60%', weekly: '57%', monthly: '33%' })
    expect(windowTextsOf(dialogItemOf('inst-1'))).toEqual(settingsReadoutOf('inst-1'))
    expect(settingsReadoutOf('inst-a')).toEqual(beforeA)
    expect(settingsReadoutOf('inst-b')).toEqual(beforeB)

    await chain.api.removeInstance('inst-b')
    await act(async () => {
      await chain.store.refreshNow()
    })

    expect(cardIds()).toEqual(['inst-a', 'inst-1'])
    expect(stripCount()).toBe(2)
    expect(dialogItemIds()).toEqual(['inst-a', 'inst-1'])
    expect(stripInstanceId()).toBe('inst-a')
    expect(settingsReadoutOf('inst-a')).toEqual(beforeA)
    expect(windowTextsOf(stripRoot())).toEqual(beforeA)
    expect(windowTextsOf(dialogItemOf('inst-a'))).toEqual(beforeA)
    expect(settingsReadoutOf('inst-1')).toEqual({ rolling: '60%', weekly: '57%', monthly: '33%' })
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-a', 'inst-1'])
    expect(chain.store.getState().instances.map((instance) => instance.id)).toEqual(['inst-a', 'inst-1'])
  })
})
