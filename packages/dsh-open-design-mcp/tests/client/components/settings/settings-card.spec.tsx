/**
 * 配置卡结构与交互：参数段（仅启用字段）→ 验证段（连接测试 split 操作行）；无配置原文、粘贴说明、端点读数、同步入口、状态段、状态徽章、结果详情或段标题；测试先读最新安装信息再以最新配置格式化体测试，读取失败不发测试、不写配置；保存读取失败在描述行按优先级显示。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/settings-card
 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import type { ConfigCardActions, ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import { createSaveGate } from '../../../../src/client/components/settings/save-gate.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../../src/shared/routes.ts'
import { formatPastedConfig } from '../../../../src/shared/paste.ts'
import type { ParseFailure } from '../../../../src/shared/paste.ts'
import type { DetectFailure, DetectOutcome, ProbeOutcome, StatusView } from '../../../../src/shared/server.ts'
import { CardHarness } from '../../../stubs/draft-harness.tsx'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

/** 卡样式模块原文（去注释）：段边界分隔线与段间距按文本断言，与渲染树断言互补。 */
const CARD_CSS = readFileSync(
  resolve(process.cwd(), 'src/client/components/settings/settings-card.module.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

function fill(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match)
}

const BANNED_COPY = ['粘贴', '配置原文', '配置 json', 'paste', 'configuration json', 'raw config'] as const

function expectNoBannedCopy(text: string): void {
  const lower = text.toLowerCase()
  for (const term of BANNED_COPY) {
    expect(lower, `出现禁用词「${term}」`).not.toContain(term)
  }
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response
}

interface Call {
  url: string
  init?: RequestInit
}

const IDLE_STATUS: StatusView = { enabled: false, hasConfig: false, state: { kind: 'idle' }, command: undefined }

const CONNECTED: StatusView = {
  enabled: true,
  hasConfig: true,
  state: { kind: 'connected', toolCount: 22 },
  command: '/usr/local/bin/od-helper',
}

const OK_PROBE: ProbeOutcome = {
  ok: true,
  toolCount: 22,
  toolNames: ['od_read', 'od_write'],
  endpoint: '/tmp/od-sidecar.sock',
  durationMs: 120,
}

const FAILED_PROBE: ProbeOutcome = {
  ok: false,
  stage: 'connect',
  timedOut: false,
  message: 'daemon could not be discovered',
}

const DETECT_OK: DetectOutcome = {
  ok: true,
  server: {
    name: 'open-design',
    command: '/Applications/Open Design.app/Contents/MacOS/Open Design',
    args: ['/tmp/daemon-cli.mjs', 'mcp'],
    env: { OD_DATA_DIR: '/tmp/od-data' },
    scriptPath: '/tmp/daemon-cli.mjs',
    dataDir: '/tmp/od-data',
  },
  endpoint: '/tmp/od-sidecar.sock',
  notes: [],
}

const LATEST_BODY = formatPastedConfig(DETECT_OK.server)

const DETECT_FAILURES: ReadonlyArray<{
  failure: DetectFailure
  key: (typeof KEY)[
    | 'detectFailedNoInstall'
    | 'detectFailedUnreadable'
    | 'detectFailedEndpointMissing'
    | 'detectFailedNotSocket']
  dot: string
}> = [
  { failure: { kind: 'no-install', detail: '未找到安装信息' }, key: KEY.detectFailedNoInstall, dot: 'error' },
  { failure: { kind: 'unreadable-install', detail: '字段缺失' }, key: KEY.detectFailedUnreadable, dot: 'error' },
  {
    failure: { kind: 'endpoint-missing', candidates: ['/tmp/od.sock'] },
    key: KEY.detectFailedEndpointMissing,
    dot: 'error',
  },
  {
    failure: { kind: 'endpoint-not-socket', candidates: ['/tmp/od.sock'] },
    key: KEY.detectFailedNotSocket,
    dot: 'error',
  },
]

function stubChannel(
  options: {
    status?: StatusView
    probe?: ProbeOutcome
    probeStatus?: number
    detect?: DetectOutcome
    detectResponder?: () => Promise<Response>
    testResponder?: () => Promise<Response>
  } = {},
): Call[] {
  const calls: Call[] = []
  const mock = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(init === undefined ? { url } : { url, init })
    if (url === OPEN_DESIGN_MCP_ROUTES.status) return Promise.resolve(makeResponse(options.status ?? CONNECTED))
    if (url === OPEN_DESIGN_MCP_ROUTES.detect) {
      return options.detectResponder !== undefined
        ? options.detectResponder()
        : Promise.resolve(makeResponse(options.detect ?? DETECT_OK))
    }
    if (url === OPEN_DESIGN_MCP_ROUTES.test) {
      return options.testResponder !== undefined
        ? options.testResponder()
        : Promise.resolve(makeResponse(options.probe ?? OK_PROBE, options.probeStatus ?? 200))
    }
    return Promise.reject(new Error(`unexpected url: ${url}`))
  }
  vi.stubGlobal('fetch', vi.fn(mock))
  return calls
}

function makeActions(): ConfigCardActions {
  return { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
}

function renderCard(
  options: {
    status?: StatusView
    value?: Record<string, unknown>
    state?: Partial<ConfigCardState>
    probe?: ProbeOutcome
    probeStatus?: number
    detect?: DetectOutcome
    detectResponder?: () => Promise<Response>
    texts?: Record<string, string>
    testResponder?: () => Promise<Response>
    t?: (key: string) => string
    saveGate?: ReturnType<typeof createSaveGate>
  } = {},
): { calls: Call[]; actions: ConfigCardActions } {
  const calls = stubChannel(options)
  const actions = makeActions()
  render(
    createElement(CardHarness, {
      value: options.value ?? { enabled: true, rawConfig: '' },
      ...(options.texts === undefined ? {} : { texts: options.texts }),
      ...(options.state === undefined ? {} : { stateOverrides: options.state }),
      ...(options.saveGate === undefined ? {} : { saveGate: options.saveGate }),
      t: options.t ?? translate,
      actions,
    }),
  )
  return { calls, actions }
}

function sections(): Element[] {
  return [...document.querySelectorAll('[data-config-section]')]
}

function sectionOf(name: string): Element {
  const node = document.querySelector(`[data-config-section="${name}"]`)
  if (node === null) throw new Error(`缺少 ${name} 段`)
  return node
}

function actionRow(): HTMLElement {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-action-row]')]
  expect(rows.length, '动作行不是恰一条').toBe(1)
  if (rows[0] === undefined) throw new Error('缺少动作行')
  return rows[0]
}

function description(): HTMLElement {
  const node = actionRow().querySelector<HTMLElement>('[data-action-row-description]')
  if (node === null) throw new Error('动作行缺少描述行')
  return node
}

function descriptionDotState(): string | null {
  return description().querySelector('[data-state]')?.getAttribute('data-state') ?? null
}

function testButton(): HTMLButtonElement {
  const button = actionRow().querySelector<HTMLButtonElement>('button')
  if (button === null) throw new Error('动作行缺少按钮')
  return button
}

function callsOf(calls: readonly Call[], url: string): Call[] {
  return calls.filter((call) => call.url === url)
}

async function settled(expected: string): Promise<void> {
  await waitFor(() => expect(screen.getByText(expected)).toBeDefined())
}

const DRAFT = '{\n  "servers": { "open-design": { "command": "/tmp/draft" } }\n}'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('2.6 · 两段结构（参数 → 验证），无状态段与段标题', () => {
  it('配置节恰两段：parameters → verify，互不嵌套，每段恰一处；无状态段', () => {
    renderCard()
    const parts = sections()
    expect(parts.map((node) => node.getAttribute('data-config-section'))).toEqual(['parameters', 'verify'])
    expect(document.querySelector('[data-config-section="status"]')).toBeNull()
    const [parameters, verify] = parts
    expect(parameters!.contains(verify!)).toBe(false)
    expect(verify!.contains(parameters!)).toBe(false)
    for (const name of ['parameters', 'verify']) {
      expect(document.querySelectorAll(`[data-config-section="${name}"]`)).toHaveLength(1)
    }
  })

  it('无段标题 / 块标题：卡内没有任何标题节点，也无配置节标题标记', () => {
    renderCard()
    expect(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(0)
    expect(document.querySelectorAll('[data-config-section-title]')).toHaveLength(0)
    expect(document.body.textContent).not.toContain('端点同步')
  })

  it('配置项直接排在页面底上：根容器无外层卡壳，段容器无内衬与底色（段边界只余一条分隔线）', () => {
    renderCard()
    const root = document.querySelector<HTMLElement>('[data-open-design-settings-card]')
    expect(root).not.toBeNull()
    expect(root!.firstElementChild?.getAttribute('data-config-section')).toBe('parameters')
    expect(root!.children[1]?.getAttribute('data-config-section')).toBe('verify')
    expect(root!.children).toHaveLength(2)
  })

  it('顶层恰一条分隔线：只落在验证段顶边，参数段无顶线，两段相邻不嵌套', () => {
    renderCard()
    const [parameters, verify] = sections() as [Element, Element]
    expect(parameters.previousElementSibling).toBeNull()
    expect(verify.previousElementSibling).toBe(parameters)
    expect(verify.nextElementSibling).toBeNull()
    expect(document.querySelectorAll('[data-config-section] + [data-config-section]')).toHaveLength(1)
  })

  it('分隔线取共享层既有线宽与边界色；段容器不留单向间距，线两侧留白由两段内部行内衬各出一份', () => {
    // 选择器本身参与断言：必须是卡内已作用域的 `.sections` / `.section` 类，不能是原样输出的属性选择器（属性选择器在 CSS Modules 下是全局规则，会外溢到同属性节点）。
    const rule = /\.sections\s*>\s*\.section\s*\+\s*\.section\s*\{([^}]*)\}/s.exec(CARD_CSS)
    expect(rule, '缺少作用域化的顶层段分隔线规则').not.toBeNull()
    expect(CARD_CSS).not.toMatch(/\[\s*data-config-section\s*\]/)
    expect(rule![1]).toMatch(/border-top:\s*0\.5px\s+solid\s+var\(--dsw-alias-border-l2\)/)
    expect(rule![1]).not.toMatch(/margin|padding/)
    expect(CARD_CSS).toMatch(/\.sections\s*\{[^}]*gap:\s*0[;}\s]/)
  })
})

describe('2.6 / 3.1 · 只渲染启用字段与连接测试行；旧入口不渲染', () => {
  it('只渲染启用字段一行：唯一一枚「恢复默认」、无配置原文编辑区、无粘贴说明、无端点读数、无同步入口', async () => {
    renderCard()
    await settled('/usr/local/bin/od-helper')

    const rows = [...document.querySelectorAll('[data-settings-field-row]')]
    expect(rows).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-reset]')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: zh[KEY.buttonReset] })).toHaveLength(1)
    expect(rows[0]!.textContent).toContain(zh[KEY.labelEnabled])
    expect(document.querySelectorAll('textarea')).toHaveLength(0)
    expect(document.querySelectorAll('input')).toHaveLength(0)
    expect(document.querySelector('[data-endpoint-summary]')).toBeNull()
    expect(document.querySelector('[data-status-row]')).toBeNull()
    expect(screen.queryByRole('button', { name: '同步' })).toBeNull()
    const text = document.body.textContent ?? ''
    expectNoBannedCopy(text)
    expect(text).not.toContain('端点')
    expect(text).not.toContain('同步')
    expect(text).not.toContain('已覆盖')
    expect(text).not.toContain('已更新')
  })

  it('状态徽章与结果详情块都不渲染：无 Tag / tone、无 ProbeResult 节点、无独立结果行', async () => {
    renderCard({ status: CONNECTED })
    await settled('/usr/local/bin/od-helper')

    expect(document.querySelectorAll('[data-tone]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-status-row]')).toHaveLength(0)
    expect(actionRow().querySelector('[data-action-row-result]')).toBeNull()
    expect(document.querySelector('[data-testid="open-design-mcp-probe"]')).toBeNull()
    expect(document.querySelectorAll('[data-config-section="verify"]').length).toBe(1)
  })

  it('仅启用字段带「恢复默认」：点击只交 enabled 草稿，不写配置、不触碰 rawConfig', async () => {
    const { actions } = renderCard({ value: { enabled: true, rawConfig: 'saved-raw' } })
    await settled('/usr/local/bin/od-helper')

    const reset = screen.getByRole('button', { name: zh[KEY.buttonReset] })
    fireEvent.click(reset)

    expect(actions.reset).toHaveBeenCalledWith('enabled')
    expect(actions.reset).not.toHaveBeenCalledWith('rawConfig')
    expect(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }).getAttribute('aria-checked')).toBe('false')
    expect(actions.save).not.toHaveBeenCalled()
  })

  it('注册字段表保留 rawConfig 与 enabled，渲染树只出现 enabled（rawConfig 不计配置项）', async () => {
    expect(FIELDS.map((spec) => spec.field)).toEqual(['rawConfig', 'enabled'])
    expect(FIELDS.find((spec) => spec.field === 'rawConfig')?.kind).toBe('multiline')
    renderCard({ value: { enabled: true, rawConfig: 'saved-raw' } })
    await settled('/usr/local/bin/od-helper')

    const rows = [...document.querySelectorAll('[data-settings-field-row]')]
    expect(rows).toHaveLength(1)
    expect(rows[0]!.textContent).toContain(zh[KEY.labelEnabled])
    expect(document.body.textContent).not.toContain('saved-raw')
    expect(document.querySelectorAll('textarea')).toHaveLength(0)
  })
})

describe('2.1 / 2.2 · 连接测试 split 操作行', () => {
  it('一条 split 动作行：左标题「连接测试」与描述行（状态点 + 状态句），右侧唯一「测试」按钮', async () => {
    renderCard({ status: CONNECTED })
    await settled('/usr/local/bin/od-helper')

    const row = actionRow()
    expect(row.getAttribute('data-action-row-variant')).toBe('split')
    expect(sectionOf('verify').contains(row)).toBe(true)
    expect(sectionOf('parameters').contains(row)).toBe(false)

    const title = row.querySelector('[data-action-row-title]')
    expect(title?.textContent).toBe(zh[KEY.verifyTitle])
    const desc = description()
    expect(desc.querySelector('[data-state]')?.getAttribute('data-state')).toBe('done')
    expect(desc.textContent).toContain('/usr/local/bin/od-helper')
    expect(title!.compareDocumentPosition(desc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    expect(row.querySelectorAll('button')).toHaveLength(1)
    expect(testButton().textContent).toBe(zh[KEY.buttonTest])
    expect(testButton().disabled).toBe(false)
  })

  it('未测试时描述行取状态读数档位句，状态点按四档着色，且不含粘贴 / 配置原文 / 配置 JSON 及英文对应词', async () => {
    const unparsedFailures: readonly ParseFailure[] = [
      { kind: 'invalid-json', detail: 'Unexpected token }' },
      { kind: 'missing-servers', detail: 'missing servers' },
      { kind: 'missing-entry', expected: 'open-design' },
      { kind: 'invalid-field', field: 'servers.open-design.args', expected: 'array', actual: 'string' },
    ]
    const cases: ReadonlyArray<{ status: StatusView; summary: string; dot: string }> = [
      { status: IDLE_STATUS, summary: zh[KEY.statusIdleHint], dot: 'idle' },
      {
        status: { ...IDLE_STATUS, hasConfig: true },
        summary: zh[KEY.statusDisabledHint],
        dot: 'idle',
      },
      ...unparsedFailures.map((failure) => ({
        status: { enabled: true, hasConfig: true, state: { kind: 'unparsed' as const, failure } } satisfies StatusView,
        summary: zh[KEY.statusUnparsedHint],
        dot: 'warning',
      })),
      {
        status: {
          ...IDLE_STATUS,
          hasConfig: true,
          state: { kind: 'failed', reason: 'daemon could not be discovered' },
        },
        summary: fill(zh[KEY.statusFailedHint], { reason: 'daemon could not be discovered' }),
        dot: 'error',
      },
    ]
    for (const item of cases) {
      renderCard({ status: item.status })
      await settled(item.summary)
      expect(description().textContent).toContain(item.summary)
      expectNoBannedCopy(description().textContent ?? '')
      expect(descriptionDotState()).toBe(item.dot)
      cleanup()
    }
  })

  it('未配置与配置无法解析时描述行在 zh / en 下都不含粘贴 / 配置原文 / 配置 JSON 及英文对应词', async () => {
    const translateEn = (key: string): string => (en as Record<string, string>)[key] ?? key
    const unparsed: StatusView = {
      enabled: true,
      hasConfig: true,
      state: { kind: 'unparsed', failure: { kind: 'invalid-json', detail: 'Unexpected token }' } },
    }
    const cases: ReadonlyArray<{ status: StatusView; expected: string; t: (key: string) => string }> = [
      { status: IDLE_STATUS, expected: zh[KEY.statusIdleHint], t: translate },
      { status: IDLE_STATUS, expected: en[KEY.statusIdleHint], t: translateEn },
      { status: unparsed, expected: zh[KEY.statusUnparsedHint], t: translate },
      { status: unparsed, expected: en[KEY.statusUnparsedHint], t: translateEn },
    ]
    for (const item of cases) {
      renderCard({ status: item.status, t: item.t })
      await settled(item.expected)
      expect(description().textContent).toContain(item.expected)
      expectNoBannedCopy(description().textContent ?? '')
      cleanup()
    }
  })
})

describe('3.3 / 3.5 · 测试先读最新安装信息，再以最新配置格式化体测试，不写配置', () => {
  it('测试成功路径：postDetect 一次 → postTest 请求体为最新配置格式化体，写入调用 0 次', async () => {
    const value = { enabled: true, rawConfig: '/tmp/saved-raw' }
    const { calls, actions } = renderCard({ value, texts: { rawConfig: DRAFT } })
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())

    const success = fill(zh[KEY.testSuccessTitle], { count: '22', duration: '0.1' })
    await waitFor(() => expect(description().textContent).toContain(success))
    const detectCalls = callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)
    const testCalls = callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)
    expect(detectCalls).toHaveLength(1)
    expect(testCalls).toHaveLength(1)
    expect(calls.indexOf(detectCalls[0]!)).toBeLessThan(calls.indexOf(testCalls[0]!))
    expect(testCalls[0]!.init?.method).toBe('POST')
    expect(testCalls[0]!.init?.body).toBe(LATEST_BODY)
    expect(testCalls[0]!.init?.body).not.toBe(DRAFT)
    expect(testCalls[0]!.init?.body).not.toBe('/tmp/saved-raw')
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.reset).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
  })

  it('每次测试各触发一次最新读取，两次测试不共用缓存结果', async () => {
    const { calls } = renderCard()
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())
    const success = fill(zh[KEY.testSuccessTitle], { count: '22', duration: '0.1' })
    await waitFor(() => expect(description().textContent).toContain(success))
    fireEvent.click(testButton())
    await waitFor(() => expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(2))
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(2)
  })

  it('测试读取失败（DetectFailure 四支）：不发测试、不写配置，描述行显示失败原因与下一步', async () => {
    for (const item of DETECT_FAILURES) {
      const { calls, actions } = renderCard({
        detect: { ok: false, failure: item.failure },
      })
      await settled('/usr/local/bin/od-helper')

      fireEvent.click(testButton())

      await waitFor(() => expect(description().textContent).toContain(zh[item.key]))
      expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
      expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(0)
      expect(description().textContent).toContain('重试')
      expectNoBannedCopy(description().textContent ?? '')
      expect(descriptionDotState()).toBe(item.dot)
      expect(testButton().textContent).toBe(zh[KEY.buttonTest])
      expect(testButton().disabled).toBe(false)
      expect(actions.edit).not.toHaveBeenCalled()
      expect(actions.reset).not.toHaveBeenCalled()
      expect(actions.save).not.toHaveBeenCalled()
      cleanup()
    }
  })

  it('测试读取网络层失败：不发测试、不写配置，描述行显示失败原因与下一步', async () => {
    const { calls, actions } = renderCard({
      detectResponder: () => Promise.reject(new Error('fetch failed')),
    })
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())

    await waitFor(() => expect(description().textContent).toContain('fetch failed'))
    expect(description().textContent).toContain('重试')
    expectNoBannedCopy(description().textContent ?? '')
    expect(descriptionDotState()).toBe('error')
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(0)
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
  })

  it('进行中：描述行显示进行中句、灰点、按钮文案「测试中…」并禁用；结束后结果句、绿点，按钮回动作词，不渲染结果详情', async () => {
    let release: (value: Response) => void = () => undefined
    const { calls } = renderCard({
      testResponder: () => new Promise<Response>((resolve) => (release = resolve)),
    })
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())
    await waitFor(() => expect(description().textContent).toContain(zh[KEY.testRunningTitle]))
    expect(descriptionDotState()).toBe('idle')
    expect(testButton().disabled).toBe(true)
    expect(testButton().textContent).toBe(zh[KEY.buttonTesting])
    expect(testButton().textContent).toBe('测试中…')
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(1)
    expect(document.querySelector('[data-testid="open-design-mcp-probe"]')).toBeNull()

    release(makeResponse(OK_PROBE))
    const success = fill(zh[KEY.testSuccessTitle], { count: '22', duration: '0.1' })
    await waitFor(() => expect(description().textContent).toContain(success))
    expect(descriptionDotState()).toBe('done')
    expect(testButton().disabled).toBe(false)
    expect(testButton().textContent).toBe(zh[KEY.buttonTest])
    expect(testButton().textContent).toBe('测试')
    expect(document.querySelector('[data-action-row-result]')).toBeNull()
    expect(document.querySelector('[data-testid="open-design-mcp-probe"]')).toBeNull()
  })

  it('测试失败：失败原因与下一步由描述行承载，红点；不写配置、不渲染结果详情', async () => {
    const { actions } = renderCard({ status: CONNECTED, probe: FAILED_PROBE })
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())

    const failedSentence = fill(zh[KEY.testFailedSentence], {
      stage: zh[KEY.testStageConnect],
      message: FAILED_PROBE.message,
    })
    await waitFor(() => expect(description().textContent).toContain(failedSentence))
    expect(description().textContent).toContain(FAILED_PROBE.message)
    expect(description().textContent).not.toContain('等待超时')
    expect(descriptionDotState()).toBe('error')
    expect(description().textContent).not.toContain('/usr/local/bin/od-helper')
    expect(actions.save).not.toHaveBeenCalled()
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.reset).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="open-design-mcp-probe"]')).toBeNull()
  })

  it('测试请求被拒（400 draft-invalid）：描述行显示字典句，不含 URL / HTTP 状态码 / 阶段词', async () => {
    const { calls, actions } = renderCard({
      status: CONNECTED,
      probeStatus: 400,
    })
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(testButton())

    await waitFor(() => expect(description().textContent).toBe(zh[KEY.testDraftInvalid]))
    expect(descriptionDotState()).toBe('error')
    expect(description().textContent).not.toContain('HTTP')
    expect(description().textContent).not.toContain(OPEN_DESIGN_MCP_ROUTES.test)
    expectNoBannedCopy(description().textContent ?? '')
    expect(actions.save).not.toHaveBeenCalled()
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(1)
  })

  it('已有测试结果时状态读数刷新不覆盖描述行结果句', async () => {
    const { calls } = renderCard({ status: CONNECTED, probe: OK_PROBE })
    await settled('/usr/local/bin/od-helper')
    const statusBefore = callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status).length

    fireEvent.click(testButton())
    const success = fill(zh[KEY.testSuccessTitle], { count: '22', duration: '0.1' })
    await waitFor(() => expect(description().textContent).toContain(success))

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    await waitFor(() => expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(statusBefore + 1))
    expect(description().textContent).toContain(success)
    expect(descriptionDotState()).toBe('done')
  })

  it('测试读取失败后状态读数刷新也不覆盖失败句', async () => {
    const { calls } = renderCard({
      status: CONNECTED,
      detect: { ok: false, failure: DETECT_FAILURES[0]!.failure },
    })
    await settled('/usr/local/bin/od-helper')
    const statusBefore = callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status).length

    fireEvent.click(testButton())
    await waitFor(() => expect(description().textContent).toContain(zh[KEY.detectFailedNoInstall]))

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    await waitFor(() => expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(statusBefore + 1))
    expect(description().textContent).toContain(zh[KEY.detectFailedNoInstall])
    expect(descriptionDotState()).toBe('error')
  })
})

describe('3.4 / 3.5 · 保存读取失败状态（SaveGate）在描述行的显示、优先级与清除', () => {
  const saveFailure = { kind: 'detect' as const, failure: { kind: 'unreadable-install' as const, detail: '字段缺失' } }

  it('保存读取失败句按优先级覆盖状态读数与测试结果，状态刷新不覆盖；下一次测试开始清除', async () => {
    const gate = createSaveGate()
    let release: (value: Response) => void = () => undefined
    const { calls } = renderCard({
      value: { enabled: true, rawConfig: '' },
      saveGate: gate,
      testResponder: () => new Promise<Response>((resolve) => (release = resolve)),
    })
    await settled('/usr/local/bin/od-helper')
    const statusBefore = callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status).length

    act(() => {
      gate.setFailure(saveFailure)
    })
    await waitFor(() => expect(description().textContent).toBe(zh[KEY.detectFailedUnreadable]))
    expect(descriptionDotState()).toBe('error')
    expect(description().textContent).toContain('重试')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    await waitFor(() => expect(callsOf(calls, OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(statusBefore + 1))
    expect(description().textContent).toBe(zh[KEY.detectFailedUnreadable])

    fireEvent.click(testButton())
    await waitFor(() => expect(description().textContent).toContain(zh[KEY.testRunningTitle]))
    expect(descriptionDotState()).toBe('idle')
    expect(testButton().textContent).toBe(zh[KEY.buttonTesting])

    release(makeResponse(OK_PROBE))
    const success = fill(zh[KEY.testSuccessTitle], { count: '22', duration: '0.1' })
    await waitFor(() => expect(description().textContent).toContain(success))
    expect(description().textContent).not.toContain(zh[KEY.detectFailedUnreadable])
    expect(gate.getSnapshot().failure).toBeNull()
  })

  it('重新进入页面（卡片重新挂载）时清除上次保存读取失败，描述行回到状态读数', async () => {
    const gate = createSaveGate()
    renderCard({ value: { enabled: true, rawConfig: '' }, saveGate: gate })
    await settled('/usr/local/bin/od-helper')

    act(() => {
      gate.setFailure(saveFailure)
    })
    await waitFor(() => expect(description().textContent).toBe(zh[KEY.detectFailedUnreadable]))

    cleanup()
    renderCard({ value: { enabled: true, rawConfig: '' }, saveGate: gate })

    await waitFor(() => expect(description().textContent).toContain('/usr/local/bin/od-helper'))
    expect(description().textContent).not.toContain(zh[KEY.detectFailedUnreadable])
    expect(gate.getSnapshot().failure).toBeNull()
  })
})

describe('2.6 · 文案全经 t 取词', () => {
  it('换一份字典即整体换词（启用标签 / 说明 / 操作行标题 / 按钮 / 复位 / 测试结果句无写死字符串）', async () => {
    stubChannel({})
    const patched = (key: string): string => `⟨${key}⟩`
    render(
      createElement(CardHarness, {
        value: { enabled: false, rawConfig: '' },
        t: patched,
        actions: makeActions(),
      }),
    )

    expect(await screen.findByText(`⟨${KEY.labelEnabled}⟩`)).toBeDefined()
    expect(screen.getByText(`⟨${KEY.hintEnabledOff}⟩`)).toBeDefined()
    expect(screen.getByText(`⟨${KEY.verifyTitle}⟩`)).toBeDefined()
    expect(screen.getByRole('button', { name: `⟨${KEY.buttonTest}⟩` })).toBeDefined()
    expect(screen.getAllByRole('button', { name: `⟨${KEY.buttonReset}⟩` })).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: `⟨${KEY.buttonTest}⟩` }))
    await waitFor(() => expect(description().textContent).toContain(`⟨${KEY.testSuccessTitle}⟩`))
  })
})
