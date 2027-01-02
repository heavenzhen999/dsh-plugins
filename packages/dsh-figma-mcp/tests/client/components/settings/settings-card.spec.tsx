/**
 * figma 一级页卡的结构与交互用例：段序（参数段 → 验证段）、段边界分隔线、参数段布尔行、验证段单条 split 操作行与四态描述句、状态读数档位与「无第二类二级入口」；渲染用手写 `react-dom/client` + `act`（本包无 `@testing-library/*` 依赖）。
 *
 * @module dsh-figma-mcp/tests/client/components/settings/settings-card
 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, useState, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DOT_STATE_OF_TIER,
  type ConfigCardActions,
  type ConfigCardProps,
  type ConfigCardState,
  type ConfigPageTranslate,
  type StatusTier,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, en, zh, type FigmaMcpKey } from '../../../../src/client/i18n/index.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import css from '../../../../src/client/components/settings/settings-card.module.css'
import { BRIDGE_PLUGIN_RELEASE_URL } from '../../../../src/shared/bridge.ts'
import { FIGMA_MCP_ROUTES, type BridgeState, type BridgeStatusSnapshot } from '../../../../src/shared/protocol.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const DICT_ZH: Readonly<Record<string, string>> = { ...zh }
const DICT_EN: Readonly<Record<string, string>> = { ...en }

const CARD_CSS = readFileSync(
  resolve(process.cwd(), 'src/client/components/settings/settings-card.module.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

const T_ZH: ConfigPageTranslate = (key) => DICT_ZH[key] ?? key
const T_EN: ConfigPageTranslate = (key) => DICT_EN[key] ?? key

function snapshot(state: BridgeState, overrides: Partial<BridgeStatusSnapshot> = {}): BridgeStatusSnapshot {
  return {
    state,
    pluginVersion: '0.6.0',
    fileCount: 1,
    boundFile: null,
    entryPath: '/x/index.mjs',
    lastError: null,
    ...overrides,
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

function fill(template: string, vars: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole))
}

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

interface FetchCall {
  method: string
  url: string
  body: string | null
}

interface FetchHarness {
  calls: FetchCall[]
}

function stubFetch(
  options: {
    statuses?: ReadonlyArray<BridgeStatusSnapshot | null | Promise<BridgeStatusSnapshot | null>>
    probes?: ReadonlyArray<ProbePayload | Error | Promise<ProbePayload>>
  } = {},
): FetchHarness {
  const statuses = [...(options.statuses ?? [])]
  const probes = [...(options.probes ?? [])]
  let lastStatus: BridgeStatusSnapshot | null = null
  const calls: FetchCall[] = []
  const mock = vi.fn(async (input: string, init?: RequestInit) => {
    calls.push({
      method: init?.method ?? 'GET',
      url: input,
      body: typeof init?.body === 'string' ? init.body : null,
    })
    if (input === FIGMA_MCP_ROUTES.test) {
      const next = probes.shift() ?? PROBE_OK
      const payload = next instanceof Promise ? await next : next
      if (payload instanceof Error) throw payload
      return { json: async () => payload }
    }
    const next = statuses.shift()
    const payload = next === undefined ? lastStatus : await next
    lastStatus = payload
    return { json: async () => payload }
  })
  vi.stubGlobal('fetch', mock)
  return { calls }
}

interface ActionCalls {
  edits: Array<{ field: string; value: unknown }>
  resets: string[]
  saves: number
}

interface CardHarness {
  card: ConfigCardProps
  calls: ActionCalls
}

function makeCard(
  options: {
    t?: ConfigPageTranslate
    enabled?: boolean
    text?: string
    writable?: boolean
    saving?: boolean
  } = {},
): CardHarness {
  const enabled = options.enabled ?? true
  const text = options.text ?? (enabled ? 'true' : 'false')
  const calls: ActionCalls = { edits: [], resets: [], saves: 0 }
  const actions: ConfigCardActions = {
    edit(field, value) {
      calls.edits.push({ field, value })
    },
    reset(field) {
      calls.resets.push(field)
    },
    save() {
      calls.saves += 1
    },
  }
  const state: ConfigCardState = {
    status: 'ready',
    value: { enabled },
    writable: options.writable ?? true,
    dirty: false,
    saving: options.saving ?? false,
    failed: false,
    invalid: false,
    field: () => ({ text, overridden: false, invalid: false }),
  }
  return { card: { state, actions, t: options.t ?? T_ZH }, calls }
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

function ensureRoot(): Root {
  if (root === undefined) {
    let created: Root | undefined
    act(() => {
      created = createRoot(container)
    })
    if (created === undefined) throw new Error('createRoot 未返回 root')
    root = created
  }
  return root
}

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

let mountSeq = 0

async function renderCard(card: ConfigCardProps): Promise<void> {
  mountSeq += 1
  const mounted = ensureRoot()
  act(() => {
    mounted.render(<SettingsCard key={mountSeq} {...card} />)
  })
  await flush()
}

/** 有状态草稿替身：编辑动作改写本地草稿并重渲染，模拟宿主在保存前把新草稿交回卡。 */
function LiveDraftCard({ base }: { base: ConfigCardProps }): ReactElement {
  const [draft, setDraft] = useState('true')
  const state: ConfigCardState = {
    ...base.state,
    field: () => ({ text: draft, overridden: false, invalid: false }),
  }
  const actions: ConfigCardActions = {
    ...base.actions,
    edit: (field, value) => {
      base.actions.edit(field, value)
      setDraft(value === true ? 'true' : 'false')
    },
  }
  return <SettingsCard state={state} actions={actions} t={base.t} />
}

async function renderLiveDraft(base: ConfigCardProps): Promise<void> {
  mountSeq += 1
  const mounted = ensureRoot()
  act(() => {
    mounted.render(<LiveDraftCard key={mountSeq} base={base} />)
  })
  await flush()
}

function cardRoot(): HTMLElement {
  const node = container.querySelector<HTMLElement>('[data-figma-settings-card]')
  expect(node, '找不到卡根节点').not.toBeNull()
  if (node === null) throw new Error('找不到卡根节点')
  return node
}

function sections(): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-config-section]')]
}

function sectionOf(name: 'params' | 'verify'): HTMLElement {
  const node = container.querySelector<HTMLElement>(`[data-config-section="${name}"]`)
  expect(node, `找不到段：${name}`).not.toBeNull()
  if (node === null) throw new Error(`找不到段：${name}`)
  return node
}

function fieldRow(): HTMLElement {
  const node = container.querySelector<HTMLElement>('[data-settings-field-row]')
  expect(node, '找不到字段行').not.toBeNull()
  if (node === null) throw new Error('找不到字段行')
  return node
}

function switchNode(): HTMLButtonElement {
  const node = container.querySelector<HTMLButtonElement>('[role="switch"]')
  expect(node, '找不到开关').not.toBeNull()
  if (node === null) throw new Error('找不到开关')
  return node
}

function resetButton(): HTMLButtonElement {
  const node = container.querySelector<HTMLButtonElement>('[data-settings-reset]')
  expect(node, '找不到复位键').not.toBeNull()
  if (node === null) throw new Error('找不到复位键')
  return node
}

function hintTexts(): string[] {
  return [...container.querySelectorAll<HTMLElement>('[data-settings-field-hint]')]
    .map((node) => node.textContent ?? '')
    .filter((text) => text !== '')
}

function actionRow(): HTMLElement {
  const node = container.querySelector<HTMLElement>('[data-action-row]')
  expect(container.querySelectorAll('[data-action-row]'), '动作行数').toHaveLength(1)
  if (node === null) throw new Error('找不到动作行')
  return node
}

function actionRowButton(): HTMLButtonElement {
  const button = actionRow().querySelector<HTMLButtonElement>('button')
  expect(button, '找不到动作行按钮').not.toBeNull()
  if (button === null) throw new Error('找不到动作行按钮')
  return button
}

function actionRowTitle(): HTMLElement {
  const node = actionRow().querySelector<HTMLElement>('[data-action-row-title]')
  expect(node, '找不到动作行标题').not.toBeNull()
  if (node === null) throw new Error('找不到动作行标题')
  return node
}

function actionRowDescription(): HTMLElement {
  const node = actionRow().querySelector<HTMLElement>('[data-action-row-description]')
  expect(node, '找不到动作行描述行').not.toBeNull()
  if (node === null) throw new Error('找不到动作行描述行')
  return node
}

function descriptionDotState(): string | null {
  return actionRowDescription().querySelector('[data-state]')?.getAttribute('data-state') ?? null
}

function buttons(): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('button')]
}

function occurrences(text: string): number {
  return (container.textContent ?? '').split(text).length - 1
}

describe('段序与结构：参数段 → 验证段（无提示块）', () => {
  it('两段自上而下：参数段 → 验证段，无状态段、无使用前置提示块', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    const parts = [...container.querySelectorAll<HTMLElement>('[data-config-section],[data-guide]')].map(
      (node) => node.getAttribute('data-config-section') ?? 'guide',
    )
    expect(parts).toEqual(['params', 'verify'])
    expect(sections().map((node) => node.getAttribute('data-config-section'))).toEqual(['params', 'verify'])
    expect(container.querySelector('[data-config-section="status"]')).toBeNull()
    expect(container.querySelector('[data-guide],[data-guide-title],[data-guide-body]')).toBeNull()
    for (const name of ['params', 'verify'] as const) {
      expect(container.querySelectorAll(`[data-config-section="${name}"]`), name).toHaveLength(1)
    }
    expect(sectionOf('params').parentElement).toBe(cardRoot())
    expect(sectionOf('verify').parentElement).toBe(cardRoot())
    expect(sectionOf('params').nextElementSibling).toBe(sectionOf('verify'))
  })

  it('卡只渲染一处，两段互不嵌套、都不带段标题', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    expect(container.querySelectorAll('[data-figma-settings-card]')).toHaveLength(1)
    expect(sectionOf('params').contains(sectionOf('verify'))).toBe(false)
    expect(cardRoot().querySelector('[data-guide]')).toBeNull()
    expect(container.querySelectorAll('h1,h2,h3,h4,h5,h6')).toHaveLength(0)
    expect(container.querySelectorAll('[data-section-title]')).toHaveLength(0)
  })

  it('配置节无使用前置提示块：桌面版要求、导入步骤、端口提示与下载链接都不出现，链接常量仍保留', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    const text = container.textContent ?? ''
    expect(text).not.toContain('使用前置')
    expect(text).not.toContain('Before you start')
    expect(text).not.toContain('Import plugin from manifest')
    expect(cardRoot().querySelector('a')).toBeNull()
    expect(cardRoot().innerHTML).not.toContain(BRIDGE_PLUGIN_RELEASE_URL)
    expect(BRIDGE_PLUGIN_RELEASE_URL).toMatch(/^https:\/\//)
  })

  it('段边界分隔线：只在验证段上落一条顶线（0.5px、取共享边界色），参数段无线；提示块与旧状态行样式已清理', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    expect(sectionOf('verify').className).toBe(css.divider)
    expect(sectionOf('params').className).toBe('')
    expect(sectionOf('verify').previousElementSibling).toBe(sectionOf('params'))
    expect(CARD_CSS).toMatch(/\.divider\s*\{[^}]*border-top:\s*0\.5px\s+solid\s+var\(--dsw-alias-border-l2\)/s)
    expect(CARD_CSS).not.toMatch(/\.guide/)
    expect(CARD_CSS).not.toMatch(/\.statusRow\s*\{/s)
    expect(CARD_CSS).not.toMatch(/\.summary\s*\{/s)
  })
})

describe('参数段：enabled 布尔行', () => {
  it('按共享字段行的堆叠形态渲染：标签在头行、开关是字段壳的直接子节点', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    const row = fieldRow()
    expect(sectionOf('params').contains(row)).toBe(true)
    const rowHead = row.children[0]
    expect(rowHead, '字段行缺少头行').toBeInstanceOf(HTMLElement)
    if (!(rowHead instanceof HTMLElement)) throw new Error('字段行缺少头行')
    const label = rowHead.querySelector('[data-settings-field-label]')
    expect(label?.textContent).toBe(DICT_ZH[KEY.labelEnabled])
    const shell = row.querySelector('[data-settings-field-shell="boolean"]')
    expect(shell, '找不到布尔字段壳').toBeInstanceOf(HTMLElement)
    if (!(shell instanceof HTMLElement)) throw new Error('找不到布尔字段壳')
    expect(shell.parentElement).toBe(row)
    expect(rowHead.contains(shell)).toBe(false)
    const control = switchNode()
    expect(shell.contains(control)).toBe(true)
    expect(control.getAttribute('aria-checked')).toBe('true')
    expect(control.getAttribute('aria-label')).toBe(DICT_ZH[KEY.labelEnabled])
    const reset = resetButton()
    expect(rowHead.contains(reset)).toBe(true)
    expect(reset.textContent).toBe(DICT_ZH[KEY.buttonReset])
    expect(reset.disabled).toBe(true)
  })

  it('复位键默认态禁用、偏离默认可点，点击只交复位动作（零写盘）', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    const harness = makeCard({ enabled: false })
    await renderCard(harness.card)
    const reset = resetButton()
    expect(reset.disabled).toBe(false)
    await act(async () => {
      reset.click()
    })
    expect(harness.calls.resets).toEqual(['enabled'])
    expect(harness.calls.edits).toHaveLength(0)
    expect(harness.calls.saves).toBe(0)
  })

  it('已保存为真、草稿为真时说明位是常态说明，位于开关下方且只在字段行内', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ enabled: true }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabled]])
    const hint = container.querySelector<HTMLElement>('[data-settings-field-hint]')
    expect(hint, '说明不在启用字段行内').not.toBeNull()
    if (hint === null) throw new Error('找不到字段说明')
    expect(fieldRow().contains(hint)).toBe(true)
    expect(switchNode().compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING, '说明不在开关下方').not.toBe(
      0,
    )
  })

  it('已保存为假、草稿为假时说明位切到假态说明且只出现一句', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ enabled: false }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabledOff]])
    expect(occurrences(DICT_ZH[KEY.hintEnabledOff]!)).toBe(1)
    expect(occurrences(DICT_ZH[KEY.hintEnabled]!)).toBe(0)
  })

  it('已保存为真、草稿为假时按草稿显示假态说明（不等保存）', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ enabled: true, text: 'false' }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabledOff]])
  })

  it('已保存为假、草稿为真时按草稿回到常态说明', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ enabled: false, text: 'true' }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabled]])
  })

  it('草稿去空白后为 false 才走假态说明：带空白的 false 仍算假，空串不算', async () => {
    stubFetch({ statuses: [snapshot('ready'), snapshot('ready')] })
    await renderCard(makeCard({ enabled: true, text: ' false ' }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabledOff]])
    await renderCard(makeCard({ enabled: false, text: '' }).card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabled]])
  })

  it('拨到假后说明位在保存前即时切换，且不触发保存', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    const harness = makeCard({ enabled: true })
    await renderLiveDraft(harness.card)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabled]])
    await act(async () => {
      switchNode().click()
    })
    expect(harness.calls.saves).toBe(0)
    expect(hintTexts()).toEqual([DICT_ZH[KEY.hintEnabledOff]])
  })

  it('拨开关只把布尔草稿交回调用方，不触发保存', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    const harness = makeCard()
    await renderCard(harness.card)
    await act(async () => {
      switchNode().click()
    })
    expect(harness.calls.edits).toEqual([{ field: 'enabled', value: false }])
    expect(harness.calls.resets).toHaveLength(0)
    expect(harness.calls.saves).toBe(0)
  })

  it('不可写或保存中：开关、复位键与测试按钮一并禁用', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ saving: true }).card)
    expect(switchNode().disabled).toBe(true)
    expect(resetButton().disabled).toBe(true)
    expect(actionRowButton().disabled).toBe(true)
  })
})

describe('验证段：一条 split 操作行', () => {
  it('恰一条 split 操作行：左列标题「连接测试」与描述行（状态点 + 状态句），右侧唯一「测试」按钮', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    expect(container.querySelectorAll('[data-action-row]')).toHaveLength(1)
    const row = actionRow()
    expect(sectionOf('verify').contains(row)).toBe(true)
    expect(row.getAttribute('data-action-row-variant')).toBe('split')
    expect(row.querySelector('[data-action-row-result]')).toBeNull()
    const title = actionRowTitle()
    const description = actionRowDescription()
    expect(title.textContent).toBe(DICT_ZH[KEY.verifyTitle])
    expect(description.textContent).toBe(DICT_ZH[KEY.statusReady])
    expect(description.querySelector('[data-state]')?.getAttribute('data-state')).toBe(DOT_STATE_OF_TIER.green)
    expect(description.parentElement).toBe(title.parentElement)
    expect(description.previousElementSibling).toBe(title)
    const rowButtons = [...row.querySelectorAll('button')]
    expect(rowButtons).toHaveLength(1)
    const button = rowButtons[0]
    expect(button?.textContent).toBe(DICT_ZH[KEY.testButton])
    expect(row.lastElementChild).toBe(button)
    expect(title.parentElement?.contains(button)).toBe(false)
    expect(occurrences(DICT_ZH[KEY.statusReady]!)).toBe(1)
  })

  it('首读在飞时描述行取未测试说明（灰点），读数落定后换档位句', async () => {
    const pending = deferred<BridgeStatusSnapshot>()
    stubFetch({ statuses: [pending.promise] })
    await renderCard(makeCard().card)
    expect(actionRowDescription().textContent).toBe(DICT_ZH[KEY.statusUntested])
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.gray)
    expect(actionRowButton().textContent).toBe(DICT_ZH[KEY.testButton])
    expect(actionRowButton().disabled).toBe(false)
    await act(async () => {
      pending.resolve(snapshot('ready'))
    })
    await flush()
    expect(actionRowDescription().textContent).toBe(DICT_ZH[KEY.statusReady])
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.green)
  })

  it('测试中：按钮禁用且文案为「测试中…」，描述行显示进行中句与灰点；成功后恢复按钮并显示已连接读数与绿点', async () => {
    const probe = deferred<ProbePayload>()
    stubFetch({ statuses: [snapshot('ready'), snapshot('ready')], probes: [probe.promise] })
    await renderCard(makeCard().card)
    await act(async () => {
      actionRowButton().click()
    })
    expect(actionRowButton().textContent).toBe(DICT_ZH[KEY.testRunning])
    expect(actionRowButton().disabled).toBe(true)
    expect(actionRowDescription().textContent).toBe(DICT_ZH[KEY.statusTesting])
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.gray)
    expect(actionRow().querySelector('[data-action-row-result]')).toBeNull()
    await act(async () => {
      probe.resolve(PROBE_OK)
    })
    await flush()
    expect(actionRowButton().textContent).toBe(DICT_ZH[KEY.testButton])
    expect(actionRowButton().disabled).toBe(false)
    expect(actionRowDescription().textContent).toBe(
      fill(DICT_ZH[KEY.testOk]!, { files: PROBE_OK.fileCount, ms: PROBE_OK.elapsedMs }),
    )
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.green)
  })

  it('失败：描述行显示失败原因与下一步，状态点转红，按钮文案恢复动作词', async () => {
    stubFetch({ statuses: [snapshot('ready'), snapshot('ready')], probes: [PROBE_FAIL] })
    await renderCard(makeCard().card)
    await act(async () => {
      actionRowButton().click()
    })
    await flush()
    expect(actionRowButton().textContent).toBe(DICT_ZH[KEY.testButton])
    expect(actionRowButton().disabled).toBe(false)
    expect(actionRowDescription().textContent).toBe(
      fill(DICT_ZH[KEY.testFail]!, { code: PROBE_FAIL.error!.code, reason: PROBE_FAIL.error!.message }),
    )
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.red)
  })

  it('点测试不写盘：写入口零调用，取数顺序 status → probe → status（空体 POST）', async () => {
    const harness = makeCard()
    const fetchHarness = stubFetch({ statuses: [snapshot('ready'), snapshot('ready')], probes: [PROBE_OK] })
    await renderCard(harness.card)
    await act(async () => {
      actionRowButton().click()
    })
    await flush()
    expect(fetchHarness.calls.map((call) => `${call.method} ${call.url}`)).toEqual([
      `GET ${FIGMA_MCP_ROUTES.status}`,
      `POST ${FIGMA_MCP_ROUTES.test}`,
      `GET ${FIGMA_MCP_ROUTES.status}`,
    ])
    expect(fetchHarness.calls[1]?.body).toBe('{}')
    expect(harness.calls.edits).toHaveLength(0)
    expect(harness.calls.resets).toHaveLength(0)
    expect(harness.calls.saves).toBe(0)
  })

  it('测试结果不被状态读数刷新覆盖：刷新回读到另一档仍保持结果句，重新进入才回档位句', async () => {
    const first = stubFetch({
      statuses: [snapshot('ready'), snapshot('plugin-disconnected')],
      probes: [PROBE_OK],
    })
    await renderCard(makeCard().card)
    await act(async () => {
      actionRowButton().click()
    })
    await flush()
    const okText = fill(DICT_ZH[KEY.testOk]!, { files: PROBE_OK.fileCount, ms: PROBE_OK.elapsedMs })
    expect(actionRowDescription().textContent).toBe(okText)
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.green)
    expect(first.calls).toHaveLength(3)
    unmountPage()
    stubFetch({ statuses: [snapshot('plugin-disconnected')] })
    await renderCard(makeCard().card)
    expect(actionRowDescription().textContent).toBe(DICT_ZH[KEY.statusPluginDisconnected])
    expect(descriptionDotState()).toBe(DOT_STATE_OF_TIER.yellow)
  })
})

describe('状态读数档位与第二份状态禁令', () => {
  it('各类读数各渲染一次：描述行状态句与状态点档位一致，无独立状态段 / 徽章 / Tag', async () => {
    const cases: ReadonlyArray<{
      status: BridgeStatusSnapshot | null
      tier: StatusTier
      key: FigmaMcpKey
      label: string
    }> = [
      { status: snapshot('ready'), tier: 'green', key: KEY.statusReady, label: '已连接' },
      { status: snapshot('plugin-disconnected'), tier: 'yellow', key: KEY.statusPluginDisconnected, label: '桥已启动' },
      { status: snapshot('dependency-missing'), tier: 'red', key: KEY.statusDependencyMissing, label: '依赖未安装' },
      { status: snapshot('unmounted'), tier: 'gray', key: KEY.statusNotMounted, label: '未挂载' },
      { status: null, tier: 'gray', key: KEY.statusNoSurface, label: '无状态面' },
    ]
    for (const item of cases) {
      unmountPage()
      stubFetch({ statuses: [item.status] })
      await renderCard(makeCard().card)
      expect(actionRowDescription().textContent, `${item.label} 状态句`).toBe(DICT_ZH[item.key])
      expect(descriptionDotState(), `${item.label} 状态点`).toBe(DOT_STATE_OF_TIER[item.tier])
      expect(occurrences(DICT_ZH[item.key]!), `${item.label} 状态句出现次数`).toBe(1)
      expect(container.querySelector('[data-status-row]')).toBeNull()
      expect(container.querySelector('[data-status-badge]')).toBeNull()
      expect(container.querySelector('[data-status-dot]')).toBeNull()
      expect(container.querySelector('[data-status-summary]')).toBeNull()
      expect(container.querySelector('[data-tone]'), `${item.label} Tag 节点`).toBeNull()
      expect(container.querySelector('[role="status"]')).toBeNull()
      expect(sectionOf('verify').contains(actionRow())).toBe(true)
    }
  })
})

describe('无第二类二级入口', () => {
  it('无 chevron、「查看」按钮与面包屑；卡内按钮只有复位键与「测试」', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard().card)
    const entryButtons = buttons()
      .filter((button) => button.getAttribute('role') !== 'switch')
      .map((button) => button.textContent)
    expect(entryButtons).toEqual([DICT_ZH[KEY.buttonReset], DICT_ZH[KEY.testButton]])
    expect(buttons().filter((button) => button.getAttribute('role') === 'switch')).toHaveLength(1)
    expect(container.textContent ?? '').not.toContain('查看')
    expect(container.querySelector('nav, [role="navigation"], [data-breadcrumb]')).toBeNull()
    expect(container.querySelector('[aria-label*="breadcrumb"], [aria-label*="面包屑"]')).toBeNull()
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
    const foreignSvg = [...container.querySelectorAll('svg')].filter((svg) => !svg.hasAttribute('data-state'))
    expect(foreignSvg).toHaveLength(0)
  })
})

describe('文案面', () => {
  it('恒等 t 下卡内文本全为键名（ASCII）：无硬编码中文', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ t: (key) => key, enabled: false }).card)
    expect(container.textContent ?? '').not.toMatch(/[\u4e00-\u9fff]/)
  })

  it('验证段失败句不带方位词（段序再重排也不会指错方向）', () => {
    expect(DICT_ZH[KEY.testFail]).not.toMatch(/下方|上方|below|above/)
    expect(DICT_EN[KEY.testFail]).not.toMatch(/下方|上方|below|above/)
  })

  it('en 侧文案逐字取英文字典（标签 / 复位 / 标题 / 描述 / 按钮）', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ t: T_EN, enabled: false }).card)
    expect(switchNode().getAttribute('aria-label')).toBe(DICT_EN[KEY.labelEnabled])
    expect(resetButton().textContent).toBe(DICT_EN[KEY.buttonReset])
    expect(actionRowTitle().textContent).toBe(DICT_EN[KEY.verifyTitle])
    expect(actionRowDescription().textContent).toBe(DICT_EN[KEY.statusReady])
    expect(actionRowButton().textContent).toBe(DICT_EN[KEY.testButton])
    expect(hintTexts()).toEqual([DICT_EN[KEY.hintEnabledOff]])
    expect(container.querySelector('[data-guide]')).toBeNull()
  })

  it('en 侧草稿为真时取常态说明键', async () => {
    stubFetch({ statuses: [snapshot('ready')] })
    await renderCard(makeCard({ t: T_EN, enabled: true }).card)
    expect(hintTexts()).toEqual([DICT_EN[KEY.hintEnabled]])
  })
})
