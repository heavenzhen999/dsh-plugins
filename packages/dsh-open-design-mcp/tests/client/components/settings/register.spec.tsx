/**
 * 配置页注册点：注册目标是宿主按包槽（槽 key 取包名、取数用 `NS`、注册项不带排序字段），宿主注入面 → 卡 props 的映射只在注册点发生；测试与保存各触发一次最新安装信息读取，成功用最新配置取值且保存只经宿主 `actions.save()` 写入，读取失败不沿用旧值且描述行显示失败句。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/register
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement, type ComponentType } from 'react'
import { PLUGINS_BUNDLE_CONFIG_SLOT, type ConfigSlotContext } from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormPathOp, SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { registerSettingsCard } from '../../../../src/client/components/settings/register.ts'
import { formatPastedConfig } from '../../../../src/shared/paste.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../../src/shared/routes.ts'
import type { DetectOutcome, ProbeOutcome, StatusView } from '../../../../src/shared/server.ts'

const PACKAGE_NAME = '@heavenzhen999/dsh-open-design-mcp'

interface Entry {
  meta: Record<string, unknown>
  component: unknown
}

const IDLE_STATUS: StatusView = { enabled: false, hasConfig: false, state: { kind: 'idle' }, command: undefined }

const CONNECTED: StatusView = {
  enabled: true,
  hasConfig: true,
  state: { kind: 'connected', toolCount: 22 },
  command: '/usr/local/bin/od-helper',
}

const SAVED_DRAFT = '{\n  "servers": {\n    "open-design": { "command": "/tmp/od" }\n  }\n}'

const DETECT_OK: DetectOutcome = {
  ok: true,
  server: {
    name: 'open-design',
    command: '/latest/Open Design.app/Contents/MacOS/Open Design',
    args: ['/latest/daemon-cli.mjs', 'mcp'],
    env: { OD_DATA_DIR: '/latest/od-data' },
    scriptPath: '/latest/daemon-cli.mjs',
    dataDir: '/latest/od-data',
  },
  endpoint: '/tmp/latest.sock',
  notes: [],
}

const LATEST_BODY = formatPastedConfig(DETECT_OK.server)

const OK_PROBE: ProbeOutcome = {
  ok: true,
  toolCount: 22,
  toolNames: ['od_read', 'od_write'],
  endpoint: '/tmp/od.sock',
  durationMs: 100,
}

interface Call {
  url: string
  init?: RequestInit
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response
}

interface Channel {
  calls: Call[]
  setDetectOutcome: (outcome: DetectOutcome) => void
  setDetectResponder: (responder: (() => Promise<Response>) | undefined) => void
}

function stubChannel(options: { status?: StatusView; detect?: DetectOutcome } = {}): Channel {
  const calls: Call[] = []
  let detectOutcome: DetectOutcome = options.detect ?? DETECT_OK
  let detectResponder: (() => Promise<Response>) | undefined
  const mock = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(init === undefined ? { url } : { url, init })
    if (url === OPEN_DESIGN_MCP_ROUTES.status) return Promise.resolve(makeResponse(options.status ?? CONNECTED))
    if (url === OPEN_DESIGN_MCP_ROUTES.detect) {
      return detectResponder !== undefined ? detectResponder() : Promise.resolve(makeResponse(detectOutcome))
    }
    if (url === OPEN_DESIGN_MCP_ROUTES.test) return Promise.resolve(makeResponse(OK_PROBE))
    return Promise.reject(new Error(`unexpected url: ${url}`))
  }
  vi.stubGlobal('fetch', vi.fn(mock))
  return {
    calls,
    setDetectOutcome: (outcome) => {
      detectOutcome = outcome
    },
    setDetectResponder: (responder) => {
      detectResponder = responder
    },
  }
}

function fakeScope(initial: { enabled: boolean; rawConfig: string }): {
  scope: SettingsFormScope<Record<string, unknown>>
  ops: SettingsFormPathOp[][]
  read: () => { enabled: boolean; rawConfig: string }
} {
  const listeners = new Set<() => void>()
  const ops: SettingsFormPathOp[][] = []
  let value = { ...initial }
  const scope: SettingsFormScope<Record<string, unknown>> = {
    getSnapshot: () => ({
      status: 'ready' as const,
      value: { ...value },
      base: {},
      user: {},
      writable: true,
      revision: 1,
    }),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    mutate: (next) => {
      ops.push([...next])
      const staged = { ...value }
      for (const op of next) {
        const field = op.path[0]
        if (field === undefined) continue
        if (op.op === 'set') (staged as Record<string, unknown>)[field] = op.value
        else delete (staged as Record<string, unknown>)[field]
      }
      value = staged as { enabled: boolean; rawConfig: string }
      for (const listener of [...listeners]) listener()
      return Promise.resolve(true)
    },
  }
  return { scope, ops, read: () => ({ ...value }) }
}

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

function makeCtx(scope?: SettingsFormScope<Record<string, unknown>>): {
  ctx: ConfigSlotContext
  injected: string[]
  specReads: string[]
  entries: Entry[]
} {
  const injected: string[] = []
  const specReads: string[] = []
  const entries: Entry[] = []
  const ctx: ConfigSlotContext = {
    locale: { bind: () => (key: string) => key, register: () => () => {} },
    ...(scope === undefined
      ? {}
      : {
          configForms: {
            get: <T,>() => scope as unknown as SettingsFormScope<T>,
          },
        }),
    slots: {
      inject: (name: string, callback: () => unknown) => {
        injected.push(name)
        callback()
        return () => {
          entries.length = 0
        }
      },
      register: (meta: Record<string, unknown>, component: unknown) => {
        entries.push({ meta, component })
        return () => {}
      },
    },
  }
  ;(ctx.slots as { spec?: (name: string) => unknown }).spec = (name: string) => {
    specReads.push(name)
    return undefined
  }
  return { ctx, injected, specReads, entries }
}

function pageOf(entries: readonly Entry[]): ComponentType<Record<string, unknown>> {
  const entry = entries.find((candidate) => candidate.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
  if (entry === undefined) throw new Error('配置页未注册进宿主按包配置槽')
  return entry.component as ComponentType<Record<string, unknown>>
}

function renderPage(entries: readonly Entry[]): void {
  render(createElement(pageOf(entries), { view: 'page', t: translate }))
}

async function settled(expected: string): Promise<void> {
  await waitFor(() => expect(screen.getByText(expected)).toBeDefined())
}

function callsOf(calls: readonly Call[], url: string): Call[] {
  return calls.filter((call) => call.url === url)
}

function descriptionText(): string {
  return document.querySelector('[data-action-row-description]')?.textContent ?? ''
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('2.5 / 2.6 · registerSettingsCard · 宿主按包配置槽', () => {
  it('注册进 plugins.bundle.config：槽 key 逐字取包名、locale 取本包 NS、注册项不带卡序', () => {
    const { scope } = fakeScope({ enabled: false, rawConfig: '' })
    const harness = makeCtx(scope)
    const dispose = registerSettingsCard(harness.ctx)

    expect(dispose).toBeTypeOf('function')
    expect(harness.injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const entry = harness.entries.find((candidate) => candidate.meta.name === PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(entry).toBeDefined()
    expect(entry!.meta.key).toBe(PACKAGE_NAME)
    expect(entry!.meta.locale).toBe('heavenzhen999-dsh-open-design-mcp')
    expect(Object.hasOwn(entry!.meta, 'order')).toBe(false)
    expect(Object.hasOwn(entry!.meta, 'priority')).toBe(false)
  })

  it('同一提交内卸旧：不再往聚合子槽注册，也不再读它的声明', () => {
    const { scope } = fakeScope({ enabled: false, rawConfig: '' })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)

    expect(harness.entries.map((entry) => entry.meta.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(harness.specReads).toEqual([])
  })

  it('页面框架文案走包字典：en 下底部保存键显示 Save（不落共享包的中文兜底）', () => {
    stubChannel()
    const { scope } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    const enT = (key: string): string => (en as Record<string, string>)[key] ?? key

    render(createElement(pageOf(harness.entries), { view: 'page', t: enT }))

    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
  })

  it('整页只渲染启用字段与连接测试行：两段、一枚恢复默认、无旧入口 / 徽章 / 原文 / 端点 / 同步 / 结果详情', async () => {
    stubChannel()
    const { scope } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)

    await settled('/usr/local/bin/od-helper')
    const parts = [...document.querySelectorAll('[data-config-section]')]
    expect(
      parts.map((node) => node.getAttribute('data-config-section')),
      'R-CONFIG-SECTION-ORDER：MCP 类配置页只应有 parameters、verify 两段且顺序固定，段数或段序不符即违规',
    ).toEqual(['parameters', 'verify'])
    expect(document.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-reset]')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: '恢复默认' })).toHaveLength(1)
    expect(document.querySelector('textarea')).toBeNull()
    expect(document.querySelector('[data-endpoint-summary]')).toBeNull()
    expect(document.querySelector('[data-status-row]')).toBeNull()
    expect(document.querySelectorAll('[data-tone]')).toHaveLength(0)
    expect(document.querySelector('[data-action-row-variant="split"]')).not.toBeNull()
    expect(screen.queryByRole('button', { name: '同步' })).toBeNull()
    expect(screen.getByRole('button', { name: '保存' })).toBeDefined()
    expect(document.body.textContent).not.toContain(SAVED_DRAFT)
  })

  it('注册字段表仍含 rawConfig 与 enabled；页面字段体系只渲染启用字段', async () => {
    stubChannel()
    const { scope } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)

    await settled('/usr/local/bin/od-helper')
    expect(FIELDS.map((spec) => spec.field)).toEqual(['rawConfig', 'enabled'])
    expect(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }).getAttribute('aria-checked')).toBe('true')
    expect(document.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-field-label]')[0]?.textContent).toBe(zh[KEY.labelEnabled])
  })

  it('宿主注入面 → 卡 props 的映射在注册点：宿主只给 view/t，卡经共享页拿到 state/actions', async () => {
    const channel = stubChannel()
    const { scope } = fakeScope({ enabled: true, rawConfig: '' })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)

    await settled('/usr/local/bin/od-helper')
    expect(descriptionText()).toContain('/usr/local/bin/od-helper')
    expect(channel.calls[0]?.url).toBe(OPEN_DESIGN_MCP_ROUTES.status)
  })

  it('不可用命名空间回退：仍只渲染启用字段，不渲染旧入口，也不出现保存行', async () => {
    stubChannel()
    const harness = makeCtx()
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)

    await settled(zh[KEY.hintEnabledOff])
    expect(document.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
    expect(document.querySelector('textarea')).toBeNull()
    expect(document.querySelector('[data-endpoint-summary]')).toBeNull()
    expect(document.querySelector('[data-status-row]')).toBeNull()
    expect(screen.queryByRole('button', { name: '同步' })).toBeNull()
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull()
  })
})

describe('3.4 · 保存前读取：成功写入最新配置原文一次，读取失败跳过宿主保存', () => {
  it('保存前重读最新配置：detect 一次、宿主写入一次，rawConfig 写入最新配置格式化体', async () => {
    const channel = stubChannel()
    const { scope, ops, read } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(ops).toHaveLength(1))
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(0)
    expect(ops[0]).toHaveLength(2)
    expect(
      ops[0],
      'R-CONFIG-ENABLE-GATES：保存入参的 enabled 必须随草稿（此处草稿已切为 false），不得写成与草稿无关的常量 true',
    ).toEqual(
      expect.arrayContaining([
        { op: 'set', path: ['enabled'], value: false },
        { op: 'set', path: ['rawConfig'], value: LATEST_BODY },
      ]),
    )
    expect(read().enabled).toBe(false)
    expect(read().rawConfig).toBe(LATEST_BODY)
    expect(read().rawConfig).not.toBe(SAVED_DRAFT)
  })

  it('保存前读取失败（DetectOutcome）：detect 一次、写入 0 次，描述行显示失败原因与下一步', async () => {
    const failure = { kind: 'no-install' as const, detail: '未找到安装信息' }
    const channel = stubChannel({ detect: { ok: false, failure } })
    const { scope, ops, read } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(descriptionText()).toContain(zh[KEY.detectFailedNoInstall]))
    expect(descriptionText()).toContain('重试')
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(0)
    expect(ops).toEqual([])
    expect(read()).toEqual({ enabled: true, rawConfig: SAVED_DRAFT })
  })

  it('保存前读取网络层失败：detect 一次、不发 test、写入 0 次，描述行显示失败原因与下一步', async () => {
    const channel = stubChannel()
    channel.setDetectResponder(() => Promise.reject(new Error('fetch failed')))
    const { scope, ops, read } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(descriptionText()).toContain('fetch failed'))
    expect(descriptionText()).toContain('重试')
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(1)
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.test)).toHaveLength(0)
    expect(ops).toEqual([])
    expect(read()).toEqual({ enabled: true, rawConfig: SAVED_DRAFT })
  })

  it('保存读取失败后下一次保存尝试清除旧失败，并以最新配置写入一次', async () => {
    const channel = stubChannel({ detect: { ok: false, failure: { kind: 'unreadable-install', detail: '字段缺失' } } })
    const { scope, ops, read } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(descriptionText()).toContain(zh[KEY.detectFailedUnreadable]))
    expect(ops).toEqual([])

    channel.setDetectOutcome(DETECT_OK)
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(ops).toHaveLength(1))
    expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.detect)).toHaveLength(2)
    expect(read().rawConfig).toBe(LATEST_BODY)
    expect(descriptionText()).not.toContain(zh[KEY.detectFailedUnreadable])
  })

  it('保存落定后重拉一次状态读数', async () => {
    const channel = stubChannel()
    const { scope, ops } = fakeScope({ enabled: true, rawConfig: '' })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    await waitFor(() => expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(2))
    const beforeSave = callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.status).length

    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(ops).toHaveLength(1))
    await waitFor(() => expect(callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(beforeSave + 1))
  })

  it('重新进入页面清除上次保存读取失败：不再显示旧失败句，回到状态读数', async () => {
    stubChannel({ detect: { ok: false, failure: { kind: 'no-install', detail: '未找到安装信息' } } })
    const { scope, ops } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(descriptionText()).toContain(zh[KEY.detectFailedNoInstall]))
    expect(ops).toEqual([])

    cleanup()
    const reopened = stubChannel()
    renderPage(harness.entries)

    await waitFor(() => expect(descriptionText()).toContain('/usr/local/bin/od-helper'))
    expect(descriptionText()).not.toContain(zh[KEY.detectFailedNoInstall])
    expect(reopened.calls.length).toBeGreaterThan(0)
    expect(ops).toEqual([])
  })
})

describe('3.3 / 3.5 · 测试路径经注册点接线：先读最新配置再测试，不写配置', () => {
  it('测试：detect 一次 → test 请求体为最新配置格式化体 → 宿主写入 0 次', async () => {
    const channel = stubChannel()
    const { scope, ops } = fakeScope({ enabled: true, rawConfig: SAVED_DRAFT })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)
    await settled('/usr/local/bin/od-helper')

    fireEvent.click(screen.getByRole('button', { name: zh[KEY.buttonTest] }))

    await waitFor(() => expect(descriptionText()).toContain(zh[KEY.testSuccessTitle].split(' · ')[0]!))
    const detectCalls = callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.detect)
    const testCalls = callsOf(channel.calls, OPEN_DESIGN_MCP_ROUTES.test)
    expect(detectCalls).toHaveLength(1)
    expect(testCalls).toHaveLength(1)
    expect(testCalls[0]!.init?.body).toBe(LATEST_BODY)
    expect(ops).toEqual([])
    expect(scope.getSnapshot().value).toEqual({ enabled: true, rawConfig: SAVED_DRAFT })
  })
})

describe('2.6 · 状态读数经整页入口落在描述行', () => {
  it('未配置时描述行显示状态读数句（无状态段、无徽章）', async () => {
    stubChannel({ status: IDLE_STATUS })
    const { scope } = fakeScope({ enabled: false, rawConfig: '' })
    const harness = makeCtx(scope)
    registerSettingsCard(harness.ctx)
    renderPage(harness.entries)

    await waitFor(() => expect(descriptionText()).toContain(zh[KEY.statusIdleHint]))
    expect(document.querySelector('[data-config-section="status"]')).toBeNull()
    expect(document.querySelectorAll('[data-tone]')).toHaveLength(0)
  })
})
