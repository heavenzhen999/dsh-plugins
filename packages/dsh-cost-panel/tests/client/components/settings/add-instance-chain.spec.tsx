/**
 * 新增实例的**跨层链路**：真实路由（`makeRoutes` + 真实写缝）× 真实 REST client × 真实 store × 真实设置卡，故「确认后列表恰加一」「空名的落库名由端点追加序号」「卡面名取反弹回来的 `label`」只能在这里被观察到。
 *
 * @module dsh-cost-panel/tests/client/components/settings/add-instance-chain
 */
// @vitest-environment jsdom
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { SHELL_TEXT_ZH, type ConfigCardActions, type ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues, ConfigProviderInstance } from '../../../../src/shared/types/index.ts'
import { CHANNEL_LABELS, PROVIDER_LABELS } from '../../../../src/shared/constants.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import { zh } from '../../../../src/client/i18n/index.ts'
import { makeRoutes } from '../../../../src/host/routes/index.ts'
import { createConfigProvidersWriter } from '../../../../src/host/behaviors/config-write.ts'
import type { CostPanelRoutesDeps } from '../../../../src/host/routes/route-face.ts'
import { createApiClient, type ApiClient } from '../../../../src/client/behaviors/api.ts'
import { createCostPanelStore, setCostPanelStore, type CostPanelStore } from '../../../../src/client/behaviors/store.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import type { WebRoute } from '../../../stubs/dsh-host-webserver.ts'

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

const DEEPSEEK = PROVIDER_LABELS.deepseek ?? 'deepseek'

const CHANNEL = CHANNEL_LABELS.deepseek ?? 'deepseek'

function existingInstance(id: string, label: string): ConfigProviderInstance {
  return {
    id,
    label,
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
  }
}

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
  /** 写缝落盘后的 `configProviders` 现值（= 宿主侧磁盘语义的替身）。 */
  persisted(): ConfigProviderInstance[]
}

/** 起一条真实链路；宿主侧只有领域存储写面与 node:http 形状两处替身，`fetch` 是**管道**而非替身，故 client 侧仍走真实 api 管道。 */
function bootChain(seed: readonly ConfigProviderInstance[] = []): Chain {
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
      activeChannels: [{ id: 'deepseek', baseUrl: null, account: false }],
    }),
    getCredentialState: (providerId) => ({
      configured: providerId === 'deepseek',
      ref: `env:${providerId}`,
      source: 'env',
      masked: 'sk-***0000',
      writable: true,
    }),
    getBalances: () => [],
    refreshNow: async () => [],
    refreshProvider: async () => [],
    writeConfigProviders: createConfigProvidersWriter({ store: writeStore }),
    // 确定性 id：两轮创建的 id 必须可区分且可预期（真实实现是随机 UUID）。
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
  return { store, api, persisted: () => structuredClone(instances) }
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

function mountCard(api: ApiClient): void {
  render(<SettingsCard state={cardState()} actions={NOOP_ACTIONS} api={api} t={t} />)
}

function listOf(): HTMLElement {
  const list = document.querySelector<HTMLElement>('[data-instance-list]')
  if (list === null) throw new Error('实例列表区域未渲染')
  return list
}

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
    // 入口行内部按行内顺序展开：末位仍是入口行，行首是手动新增入口。
    const members = element.hasAttribute('data-instance-actions') ? [...element.children] : [element]
    return members.flatMap((member) => {
      const tag = tagOf(member)
      return tag === null ? [] : [tag]
    })
  })
}

function cardOf(id: string): HTMLElement {
  const card = document.querySelector<HTMLElement>(`[data-instance="${id}"]`)
  if (card === null) throw new Error(`实例卡 ${id} 未渲染`)
  return card
}

function displayedLabelOf(id: string): string {
  const input = cardOf(id).querySelector<HTMLInputElement>(`[data-instance-label="${id}"] input`)
  return input?.value ?? ''
}

/**
 * 走一轮完整的新增：新增行 → 两级都选 DeepSeek → 确认 → 等弹窗关闭。
 * 关窗是这条链路的终点信号：设置卡「先落盘、再重读、最后关窗」，故弹窗消失时 `/state` 的反弹已经落进 store。
 */
async function createOnce(): Promise<void> {
  const add = document.querySelector('[data-instance-add]')
  if (add === null) throw new Error('新增行未渲染')
  fireEvent.click(add)

  const dialog = screen.getByRole('dialog')
  for (const [testId, name] of [
    ['add-dialog-provider', CHANNEL],
    ['add-dialog-kind', DEEPSEEK],
  ] as const) {
    fireEvent.click(within(dialog).getByTestId(testId))
    fireEvent.click(screen.getByRole('menuitem', { name }))
  }

  const confirm = dialog.querySelector<HTMLButtonElement>('[data-add-dialog-action="confirm"]')
  if (confirm === null) throw new Error('确认钮未渲染')
  expect(confirm.disabled).toBe(false)
  fireEvent.click(confirm)
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull()
  })
}

describe('6.3 确认新增的跨层链路（需求 1.1 / 1.2 / 1.3）', () => {
  it('N1 确认后列表长度恰加一，新卡落在卡片序列末位，卡面名与落库名逐字相同', async () => {
    const chain = bootChain([existingInstance('inst-a', '主订阅'), existingInstance('inst-b', '备用')])
    await chain.store.reload()
    mountCard(chain.api)

    const before = chain.store.getState().instances.length
    expect(before).toBe(2)
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(before)

    await createOnce()

    const after = chain.store.getState().instances
    expect(after).toHaveLength(before + 1)
    // 先断「末位那一张存在」：不经过 `expect` 的守卫会让失败变成 TypeError 而不是 AssertionError，变异实验里就分不清断言没命中还是代码崩了。
    expect(after[after.length - 1]).toBeDefined()
    const created = after[after.length - 1]
    if (created === undefined) throw new Error('新增后 store 里没有实例')
    expect(created.id).toBe('inst-1')
    expect(after.slice(0, before).map((instance) => [instance.id, instance.label])).toEqual([
      ['inst-a', '主订阅'],
      ['inst-b', '备用'],
    ])

    // ② 新卡在**卡片序列末位**、新增行仍是整体末位（绝对顺序，不是「存在某个新 id」）。
    const order = entryOrderOf(listOf())
    expect(order).toEqual([...after.map((instance) => instance.id), '<add>', '<quick-add>'])
    expect(order[order.length - 3]).toBe(created.id)
    expect(listOf().querySelectorAll('[data-instance]')).toHaveLength(before + 1)

    // ③ 三段同源：写缝落盘值 = store 反弹值 = 卡面显示名（client 不参与命名，名一律来自落库）。
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-a', 'inst-b', created.id])
    expect(chain.persisted()[2]?.label).toBe(DEEPSEEK)
    expect(created.label).toBe(DEEPSEEK)
    expect(displayedLabelOf(created.id)).toBe(DEEPSEEK)
  })

  it('N2 空名连续两轮创建同 provider 实例：每轮各加一张，第二张默认名 = 第一张 + 「 2」', async () => {
    const chain = bootChain()
    await chain.store.reload()
    mountCard(chain.api)

    await createOnce()
    const firstRound = chain.store.getState().instances
    expect(firstRound).toHaveLength(1)
    expect(firstRound[0]).toBeDefined()
    const first = firstRound[0]
    if (first === undefined) throw new Error('第一轮没有落出实例')
    expect(first.label).toBe(DEEPSEEK)

    await createOnce()
    const secondRound = chain.store.getState().instances
    expect(secondRound).toHaveLength(firstRound.length + 1)
    expect(secondRound[1]).toBeDefined()
    const second = secondRound[1]
    if (second === undefined) throw new Error('第二轮没有落出实例')
    expect(second.id).not.toBe(first.id)

    expect(second.label).not.toBe(first.label)
    expect(second.label).toBe(`${first.label} 2`)
    expect(second.label.startsWith(first.label)).toBe(true)

    // ③ 落库值与卡面显示名同源：两张卡的显示名逐字等于落库名，且顺序 = store 顺序。
    expect(chain.persisted().map((instance) => instance.label)).toEqual([first.label, second.label])
    expect(entryOrderOf(listOf())).toEqual([first.id, second.id, '<add>', '<quick-add>'])
    expect(displayedLabelOf(first.id)).toBe(first.label)
    expect(displayedLabelOf(second.id)).toBe(second.label)
    expect(listOf().lastElementChild?.hasAttribute('data-instance-actions')).toBe(true)
    expect(listOf().lastElementChild?.firstElementChild?.hasAttribute('data-instance-add')).toBe(true)
  })
})
