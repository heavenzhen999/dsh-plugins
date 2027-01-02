/**
 * 参数段与启用字段：只渲染启用字段（说明随启用草稿在常态 / 假态间切换，复位与禁用态保持既有行为，行关不可用原因优先）；注册字段表仍保留内部 rawConfig 供宿主解析与保存写入，但不进入渲染树、不计配置项。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/parameters-section
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import type { ConfigCardActions, ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { ENABLED_FIELD, FIELDS, RAW_CONFIG_FIELD } from '../../../../src/client/components/settings/fields.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../../../src/shared/routes.ts'
import type { StatusView } from '../../../../src/shared/server.ts'
import { CardHarness } from '../../../stubs/draft-harness.tsx'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response
}

const CONNECTED: StatusView = {
  enabled: true,
  hasConfig: true,
  state: { kind: 'connected', toolCount: 22 },
  command: '/usr/local/bin/od-helper',
}

function stubChannel(): string[] {
  const calls: string[] = []
  const mock = (input: string | URL | Request): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(url)
    if (url === OPEN_DESIGN_MCP_ROUTES.status) return Promise.resolve(makeResponse(CONNECTED))
    if (url === OPEN_DESIGN_MCP_ROUTES.test) {
      return Promise.resolve(
        makeResponse({ ok: true, toolCount: 1, toolNames: [], endpoint: '/tmp/od.sock', durationMs: 5 }),
      )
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
    texts?: Record<string, string>
    state?: Partial<ConfigCardState>
    pluginRowEnabled?: boolean
  } = {},
): { calls: string[]; actions: ConfigCardActions } {
  const calls = stubChannel()
  const actions = makeActions()
  render(
    createElement(CardHarness, {
      value: options.value ?? { enabled: true, rawConfig: 'saved-raw' },
      ...(options.texts === undefined ? {} : { texts: options.texts }),
      ...(options.state === undefined ? {} : { stateOverrides: options.state }),
      ...(options.pluginRowEnabled === undefined ? {} : { pluginRowEnabled: options.pluginRowEnabled }),
      t: translate,
      actions,
    }),
  )
  return { calls, actions }
}

async function settled(expected: string): Promise<void> {
  await waitFor(() => expect(screen.getByText(expected)).toBeDefined())
}

function enabledRow(): Element {
  const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] })
  const row = toggle.closest('[data-settings-field-row]')
  if (row === null) throw new Error('启用字段行未渲染')
  return row
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('启用字段：只渲染启用字段（仅此字段有复位）', () => {
  it('独立成行、带启用说明，取值等于已保存值，页面只有这一行字段', async () => {
    renderCard({ value: { enabled: true, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')

    expect(document.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-reset]')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: '恢复默认' })).toHaveLength(1)
    const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(zh[KEY.hintEnabled])).toBeDefined()
    expect(enabledRow().contains(toggle)).toBe(true)
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('承接共享字段行：布尔行是堆叠形态（标签在自有头行、开关不在头行内）', async () => {
    renderCard({ value: { enabled: true, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')

    const row = enabledRow()
    const rowHead = row.children[0]
    expect(rowHead).toBeInstanceOf(HTMLElement)
    if (!(rowHead instanceof HTMLElement)) throw new Error('启用字段行缺少头行')
    expect(rowHead.querySelector('[data-settings-field-label]')?.textContent).toBe(zh[KEY.labelEnabled])
    const shell = row.querySelector('[data-settings-field-shell="boolean"]')
    expect(shell).toBeInstanceOf(HTMLElement)
    if (!(shell instanceof HTMLElement)) throw new Error('找不到布尔字段壳')
    expect(shell.parentElement).toBe(row)
    expect(rowHead.contains(shell)).toBe(false)
    expect(rowHead.contains(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))).toBe(false)
    const reset = rowHead.querySelector('[data-settings-reset]')
    expect(reset?.textContent).toBe(zh[KEY.buttonReset])
  })

  it('切换只交回布尔草稿、不写配置，随后重拉一次状态读数', async () => {
    const { calls, actions } = renderCard({ value: { enabled: false, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')
    expect(calls.filter((url) => url === OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(1)

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))

    expect(actions.edit).toHaveBeenCalledWith('enabled', true)
    expect(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }).getAttribute('aria-checked')).toBe('true')
    await waitFor(() => expect(calls.filter((url) => url === OPEN_DESIGN_MCP_ROUTES.status)).toHaveLength(2))
    expect(actions.save).not.toHaveBeenCalled()
  })

  it('默认态复位键禁用；偏离默认可点，点击只交 enabled 复位动作、不写配置', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')
    const atDefault = screen.getByRole('button', { name: '恢复默认' }) as HTMLButtonElement
    expect(atDefault.disabled).toBe(true)
    cleanup()

    const { actions } = renderCard({ value: { enabled: true, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')
    const reset = screen.getByRole('button', { name: '恢复默认' }) as HTMLButtonElement
    expect(reset.disabled).toBe(false)
    fireEvent.click(reset)

    expect(actions.reset).toHaveBeenCalledWith('enabled')
    expect(actions.reset).not.toHaveBeenCalledWith('rawConfig')
    expect(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }).getAttribute('aria-checked')).toBe('false')
    expect(actions.save).not.toHaveBeenCalled()
  })

  it('整页只读或保存中：启用切换与复位都禁用，点击不交草稿', async () => {
    for (const state of [{ writable: false }, { saving: true }] as const) {
      const { actions } = renderCard({ value: { enabled: true, rawConfig: '' }, state })
      await settled('/usr/local/bin/od-helper')
      const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] }) as HTMLButtonElement
      expect(toggle.disabled).toBe(true)
      expect((screen.getByRole('button', { name: '恢复默认' }) as HTMLButtonElement).disabled).toBe(true)
      fireEvent.click(toggle)
      expect(actions.edit).not.toHaveBeenCalled()
      cleanup()
    }
  })
})

describe('7.3 · 行关形态：启用字段禁用并就地提示（组件级桩）', () => {
  it('行关且启用草稿为真：启用字段禁用，说明位就地换成行关提示，不再显示启用说明', async () => {
    const { actions } = renderCard({ value: { enabled: true, rawConfig: '' }, pluginRowEnabled: false })
    await settled('/usr/local/bin/od-helper')

    const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] }) as HTMLButtonElement
    expect(toggle.disabled).toBe(true)
    const row = enabledRow()
    expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintPluginRowOff])
    expect(row.textContent).not.toContain(zh[KEY.hintEnabled])
    expect(row.textContent).not.toContain(zh[KEY.hintEnabledOff])
    expect(actions.edit).not.toHaveBeenCalled()
  })

  it('行关但启用草稿等于默认值（假）：仍可编辑，行关原因不覆盖假态说明', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' }, pluginRowEnabled: false })
    await settled('/usr/local/bin/od-helper')

    const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] }) as HTMLButtonElement
    expect(toggle.disabled).toBe(false)
    const row = enabledRow()
    expect(row.textContent).not.toContain(zh[KEY.hintPluginRowOff])
    expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabledOff])
  })

  it('行开（缺省）且启用为真：不呈现行关形态', async () => {
    renderCard({ value: { enabled: true, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')

    const toggle = screen.getByRole('switch', { name: zh[KEY.labelEnabled] }) as HTMLButtonElement
    expect(toggle.disabled).toBe(false)
    expect(enabledRow().textContent).not.toContain(zh[KEY.hintPluginRowOff])
  })
})

describe('启用说明随草稿切换：常态 / 假态（行开）', () => {
  it('默认已保存为假且草稿为假：说明位显示假态说明，不出现常态说明', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')

    const row = enabledRow()
    expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabledOff])
    expect(row.textContent).not.toContain(zh[KEY.hintEnabled])
  })

  it('草稿在保存前由假切真：说明位即时切回常态说明', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' } })
    await settled('/usr/local/bin/od-helper')
    expect(enabledRow().textContent).toContain(zh[KEY.hintEnabledOff])

    fireEvent.click(screen.getByRole('switch', { name: zh[KEY.labelEnabled] }))

    const row = enabledRow()
    expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabled])
    expect(row.textContent).not.toContain(zh[KEY.hintEnabledOff])
  })

  it('已保存为真、草稿为假：按草稿显示假态说明，不等保存', async () => {
    renderCard({ value: { enabled: true, rawConfig: '' }, texts: { enabled: 'false' } })
    await settled('/usr/local/bin/od-helper')

    expect(enabledRow().querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabledOff])
  })

  it('已保存为假、草稿为真：按草稿显示常态说明，不等保存', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' }, texts: { enabled: 'true' } })
    await settled('/usr/local/bin/od-helper')

    expect(enabledRow().querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabled])
  })

  it('去空白后为 false 才走假态：带空白的 false 算假，空串不算假', async () => {
    renderCard({ value: { enabled: false, rawConfig: '' }, texts: { enabled: '  false  ' } })
    await settled('/usr/local/bin/od-helper')
    expect(enabledRow().querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabledOff])
    cleanup()

    renderCard({ value: { enabled: false, rawConfig: '' }, texts: { enabled: '' } })
    await settled('/usr/local/bin/od-helper')
    expect(enabledRow().querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.hintEnabled])
  })
})

describe('注册字段表与渲染面：rawConfig 内部保留、不进渲染树、不计配置项', () => {
  it('注册字段表仍登记 rawConfig 与 enabled：原文是内部多行字段，默认空串，不带展示文案键', () => {
    expect(FIELDS.map((spec) => spec.field)).toEqual(['rawConfig', 'enabled'])
    expect(RAW_CONFIG_FIELD.field).toBe('rawConfig')
    expect(RAW_CONFIG_FIELD.kind).toBe('multiline')
    expect(RAW_CONFIG_FIELD.defaultValue).toBe('')
    expect('hintKey' in RAW_CONFIG_FIELD).toBe(false)
    expect(ENABLED_FIELD.field).toBe('enabled')
    expect(ENABLED_FIELD.hintKey).toBe(KEY.hintEnabled)
  })

  it('渲染树只渲染 enabled 一行，rawConfig 的内容不进 DOM、也不计字段 / 复位数量', async () => {
    renderCard({ value: { enabled: true, rawConfig: 'SECRET-RAW-CONFIG' }, texts: { rawConfig: 'DRAFT-RAW-CONFIG' } })
    await settled('/usr/local/bin/od-helper')

    expect(document.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-settings-reset]')).toHaveLength(1)
    expect(document.body.textContent).not.toContain('SECRET-RAW-CONFIG')
    expect(document.body.textContent).not.toContain('DRAFT-RAW-CONFIG')
    expect(document.querySelector('textarea')).toBeNull()
  })
})

describe('参数段：文案全经 t 取词', () => {
  it('换一份字典即整体换词（标签 / 说明 / 复位无写死字符串）', async () => {
    stubChannel()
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
    expect(screen.getByRole('button', { name: `⟨${KEY.buttonReset}⟩` })).toBeDefined()
  })
})
