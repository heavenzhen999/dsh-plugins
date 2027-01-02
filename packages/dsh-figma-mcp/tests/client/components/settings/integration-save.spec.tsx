/**
 * 集成验收：卡 → 注册点 → 宿主 `SettingsForm` → 写通道 → 服务端门控走同一条链，只有宿主边界是替身（`packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts`），figma 侧的卡、注册器、工具装配与门控全是真代码。
 *
 * @module dsh-figma-mcp/tests/client/components/settings/integration-save
 */
// @vitest-environment jsdom
import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  CONFIG_PAGE_KEY,
  configPageText,
  type BundleConfigPageProps,
  type ConfigPageTranslate,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { apply } from '../../../../src/host/index.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { registerSettingsCard } from '../../../../src/client/components/settings/register.ts'
import { FACADE_TOOL_NAMES } from '../../../../src/host/tools/tool-map.ts'
import { FIGMA_MCP_ROUTES, type BridgeState, type BridgeStatusSnapshot } from '../../../../src/shared/protocol.ts'
import type { SettingsFormScopeSnapshotStub, SettingsFormScopeStub } from '../../../stubs/ui-primitives.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const DICT: Readonly<Record<string, string>> = { ...zh }
const T: ConfigPageTranslate = (key) => DICT[key] ?? key

const SAVE = configPageText(T, CONFIG_PAGE_KEY.save)
const SAVING = configPageText(T, CONFIG_PAGE_KEY.saving)
const SAVE_FAILED = configPageText(T, CONFIG_PAGE_KEY.saveFailed)

const PACKAGE_ROOT = process.cwd()
const CARD_SOURCE_PATH = join(PACKAGE_ROOT, 'src/client/components/settings/settings-card.tsx')
const CARD_SOURCE = readFileSync(CARD_SOURCE_PATH, 'utf8')

interface Deferred<T> {
  promise: Promise<T>
  resolve(value: T): void
}

function deferred<T>(): Deferred<T> {
  let settle: (value: T) => void = () => undefined
  const promise = new Promise<T>((resolve) => {
    settle = resolve
  })
  return {
    promise,
    resolve: (value) => {
      settle(value)
    },
  }
}

function snapshot(state: BridgeState): BridgeStatusSnapshot {
  return {
    state,
    pluginVersion: '0.6.0',
    fileCount: 1,
    boundFile: null,
    entryPath: '/x/index.mjs',
    lastError: null,
  }
}

interface ProbePayload {
  ok: boolean
  fileCount: number
  elapsedMs: number
  error: { code: string; message: string } | null
}

const PROBE_OK: ProbePayload = { ok: true, fileCount: 2, elapsedMs: 12, error: null }
const PROBE_FAIL: ProbePayload = {
  ok: false,
  fileCount: 0,
  elapsedMs: 0,
  error: { code: 'bridge-down', message: 'bridge not started' },
}

interface FetchCall {
  method: string
  url: string
}

function stubFetch(
  statuses: ReadonlyArray<BridgeStatusSnapshot | Promise<BridgeStatusSnapshot>>,
  probes: ReadonlyArray<ProbePayload | Promise<ProbePayload>> = [],
): FetchCall[] {
  const statusQueue = [...statuses]
  const probeQueue = [...probes]
  let last: BridgeStatusSnapshot = snapshot('unmounted')
  const calls: FetchCall[] = []
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    calls.push({ method: init?.method ?? 'GET', url: input })
    if (input === FIGMA_MCP_ROUTES.test) {
      const next = probeQueue.shift() ?? PROBE_OK
      return { json: async () => (next instanceof Promise ? await next : next) }
    }
    const next = statusQueue.shift()
    last = next === undefined ? last : await next
    return { json: async () => last }
  })
  return calls
}

interface PathOp {
  op: string
  path: readonly string[]
  value?: unknown
}

type WriteCall = readonly PathOp[]

interface ScopeHarness {
  readonly scope: SettingsFormScopeStub<Record<string, unknown>>
  readonly saved: { enabled: boolean }
  readonly writes: WriteCall[]
  mutateCalls(): number
}

function makeScope(
  options: {
    enabled?: boolean
    gate?: Deferred<boolean>
    onWrite?: () => void
  } = {},
): ScopeHarness {
  const saved = { enabled: options.enabled ?? true }
  const writes: WriteCall[] = []
  const listeners = new Set<() => void>()
  let calls = 0
  let revision = 1
  const snapshotOf = (
    status: 'ready' | 'unavailable' = 'ready',
  ): SettingsFormScopeSnapshotStub<Record<string, unknown>> => ({
    status,
    value: { enabled: saved.enabled },
    base: { enabled: true },
    user: { enabled: saved.enabled },
    writable: true,
    revision,
  })
  let state: SettingsFormScopeSnapshotStub<Record<string, unknown>> = snapshotOf()
  const scope: SettingsFormScopeStub<Record<string, unknown>> = {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    mutate: async (ops) => {
      calls += 1
      writes.push(ops)
      const accepted = options.gate === undefined ? true : await options.gate.promise
      if (!accepted) return false
      for (const op of ops) {
        if (op.op === 'set' && op.path[0] === 'enabled') saved.enabled = op.value === true
      }
      revision += 1
      state = snapshotOf()
      for (const listener of [...listeners]) listener()
      options.onWrite?.()
      return true
    },
  }
  return { scope, saved, writes, mutateCalls: () => calls }
}

interface ServerHarness {
  readonly ctx: Context
  liveTools(): string[]
  routes(): string[]
  unregisteredRoutes(): string[]
  eventNames(): string[]
  listenerCount(event: string): number
  emit(event: string): void
  dispose(): void
}

function makeServer(): ServerHarness {
  const tools = new Map<string, unknown>()
  const registeredRoutes: string[] = []
  const unregisteredRoutes: string[] = []
  const listeners = new Map<string, Array<() => void>>()
  const disposers: Array<() => void> = []
  const ctx = {
    webServer: {
      register: (route: { path: string }) => {
        registeredRoutes.push(route.path)
        return () => {
          unregisteredRoutes.push(route.path)
        }
      },
    },
    tools: {
      get: (name: string) => tools.get(name),
      register: (definition: { name: string }) => {
        tools.set(definition.name, definition)
        return () => {
          tools.delete(definition.name)
        }
      },
    },
    effect: (setup: () => unknown) => {
      const disposer = setup()
      if (typeof disposer === 'function') disposers.push(disposer as () => void)
    },
    on: (event: string, listener: () => void) => {
      listeners.set(event, [...(listeners.get(event) ?? []), listener])
      return () => {
        listeners.set(
          event,
          (listeners.get(event) ?? []).filter((each) => each !== listener),
        )
      }
    },
  }
  return {
    ctx: ctx as unknown as Context,
    liveTools: () => [...tools.keys()].sort(),
    routes: () => [...registeredRoutes],
    unregisteredRoutes: () => [...unregisteredRoutes],
    eventNames: () => [...listeners.keys()].sort(),
    listenerCount: (event) => (listeners.get(event) ?? []).length,
    emit: (event) => {
      for (const listener of [...(listeners.get(event) ?? [])]) listener()
    },
    dispose: () => {
      for (const dispose of [...disposers].reverse()) dispose()
      disposers.length = 0
    },
  }
}

interface ClientHarness {
  readonly ctx: ConfigSlotContext
  readonly component: ComponentType<BundleConfigPageProps>
}

function makeClient(scope: SettingsFormScopeStub<Record<string, unknown>>): ClientHarness {
  const entries: Array<{ component: unknown }> = []
  const ctx: ConfigSlotContext = {
    slots: {
      inject: (_name, factory) => {
        factory()
        return () => undefined
      },
      register: (_meta, component) => {
        entries.push({ component })
        return () => undefined
      },
    },
    configForms: {
      get<T>(_namespace: string) {
        return scope as unknown as SettingsFormScope<T>
      },
    },
  }
  registerSettingsCard(ctx)
  const entry = entries[0]
  if (entry === undefined) throw new Error('注册期没有落地注册项')
  return { ctx, component: entry.component as ComponentType<BundleConfigPageProps> }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmountPage()
  container.remove()
  vi.unstubAllGlobals()
})

function unmountPage(): void {
  if (root === undefined) return
  const current = root
  root = undefined
  act(() => {
    current.unmount()
  })
}

async function flush(): Promise<void> {
  await act(async () => {})
}

async function renderPage(component: ComponentType<BundleConfigPageProps>): Promise<void> {
  if (root === undefined) {
    let created: Root | undefined
    act(() => {
      created = createRoot(container)
    })
    if (created === undefined) throw new Error('createRoot 未返回 root')
    root = created
  }
  const mounted = root
  await act(async () => {
    mounted.render(createElement(component, { view: 'page', t: T }))
  })
  await flush()
}

function switchNode(): HTMLButtonElement {
  const node = container.querySelector<HTMLButtonElement>('[role="switch"]')
  expect(node, '找不到开关').not.toBeNull()
  if (node === null) throw new Error('找不到开关')
  return node
}

function saveButton(): HTMLButtonElement {
  const matches = buttons().filter((button) => [SAVE, SAVING].includes(button.textContent ?? ''))
  expect(matches, '保存键数').toHaveLength(1)
  const button = matches[0]
  if (button === undefined) throw new Error('找不到保存键')
  return button
}

function footer(): HTMLElement {
  const parent = saveButton().parentElement
  expect(parent, '找不到宿主表单页脚').not.toBeNull()
  if (parent === null) throw new Error('找不到宿主表单页脚')
  return parent
}

function resetButton(): HTMLButtonElement {
  const node = container.querySelector<HTMLButtonElement>('[data-settings-reset]')
  expect(node, '找不到「恢复默认」按钮').not.toBeNull()
  if (node === null) throw new Error('找不到「恢复默认」按钮')
  return node
}

function testButton(): HTMLButtonElement {
  const node = container.querySelector<HTMLButtonElement>('[data-action-row] button')
  expect(node, '找不到「测试」按钮').not.toBeNull()
  if (node === null) throw new Error('找不到「测试」按钮')
  return node
}

function descriptionNode(): HTMLElement {
  const nodes = container.querySelectorAll<HTMLElement>('[data-action-row-description]')
  expect(nodes, '描述行数').toHaveLength(1)
  const node = nodes[0]
  if (node === undefined) throw new Error('找不到描述行')
  return node
}

function buttons(): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('button')]
}

function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}

/**
 * 断言「测试」动作不写配置：写入调用 0 次、写入路径集合为空、已保存配置与快照逐字段相等。
 * 计数一律取集合长度，失败信息自带实际条数；快照取结构化相等，新增配置字段自动进入比较。
 */
function expectNoConfigWrite(scope: ScopeHarness, savedBefore: Readonly<Record<string, unknown>>): void {
  const writeCalls = new Set<number>()
  for (let ordinal = 0; ordinal < scope.mutateCalls(); ordinal += 1) writeCalls.add(ordinal)
  expect(writeCalls.size, '点「测试」期间的配置写入次数').toBe(0)
  const writtenPaths = new Set(scope.writes.flatMap((ops) => ops.map((op) => op.path.join('.'))))
  expect(writtenPaths.size, '点「测试」写到的配置路径数').toBe(0)
  expect(scope.saved).toEqual(savedBefore)
}

describe('卡源码与 DOM 两路守「无持久化 / 无放弃按钮」', () => {
  it('卡源码不写 localStorage / sessionStorage，也没有模块级可变状态', () => {
    expect(CARD_SOURCE).not.toMatch(/localStorage|sessionStorage/)
    expect(CARD_SOURCE).not.toMatch(/^(?:export\s+)?(?:let|var)\s/m)
    expect(CARD_SOURCE).not.toMatch(/^(?:export\s+)?const\s+\w+\s*=\s*new\s+(?:Map|Set|WeakMap|WeakSet)\(/m)
    expect(CARD_SOURCE).toContain('export function SettingsCard')
  })

  it('卡源码与页面 DOM 都没有「放弃 / 丢弃 / 撤销修改」按钮', async () => {
    expect(CARD_SOURCE).not.toMatch(/放弃|丢弃|撤销修改/)
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: false })
    await renderPage(makeClient(scope.scope).component)
    const labels = buttons().map((button) => button.textContent ?? '')
    for (const label of labels) {
      expect(label).not.toMatch(/放弃|丢弃|撤销修改|Discard|Revert/i)
    }
  })
})

describe('一级页无二级入口（整页 DOM）', () => {
  it('无 chevron /「查看」按钮 / 面包屑：宿主外壳与卡都不画入口', async () => {
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: true })
    await renderPage(makeClient(scope.scope).component)

    expect(container.querySelector('nav, [role="navigation"], [data-breadcrumb]')).toBeNull()
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
    expect(buttons().map((button) => button.textContent ?? '')).not.toContain('查看')
    const foreign = [...container.querySelectorAll('svg')].filter((svg) => !svg.hasAttribute('data-state'))
    expect(foreign).toHaveLength(0)
  })
})

describe('落位：启用字段 → 连接测试操作行 → 保存', () => {
  it('整页文档顺序为参数段、验证段、宿主保存键，且无使用前置块', async () => {
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: true })
    await renderPage(makeClient(scope.scope).component)

    const field = container.querySelector<HTMLElement>('[data-settings-field-row]')
    const row = container.querySelector<HTMLElement>('[data-action-row]')
    expect(field).not.toBeNull()
    expect(row).not.toBeNull()
    if (field === null || row === null) throw new Error('找不到落位节点')
    expect(container.querySelector('[data-guide]')).toBeNull()
    expect(field.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    expect(row.compareDocumentPosition(saveButton()) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
  })
})

describe('草稿与保存（宿主 SettingsForm 是唯一写入口）', () => {
  it('拨开关只改草稿：写通道零调用，保存键随草稿转可点', async () => {
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: false })
    await renderPage(makeClient(scope.scope).component)

    expect(switchNode().getAttribute('aria-checked')).toBe('false')
    expect(saveButton().disabled).toBe(true)
    await act(async () => {
      switchNode().click()
    })

    expect(scope.mutateCalls()).toBe(0)
    expect(switchNode().getAttribute('aria-checked')).toBe('true')
    expect(saveButton().disabled).toBe(false)
  })

  it('点保存才写入一次：写通道收到一次 set(enabled=true)', async () => {
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: false })
    await renderPage(makeClient(scope.scope).component)

    await act(async () => {
      switchNode().click()
    })
    await act(async () => {
      saveButton().click()
    })
    await flush()

    expect(scope.mutateCalls()).toBe(1)
    expect(scope.writes).toEqual([[{ op: 'set', path: ['enabled'], value: true }]])
    expect(scope.saved.enabled).toBe(true)
    expect(saveButton().disabled).toBe(true)
  })

  it('恢复默认仍走宿主草稿：复位键把草稿改回默认，写通道零调用', async () => {
    stubFetch([snapshot('ready')])
    const scope = makeScope({ enabled: true })
    await renderPage(makeClient(scope.scope).component)

    expect(resetButton().disabled).toBe(true)
    await act(async () => {
      switchNode().click()
    })
    expect(switchNode().getAttribute('aria-checked')).toBe('false')
    expect(resetButton().disabled).toBe(false)
    await act(async () => {
      resetButton().click()
    })
    expect(switchNode().getAttribute('aria-checked')).toBe('true')
    expect(resetButton().disabled).toBe(true)
    expect(scope.mutateCalls()).toBe(0)
  })

  it('保存中同一键文案变「保存中…」，页面上不出现第二个保存键', async () => {
    stubFetch([snapshot('ready')])
    const gate = deferred<boolean>()
    const scope = makeScope({ enabled: false, gate })
    await renderPage(makeClient(scope.scope).component)

    await act(async () => {
      switchNode().click()
    })
    await act(async () => {
      saveButton().click()
    })

    expect(saveButton().textContent).toBe(SAVING)
    expect(saveButton().textContent).not.toBe(SAVE)
    expect(footer().querySelectorAll('button')).toHaveLength(1)
    const saveLike = buttons().filter((button) => [SAVE, SAVING].includes(button.textContent ?? ''))
    expect(saveLike).toHaveLength(1)
    expect(saveLike[0]).toBe(saveButton())
    expect(occurrences(container.textContent ?? '', SAVING)).toBe(1)

    gate.resolve(true)
    await flush()
    expect(saveButton().textContent).toBe(SAVE)
  })

  it('保存失败：失败文案在保存键左侧同一行，卡内没有第二处提示', async () => {
    stubFetch([snapshot('ready')])
    const gate = deferred<boolean>()
    const scope = makeScope({ enabled: false, gate })
    await renderPage(makeClient(scope.scope).component)

    await act(async () => {
      switchNode().click()
    })
    await act(async () => {
      saveButton().click()
    })
    gate.resolve(false)
    await flush()

    const row = footer()
    expect(row.querySelectorAll('button')).toHaveLength(1)
    const children = [...row.children]
    const failedIndex = children.findIndex((child) => (child.textContent ?? '') === SAVE_FAILED)
    expect(failedIndex, '失败文案不在页脚行内').toBeGreaterThanOrEqual(0)
    expect(children[failedIndex + 1]).toBe(saveButton())
    expect(occurrences(container.textContent ?? '', SAVE_FAILED)).toBe(1)
    expect(container.querySelector('[data-figma-settings-card]')?.textContent ?? '').not.toContain(SAVE_FAILED)
    expect(saveButton().disabled).toBe(false)
    expect(switchNode().getAttribute('aria-checked')).toBe('true')

    await act(async () => {
      switchNode().click()
    })
    expect(occurrences(container.textContent ?? '', SAVE_FAILED)).toBe(0)
    expect(footer().querySelectorAll('p')).toHaveLength(0)
    expect(footer().querySelectorAll('button')).toHaveLength(1)
  })
})

describe('验证动作：点「测试」的单一描述行', () => {
  it('未点过 → 测试中 → 结论（成功）：描述行与状态点随结果切换，测试中按钮禁用且文案为「测试中…」', async () => {
    const probe = deferred<ProbePayload>()
    stubFetch([snapshot('ready'), snapshot('ready')], [probe.promise])
    const scope = makeScope({ enabled: true })
    await renderPage(makeClient(scope.scope).component)
    const savedBefore = { ...scope.saved }

    expect(descriptionNode().textContent).toBe(DICT[KEY.statusReady])
    expect(container.querySelector('[data-action-row-result]')).toBeNull()
    expect(testButton().textContent).toBe(DICT[KEY.testButton])
    expect(testButton().disabled).toBe(false)

    await act(async () => {
      testButton().click()
    })
    expect(descriptionNode().textContent).toBe(DICT[KEY.statusTesting])
    expect(testButton().textContent).toBe(DICT[KEY.testRunning])
    expect(testButton().disabled).toBe(true)

    await act(async () => {
      probe.resolve(PROBE_OK)
    })
    await flush()
    expectNoConfigWrite(scope, savedBefore)
    const okText = DICT[KEY.testOk]?.replace('{files}', '2').replace('{ms}', '12')
    expect(descriptionNode().textContent).toBe(okText)
    expect(testButton().textContent).toBe(DICT[KEY.testButton])
    expect(testButton().disabled).toBe(false)
    expect(container.querySelectorAll('[data-action-row-description]')).toHaveLength(1)
    expect(container.querySelector('[data-action-row-result]')).toBeNull()
    expect(descriptionNode().querySelector('[data-state]')?.getAttribute('data-state')).toBe('done')
  })

  it('结论（失败分支）：描述行给错误码与原因，按钮恢复动作词，状态点转红', async () => {
    stubFetch([snapshot('ready'), snapshot('ready')], [PROBE_FAIL])
    const scope = makeScope({ enabled: true })
    await renderPage(makeClient(scope.scope).component)
    const savedBefore = { ...scope.saved }

    await act(async () => {
      testButton().click()
    })
    await flush()
    expectNoConfigWrite(scope, savedBefore)

    const failText = DICT[KEY.testFail]?.replace('{code}', 'bridge-down').replace('{reason}', 'bridge not started')
    expect(descriptionNode().textContent).toBe(failText)
    expect(testButton().textContent).toBe(DICT[KEY.testButton])
    expect(testButton().disabled).toBe(false)
    expect(descriptionNode().querySelector('[data-state]')?.getAttribute('data-state')).toBe('error')
  })
})

describe('保存后重挂：与票 4 的服务端门控同一条链', () => {
  it('enabled 假→真并保存后 5 个 figma_* 重新注册，状态路由始终在', async () => {
    stubFetch([snapshot('ready')])
    const server = makeServer()
    const scope = makeScope({ enabled: false, onWrite: () => server.emit('loader/volatile-update') })
    apply(server.ctx, { enabled: { get: () => scope.saved.enabled } })
    const client = makeClient(scope.scope)

    expect(server.liveTools()).toEqual([])
    expect(server.routes()).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])
    expect(server.unregisteredRoutes()).toEqual([])
    expect(server.eventNames()).toEqual(['loader/volatile-update'])
    expect(server.listenerCount('loader/volatile-update')).toBe(1)
    expect(server.listenerCount('tools/pre-execute')).toBe(0)

    await renderPage(client.component)
    expect(switchNode().getAttribute('aria-checked')).toBe('false')
    expect(container.textContent ?? '').toContain(DICT[KEY.hintEnabledOff])
    expect(container.textContent ?? '').not.toContain(DICT[KEY.hintEnabled])

    await act(async () => {
      switchNode().click()
    })
    expect(scope.mutateCalls()).toBe(0)
    expect(server.liveTools()).toEqual([])

    await act(async () => {
      saveButton().click()
    })
    await flush()
    expect(scope.mutateCalls()).toBe(1)
    expect(scope.saved.enabled).toBe(true)

    const expected = [...FACADE_TOOL_NAMES].sort()
    expect(server.liveTools()).toEqual(expected)
    expect(expected).toHaveLength(5)
    expect(server.eventNames()).toEqual(['loader/volatile-update', 'tools/pre-execute'])
    expect(server.listenerCount('loader/volatile-update')).toBe(1)
    expect(server.listenerCount('tools/pre-execute')).toBe(1)
    expect(server.routes()).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])
    expect(server.unregisteredRoutes()).toEqual([])

    server.dispose()
    expect(server.liveTools()).toEqual([])
    expect(server.unregisteredRoutes()).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])
  })
})
