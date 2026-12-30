/**
 * 优先级列表界面：判定按**条目标识**查表而不按下标（换序后每行仍是自己的结论）、操作载荷只带标识、空列表不出表头、六值原因文案逐字、无模型时同时断 `disabled` 与「点击不发写请求」。
 *
 * @module dsh-cost-panel/tests/client/components/settings/route-panel
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { RoutePanel } from '../../../../src/client/components/settings/route-panel.tsx'
import { fill } from '../../../../src/client/components/settings/settings-model.ts'
import type { ApiClient } from '../../../../src/client/behaviors/api.ts'
import type {
  RouteApiClient,
  RouteInstanceOption,
  RouteReadResponse,
  RouteWriteResponse,
} from '../../../../src/client/behaviors/route-api.ts'
import { createCostPanelStore, setCostPanelStore } from '../../../../src/client/behaviors/store.ts'
import { type ConfigProviderKind, type ModelCandidate } from '../../../../src/shared/types/index.ts'
import { CHANNEL_LABELS, CONFIG_PROVIDER_KINDS } from '../../../../src/shared/constants.ts'
import type { RouteConfig, RouteEntry, RouteSkipReason, RouteVerdict } from '../../../../src/shared/route.ts'

afterEach(() => {
  cleanup()
  setCostPanelStore(undefined)
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

function entry(id: string, over: Partial<RouteEntry> = {}): RouteEntry {
  return { id, instanceId: 'i1', model: 'gpt-5', reasoningEffort: 'high', window: 'both', ...over }
}

function configOf(entries: RouteEntry[]): RouteConfig {
  return { entries, limitModeByInstance: {} }
}

function verdictOf(recommended: string | undefined, skipped: Array<[string, RouteSkipReason]>): RouteVerdict {
  return {
    tier: 'offPeak',
    entriesEmpty: false,
    ...(recommended === undefined
      ? {}
      : { recommended: { entryId: recommended, instanceLabel: 'OpenCode Go · 个人', model: 'gpt-5' } }),
    skipped: skipped.map(([entryId, skipReason]) => ({ entryId, skipReason })),
  }
}

function instanceOf(
  id: string,
  sourceProviderId: RouteInstanceOption['sourceProviderId'],
  label?: string,
): RouteInstanceOption {
  return {
    id,
    label: label ?? `实例 ${id}`,
    sourceProviderId,
    // 通道标识不限预置五家：命中方案域的照样当方案用，自建通道回落订阅方案。
    kind: (CONFIG_PROVIDER_KINDS as readonly string[]).includes(sourceProviderId)
      ? (sourceProviderId as ConfigProviderKind)
      : 'opencode-go',
    broken: false,
  }
}

function readOf(config: RouteConfig, verdict: RouteVerdict, over: Partial<RouteReadResponse> = {}): RouteReadResponse {
  return {
    config,
    verdict,
    tier: verdict.tier,
    models: [
      {
        provider: 'deepseek',
        model: 'deepseek-chat',
        efforts: [
          { id: 'low', name: '低档' },
          { id: 'high', name: '高档' },
        ],
        defaultEffort: 'low',
      },
    ] satisfies ModelCandidate[],
    instances: [instanceOf('i1', 'opencode-go', 'OpenCode Go · 个人'), instanceOf('i2', 'deepseek', 'DeepSeek 官方')],
    ...over,
  }
}

interface FakeRoute {
  client: RouteApiClient
  getRoute: ReturnType<typeof vi.fn>
  postEntry: ReturnType<typeof vi.fn>
}

function makeRoute(read: RouteReadResponse, writes: RouteWriteResponse[] = []): FakeRoute {
  const getRoute = vi.fn(async (): Promise<RouteReadResponse> => read)
  const queue = [...writes]
  const postEntry = vi.fn(async (): Promise<RouteWriteResponse> => {
    const next = queue.shift()
    if (next === undefined) throw new Error('unexpected route write')
    return next
  })
  const client: RouteApiClient = {
    getRoute,
    postEntry,
    postLimitMode: vi.fn(async () => read),
  }
  return { client, getRoute, postEntry }
}

function panel(): HTMLElement {
  const node = document.querySelector('[data-route-panel]')
  if (node === null) throw new Error('面板未渲染')
  return node as HTMLElement
}

function rows(): HTMLElement[] {
  return [...panel().querySelectorAll<HTMLElement>('[data-route-row]')]
}

function rowOf(id: string): HTMLElement {
  const node = panel().querySelector<HTMLElement>(`[data-route-entry-id="${id}"]`)
  if (node === null) throw new Error(`行 ${id} 未渲染`)
  return node
}

function verdictTextOf(row: HTMLElement): string {
  const node = row.querySelector('[data-route-verdict]')
  if (node === null) throw new Error('判定位未渲染')
  return (node.textContent ?? '').trim()
}

function indexTextOf(row: HTMLElement): string {
  const node = row.querySelector('[data-route-index]')
  if (node === null) throw new Error('序号位未渲染')
  return (node.textContent ?? '').trim()
}

function subTextOf(row: HTMLElement): string {
  const node = row.querySelector('[data-route-sub]')
  if (node === null) throw new Error('次行未渲染')
  return (node.textContent ?? '').trim()
}

/** 行的行内按钮（缺省 = 不存在的按钮直接抛，防「按钮没渲染但断言恒真」）。 */
function actionOf(id: string, action: 'up' | 'down' | 'remove'): HTMLButtonElement {
  const node = rowOf(id).querySelector<HTMLButtonElement>(`[data-route-action="${action}"]`)
  if (node === null) throw new Error(`行 ${id} 的 ${action} 未渲染`)
  return node
}

function orderOf(): string[] {
  return rows().map((row) => row.dataset.routeEntryId ?? '')
}

async function renderPanel(fake: FakeRoute): Promise<void> {
  render(<RoutePanel t={t} route={fake.client} />)
  await waitFor(() => {
    expect(rows().length > 0 || document.querySelector('[data-route-empty]') !== null).toBe(true)
  })
}

function openAdd(): HTMLElement {
  const button = panel().querySelector<HTMLButtonElement>('[data-route-add]')
  if (button === null) throw new Error('新增行未渲染')
  fireEvent.click(button)
  const dialog = document.querySelector('[data-route-add-dialog]')
  if (dialog === null) throw new Error('新增弹窗未渲染')
  return dialog as HTMLElement
}

function choose(triggerTestId: string, optionName: string | RegExp): void {
  fireEvent.click(screen.getByTestId(triggerTestId))
  fireEvent.click(screen.getByRole('menuitem', { name: optionName }))
}

function addConfirm(): HTMLButtonElement {
  const node = document.querySelector<HTMLButtonElement>('[data-route-add-action="confirm"]')
  if (node === null) throw new Error('新增确认按钮未渲染')
  return node
}

describe('3.2 · R1 列表行渲染', () => {
  it('R1 序号首行强调、实例名与次行三要素齐全，右侧判定与上移/下移/删除都在', async () => {
    const config = configOf([
      entry('a'),
      entry('b', { model: 'claude-sonnet', reasoningEffort: 'max', window: 'offPeak' }),
    ])
    const verdict = verdictOf('a', [['b', 'threshold-reached']])
    await renderPanel(makeRoute(readOf(config, verdict)))

    expect(rows()).toHaveLength(2)
    expect(panel().querySelector('[data-route-meta]')?.textContent).toBe(
      fill(t(KEY.routeCardMeta), { tier: t(KEY.routeTierOffPeak) }),
    )
    expect(indexTextOf(rowOf('a'))).toBe('1')
    expect(indexTextOf(rowOf('b'))).toBe('2')
    expect(rows()[0].hasAttribute('data-route-first')).toBe(true)
    expect(rows()[1].hasAttribute('data-route-first')).toBe(false)
    expect(rowOf('a').textContent).toContain('OpenCode Go · 个人')
    expect(subTextOf(rowOf('a'))).toBe(`gpt-5 · high · ${t(KEY.routeWindowBoth)}`)
    expect(subTextOf(rowOf('b'))).toBe(`claude-sonnet · max · ${t(KEY.routeWindowOffPeak)}`)
    expect(verdictTextOf(rowOf('a'))).toBe(t(KEY.routeRecommended))
    expect(verdictTextOf(rowOf('b'))).toBe(t(KEY.routeSkipThreshold))
    expect(rowOf('a').hasAttribute('data-route-recommended')).toBe(true)
    expect(rowOf('b').hasAttribute('data-route-recommended')).toBe(false)
    for (const action of ['up', 'down', 'remove'] as const) {
      expect(actionOf('a', action)).toBeInstanceOf(HTMLButtonElement)
    }
    // 首位不可上移、末位不可下移（顺序边界由 disabled 表达，写面不会发出无意义的 move）。
    expect(actionOf('a', 'up').disabled).toBe(true)
    expect(actionOf('b', 'down').disabled).toBe(true)
    expect(actionOf('b', 'up').disabled).toBe(false)
  })

  it('R1d 实例名为空串时回落通道原名：通道表命中取值，自建通道取通道 id', async () => {
    // （后者方案品牌表没有这个键），自建通道 `opencode-go-2` 两张表都没有——任何一张表取值都必须回落通道 id。
    const config = configOf([
      entry('a', { instanceId: 'i-brand' }),
      entry('b', { instanceId: 'i-self' }),
      entry('c', { instanceId: 'i-official' }),
    ])
    await renderPanel(
      makeRoute(
        readOf(config, verdictOf('a', []), {
          instances: [
            instanceOf('i-brand', 'openrouter', ''),
            instanceOf('i-self', 'opencode-go-2', ''),
            instanceOf('i-official', 'deepseek-official', ''),
          ],
        }),
      ),
    )

    const nameOf = (id: string): string | null => rowOf(id).querySelector('[data-route-instance]')?.textContent ?? null
    expect(nameOf('a')).toBe(CHANNEL_LABELS.openrouter)
    expect(nameOf('b')).toBe('opencode-go-2')
    expect(nameOf('b')).not.toContain('OpenCode Go')
    expect(nameOf('c')).toBe(CHANNEL_LABELS['deepseek-official'])
    expect(nameOf('c')).not.toBe('deepseek-official')
  })

  it('R1c 档位无法判定（flat）时卡头回显「通用」', async () => {
    const verdict: RouteVerdict = { ...verdictOf('a', []), tier: 'flat' }
    await renderPanel(makeRoute(readOf(configOf([entry('a')]), verdict)))

    expect(panel().querySelector('[data-route-meta]')?.textContent).toBe(
      fill(t(KEY.routeCardMeta), { tier: t(KEY.routeTierFlat) }),
    )
  })

  it('R1b 思考等级缺省时不伪造等级：次行只出模型 · 时段', async () => {
    const config = configOf([entry('a', { reasoningEffort: undefined })])
    await renderPanel(makeRoute(readOf(config, verdictOf('a', []))))
    expect(subTextOf(rowOf('a'))).toBe(`gpt-5 · ${t(KEY.routeWindowBoth)}`)
  })
})

describe('3.2 · R2 六类跳过原因直出文案', () => {
  it('R2 六值逐条出一句文案，不合并不缩写，也不自行推算原因', async () => {
    const reasons: Array<[RouteSkipReason, string]> = [
      ['threshold-reached', t(KEY.routeSkipThreshold)],
      ['unavailable', t(KEY.routeSkipUnavailable)],
      ['status-missing', t(KEY.routeSkipStatusMissing)],
      ['out-of-window', t(KEY.routeSkipOutOfWindow)],
      ['instance-broken', t(KEY.routeSkipBroken)],
      ['lower-priority', t(KEY.routeSkipLowerPriority)],
    ]
    const entries = reasons.map(([reason]) => entry(reason))
    const verdict = verdictOf(
      undefined,
      reasons.map(([reason]) => [reason, reason]),
    )
    await renderPanel(makeRoute(readOf(configOf(entries), verdict, { instances: [] })))

    for (const [reason, text] of reasons) {
      expect(verdictTextOf(rowOf(reason)), `${reason} 的原因文案`).toBe(text)
    }
    // 六句互不相同（合并 / 缩写成同一句文案会在此转红）。
    expect(new Set(reasons.map(([, text]) => text)).size).toBe(6)
  })
})

describe('3.2 · R3 空列表', () => {
  it('R3 空态只出说明与新增行，无行容器、无表头', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    await renderPanel(makeRoute(readOf(configOf([]), emptyVerdict)))

    const empty = panel().querySelector('[data-route-empty]')
    expect(empty, '空态说明未渲染').not.toBeNull()
    expect(empty?.textContent).toBe(t(KEY.routeEmpty))
    expect(rows()).toHaveLength(0)
    expect(panel().querySelector('[data-route-list]')).toBeNull()
    expect(panel().querySelector('th, [role="columnheader"], [data-route-head]')).toBeNull()
    expect(panel().querySelector('[data-route-add]')?.textContent).toBe(t(KEY.routeAdd))
  })
})

describe('3.2 · R4 上移 / 下移后顺序与结论同步', () => {
  it('R4 上移：载荷为 {id, delta:-1}，换序后每行仍显示自己的结论', async () => {
    const before = readOf(configOf([entry('a'), entry('b')]), verdictOf('a', [['b', 'lower-priority']]))
    const after: RouteWriteResponse = {
      config: configOf([entry('b'), entry('a')]),
      verdict: verdictOf('b', [['a', 'lower-priority']]),
    }
    const fake = makeRoute(before, [after])
    await renderPanel(fake)

    expect(orderOf()).toEqual(['a', 'b'])
    expect(verdictTextOf(rowOf('a'))).toBe(t(KEY.routeRecommended))

    fireEvent.click(actionOf('b', 'up'))

    await waitFor(() => {
      expect(orderOf()).toEqual(['b', 'a'])
    })
    // 载荷逐字核对：只带标识与位移（多带 index / 按下标算 delta 在此转红）。
    expect(fake.postEntry).toHaveBeenCalledTimes(1)
    expect(fake.postEntry.mock.calls[0][0]).toEqual({ op: 'move', entry: { id: 'b', delta: -1 } })

    expect(verdictTextOf(rowOf('b'))).toBe(t(KEY.routeRecommended))
    expect(verdictTextOf(rowOf('a'))).toBe(t(KEY.routeSkipLowerPriority))
    expect(rowOf('b').hasAttribute('data-route-recommended')).toBe(true)
    expect(rowOf('a').hasAttribute('data-route-recommended')).toBe(false)
    expect(indexTextOf(rowOf('b'))).toBe('1')
    expect(indexTextOf(rowOf('a'))).toBe('2')
    expect(actionOf('b', 'up').disabled).toBe(true)
    expect(actionOf('a', 'down').disabled).toBe(true)
  })

  it('R4b 下移：载荷为 {id, delta:1}，结论同理同步', async () => {
    const before = readOf(configOf([entry('a'), entry('b')]), verdictOf('a', [['b', 'lower-priority']]))
    const after: RouteWriteResponse = {
      config: configOf([entry('b'), entry('a')]),
      verdict: verdictOf('b', [['a', 'lower-priority']]),
    }
    const fake = makeRoute(before, [after])
    await renderPanel(fake)

    fireEvent.click(actionOf('a', 'down'))

    await waitFor(() => {
      expect(orderOf()).toEqual(['b', 'a'])
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({ op: 'move', entry: { id: 'a', delta: 1 } })
    expect(verdictTextOf(rowOf('b'))).toBe(t(KEY.routeRecommended))
    expect(verdictTextOf(rowOf('a'))).toBe(t(KEY.routeSkipLowerPriority))
  })
})

describe('3.2 · R5 删除按条目标识定位', () => {
  it('R5 删除中间一条：载荷为 {id}，其余条目相对顺序保持', async () => {
    const before = readOf(
      configOf([entry('a'), entry('b'), entry('c')]),
      verdictOf('a', [
        ['b', 'lower-priority'],
        ['c', 'lower-priority'],
      ]),
    )
    const after: RouteWriteResponse = {
      config: configOf([entry('a'), entry('c')]),
      verdict: verdictOf('a', [['c', 'lower-priority']]),
    }
    const fake = makeRoute(before, [after])
    await renderPanel(fake)

    fireEvent.click(actionOf('b', 'remove'))

    await waitFor(() => {
      expect(orderOf()).toEqual(['a', 'c'])
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({ op: 'remove', entry: { id: 'b' } })
    expect(verdictTextOf(rowOf('c'))).toBe(t(KEY.routeSkipLowerPriority))
    expect(indexTextOf(rowOf('c'))).toBe('2')
  })
})

describe('3.2 · R6 无可用模型的实例禁用确认', () => {
  it('R6 所选实例无候选模型：说明该事实并禁用确认，点击不发写请求', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    const fake = makeRoute(readOf(configOf([]), emptyVerdict))
    await renderPanel(fake)
    openAdd()

    expect(document.querySelector('[data-route-add-missing="models"]')).toBeNull()
    expect(addConfirm().disabled).toBe(true)

    choose('route-add-instance', 'OpenCode Go · 个人')
    const missing = document.querySelector('[data-route-add-missing="models"]')
    expect(missing, '无模型说明未渲染').not.toBeNull()
    expect(missing?.textContent).toBe(t(KEY.routeNoModels))
    expect(addConfirm().disabled).toBe(true)
    fireEvent.click(addConfirm())
    expect(fake.postEntry).toHaveBeenCalledTimes(0)

    choose('route-add-instance', 'DeepSeek 官方')
    expect(document.querySelector('[data-route-add-missing="models"]')).toBeNull()
    expect(addConfirm().disabled).toBe(true)
    fireEvent.click(screen.getByTestId('route-add-model'))
    const options = screen.queryAllByRole('menuitem').map((item) => (item.textContent ?? '').trim())
    fireEvent.click(screen.getByTestId('route-add-model'))
    expect(options).toEqual(['deepseek-chat'])

    choose('route-add-model', 'deepseek-chat')
    expect(addConfirm().disabled).toBe(false)
  })

  it('R6b 新增落队尾并关窗：四步齐备的载荷只含四项', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    const fake = makeRoute(readOf(configOf([]), emptyVerdict), [
      {
        config: configOf([
          entry('n1', { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: 'high', window: 'offPeak' }),
        ]),
        verdict: verdictOf('n1', []),
      },
    ])
    await renderPanel(fake)
    openAdd()

    choose('route-add-instance', 'DeepSeek 官方')
    choose('route-add-model', 'deepseek-chat')
    fireEvent.change(screen.getByLabelText(t(KEY.routePickEffort)), { target: { value: 'high' } })
    fireEvent.click(screen.getByRole('button', { name: t(KEY.routeWindowOffPeak) }))

    fireEvent.click(addConfirm())

    await waitFor(() => {
      expect(fake.postEntry).toHaveBeenCalledTimes(1)
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({
      op: 'add',
      entry: { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: 'high', window: 'offPeak' },
    })
    await waitFor(() => {
      expect(orderOf()).toEqual(['n1'])
    })
    expect(document.querySelector('[data-route-add-dialog]')).toBeNull()
    expect(verdictTextOf(rowOf('n1'))).toBe(t(KEY.routeRecommended))
  })

  it('R6c 思考等级留空 = 该模型默认档：载荷不带 reasoningEffort', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    const fake = makeRoute(readOf(configOf([]), emptyVerdict), [
      {
        config: configOf([entry('n1', { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: undefined })]),
        verdict: verdictOf('n1', []),
      },
    ])
    await renderPanel(fake)
    openAdd()

    choose('route-add-instance', 'DeepSeek 官方')
    choose('route-add-model', 'deepseek-chat')
    fireEvent.click(addConfirm())

    await waitFor(() => {
      expect(fake.postEntry).toHaveBeenCalledTimes(1)
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({
      op: 'add',
      entry: { instanceId: 'i2', model: 'deepseek-chat', window: 'both' },
    })
    // 默认档不伪造等级：次行只出模型 · 时段。
    await waitFor(() => {
      expect(orderOf()).toEqual(['n1'])
    })
    expect(subTextOf(rowOf('n1'))).toBe(`deepseek-chat · ${t(KEY.routeWindowBoth)}`)
  })

  it('R6d 思考等级是下拉：选项 = 默认（不指定）+ 该模型真实等级，选等级即写进载荷', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    const fake = makeRoute(readOf(configOf([]), emptyVerdict), [
      {
        config: configOf([entry('n1', { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: 'high' })]),
        verdict: verdictOf('n1', []),
      },
    ])
    await renderPanel(fake)
    openAdd()

    choose('route-add-instance', 'DeepSeek 官方')
    expect(document.querySelector('[data-route-add-field="effort"] input')).toBeNull()

    choose('route-add-model', 'deepseek-chat')
    const select = screen.getByLabelText(t(KEY.routePickEffort)) as HTMLSelectElement
    expect(select.tagName).toBe('SELECT')
    expect(select.disabled).toBe(false)
    expect([...select.options].map((item) => [item.value, item.textContent])).toEqual([
      ['', t(KEY.routeEffortDefault)],
      ['low', '低档'],
      ['high', '高档'],
    ])
    expect(select.value).toBe('')

    fireEvent.change(select, { target: { value: 'high' } })
    fireEvent.click(addConfirm())

    await waitFor(() => {
      expect(fake.postEntry).toHaveBeenCalledTimes(1)
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({
      op: 'add',
      entry: { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: 'high', window: 'both' },
    })
  })

  it('R6e 该模型没有思考等级：下拉只剩「默认」且禁用，载荷不带 reasoningEffort', async () => {
    const emptyVerdict: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }
    const read = readOf(configOf([]), emptyVerdict, {
      models: [{ provider: 'deepseek', model: 'deepseek-chat' }],
    })
    const fake = makeRoute(read, [
      {
        config: configOf([entry('n1', { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: undefined })]),
        verdict: verdictOf('n1', []),
      },
    ])
    await renderPanel(fake)
    openAdd()

    choose('route-add-instance', 'DeepSeek 官方')
    choose('route-add-model', 'deepseek-chat')
    const select = screen.getByLabelText(t(KEY.routePickEffort)) as HTMLSelectElement
    expect([...select.options].map((item) => [item.value, item.textContent])).toEqual([['', t(KEY.routeEffortDefault)]])
    expect(select.disabled).toBe(true)
    expect(document.querySelector('[data-route-add-field="effort"] input')).toBeNull()

    fireEvent.click(addConfirm())
    await waitFor(() => {
      expect(fake.postEntry).toHaveBeenCalledTimes(1)
    })
    expect(fake.postEntry.mock.calls[0][0]).toEqual({
      op: 'add',
      entry: { instanceId: 'i2', model: 'deepseek-chat', window: 'both' },
    })
  })

  it('R6f 已存条目的等级不在当前选项里：行上原样显示，不被清掉', async () => {
    const config = configOf([entry('a', { instanceId: 'i2', model: 'deepseek-chat', reasoningEffort: 'legacy-tier' })])
    await renderPanel(makeRoute(readOf(config, verdictOf('a', []))))

    expect(subTextOf(rowOf('a'))).toBe(`deepseek-chat · legacy-tier · ${t(KEY.routeWindowBoth)}`)
  })
})

/** 判定位的某个数据标记（判定位缺失直接抛，防「属性没渲染但断言恒真」）。 */
function verdictReasonOf(row: HTMLElement, attribute: 'data-route-reason' | 'data-route-quota-reason'): string | null {
  const node = row.querySelector('[data-route-verdict]')
  if (node === null) throw new Error('判定位未渲染')
  return node.getAttribute(attribute)
}

describe('4.2 · R7 六类展示态可分辨', () => {
  it('R7 五类跳过原因 + 「可用但优先级低」各有标记与字典文案，推荐行另立', async () => {
    const six: Array<[RouteSkipReason, string]> = [
      ['threshold-reached', t(KEY.routeSkipThreshold)],
      ['unavailable', t(KEY.routeSkipUnavailable)],
      ['status-missing', t(KEY.routeSkipStatusMissing)],
      ['out-of-window', t(KEY.routeSkipOutOfWindow)],
      ['instance-broken', t(KEY.routeSkipBroken)],
      ['lower-priority', t(KEY.routeSkipLowerPriority)],
    ]
    const config = configOf([entry('top'), ...six.map(([reason]) => entry(reason))])
    const verdict = verdictOf(
      'top',
      six.map(([reason]) => [reason, reason]),
    )
    await renderPanel(makeRoute(readOf(config, verdict, { instances: [instanceOf('i1', 'opencode-go', '实例甲')] })))

    expect(rowOf('top').hasAttribute('data-route-recommended')).toBe(true)
    expect(verdictTextOf(rowOf('top'))).toBe(t(KEY.routeRecommended))
    expect(verdictReasonOf(rowOf('top'), 'data-route-reason')).toBeNull()

    const seen = new Set<string>()
    for (const [reason, text] of six) {
      const row = rowOf(reason)
      // 每类各有自己的可断言标记（六值逐一；合并成一句文案会在此转红）。
      expect(verdictReasonOf(row, 'data-route-reason'), `${reason} 的标记`).toBe(reason)
      expect(verdictTextOf(row), `${reason} 的原因文案`).toBe(text)
      expect(row.hasAttribute('data-route-recommended')).toBe(false)
      seen.add(text)
    }
    expect(seen.size).toBe(6)
    expect([...seen]).toEqual([...six.map(([, text]) => text)])
  })
})

describe('4.2 · R8 损坏实例', () => {
  it('R8 实例已损坏时原因出「实例已损坏」，额度原因原样独立保留（判定滞后一帧也不被覆盖）', async () => {
    const broken: RouteInstanceOption = { ...instanceOf('i1', 'opencode-go', '坏掉的通道'), broken: true }
    const healthy: RouteInstanceOption = instanceOf('i2', 'deepseek', '正常的通道')
    const config = configOf([entry('a'), entry('b', { instanceId: 'i2', model: 'deepseek-chat' })])
    // 判定侧仍给额度原因（host 还没刷新到 instance-broken）：展示原因与额度原因必须各自独立。
    const verdict = verdictOf('b', [['a', 'threshold-reached']])
    await renderPanel(makeRoute(readOf(config, verdict, { instances: [broken, healthy] })))

    const rowA = rowOf('a')
    // 实例名不伪造别的内容，但整体转弱化态。
    expect(rowA.querySelector('[data-route-instance]')?.textContent).toBe('坏掉的通道')
    expect(rowA.querySelector('[data-route-name-muted]'), '损坏实例名未弱化').not.toBeNull()
    expect(rowA.getAttribute('data-route-broken')).toBe('true')
    // 原因出「实例已损坏」——不是判定给的「达到阈值」（只读 verdict 的实现会在此转红）。
    expect(verdictTextOf(rowA)).toBe(t(KEY.routeSkipBroken))
    expect(verdictReasonOf(rowA, 'data-route-reason')).toBe('instance-broken')
    expect(verdictReasonOf(rowA, 'data-route-quota-reason')).toBe('threshold-reached')

    const rowB = rowOf('b')
    expect(rowB.getAttribute('data-route-broken')).toBe('false')
    expect(rowB.querySelector('[data-route-name-muted]')).toBeNull()
    expect(verdictTextOf(rowB)).toBe(t(KEY.routeRecommended))
    expect(verdictReasonOf(rowB, 'data-route-quota-reason')).toBeNull()
  })

  it('R8b 判定与实例状态都指向损坏时只有一句可见原因，不重复列出', async () => {
    const broken: RouteInstanceOption = { ...instanceOf('i1', 'opencode-go', '坏掉的通道'), broken: true }
    const verdict = verdictOf(undefined, [['a', 'instance-broken']])
    await renderPanel(makeRoute(readOf(configOf([entry('a')]), verdict, { instances: [broken] })))

    const row = rowOf('a')
    // 判定位的文字恰为一句字典文案（损坏原因与判定原因同源时不叠成两句）。
    expect(row.querySelector('[data-route-verdict]')?.textContent?.trim()).toBe(t(KEY.routeSkipBroken))
    expect(verdictReasonOf(row, 'data-route-reason')).toBe('instance-broken')
    expect(verdictReasonOf(row, 'data-route-quota-reason')).toBe('instance-broken')
  })
})

describe('4.2 · R9 两次刷新间状态变化', () => {
  it('R9 第二次读取只改了某条状态：顺序不变、其余行原样，只有该行状态更新', async () => {
    const config = configOf([entry('a'), entry('b'), entry('c')])
    const before = readOf(
      config,
      verdictOf('a', [
        ['b', 'lower-priority'],
        ['c', 'lower-priority'],
      ]),
    )
    const after = readOf(
      config,
      verdictOf('a', [
        ['b', 'threshold-reached'],
        ['c', 'lower-priority'],
      ]),
    )
    const first = makeRoute(before)
    const second = makeRoute(after)

    const view = render(<RoutePanel t={t} route={first.client} />)
    await waitFor(() => {
      expect(rows().length).toBe(3)
    })
    expect(orderOf()).toEqual(['a', 'b', 'c'])
    const rowA = rowOf('a')
    const rowB = rowOf('b')
    const rowC = rowOf('c')
    const textA = verdictTextOf(rowA)
    const textC = verdictTextOf(rowC)
    expect(verdictTextOf(rowB)).toBe(t(KEY.routeSkipLowerPriority))

    // 第二次刷新 = 宿主换一个读取面（等价于刷新后拿到新快照），组件不重挂、不重建列表。
    view.rerender(<RoutePanel t={t} route={second.client} />)
    await waitFor(() => {
      expect(verdictTextOf(rowOf('b'))).toBe(t(KEY.routeSkipThreshold))
    })

    // 顺序不变（按下标建判定表的实现会在此把推荐 / 原因贴错行）。
    expect(orderOf()).toEqual(['a', 'b', 'c'])
    expect(rowOf('a')).toBe(rowA)
    expect(rowOf('b')).toBe(rowB)
    expect(rowOf('c')).toBe(rowC)
    expect(verdictTextOf(rowA)).toBe(textA)
    expect(verdictTextOf(rowC)).toBe(textC)
    expect(verdictReasonOf(rowA, 'data-route-reason')).toBeNull()
    expect(verdictReasonOf(rowC, 'data-route-reason')).toBe('lower-priority')
    expect(verdictReasonOf(rowB, 'data-route-reason')).toBe('threshold-reached')
    expect(first.getRoute).toHaveBeenCalledTimes(1)
    expect(second.getRoute).toHaveBeenCalledTimes(1)
  })
})

function makeStateApi(): ApiClient {
  const view = {
    balances: [],
    members: [],
    refreshMs: 30000,
    activeHarnessRoutes: [],
    dataAsOf: 1,
    instances: [],
    providerCandidates: [],
    providerUnavailable: [],
    activeChannels: [],
    providers: [],
    presets: [],
  }
  return {
    getState: vi.fn(async () => view),
    postRefresh: vi.fn(async () => ({ ok: true as const, balances: [] })),
    createInstance: vi.fn(async () => ({ instances: [] })),
    updateInstance: vi.fn(async () => ({ instances: [] })),
    removeInstance: vi.fn(async () => ({ instances: [] })),
  }
}

describe('R10 刷新信号到达后重读 /route（需求 5.3）', () => {
  it('定时轮询与手动刷新各写一次 store 快照 → 各重读一次，行状态随之更新', async () => {
    const config = configOf([entry('e1')])
    // 先：e1 当选推荐；后：同一份配置、host 侧重算后落「额度不可用」。
    const before = readOf(config, verdictOf('e1', []))
    const after = readOf(config, verdictOf(undefined, [['e1', 'unavailable']]))
    let calls = 0
    const getRoute = vi.fn(async (): Promise<RouteReadResponse> => (calls++ === 0 ? before : after))
    const client: RouteApiClient = {
      getRoute,
      postEntry: vi.fn(),
      postLimitMode: vi.fn(async () => before),
    }
    const store = createCostPanelStore(makeStateApi())
    // 先预热到 `ready`：未启动的 store 首次 `reload()` 会连写 `loading` 与 `ready` 两次快照，
    // React 19 的 `act` 让 RoutePanel effect 各重读一次，`/route` 总数会比预期多 1。
    await store.reload()
    setCostPanelStore(store)

    render(<RoutePanel t={t} route={client} />)
    await waitFor(() => {
      expect(verdictTextOf(rowOf('e1'))).toBe(t(KEY.routeRecommended))
    })
    expect(getRoute).toHaveBeenCalledTimes(1)

    await act(async () => {
      await store.reload()
    })
    await act(async () => {
      await store.refreshNow()
    })

    await waitFor(() => {
      expect(getRoute).toHaveBeenCalledTimes(3)
    })
    expect(verdictTextOf(rowOf('e1'))).toBe(t(KEY.routeSkipUnavailable))
  })
})
