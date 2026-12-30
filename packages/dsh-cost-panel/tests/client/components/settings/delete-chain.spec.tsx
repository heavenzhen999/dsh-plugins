/**
 * 删除流程与空态回归的**跨层链路**：真路由 × 真 REST client × 真 store × 真组件，宿主侧只有写缝落点与取数结果两处替身；判据是「删除自身触发一次重读」（请求计数）、「两处空态同帧」与「不半删除」的 `[卡数, 快照数, 落地数]` 等式。
 *
 * @module dsh-cost-panel/tests/client/components/settings/delete-chain
 */
// @vitest-environment jsdom
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { SHELL_TEXT_ZH, type ConfigCardActions, type ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues, ConfigProviderInstance } from '../../../../src/shared/types/index.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import { PATH_STATE, type InstanceQuotaView } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { makeRoutes } from '../../../../src/host/routes/index.ts'
import { createConfigProvidersWriter } from '../../../../src/host/behaviors/config-write.ts'
import type { CostPanelRoutesDeps } from '../../../../src/host/routes/route-face.ts'
import { createApiClient, type ApiClient } from '../../../../src/client/behaviors/api.ts'
import { createCostPanelStore, setCostPanelStore, type CostPanelStore } from '../../../../src/client/behaviors/store.ts'
import { instanceReadingOf } from '../../../../src/client/behaviors/instance-quota.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import { SidebarStripPanel } from '../../../../src/client/components/panels/sidebar-strip-panel.tsx'
import { fill } from '../../../../src/client/components/settings/settings-model.ts'
import type { WebRoute } from '../../../stubs/dsh-host-webserver.ts'

beforeEach(() => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
})

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

/** 写缝失败时宿主回的原因码（`host/routes/instance-item.ts` 的 `500 write-failed`）。 */
const WRITE_FAILED = 'write-failed'
const STATE_UNAVAILABLE = 'state-unavailable'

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

/** 链路句柄：真 store + 真 api 管道 + 请求计数 + 两处可注入的宿主故障。 */
interface Chain {
  store: CostPanelStore
  api: ApiClient
  /** 已发出的 `GET /state` 次数——「删除后有没有自动重读」的唯一可观察量。 */
  stateReads(): number
  deletes(): number
  deleteMisses(): number
  /** 写缝落盘后的实例数组（= 宿主侧磁盘语义的替身）。 */
  persisted(): ConfigProviderInstance[]
  /** 让下一次写盘失败（宿主回 `500 write-failed`，磁盘一个字节都不动）。 */
  failWrites(value: boolean): void
  failStateReads(value: boolean): void
}

/**
 * 起一条真实链路：`makeRoutes` × `createApiClient` × `createCostPanelStore`。
 * `seed` 顺序 = 配置顺序 = 三面渲染顺序；`quotas` 是逐实例读数表。
 */
function bootChain(seed: readonly ConfigProviderInstance[], quotas: Map<string, InstanceQuotaView>): Chain {
  let instances: ConfigProviderInstance[] = structuredClone([...seed])
  let seq = 0
  let stateReads = 0
  let deletes = 0
  let deleteMisses = 0
  let writeFails = false
  let stateFails = false

  /** 领域存储替身：写面只消费 `writeConfigProviders`；失败抛在赋值之前，`instances` 原样保留（写缝契约：抛错 = 一个字节都没写）。 */
  const writeStore = {
    async writeConfigProviders(next: ConfigProviderInstance[]): Promise<void> {
      if (writeFails) throw new Error('write rejected by host')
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
    const path = url.split('?')[0] ?? url
    if (method === 'GET' && path === PATH_STATE) {
      stateReads += 1
      // 重读失败：回与宿主同形的错误信封（`readErrorEnvelope` 据此解出 code）。
      if (stateFails) {
        return {
          ok: false,
          status: 500,
          json: async () => ({ error: { code: STATE_UNAVAILABLE } }),
        } as unknown as Response
      }
    }
    if (method === 'DELETE') deletes += 1
    const raw = init?.body
    const captured = await exchange({
      method,
      url,
      ...(typeof raw === 'string' ? { body: JSON.parse(raw) as unknown } : {}),
    })
    if (method === 'DELETE' && captured.status === 404) deleteMisses += 1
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
    stateReads: () => stateReads,
    deletes: () => deletes,
    deleteMisses: () => deleteMisses,
    persisted: () => structuredClone(instances),
    failWrites: (value) => {
      writeFails = value
    },
    failStateReads: (value) => {
      stateFails = value
    },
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

function threeWindows(rolling: number, weekly: number, monthly: number): InstanceQuotaView {
  return {
    status: 'ok',
    fetchedAt: Date.UTC(2026, 10, 17, 6, 5),
    windows: [
      { dimension: 'rolling', remainingPercent: rolling },
      { dimension: 'weekly', remainingPercent: weekly },
      { dimension: 'monthly', remainingPercent: monthly },
    ],
  }
}

function twoInstanceChain(): Chain {
  return bootChain(
    [percentInstance('inst-a', '主订阅'), percentInstance('inst-b', '备用')],
    new Map([
      ['inst-a', threeWindows(8, 57, 33)],
      ['inst-b', threeWindows(41, 72, 60)],
    ]),
  )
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

/**
 * 起链路 → 首帧重读 → 挂两面；首帧后用一次宏任务边界把挂载期的读排空，`stateReads` 的基线因此稳定，后面每步的「恰加一」量的都是删除自己那次读。
 */
async function boot(chain: Chain): Promise<void> {
  await act(async () => {
    await chain.store.reload()
  })
  mountFaces(chain)
  await act(async () => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })
  })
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

function deleteButtonOf(id: string): HTMLElement {
  const node = cardOf(id).querySelector<HTMLElement>('[data-head-part="delete"]')
  if (node === null) throw new Error(`实例卡 ${id} 没有删除钮`)
  return node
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

function stripRoot(): HTMLElement {
  const node = document.querySelector<HTMLElement>('[data-strip="quota"]')
  if (node === null) throw new Error('槽位里没有额度条（data-strip="quota" 缺失）')
  return node
}

function stripCount(): number | null {
  const node = document.querySelector('[data-strip="quota"]')
  return node === null ? null : Number(node.getAttribute('data-instance-count') ?? '0')
}

function dialogItemIds(): string[] {
  return [...document.querySelectorAll('[data-dialog-item]')].map((node) => node.getAttribute('data-dialog-item') ?? '')
}

function dialogItemOf(id: string): Element {
  const item = document.querySelector(`[data-dialog-item="${id}"]`)
  if (item === null) throw new Error(`详情弹层没渲染出实例 ${id}`)
  return item
}

function openDetail(): void {
  fireEvent.click(stripRoot())
  if (document.querySelector('[role="dialog"][aria-modal="true"]') === null) {
    throw new Error('详情弹层没有打开（宿主弹窗节点缺失）')
  }
}

function deleteNote(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-instance-delete-note]')
}

function closeButtonOf(): HTMLElement {
  const node = document.querySelector<HTMLElement>('[data-instance-delete-note-close]')
  if (node === null) throw new Error('删除失败提示行没有「关闭」钮')
  return node
}

function deleteNoteCount(): number {
  return document.querySelectorAll('[data-instance-delete-note]').length
}

/**
 * 两处空态的**同一帧**快照：函数体内没有 `await`、没有 `act`，四个数取自同一段 JS 执行——一面先空、另一面晚一帧就会在这里露出来。
 */
function facesSnapshot(chain: Chain): {
  store: number
  cards: number
  settingsEmpty: boolean
  stripState: string | null
  stripCount: number | null
} {
  return {
    store: chain.store.getState().instances.length,
    cards: cardIds().length,
    settingsEmpty: document.querySelector('[data-instance-empty]') !== null,
    stripState: document.querySelector('[data-strip]')?.getAttribute('data-strip') ?? null,
    stripCount: stripCount(),
  }
}

/**
 * 点某张卡的删除并等整条链路（DELETE → 本地摘除 → 重读）走完：链路只有微任务，排两次宏任务边界是为了不依赖「一次刚好够」这个时序假设。
 */
async function deleteCard(id: string): Promise<void> {
  const button = deleteButtonOf(id)
  await act(async () => {
    fireEvent.click(button)
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })
  })
}

describe('10.3 删除只移除目标实例，其他实例取值不变', () => {
  it('D1 两条删首条：剩余恰为 1，存活实例的 quota 与三面读数逐字不变，且删除自身触发一次重读', async () => {
    const chain = twoInstanceChain()
    await boot(chain)
    openDetail()

    expect(facesSnapshot(chain)).toEqual({
      store: 2,
      cards: 2,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 2,
    })
    const aliveBefore = chain.store.getState().instances[1]
    if (aliveBefore === undefined) throw new Error('起点没有第二条实例')
    const settingsBefore = settingsReadoutOf(aliveBefore.id)
    const dialogBefore = windowTextsOf(dialogItemOf(aliveBefore.id))
    const readsBefore = chain.stateReads()

    await deleteCard('inst-a')

    expect(facesSnapshot(chain)).toEqual({
      store: 1,
      cards: 1,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 1,
    })
    expect(cardIds()).toEqual([aliveBefore.id])
    expect(chain.stateReads()).toBe(readsBefore + 1)
    expect(chain.deletes()).toBe(1)
    // ③ 只移除目标：store 与宿主落盘都是原顺序去掉 inst-a，旁人一条没挪、没改名。
    expect(chain.store.getState().instances.map((instance) => instance.id)).toEqual([aliveBefore.id])
    expect(chain.persisted().map((instance) => instance.id)).toEqual([aliveBefore.id])
    const aliveAfter = chain.store.getState().instances[0]
    expect(aliveAfter?.quota).toEqual(aliveBefore.quota)
    expect(aliveAfter?.thresholds).toEqual(aliveBefore.thresholds)
    expect(aliveAfter?.label).toBe(aliveBefore.label)
    expect(settingsReadoutOf(aliveBefore.id)).toEqual(settingsBefore)
    expect(windowTextsOf(dialogItemOf(aliveBefore.id))).toEqual(dialogBefore)
    expect(windowTextsOf(stripRoot())).toEqual(settingsBefore)
    expect(settingsBefore).toEqual({ rolling: '41%', weekly: '72%', monthly: '60%' })
    // ⑥ 该帧不是空态：空态回归只发生在删到 0 的时候，见 D2 那条。
    expect(document.querySelector('[data-instance-empty]')).toBeNull()
    expect(deleteNote()).toBeNull()
  })
})

describe('10.3 删到零：两处空态同时出现', () => {
  it('D2 两条逐档删到零：2 → 1 → 0 每步断计数，终态两处空态同帧且文案同键', async () => {
    const chain = twoInstanceChain()
    await boot(chain)
    openDetail()
    expect(facesSnapshot(chain)).toEqual({
      store: 2,
      cards: 2,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 2,
    })

    const readsAtOne = chain.stateReads()
    await deleteCard('inst-a')
    expect(facesSnapshot(chain)).toEqual({
      store: 1,
      cards: 1,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 1,
    })
    expect(chain.stateReads()).toBe(readsAtOne + 1)

    const readsAtZero = chain.stateReads()
    await deleteCard('inst-b')
    expect(facesSnapshot(chain)).toEqual({
      store: 0,
      cards: 0,
      settingsEmpty: true,
      stripState: 'empty',
      stripCount: null,
    })
    expect(chain.stateReads()).toBe(readsAtZero + 1)
    expect(chain.persisted()).toHaveLength(0)
    expect(document.querySelector('[data-instance-empty]')?.textContent).toBe(zh[KEY.instanceEmpty])
    expect(document.querySelector('[data-strip-empty-text]')?.textContent).toBe(zh[KEY.instanceEmpty])
    expect(document.querySelector('[data-strip-empty-link]')?.textContent).toBe(zh[KEY.instanceToSettings])
    expect(dialogItemIds()).toEqual([])
    expect(deleteNote()).toBeNull()
  })
})

describe('10.3 删除失败不出现半删除', () => {
  it('D3 写缝失败：实例仍在原处、原因提示落列表区、卡数 =store 快照数 = 宿主落地数', async () => {
    const chain = twoInstanceChain()
    await boot(chain)

    const beforeReadout = settingsReadoutOf('inst-a')
    const readsBefore = chain.stateReads()
    chain.failWrites(true)
    await deleteCard('inst-a')

    expect(facesSnapshot(chain)).toEqual({
      store: 2,
      cards: 2,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 2,
    })
    expect(cardIds()).toEqual(['inst-a', 'inst-b'])
    expect(chain.store.getState().instances.map((instance) => instance.id)).toEqual(['inst-a', 'inst-b'])
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-a', 'inst-b'])
    expect(settingsReadoutOf('inst-a')).toEqual(beforeReadout)
    const note = deleteNote()
    expect(note).not.toBeNull()
    expect(note?.getAttribute('role')).toBe('alert')
    expect(note?.querySelector('span')?.textContent).toBe(fill(zh[KEY.instanceDeleteFailed], { code: WRITE_FAILED }))
    // ④ 无半删除：卡数 / store 快照数 / 宿主落地数三者相等——「卡消失但数据还在」会让第一项
    expect([cardIds().length, chain.store.getState().instances.length, chain.persisted().length]).toEqual([2, 2, 2])
    // ⑤ 失败不重读：写缝契约「抛错 = 一个字节都没写」，重读只会白读一次（本票的取舍）。
    expect(chain.stateReads()).toBe(readsBefore)
  })
})

describe('10.3 删除已落盘但重读失败', () => {
  it('D4 重读失败：列表按删除更新（留空不复原），并给出重读失败说明', async () => {
    const chain = twoInstanceChain()
    await boot(chain)

    const readsBefore = chain.stateReads()
    chain.failStateReads(true)
    await deleteCard('inst-a')

    expect(facesSnapshot(chain)).toEqual({
      store: 1,
      cards: 1,
      settingsEmpty: false,
      stripState: 'quota',
      stripCount: 1,
    })
    expect(cardIds()).toEqual(['inst-b'])
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-b'])
    expect(chain.stateReads()).toBe(readsBefore + 1)
    const note = deleteNote()
    expect(note?.getAttribute('role')).toBe('alert')
    expect(note?.querySelector('span')?.textContent).toBe(
      fill(zh[KEY.instanceReloadFailed], { code: STATE_UNAVAILABLE }),
    )
    expect(note?.querySelector('span')?.textContent).not.toBe(
      fill(zh[KEY.instanceDeleteFailed], { code: WRITE_FAILED }),
    )
    expect([cardIds().length, chain.store.getState().instances.length, chain.persisted().length]).toEqual([1, 1, 1])
    expect(windowTextsOf(stripRoot())).toEqual({ rolling: '41%', weekly: '72%', monthly: '60%' })
  })
})

describe('11.1 删除失败提示行的 DOM 位置', () => {
  it('D7 删除失败：提示行在实例列表条目之后、新增按钮之前，仍带 role=alert 与关闭钮', async () => {
    const chain = twoInstanceChain()
    await boot(chain)
    chain.failWrites(true)
    await deleteCard('inst-a')

    const list = document.querySelector<HTMLElement>('[data-instance-list]')
    const note = deleteNote()
    const add = document.querySelector<HTMLElement>('[data-instance-add]')
    const actions = document.querySelector<HTMLElement>('[data-instance-actions]')
    if (list === null || note === null || add === null || actions === null)
      throw new Error('实例列表、提示行或入口行未渲染')

    const cards = [...list.querySelectorAll<HTMLElement>('[data-instance]')]
    expect(cards).toHaveLength(2)
    for (const card of cards) {
      expect(card.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    }
    expect(note.parentElement).toBe(list)
    expect([...list.children]).toEqual([...cards, note, actions])
    expect(actions.contains(add)).toBe(true)
    expect(note.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    expect(list.lastElementChild).toBe(actions)
    expect(note.getAttribute('role')).toBe('alert')
    expect(note.contains(closeButtonOf())).toBe(true)
  })
})

describe('A-06 删除失败提示行：行尾「关闭」钮手动关', () => {
  it('D5 失败提示出现后点「关闭」：节点计数 0；此前推进 60s 不会自动消失（无 TTL）', async () => {
    const chain = twoInstanceChain()
    await boot(chain)

    vi.useFakeTimers()
    try {
      chain.failWrites(true)
      await act(async () => {
        fireEvent.click(deleteButtonOf('inst-a'))
        await vi.advanceTimersByTimeAsync(0)
      })

      expect(deleteNoteCount()).toBe(1)
      const note = deleteNote()
      if (note === null) throw new Error('删除失败后提示行没有出现')
      expect(note.querySelector('span')?.textContent).toBe(fill(zh[KEY.instanceDeleteFailed], { code: WRITE_FAILED }))

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000)
      })
      expect(deleteNoteCount()).toBe(1)

      const close = closeButtonOf()
      expect(close.textContent).toBe(zh[KEY.instanceClose])
      expect(zh[KEY.instanceClose]).toBe('关闭')
      expect(note.contains(close)).toBe(true)

      await act(async () => {
        fireEvent.click(close)
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(deleteNoteCount()).toBe(0)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000)
      })
      expect(deleteNoteCount()).toBe(0)
      expect(cardIds()).toEqual(['inst-a', 'inst-b'])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('11.3 删除失败后再成功：失败提示消失', () => {
  it('D8 失败提示出现后再次删除该实例成功：提示行归零、条目与落盘同步移除', async () => {
    const chain = twoInstanceChain()
    await boot(chain)
    chain.failWrites(true)
    await deleteCard('inst-a')
    expect(deleteNoteCount()).toBe(1)

    chain.failWrites(false)
    await deleteCard('inst-a')
    expect(deleteNoteCount()).toBe(0)
    expect(deleteNote()).toBeNull()
    expect(cardIds()).toEqual(['inst-b'])
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-b'])
  })
})

describe('A-06 双击删除：第二次 404 判为已删', () => {
  it('D6 同一条目连点两次删除：第二次 DELETE 回 404，提示行计数 0，删除本身仍成立', async () => {
    const chain = twoInstanceChain()
    await boot(chain)

    await act(async () => {
      const button = deleteButtonOf('inst-a')
      fireEvent.click(button)
      fireEvent.click(button)
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0)
      })
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0)
      })
    })

    expect(chain.deletes()).toBe(2)
    expect(chain.deleteMisses()).toBe(1)

    expect(deleteNoteCount()).toBe(0)
    expect(deleteNote()).toBeNull()

    expect(cardIds()).toEqual(['inst-b'])
    expect(chain.store.getState().instances.map((instance) => instance.id)).toEqual(['inst-b'])
    expect(chain.persisted().map((instance) => instance.id)).toEqual(['inst-b'])
  })
})
