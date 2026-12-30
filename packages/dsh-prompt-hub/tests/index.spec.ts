// @vitest-environment jsdom
/** client 组合根：「提示词」输入框按钮按配置开关**实时挂摘**，设置卡不随按钮存活。 */
import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** React 的 act 环境标记。 */
interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
// 这里**故意**关掉：剪藏提示面是命令式 React root（`createClipNoticeRenderer`），不属于本文件
// 的 act 树。开着 act 环境时它的更新会被 React 收进 act 队列而永不落地，提示内容就测不到
// 关掉后走正常调度，座位组件的 `act` 仍能同步冲刷。
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = false
import {
  CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
  CONVERSATION_INPUT_LEFT_SLOT,
  CONVERSATION_INPUT_OVERLAY_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { apply, inject } from '../src/client/index.ts'
import { createClientShares } from '../src/client/behaviors/shares.ts'
import { PLUGIN_PACKAGE_NAME } from '../src/client/components/settings/register.ts'
import type { PanelStateApi } from '../src/client/behaviors/panel-state.ts'
import { NS } from '../src/client/i18n/index.ts'
import { PROMPT_HUB_BUTTON_ID, PROMPT_HUB_BUTTON_ORDER } from '../src/client/components/panels/prompt-hub-launcher.tsx'
import { CONFIG_DEFAULTS } from '../src/shared/config.ts'
import type { ConfigValues } from '../src/shared/types/index.ts'
import { PROMPT_DISPLAY_TITLE_LENGTH, type PromptEntry } from '../src/shared/prompt-entry.ts'
import { KEY } from '../src/client/i18n/index.ts'
import { CLIP_ACTION_TEST_ID, PLUGIN_SURFACE_ATTRIBUTE } from '../src/client/components/panels/clip-action.ts'
import { CLIP_TOAST_TEST_ID, ClipActionToast } from '../src/client/components/panels/clip-action-toast.tsx'
import { PROMPT_HUB_OVERLAY_ID, PROMPT_HUB_OVERLAY_ORDER } from '../src/client/components/panels/register.ts'
import {
  CLIP_INTERACTION_ID,
  type HostTextInteractionDefinition,
} from '../src/client/components/panels/clip-interaction.ts'
import { CLIP_BODY_MAX_LENGTH } from '../src/client/components/panels/clip-action-capture.ts'

const PACKAGE_NAME = '@heavenzhen999/dsh-prompt-hub'

interface SlotEntry {
  readonly name: string
  readonly id?: string
  readonly key?: string
  readonly order?: number
  readonly locale?: string
}

interface Harness {
  readonly ctx: unknown
  readonly items: readonly SlotEntry[]
  readonly registered: (id: string) => number
  readonly disposed: (id: string) => number
  readonly registeredCard: () => number
  readonly disposedCard: () => number
  readonly locales: readonly string[]
  setOptionalService(name: string, value: unknown): void
  push(next: Partial<ConfigValues>): void
  unload(): void
  inputLeftIds(): string[]
  slotIdsOf(name: string): string[]
  registeredIn(name: string, id: string): number
  disposedIn(name: string, id: string): number
  injectOf(id: string, sessionId: string): Record<string, unknown>
  componentOf(id: string): unknown
  keyedComponentOf(name: string, key: string): unknown
  slotKeysOf(name: string): string[]
}

/** 槽注册元数据：测试只关心装配面实际交给宿主的那几项。 */
interface RegisteredMeta {
  readonly name: string
  readonly id?: string
  readonly key?: string
  readonly order?: number
  readonly locale?: string
  readonly inject?: (sessionId: string) => Record<string, unknown>
}

const activeHarnesses: Harness[] = []

function bump(counts: Map<string, number>, key: string): void {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

interface StrictLocale {
  register(ns: string, dicts: Readonly<Record<string, Readonly<Record<string, string>>>>): () => void
  bind(ns: string): (key: string) => string
  registered(ns: string): number
}

function makeStrictLocale(): StrictLocale {
  const dicts = new Map<string, Map<string, Readonly<Record<string, string>>>>()
  const registered = (ns: string): number => dicts.get(ns)?.size ?? 0
  return {
    registered,
    register: (ns, incoming) => {
      const owned = dicts.get(ns) ?? new Map<string, Readonly<Record<string, string>>>()
      dicts.set(ns, owned)
      for (const locale of Object.keys(incoming)) {
        if (owned.has(locale)) throw new Error(`locale namespace "${ns}" already has locale "${locale}"`)
      }
      const mine = new Map(Object.entries(incoming))
      for (const [locale, text] of mine) owned.set(locale, text)
      return () => {
        for (const [locale, text] of mine) {
          if (owned.get(locale) === text) owned.delete(locale)
        }
      }
    },
    bind: (ns) => (key) => `${ns}:${key}`,
  }
}

function makeHarness(
  options: {
    withConfigForms?: boolean
    value?: ConfigValues
    upstream?: readonly { readonly id: string; readonly order: number }[]
    locale?: StrictLocale
  } = {},
): Harness {
  const withConfigForms = options.withConfigForms ?? true
  const registerCounts = new Map<string, number>()
  const disposeCounts = new Map<string, number>()
  const locales: string[] = []
  const disposers: Array<() => void> = []
  const optionalServices: Record<string, unknown> = {}

  const upstream = options.upstream ?? []
  let items: SlotEntry[] = upstream.map((entry) => ({
    name: CONVERSATION_INPUT_LEFT_SLOT,
    id: entry.id,
    order: entry.order,
  }))
  const declared = new Set<string>()
  const components = new Map<string, unknown>()
  const keyedComponents = new Map<string, unknown>()
  const metas = new Map<string, RegisteredMeta>()
  for (const entry of upstream) bump(registerCounts, `${CONVERSATION_INPUT_LEFT_SLOT}/${entry.id}`)

  let snapshot: { status: 'loading' | 'ready'; revision: number; writable: boolean; value?: ConfigValues } = {
    status: 'ready',
    revision: 1,
    writable: true,
    value: options.value ?? CONFIG_DEFAULTS,
  }
  const listeners = new Set<() => void>()

  const slots = {
    spec: (name: string): unknown => (declared.has(name) ? { declared: true } : undefined),
    inject: (name: string, body: () => (() => void) | undefined): (() => void) => {
      declared.add(name)
      const dispose = body()
      let done = false
      return () => {
        if (done) return
        done = true
        dispose?.()
      }
    },
    register: (meta: RegisteredMeta, component: unknown): (() => void) => {
      if (typeof meta.id === 'string') {
        components.set(meta.id, component)
        metas.set(meta.id, meta)
      }
      if (typeof meta.key === 'string') {
        keyedComponents.set(`${String(meta.name)}/${meta.key}`, component)
      }
      const entry: SlotEntry = {
        name: String(meta.name),
        ...(typeof meta.id === 'string' ? { id: meta.id } : {}),
        ...(typeof meta.key === 'string' ? { key: meta.key } : {}),
        ...(typeof meta.order === 'number' ? { order: meta.order } : {}),
        ...(typeof meta.locale === 'string' ? { locale: meta.locale } : {}),
      }
      items = [...items, entry]
      bump(registerCounts, `${entry.name}/${entry.id ?? entry.key ?? ''}`)
      let done = false
      return () => {
        if (done) return
        done = true
        items = items.filter((live) => live !== entry)
        bump(disposeCounts, `${entry.name}/${entry.id ?? entry.key ?? ''}`)
      }
    },
  }

  const scope = {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }

  const ctx = {
    effect: (body: () => unknown): void => {
      const dispose = body()
      if (typeof dispose === 'function') disposers.push(dispose as () => void)
    },
    slots,
    locale: options.locale ?? {
      register: (ns: string): (() => void) => {
        locales.push(ns)
        return () => {}
      },
      bind:
        (ns: string) =>
        (key: string): string =>
          `${ns}:${key}`,
    },
    configForms: withConfigForms ? { get: (): unknown => scope } : undefined,
    // cordis 的注入守卫：`inject` 里没声明的服务，**属性读取本身**就抛（`?.` 挡不住）。
    // 可选面必须走 `get`——它对未声明的名字回 undefined，而不是抛。
    get sessions(): never {
      throw new Error('cannot get property "sessions" without inject')
    },
    get conversation(): never {
      throw new Error('cannot get property "conversation" without inject')
    },
    get: (name: string): unknown => optionalServices[name],
  }

  const harness: Harness = {
    ctx,
    get items() {
      return items
    },
    registered: (id) => registerCounts.get(`${CONVERSATION_INPUT_LEFT_SLOT}/${id}`) ?? 0,
    disposed: (id) => disposeCounts.get(`${CONVERSATION_INPUT_LEFT_SLOT}/${id}`) ?? 0,
    registeredCard: () => registerCounts.get(`${PLUGINS_BUNDLE_CONFIG_SLOT}/${PLUGIN_PACKAGE_NAME}`) ?? 0,
    disposedCard: () => disposeCounts.get(`${PLUGINS_BUNDLE_CONFIG_SLOT}/${PLUGIN_PACKAGE_NAME}`) ?? 0,
    locales,
    setOptionalService: (name, value) => {
      optionalServices[name] = value
    },
    push: (next) => {
      snapshot = {
        ...snapshot,
        revision: snapshot.revision + 1,
        value: { ...(snapshot.value ?? CONFIG_DEFAULTS), ...next },
      }
      for (const listener of listeners) listener()
    },
    unload: () => {
      for (const dispose of disposers.splice(0)) dispose()
    },
    inputLeftIds: () =>
      items
        .filter((entry) => entry.name === CONVERSATION_INPUT_LEFT_SLOT)
        .slice()
        .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
        .map((entry) => entry.id)
        .filter((id): id is string => id !== undefined),
    slotIdsOf: (name) =>
      items
        .filter((entry) => entry.name === name)
        .map((entry) => entry.id)
        .filter((id): id is string => id !== undefined),
    registeredIn: (name, id) => registerCounts.get(`${name}/${id}`) ?? 0,
    disposedIn: (name, id) => disposeCounts.get(`${name}/${id}`) ?? 0,
    injectOf: (id, sessionId) => {
      const meta = metas.get(id)
      if (meta === undefined) throw new Error(`槽位 ${id} 没有注册，无法注入`)
      const inject = meta.inject
      if (inject === undefined) throw new Error(`槽位 ${id} 没有注入面`)
      return inject(sessionId)
    },
    componentOf: (id) => components.get(id),
    keyedComponentOf: (name, key) => keyedComponents.get(`${name}/${key}`),
    slotKeysOf: (name) =>
      items
        .filter((entry) => entry.name === name)
        .map((entry) => entry.key)
        .filter((key): key is string => key !== undefined),
  }
  activeHarnesses.push(harness)
  return harness
}

function start(harness: Harness): void {
  apply(harness.ctx as unknown as Parameters<typeof apply>[0])
}

function configEntriesOf(harness: Harness): SlotEntry[] {
  return harness.items.filter((entry) => entry.name === PLUGINS_BUNDLE_CONFIG_SLOT)
}

describe('client 组合根：开关实时挂摘', () => {
  it('开关默认开：「提示词」槽位注册一次，设置卡同批就位到按包配置槽', () => {
    const harness = makeHarness()
    start(harness)

    expect(inject).toEqual(expect.arrayContaining(['locale', 'slots', 'configForms']))
    expect(harness.locales).toEqual([NS])

    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.registered(PROMPT_HUB_BUTTON_ID)).toBe(1)

    const orders = harness.items
      .filter((entry) => entry.name === CONVERSATION_INPUT_LEFT_SLOT)
      .map((entry) => entry.order)
    expect(orders).toEqual([PROMPT_HUB_BUTTON_ORDER])

    const cards = configEntriesOf(harness)
    expect(cards).toHaveLength(1)
    expect(cards[0]).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PACKAGE_NAME,
      locale: 'heavenzhen999-dsh-prompt-hub',
    })
    expect(cards[0]?.order).toBeUndefined()
    expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_NAME)
  })

  it('关掉「提示词」：该槽位恰一次注销、零重复注册', () => {
    const harness = makeHarness()
    start(harness)

    harness.push({ promptButtonEnabled: false })

    expect(harness.inputLeftIds()).toEqual([])
    expect(harness.disposed(PROMPT_HUB_BUTTON_ID)).toBe(1)
    expect(harness.registered(PROMPT_HUB_BUTTON_ID)).toBe(1)
  })

  it('重新打开：恰一次新注册，条目回到槽位（无需刷新）', () => {
    const harness = makeHarness()
    start(harness)

    harness.push({ promptButtonEnabled: false })
    harness.push({ promptButtonEnabled: true })

    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.registered(PROMPT_HUB_BUTTON_ID)).toBe(2)
    expect(harness.disposed(PROMPT_HUB_BUTTON_ID)).toBe(1)
  })

  it('同值写入不触发重挂（订阅广播不必照单全收）', () => {
    const harness = makeHarness()
    start(harness)
    const before = harness.items.map((entry) => entry.id)

    harness.push({ promptButtonEnabled: true })

    expect(harness.items.map((entry) => entry.id)).toEqual(before)
    expect(harness.registered(PROMPT_HUB_BUTTON_ID)).toBe(1)
    expect(harness.disposed(PROMPT_HUB_BUTTON_ID)).toBe(0)
  })

  it('开关关掉：槽位归零，设置卡仍在，从卡里重开即挂回', () => {
    const harness = makeHarness()
    start(harness)

    harness.push({ promptButtonEnabled: false })
    expect(harness.inputLeftIds()).toEqual([])
    expect(configEntriesOf(harness).map((entry) => entry.key)).toEqual([PLUGIN_PACKAGE_NAME])
    expect(harness.registeredCard()).toBe(1)
    expect(harness.disposedCard()).toBe(0)

    harness.push({ promptButtonEnabled: true })
    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
  })

  it('卸载组合根：按钮与设置卡全部注销，不留悬空注册', () => {
    const harness = makeHarness()
    start(harness)
    // 先确认真的挂上了，否则「卸载后为空」是空断言。
    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])

    harness.unload()

    expect(harness.inputLeftIds()).toEqual([])
    expect(configEntriesOf(harness)).toEqual([])
  })

  it('缺配置服务：按默认态挂上按钮，设置卡仍注册到按包配置槽（页面按字段默认值成页）', () => {
    const harness = makeHarness({ withConfigForms: false })

    expect(() => {
      start(harness)
    }).not.toThrow()

    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    // 注册不再受「取不到 scope」门控：缺 `configForms` 仍落一条按包配置槽条目
    // 页面由共享包装走字段默认值分支（旧口径「设置卡跳过」已不成立）。
    expect(configEntriesOf(harness).map((entry) => entry.key)).toEqual([PLUGIN_PACKAGE_NAME])
    expect(harness.registeredCard()).toBe(1)
  })

  it('未在 inject 里声明的可选面（sessions / conversation）不阻断装配', () => {
    const harness = makeHarness()

    expect(() => {
      start(harness)
    }).not.toThrow()
    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(configEntriesOf(harness).map((entry) => entry.key)).toEqual([PLUGIN_PACKAGE_NAME])
  })

  it('回焦在关闭时取会话与输入面：装配时服务未就绪、之后才提供仍落到宿主输入面', () => {
    const harness = makeHarness()
    start(harness)
    const overlay = harness.injectOf(PROMPT_HUB_OVERLAY_ID, 's1') as unknown as {
      onReturnFocus: () => void
      trigger: { current: HTMLElement | null }
    }
    overlay.trigger.current = document.createElement('button')
    const actx = { kind: 'agent' }
    const host = { focus: vi.fn() }
    harness.setOptionalService('sessions', { scope: (id: string) => (id === 's1' ? actx : undefined) })
    harness.setOptionalService('conversation', {
      input: { for: (scope: unknown) => (scope === actx ? host : undefined) },
    })

    overlay.onReturnFocus()

    expect(host.focus).toHaveBeenCalledTimes(1)
  })

  it('重新激活（HMR / 实时同步 / 重新启用）：字典随卸载回收，第二次装配不撞 already has locale', () => {
    const locale = makeStrictLocale()
    const first = makeHarness({ locale })
    start(first)
    expect(locale.registered(NS)).toBe(2) // zh + en

    first.unload()
    expect(locale.registered(NS)).toBe(0)

    // 同一个 locale 服务上再装配一次：没有回收就必须在这里抛。
    const second = makeHarness({ locale })
    expect(() => {
      start(second)
    }).not.toThrow()
    expect(second.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(configEntriesOf(second).map((entry) => entry.key)).toEqual([PLUGIN_PACKAGE_NAME])
  })
})

function makeEntry(id: string, title = `${id} 标题`, body = `${id} 正文`): PromptEntry {
  return {
    id,
    title,
    body,
    tags: [],
    createdAt: '2026-11-14T00:00:00.000Z',
    updatedAt: '2026-11-14T00:00:00.000Z',
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

interface FetchProbe {
  readonly urls: string[]
  readonly bodies: unknown[]
  readonly methods: string[]
  readonly signals: Array<AbortSignal | undefined>
}

function stubApiFetch(
  options: {
    readonly entries?: readonly PromptEntry[]
    readonly listFails?: boolean
  } = {},
): FetchProbe {
  const probe: FetchProbe = { urls: [], bodies: [], methods: [], signals: [] }
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : String(input)
    probe.urls.push(url)
    probe.methods.push(init?.method ?? 'GET')
    probe.signals.push(init?.signal ?? undefined)
    probe.bodies.push(typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined)
    if (options.listFails === true && init?.method === 'GET') {
      return Promise.resolve(jsonResponse({ error: { code: 'internal' } }, 500))
    }
    if (init?.method === 'DELETE') return Promise.resolve(jsonResponse({ removed: true }))
    if (init?.method === 'POST') return Promise.resolve(jsonResponse({ entry: makeEntry('created') }))
    if (init?.method === 'PATCH') return Promise.resolve(jsonResponse({ entry: makeEntry('patched') }))
    return Promise.resolve(jsonResponse({ entries: options.entries ?? [], degraded: null }))
  })
  return probe
}

/** 冲刷微任务（refresh / 建档这类 promise 链），并等一次宏任务。 */
async function flush(times = 6): Promise<void> {
  await act(async () => {
    for (let index = 0; index < times; index += 1) await Promise.resolve()
  })
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

interface MountedSeat {
  readonly root: Root
  readonly host: HTMLDivElement
}

const mountedSeats: MountedSeat[] = []

function mountComponent(component: unknown, props: Record<string, unknown>, label: string): void {
  expect(component, `槽位 ${label} 没有注册组件`).toBeTypeOf('function')
  const host = document.createElement('div')
  document.body.append(host)
  const mounted = createRoot(host)
  mountedSeats.push({ root: mounted, host })
  act(() => {
    mounted.render(createElement(component as ComponentType<Record<string, unknown>>, props))
  })
}

function renderSeat(harness: Harness, id: string, props: Record<string, unknown>): void {
  mountComponent(harness.componentOf(id), props, id)
}

function renderKeyedSeat(harness: Harness, name: string, key: string, props: Record<string, unknown>): void {
  mountComponent(harness.keyedComponentOf(name, key), props, `${name}/${key}`)
}

/** 模拟宿主文本交互注册面：记录定义、注册与注销次数。 */
interface FakeHostInteractions {
  readonly definitions: HostTextInteractionDefinition[]
  readonly register: ReturnType<typeof vi.fn>
  readonly disposeCounts: number[]
}

function makeFakeHostInteractions(): FakeHostInteractions {
  const definitions: HostTextInteractionDefinition[] = []
  const disposeCounts: number[] = []
  const register = vi.fn((definition: HostTextInteractionDefinition): (() => void) => {
    definitions.push(definition)
    const index = definitions.length - 1
    disposeCounts[index] = 0
    let disposed = false
    return () => {
      if (disposed) return
      disposed = true
      disposeCounts[index] = (disposeCounts[index] ?? 0) + 1
    }
  })
  return { definitions, register, disposeCounts }
}

interface DesktopGlobal {
  dshDesktop?: unknown
}

function setDesktopMarker(): void {
  ;(globalThis as unknown as DesktopGlobal).dshDesktop = {}
}

function clearDesktopMarker(): void {
  delete (globalThis as unknown as DesktopGlobal).dshDesktop
}

/** 建一段可被选区命中的聊天原文，返回承载文本的段落节点。 */
function mountConversationText(text: string): HTMLElement {
  const scroll = document.createElement('div')
  scroll.setAttribute('data-conversation-scroll', '')
  const paragraph = document.createElement('p')
  paragraph.textContent = text
  scroll.append(paragraph)
  document.body.append(scroll)
  return paragraph
}

/** 选中段落全员并派发一次 selectionchange（网页浮标的触发源）。 */
function selectParagraph(paragraph: HTMLElement, text: string): void {
  const selection = document.getSelection()
  if (selection === null) throw new Error('jsdom 未提供 selection')
  selection.removeAllRanges()
  const range = document.createRange()
  range.setStart(paragraph.firstChild as Text, 0)
  range.setEnd(paragraph.firstChild as Text, text.length)
  selection.addRange(range)
  act(() => {
    document.dispatchEvent(new Event('selectionchange'))
  })
}

/** 把元素矩形钉成给定值（jsdom 的实测矩形恒为零，四向定位需要可控输入）。 */
function stubRect(element: Element, left: number, top: number, width: number, height: number): void {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }),
  })
}

/** 两个槽条目按同一会话渲染：注入面取自装配面交给宿主的那些 meta（真通道，不是手搓绑定）。 */
function renderSessionSeats(harness: Harness, sessionId: string, seatProps: Record<string, unknown> = {}): void {
  renderSeat(harness, PROMPT_HUB_BUTTON_ID, { ...harness.injectOf(PROMPT_HUB_BUTTON_ID, sessionId), ...seatProps })
  renderSeat(harness, PROMPT_HUB_OVERLAY_ID, { ...harness.injectOf(PROMPT_HUB_OVERLAY_ID, sessionId), ...seatProps })
}

function unmountSeats(): void {
  for (const mounted of mountedSeats.splice(0)) {
    act(() => {
      mounted.root.unmount()
    })
    mounted.host.remove()
  }
}

function byTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
}

function mustByTestId(id: string): HTMLElement {
  const element = byTestId(id)
  expect(element, `期望的元素不在树上：${id}`).not.toBeNull()
  return element as HTMLElement
}

function seatInput(draft: string): (selector: (state: { readonly draft: string }) => string) => string {
  return (selector) => selector({ draft })
}

/** 只让探针量到非零矩形：面板以探针为锚点，其余元素仍回零值就画不出来。 */
function stubProbeRect(): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement): DOMRect {
    const zero = {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      right: 0,
      bottom: 0,
      toJSON: () => ({}),
    }
    return (this.dataset.testid === 'prompt-hub-overlay-probe'
      ? { ...zero, x: 40, y: 500, left: 40, top: 500, width: 512, right: 552 }
      : zero) as unknown as DOMRect
  })
}

beforeEach(() => {
  clearDesktopMarker()
  document.body.innerHTML = ''
})

afterEach(() => {
  clearDesktopMarker()
  for (const harness of activeHarnesses.splice(0)) harness.unload()
  unmountSeats()
  document.getSelection()?.removeAllRanges()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('装配面 · 草稿读面：插入与覆盖读到当前草稿', () => {
  it('非空草稿点「覆盖」先要确认，确认前不写草稿', async () => {
    stubApiFetch({ entries: [makeEntry('a', 'A 标题', 'A 正文')] })
    stubProbeRect()
    const harness = makeHarness()
    start(harness)
    await flush()
    const writes: string[] = []

    renderSessionSeats(harness, 'session-a', {
      useInput: seatInput('已有草稿'),
      t: (key: string) => key,
      inputActions: { setDraft: (text: string) => writes.push(text) },
    })

    act(() => {
      mustByTestId('prompt-hub-launcher').click()
    })
    await flush()
    act(() => {
      mustByTestId('prompt-hub-entry-overwrite').click()
    })

    expect(byTestId('prompt-hub-overwrite-confirm')).not.toBeNull()
    expect(writes).toEqual([])

    act(() => {
      mustByTestId('prompt-hub-overwrite-confirm').click()
    })
    expect(writes).toEqual(['A 正文'])
    harness.unload()
  })

  it('追加时草稿非空则以换行分隔（需求 3.1）', async () => {
    stubApiFetch({ entries: [makeEntry('a', 'A 标题', 'A 正文')] })
    stubProbeRect()
    const harness = makeHarness()
    start(harness)
    await flush()
    const writes: string[] = []

    renderSessionSeats(harness, 'session-a', {
      useInput: seatInput('已有草稿'),
      t: (key: string) => key,
      inputActions: { setDraft: (text: string) => writes.push(text) },
    })

    act(() => {
      mustByTestId('prompt-hub-launcher').click()
    })
    await flush()
    act(() => {
      mustByTestId('prompt-hub-entry-insert').click()
    })

    expect(writes).toEqual(['已有草稿\nA 正文'])
    harness.unload()
  })
})

describe('装配面 · 剪藏、枚举、首屏与删除的接线', () => {
  it('首屏 refresh 与剪藏浮标 + 提示面都挂上，剪藏走同一条 create 通道', async () => {
    const probe = stubApiFetch({ entries: [makeEntry('a')] })
    const harness = makeHarness()
    start(harness)
    await flush()

    expect(probe.urls.some((url) => url.endsWith('/prompts'))).toBe(true)

    const scroll = document.createElement('div')
    scroll.setAttribute('data-conversation-scroll', '')
    const paragraph = document.createElement('p')
    paragraph.textContent = '选中的聊天原文'
    scroll.append(paragraph)
    document.body.append(scroll)

    const selection = document.getSelection()
    if (selection === null) throw new Error('jsdom 未提供 selection')
    selection.removeAllRanges()
    const range = document.createRange()
    range.setStart(paragraph.firstChild as Text, 0)
    range.setEnd(paragraph.firstChild as Text, '选中的聊天原文'.length)
    selection.addRange(range)
    act(() => {
      document.dispatchEvent(new Event('selectionchange'))
    })

    expect(byTestId(CLIP_ACTION_TEST_ID)).not.toBeNull()

    await act(async () => {
      mustByTestId(CLIP_ACTION_TEST_ID).click()
      // 建档链（create → notify → 命令式 root.render）整个在 act 内走完：提示面不在本文件的
      // act 树里，只有让调度也落在 act 作用域内才会被 flush。
      for (let index = 0; index < 6; index += 1) await Promise.resolve()
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 10)
      })
    })

    expect(
      probe.bodies.some((body) => (body as { readonly body?: string } | undefined)?.body === '选中的聊天原文'),
    ).toBe(true)
    // 提示面随装配挂上：`apply` 为 ClipActionToast 建了带插件面标记的宿主（票面 I4 的验收口径）。
    // 提示内容本身由下一条组件级用例钉（命令式 root 的调度不在本文件的 act 树里）。
    const noticeHost = document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)
    expect(noticeHost).not.toBeNull()
    expect(document.getSelection()?.rangeCount).toBe(0)
    harness.unload()
  })

  it('提示面组件渲染一条可读提示：成功走 status，错误走 alert，截断作为补充行', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const mounted = createRoot(host)
    act(() => {
      mounted.render(
        createElement(ClipActionToast, {
          notice: { tone: 'success', message: '已存为提示词', hint: '已截断到前 8000 字符' },
        }),
      )
    })

    const toast = host.querySelector<HTMLElement>(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)
    expect(toast).not.toBeNull()
    expect(toast?.getAttribute('role')).toBe('status')
    expect(toast?.textContent).toContain('已存为提示词')
    expect(toast?.textContent).toContain('已截断到前 8000 字符')

    act(() => {
      mounted.render(createElement(ClipActionToast, { notice: { tone: 'error', message: '写入失败' } }))
    })
    expect(host.querySelector<HTMLElement>(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)?.getAttribute('role')).toBe('alert')

    act(() => {
      mounted.render(createElement(ClipActionToast, { notice: null }))
    })
    expect(host.querySelector(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)).toBeNull()
    act(() => {
      mounted.unmount()
    })
    host.remove()
  })

  it('取数失败降级为「读取失败」且条目不伪装成空，空词库则不算降级', async () => {
    stubApiFetch({ listFails: true })
    const failingShares = createClientShares({ t: (key) => key })
    const failing = failingShares.sessionOf('session-a').state
    const sibling = failingShares.sessionOf('session-b').state
    await failingShares.refresh()

    // 失败不能伪装成「还没有提示词」：降级原因与文案键都要能被面板读到，且所有会话看到同一份。
    for (const state of [failing, sibling]) {
      expect(state.getSnapshot().degraded).toMatchObject({ reason: 'unavailable', key: KEY.emptyLoadFailed })
      expect(state.getSnapshot().entries).toEqual([])
    }

    vi.unstubAllGlobals()
    stubApiFetch({ entries: [] })
    const emptyShares = createClientShares({ t: (key) => key })
    const empty = emptyShares.sessionOf('session-a').state
    await emptyShares.refresh()

    expect(empty.getSnapshot().degraded).toBeNull()
    expect(empty.getSnapshot().entries).toEqual([])
  })

  it('删除成功收起该会话表单，删除失败回可读错误键', async () => {
    const probe = stubApiFetch()
    const shares = createClientShares({ t: (key) => key })
    const session = shares.sessionOf('session-a')
    session.state.setForm({ entry: makeEntry('a') })

    await expect(session.deleteEntry(makeEntry('a'))).resolves.toEqual({ ok: true })
    expect(session.state.getSnapshot().form).toBeNull()
    expect(probe.urls.some((url) => url.endsWith('/prompts/a'))).toBe(true)

    vi.unstubAllGlobals()
    vi.stubGlobal('fetch', () => Promise.resolve(jsonResponse({ error: { code: 'not-found' } }, 404)))
    session.state.setForm({ entry: makeEntry('b') })

    const failed = await session.deleteEntry(makeEntry('b'))
    expect(failed).toEqual({ ok: false, error: { key: KEY.errorNotFound } })
    expect(session.state.getSnapshot().form).toBeNull()
  })
})

const UPSTREAM_INPUT_LEFT: readonly { readonly id: string; readonly order: number }[] = [
  { id: 'prompt-library', order: 10 },
  { id: 'prompt-library-ai-polish', order: 11 },
]

describe('与上游并存：conversation.input.left 上的 order 不重叠', () => {
  it('上游 10/11 与本包 12 同槽排序为 10、11、12，三 id 唯一且各注册一次', () => {
    const harness = makeHarness({ upstream: UPSTREAM_INPUT_LEFT })
    start(harness)

    expect(PROMPT_HUB_BUTTON_ORDER).toBe(12)
    const ours = harness.items
      .filter((entry) => entry.name === CONVERSATION_INPUT_LEFT_SLOT)
      .filter((entry) => !UPSTREAM_INPUT_LEFT.some((upstream) => upstream.id === entry.id))
      .map((entry) => entry.order)
    expect(ours).toEqual([PROMPT_HUB_BUTTON_ORDER])
    // 不重叠的判据：本包最小 order 严格大于上游最大 order，取值集合无交。
    const oursResolved = ours.map((order) => order ?? -1)
    expect(Math.min(...oursResolved)).toBeGreaterThan(Math.max(...UPSTREAM_INPUT_LEFT.map((item) => item.order)))

    expect(harness.inputLeftIds()).toEqual(['prompt-library', 'prompt-library-ai-polish', PROMPT_HUB_BUTTON_ID])
    const orders = new Map(harness.items.map((entry) => [entry.id, entry.order]))
    expect(harness.inputLeftIds().map((id) => orders.get(id))).toEqual([10, 11, 12])

    const ids = harness.inputLeftIds()
    expect(new Set(ids).size).toBe(3)
    for (const id of ids) expect(harness.registered(id)).toBe(1)
  })
})

describe('并存校验：配置项只在一处渲染', () => {
  it('按包配置槽恰一条（槽 key = 包名、locale = 命名空间、无 order），旧聚合面零注册', () => {
    const harness = makeHarness()
    start(harness)

    expect(harness.items.map((entry) => entry.name)).toEqual([
      PLUGINS_BUNDLE_CONFIG_SLOT,
      CONVERSATION_INPUT_LEFT_SLOT,
      CONVERSATION_INPUT_OVERLAY_SLOT,
    ])

    const cards = configEntriesOf(harness)
    expect(cards.map((entry) => entry.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(cards[0]).toEqual({
      name: PLUGINS_BUNDLE_CONFIG_SLOT,
      key: PACKAGE_NAME,
      locale: 'heavenzhen999-dsh-prompt-hub',
    })
    expect(cards[0]?.order).toBeUndefined()
    expect(cards[0]?.id).toBeUndefined()
  })
})

describe('装配面 · 按钮槽与浮层槽同门控', () => {
  it('默认开：两个槽各注册一次，浮层条目与按钮各占自己槽位', () => {
    const harness = makeHarness()
    start(harness)

    expect(harness.slotIdsOf(CONVERSATION_INPUT_LEFT_SLOT)).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.slotIdsOf(CONVERSATION_INPUT_OVERLAY_SLOT)).toEqual([PROMPT_HUB_OVERLAY_ID])
    expect(harness.registeredIn(CONVERSATION_INPUT_LEFT_SLOT, PROMPT_HUB_BUTTON_ID)).toBe(1)
    expect(harness.registeredIn(CONVERSATION_INPUT_OVERLAY_SLOT, PROMPT_HUB_OVERLAY_ID)).toBe(1)

    const overlayEntry = harness.items.find((entry) => entry.id === PROMPT_HUB_OVERLAY_ID)
    expect(overlayEntry).toEqual({
      name: CONVERSATION_INPUT_OVERLAY_SLOT,
      id: PROMPT_HUB_OVERLAY_ID,
      order: PROMPT_HUB_OVERLAY_ORDER,
      locale: NS,
    })
  })

  it('关掉开关：两槽同时卸载各恰一次注销，重开同时挂回', () => {
    const harness = makeHarness()
    start(harness)

    harness.push({ promptButtonEnabled: false })
    expect(harness.slotIdsOf(CONVERSATION_INPUT_LEFT_SLOT)).toEqual([])
    expect(harness.slotIdsOf(CONVERSATION_INPUT_OVERLAY_SLOT)).toEqual([])
    expect(harness.disposedIn(CONVERSATION_INPUT_LEFT_SLOT, PROMPT_HUB_BUTTON_ID)).toBe(1)
    expect(harness.disposedIn(CONVERSATION_INPUT_OVERLAY_SLOT, PROMPT_HUB_OVERLAY_ID)).toBe(1)

    harness.push({ promptButtonEnabled: true })
    expect(harness.slotIdsOf(CONVERSATION_INPUT_LEFT_SLOT)).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.slotIdsOf(CONVERSATION_INPUT_OVERLAY_SLOT)).toEqual([PROMPT_HUB_OVERLAY_ID])
    expect(harness.registeredIn(CONVERSATION_INPUT_OVERLAY_SLOT, PROMPT_HUB_OVERLAY_ID)).toBe(2)
    expect(harness.disposedIn(CONVERSATION_INPUT_OVERLAY_SLOT, PROMPT_HUB_OVERLAY_ID)).toBe(1)
  })

  it('关掉开关先收起各会话打开态：重开不自动弹出', async () => {
    stubApiFetch({ entries: [makeEntry('a', 'A 标题', 'A 正文')] })
    stubProbeRect()
    const harness = makeHarness()
    start(harness)
    await flush()
    renderSessionSeats(harness, 'session-a', { t: (key: string) => key })
    const state = harness.injectOf(PROMPT_HUB_OVERLAY_ID, 'session-a').state as PanelStateApi

    act(() => {
      mustByTestId('prompt-hub-launcher').click()
    })
    await flush()
    expect(byTestId('prompt-hub-panel')).not.toBeNull()

    harness.push({ promptButtonEnabled: false })
    await flush()
    expect(state.getSnapshot().open).toBe(false)
    expect(byTestId('prompt-hub-panel')).toBeNull()

    harness.push({ promptButtonEnabled: true })
    await flush()
    expect(state.getSnapshot().open).toBe(false)
    expect(mustByTestId('prompt-hub-launcher').getAttribute('aria-expanded')).toBe('false')
    expect(byTestId('prompt-hub-panel')).toBeNull()
  })
})

describe('装配面 · 会话绑定与共享库', () => {
  it('同一 sessionId 惰性缓存同一绑定，不同会话各自一份 UI 状态', () => {
    const shares = createClientShares({ t: (key) => key })
    const first = shares.sessionOf('session-a')
    expect(shares.sessionOf('session-a')).toBe(first)

    const other = shares.sessionOf('session-b')
    expect(other.state).not.toBe(first.state)
    expect(other.trigger).not.toBe(first.trigger)

    first.state.setOpen(true)
    first.state.setQuery('排错')
    first.state.setForm({ entry: makeEntry('a') })

    expect(other.state.getSnapshot().open).toBe(false)
    expect(other.state.getSnapshot().filter).toEqual({ query: '', tags: [] })
    expect(other.state.getSnapshot().form).toBeNull()
  })

  it('共享库一份：一次 refresh 后两会话读到同一份条目，请求只发一次', async () => {
    const probe = stubApiFetch({ entries: [makeEntry('a'), makeEntry('b')] })
    const shares = createClientShares()
    const first = shares.sessionOf('session-a')
    const second = shares.sessionOf('session-b')

    await shares.refresh()

    expect(probe.urls.filter((url) => url.endsWith('/prompts'))).toHaveLength(1)
    expect(first.state.getSnapshot().entries.map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(second.state.getSnapshot().entries).toBe(first.state.getSnapshot().entries)
  })

  it('closeAllSessions 收起所有已创建会话的打开态', () => {
    const shares = createClientShares()
    const first = shares.sessionOf('session-a')
    const second = shares.sessionOf('session-b')
    first.state.setOpen(true)
    second.state.setOpen(true)

    shares.closeAllSessions()

    expect(first.state.getSnapshot().open).toBe(false)
    expect(second.state.getSnapshot().open).toBe(false)
  })
})

describe('装配面 · 按钮与浮层共用同一会话开放状态', () => {
  it('两个槽条目注入同一状态与触发引用：点按钮开浮层，再点收起', async () => {
    stubApiFetch({ entries: [makeEntry('a', 'A 标题', 'A 正文')] })
    stubProbeRect()
    const harness = makeHarness()
    start(harness)
    await flush()
    renderSessionSeats(harness, 'session-a', { t: (key: string) => key })

    const buttonInjected = harness.injectOf(PROMPT_HUB_BUTTON_ID, 'session-a')
    const overlayInjected = harness.injectOf(PROMPT_HUB_OVERLAY_ID, 'session-a')
    expect(buttonInjected.state).toBe(overlayInjected.state)
    expect(buttonInjected.trigger).toBe(overlayInjected.trigger)

    expect(byTestId('prompt-hub-panel')).toBeNull()
    act(() => {
      mustByTestId('prompt-hub-launcher').click()
    })
    await flush()
    expect(byTestId('prompt-hub-panel')).not.toBeNull()
    expect(mustByTestId('prompt-hub-launcher').getAttribute('aria-expanded')).toBe('true')

    act(() => {
      mustByTestId('prompt-hub-launcher').click()
    })
    expect(byTestId('prompt-hub-panel')).toBeNull()
    expect(mustByTestId('prompt-hub-launcher').getAttribute('aria-expanded')).toBe('false')
  })
})

describe('装配面 · 会话绑定的保存与删除', () => {
  it('保存成功刷新共享库：另一会话的列表同步出现新条目', async () => {
    let created = false
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (init?.method === 'POST') {
        created = true
        return Promise.resolve(jsonResponse({ entry: makeEntry('new', '新条目', '正文') }))
      }
      if (!url.endsWith('/prompts')) throw new Error(`未预期的请求：${url}`)
      return Promise.resolve(
        jsonResponse({ entries: created ? [makeEntry('new', '新条目', '正文')] : [], degraded: null }),
      )
    })
    const shares = createClientShares()
    const first = shares.sessionOf('session-a')
    const second = shares.sessionOf('session-b')

    const saved = await first.saveEntry({ title: '新条目', body: '正文', tags: [] }, null)

    expect(saved.ok).toBe(true)
    expect(first.state.getSnapshot().entries.map((entry) => entry.id)).toEqual(['new'])
    expect(second.state.getSnapshot().entries.map((entry) => entry.id)).toEqual(['new'])
  })

  it('保存失败回可读错误键、保留表单目标且不刷新词库', async () => {
    const methods: string[] = []
    vi.stubGlobal('fetch', (_input: RequestInfo | URL, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET')
      return Promise.resolve(jsonResponse({ error: { code: 'internal' } }, 500))
    })
    const shares = createClientShares()
    const session = shares.sessionOf('session-a')
    session.state.setForm({ entry: null })

    const saved = await session.saveEntry({ title: '新条目', body: '正文', tags: [] }, null)

    expect(saved).toEqual({ ok: false, errors: [], error: { key: KEY.errorInternal } })
    expect(session.state.getSnapshot().form).not.toBeNull()
    expect(methods).toEqual(['POST'])
  })

  it('删除成功只收起该会话的表单，另一会话表单不动', async () => {
    stubApiFetch()
    const shares = createClientShares()
    const first = shares.sessionOf('session-a')
    const second = shares.sessionOf('session-b')
    first.state.setForm({ entry: makeEntry('a') })
    second.state.setForm({ entry: makeEntry('b') })

    await expect(first.deleteEntry(makeEntry('a'))).resolves.toEqual({ ok: true })
    expect(first.state.getSnapshot().form).toBeNull()
    expect(second.state.getSnapshot().form).not.toBeNull()
  })

  it('删除失败不伪造成功：not-found 回可读键并只收起该会话表单', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(jsonResponse({ error: { code: 'not-found' } }, 404)))
    const shares = createClientShares()
    const first = shares.sessionOf('session-a')
    const second = shares.sessionOf('session-b')
    first.state.setForm({ entry: makeEntry('a') })
    second.state.setForm({ entry: makeEntry('b') })

    await expect(first.deleteEntry(makeEntry('a'))).resolves.toEqual({ ok: false, error: { key: KEY.errorNotFound } })
    expect(first.state.getSnapshot().form).toBeNull()
    expect(second.state.getSnapshot().form).not.toBeNull()
  })
})

describe('组合根 · 环境分流与剪藏门控', () => {
  it('网页端只挂自绘浮标：不注册桌面文本交互，inject 不加入 uiConversation', () => {
    const host = makeFakeHostInteractions()
    const harness = makeHarness()
    harness.setOptionalService('uiConversation', { interactions: { register: host.register } })
    start(harness)

    expect(inject).toEqual(['locale', 'slots', 'configForms'])
    expect(host.register).not.toHaveBeenCalled()
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])

    const paragraph = mountConversationText('选中的聊天原文')
    stubRect(paragraph, 40, 100, 120, 18)
    selectParagraph(paragraph, '选中的聊天原文')
    expect(byTestId(CLIP_ACTION_TEST_ID)).not.toBeNull()

    harness.unload()
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()
  })

  it('桌面端只注册右键文本交互：不挂网页自绘浮标，卸载回收交互与 keyed 槽', () => {
    setDesktopMarker()
    const host = makeFakeHostInteractions()
    const harness = makeHarness()
    harness.setOptionalService('uiConversation', { interactions: { register: host.register } })
    start(harness)

    expect(host.register).toHaveBeenCalledTimes(1)
    expect(host.definitions[0]?.id).toBe(CLIP_INTERACTION_ID)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([CLIP_INTERACTION_ID])

    const paragraph = mountConversationText('选中的聊天原文')
    stubRect(paragraph, 40, 100, 120, 18)
    selectParagraph(paragraph, '选中的聊天原文')
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()

    const preventDefault = vi.fn()
    const open = vi.fn()
    host.definitions[0]?.onInteraction({
      trigger: 'selection',
      readText: () => '选中的聊天原文',
      preventDefault,
      open,
    })
    expect(preventDefault).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
    host.definitions[0]?.onInteraction({
      trigger: 'contextmenu',
      readText: () => '选中的聊天原文',
      preventDefault,
      open,
    })
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenCalledTimes(1)

    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])

    harness.unload()
    expect(host.disposeCounts[0]).toBe(1)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])
  })

  it('桌面点击剪藏：载荷为选中文本且 role 缺省，沿用标题/截断/提示/刷新，草稿与浮层不变，收尾各一次', async () => {
    setDesktopMarker()
    const probe = stubApiFetch({ entries: [makeEntry('a')] })
    stubProbeRect()
    const host = makeFakeHostInteractions()
    const harness = makeHarness()
    harness.setOptionalService('uiConversation', { interactions: { register: host.register } })
    start(harness)
    await flush()

    const writes = vi.fn()
    renderSessionSeats(harness, 'session-a', {
      useInput: seatInput('已有草稿'),
      t: (key: string) => key,
      inputActions: { setDraft: writes },
    })

    const titleLine = '首行标题'.repeat(12)
    const selectionText = `${titleLine}\n${'正'.repeat(8000)}`
    const paragraph = mountConversationText(selectionText)
    stubRect(paragraph, 200, 300, 120, 18)
    selectParagraph(paragraph, selectionText)
    expect(document.getSelection()?.rangeCount).toBe(1)

    const preventDefault = vi.fn()
    const open = vi.fn()
    host.definitions[0]?.onInteraction({
      trigger: 'contextmenu',
      readText: () => selectionText,
      preventDefault,
      open,
    })
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenCalledTimes(1)

    const clearSelection = vi.fn()
    const dismiss = vi.fn()
    renderKeyedSeat(harness, CONVERSATION_CHAT_TEXT_INTERACTION_SLOT, CLIP_INTERACTION_ID, {
      trigger: 'contextmenu',
      readText: () => selectionText,
      clearSelection,
      dismiss,
      t: (key: string) => key,
    })

    await act(async () => {
      mustByTestId('prompt-hub-clip-action-desktop').click()
      for (let index = 0; index < 8; index += 1) await Promise.resolve()
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 10)
      })
    })
    await flush()

    const postIndex = probe.methods.indexOf('POST')
    expect(postIndex).toBeGreaterThanOrEqual(0)
    const created = probe.bodies[postIndex] as {
      readonly title?: string
      readonly body?: string
      readonly source?: { readonly capturedAt?: string; readonly role?: unknown }
    }
    expect(created.title).toBe(Array.from(titleLine).slice(0, PROMPT_DISPLAY_TITLE_LENGTH).join(''))
    expect(created.body).toBe(Array.from(selectionText).slice(0, CLIP_BODY_MAX_LENGTH).join(''))
    expect(Array.from(created.body ?? '')).toHaveLength(CLIP_BODY_MAX_LENGTH)
    expect('role' in (created.source ?? {})).toBe(false)
    expect(created.source?.role ?? null).toBeNull()
    expect(created.source?.capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)

    const toast = byTestId(CLIP_TOAST_TEST_ID)
    expect(toast, '成功提示未渲染').not.toBeNull()
    expect(toast?.getAttribute('role')).toBe('status')
    expect(toast?.textContent).toContain(KEY.clipSaved)
    expect(toast?.textContent).toContain(KEY.clipTruncated)

    expect(clearSelection).toHaveBeenCalledTimes(1)
    expect(dismiss).toHaveBeenCalledTimes(1)
    // surface 的 clearSelection 只是替身；若 capture 侧也清选区，rangeCount 会变 0。
    expect(document.getSelection()?.rangeCount).toBe(1)

    expect(writes).not.toHaveBeenCalled()
    const panelState = harness.injectOf(PROMPT_HUB_OVERLAY_ID, 'session-a').state as PanelStateApi
    expect(panelState.getSnapshot().open).toBe(false)
    expect(panelState.getSnapshot().form).toBeNull()
    expect(byTestId('prompt-hub-panel')).toBeNull()

    // onSaved 触发词库刷新：POST 之后还有一次 GET。
    expect(probe.methods.slice(postIndex + 1)).toContain('GET')

    harness.unload()
  })

  it('剪藏开关实时摘挂（网页端）：关闭立即摘浮标与提示面，重开立即恢复，且与提示词按钮互不影响', () => {
    const harness = makeHarness()
    start(harness)
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).not.toBeNull()

    const paragraph = mountConversationText('选中的聊天原文')
    stubRect(paragraph, 40, 100, 120, 18)
    selectParagraph(paragraph, '选中的聊天原文')
    expect(byTestId(CLIP_ACTION_TEST_ID)).not.toBeNull()

    harness.push({ clipButtonEnabled: false })
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).toBeNull()
    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.disposed(PROMPT_HUB_BUTTON_ID)).toBe(0)

    act(() => {
      document.dispatchEvent(new Event('selectionchange'))
    })
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()

    harness.push({ clipButtonEnabled: true })
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).not.toBeNull()
    act(() => {
      document.dispatchEvent(new Event('selectionchange'))
    })
    expect(byTestId(CLIP_ACTION_TEST_ID)).not.toBeNull()

    harness.push({ promptButtonEnabled: false })
    expect(harness.inputLeftIds()).toEqual([])
    expect(byTestId(CLIP_ACTION_TEST_ID)).not.toBeNull()

    harness.unload()
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()
  })

  it('剪藏开关实时摘挂（桌面端）：关闭注销交互与 keyed 槽并回收提示面，重开恢复，且与提示词按钮互不影响', () => {
    setDesktopMarker()
    const host = makeFakeHostInteractions()
    const harness = makeHarness()
    harness.setOptionalService('uiConversation', { interactions: { register: host.register } })
    start(harness)

    expect(host.register).toHaveBeenCalledTimes(1)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([CLIP_INTERACTION_ID])
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).not.toBeNull()

    harness.push({ clipButtonEnabled: false })
    expect(host.disposeCounts[0]).toBe(1)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])
    expect(harness.disposedIn(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT, CLIP_INTERACTION_ID)).toBe(1)
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).toBeNull()
    expect(harness.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(harness.disposed(PROMPT_HUB_BUTTON_ID)).toBe(0)

    harness.push({ clipButtonEnabled: true })
    expect(host.register).toHaveBeenCalledTimes(2)
    expect(host.definitions[1]?.id).toBe(CLIP_INTERACTION_ID)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([CLIP_INTERACTION_ID])
    expect(document.body.querySelector(`[${PLUGIN_SURFACE_ATTRIBUTE}]`)).not.toBeNull()

    harness.push({ promptButtonEnabled: false })
    expect(harness.inputLeftIds()).toEqual([])
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([CLIP_INTERACTION_ID])
    expect(host.disposeCounts[1]).toBe(0)

    harness.unload()
    expect(host.disposeCounts[1]).toBe(1)
    expect(harness.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])
  })

  it('方向热更新（网页端）：scope 方向变化后已显示浮标按新方向重算，卸载后不再响应', () => {
    const harness = makeHarness()
    start(harness)

    const paragraph = mountConversationText('选中的聊天原文')
    stubRect(paragraph, 200, 300, 120, 18)
    selectParagraph(paragraph, '选中的聊天原文')
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.left).toBe('200px')
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.top).toBe('326px')

    harness.push({ clipAnchorDirection: 'up' })
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.left).toBe('200px')
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.top).toBe('264px')

    harness.push({ clipAnchorDirection: 'right' })
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.left).toBe('328px')
    expect(mustByTestId(CLIP_ACTION_TEST_ID).style.top).toBe('300px')

    harness.unload()
    expect(byTestId(CLIP_ACTION_TEST_ID)).toBeNull()
  })

  it('缺失宿主服务（桌面端）：uiConversation 缺失或 interactions 缺失不抛错，提示词按钮与设置卡照常', () => {
    setDesktopMarker()
    const missingService = makeHarness()
    expect(() => {
      start(missingService)
    }).not.toThrow()
    expect(missingService.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(configEntriesOf(missingService).map((entry) => entry.key)).toEqual([PLUGIN_PACKAGE_NAME])
    expect(missingService.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])
    missingService.unload()

    const missingInteractions = makeHarness()
    missingInteractions.setOptionalService('uiConversation', {})
    expect(() => {
      start(missingInteractions)
    }).not.toThrow()
    expect(missingInteractions.inputLeftIds()).toEqual([PROMPT_HUB_BUTTON_ID])
    expect(missingInteractions.slotKeysOf(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT)).toEqual([])
    missingInteractions.unload()
  })
})
