// @vitest-environment jsdom
/**
 * packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx — 设置卡：三个布尔字段行、
 * 已安装软件表格接线（加载 / 空 / 错误 / 只读）、表格草稿与保存桥，以及注册点的草稿控制注入。
 *
 * @module dsh-open-in-editor/tests/client/components/settings/settings-card
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import type { JSX } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CONFIG_PAGE_TEXT_ZH,
  type ConfigCardActions,
  type ConfigCardState,
  type ConfigFieldSpec,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { SettingsFormPathOp, SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'

vi.mock('../../../../src/client/components/menu/editors-api.ts', () => ({ refreshInstalledEditors: vi.fn() }))

import { refreshInstalledEditors } from '../../../../src/client/components/menu/editors-api.ts'
import { KEY, NS, zh } from '../../../../src/client/i18n/index.ts'
import {
  createEditorPreferencesDraftControl,
  type EditorPreferencesDraftControl,
} from '../../../../src/client/components/settings/editor-preferences-draft.ts'
import {
  EDITOR_PREFERENCES_DRAFT_FIELD,
  EDITOR_PREFERENCES_KEY,
  FIELDS,
} from '../../../../src/client/components/settings/fields.ts'
import {
  PLUGIN_PACKAGE_NAME,
  bindSettingsCard,
  registerSettingsCard,
  wrapSettingsScope,
} from '../../../../src/client/components/settings/register.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { BuiltinEditorStatus, EditorId } from '../../../../src/shared/protocol.ts'
import type { EditorPreference } from '../../../../src/shared/types/index.ts'

const probe = vi.mocked(refreshInstalledEditors)

beforeEach(() => {
  probe.mockReset()
  probe.mockResolvedValue([])
})

afterEach(cleanup)

type CardProps = Parameters<typeof SettingsCard>[0]
type Translate = CardProps['t']

type BooleanFieldSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

const BOOLEAN_FIELDS: readonly BooleanFieldSpec[] = FIELDS.filter(
  (spec): spec is BooleanFieldSpec => spec.kind === 'boolean' && spec.field !== undefined,
)

const DEFAULT_VALUE: Record<string, unknown> = { ...CONFIG_DEFAULTS }

/** 卡面取词：本包字典 + 共享框架层兜底（宿主缺键时落到中文默认值）。 */
const DICT: Readonly<Record<string, string>> = { ...CONFIG_PAGE_TEXT_ZH, ...zh }

const translate: Translate = (key, vars) => {
  const template = DICT[key] ?? key
  if (vars === undefined) return template
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = vars[name]
    return value === undefined ? placeholder : String(value)
  })
}

const recordingTranslate: Translate = (key) => `[${key}]`

function textOf(value: unknown): string {
  if (value === true) return 'true'
  if (value === false) return 'false'
  return value === undefined || value === null ? '' : String(value)
}

function defaultTextOf(field: string): string {
  const spec = BOOLEAN_FIELDS.find((candidate) => candidate.field === field)
  return spec === undefined ? '' : textOf(spec.defaultValue)
}

interface CardHarnessProps {
  readonly value?: Record<string, unknown>
  readonly texts?: Readonly<Record<string, string>>
  readonly stateOverrides?: Partial<ConfigCardState>
  readonly actions?: ConfigCardActions
  readonly draftControl?: EditorPreferencesDraftControl
  readonly t?: Translate
}

function CardHarness(props: CardHarnessProps): JSX.Element {
  const { value = DEFAULT_VALUE, texts, stateOverrides, actions, draftControl, t = translate } = props
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const spec of BOOLEAN_FIELDS) initial[spec.field] = textOf(value[spec.field] ?? spec.defaultValue)
    return { ...initial, ...texts }
  })

  const state: ConfigCardState = {
    status: 'ready',
    value,
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field) => ({ text: drafts[field] ?? '', overridden: false, invalid: false }),
    ...stateOverrides,
  }

  const draftActions: ConfigCardActions = {
    edit: (field, next) => {
      actions?.edit(field, next)
      setDrafts((previous) => ({ ...previous, [field]: textOf(next) }))
    },
    reset: (field) => {
      actions?.reset(field)
      setDrafts((previous) => ({ ...previous, [field]: defaultTextOf(field) }))
    },
    save: () => {
      actions?.save()
    },
  }

  return (
    <SettingsCard
      state={state}
      actions={draftActions}
      t={t}
      {...(draftControl === undefined ? {} : { draftControl })}
    />
  )
}

function installedEditor(id: EditorId): BuiltinEditorStatus {
  return { id, name: id, resolved: `/apps/${id}`, default: false, icon: null }
}

const CURSOR = installedEditor('cursor')
const VSCODE = installedEditor('vscode')
/** 名册顺序是 `cursor` 在 `vscode` 之前：两行表格按此顺序追加。 */
const TWO_INSTALLED = [VSCODE, CURSOR]

const showAppLabel = (name: string): string => translate(KEY.editorPreferencesShowApp, { app: name })

function fieldRows(): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-settings-field-row]')]
}

function rowLabel(row: Element): string {
  return row.querySelector('[data-settings-field-label]')?.textContent ?? ''
}

function rowHint(row: Element): string {
  return row.querySelector('[data-settings-field-hint]')?.textContent ?? ''
}

function rowSwitch(index: number): HTMLButtonElement {
  return within(fieldRows()[index]!).getByRole<HTMLButtonElement>('switch')
}

function rowReset(index: number): HTMLButtonElement {
  const button = fieldRows()[index]?.querySelector<HTMLButtonElement>('[data-settings-reset]')
  if (button === undefined || button === null) throw new Error(`第 ${index} 行没有恢复默认按钮`)
  return button
}

function tableReset(): HTMLButtonElement {
  const outside = [...document.querySelectorAll<HTMLButtonElement>('[data-settings-reset]')].filter(
    (button) => button.closest('[data-settings-field-row]') === null,
  )
  const [only] = outside
  if (only === undefined) throw new Error('未找到表格块的恢复默认按钮')
  return only
}

const tableSwitch = (name: string): HTMLButtonElement =>
  within(screen.getByRole('table')).getByRole<HTMLButtonElement>('switch', { name: showAppLabel(name) })

const tableRow = (name: string): HTMLElement => {
  const row = within(screen.getByRole('table'))
    .getAllByRole('row')
    .find((candidate) => {
      const cells = within(candidate).queryAllByRole('cell')
      return cells[0]?.textContent === name
    })
  if (row === undefined) throw new Error(`未找到表格行：${name}`)
  return row
}

const moveButton = (name: string, label: string): HTMLButtonElement =>
  within(tableRow(name)).getByRole<HTMLButtonElement>('button', { name: label })

const checkedStates = (): (string | null)[] =>
  fieldRows().map((_, index) => rowSwitch(index).getAttribute('aria-checked'))

describe('· 卡体：三个布尔字段行与表格块', () => {
  it('三个布尔字段行按字段表顺序渲染，已安装软件表格块紧随其后', () => {
    render(<CardHarness />)

    const rows = fieldRows()
    expect(BOOLEAN_FIELDS).toHaveLength(3)
    expect(rows).toHaveLength(BOOLEAN_FIELDS.length)
    expect(checkedStates()).toEqual(['true', 'true', 'true'])
    for (const index of [0, 1, 2]) expect(rowSwitch(index).disabled).toBe(false)

    // 行序与字段表逐位一致（登记了没渲 / 渲了没登记 / 顺序漂移都会被这一条抓住）。
    expect(rows.map(rowLabel)).toEqual(BOOLEAN_FIELDS.map((spec) => translate(spec.labelKey)))
    expect(rows.map(rowHint)).toEqual(BOOLEAN_FIELDS.map((spec) => translate(spec.hintKey ?? '')))

    // 表格草稿标记字段不渲染成假配置行：三行标签互不相同，标记字段名不出现在页面上。
    expect(new Set(rows.map(rowLabel)).size).toBe(rows.length)
    expect(document.body.textContent).not.toContain(EDITOR_PREFERENCES_DRAFT_FIELD)

    const table = screen.getByRole('table')
    expect(rows[2]!.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('改布尔字段只改草稿：点开关只调 actions.edit(字段名, 布尔值)，不发保存', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const value = { ...DEFAULT_VALUE }
    render(<CardHarness value={value} actions={actions} />)

    fireEvent.click(rowSwitch(0))

    expect(actions.edit).toHaveBeenCalledTimes(1)
    expect(actions.edit).toHaveBeenCalledWith('showMenuItems', false)
    expect(actions.reset).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
    expect(checkedStates()).toEqual(['false', 'true', 'true'])
    expect(value).toEqual(DEFAULT_VALUE)
  })

  it('点字段行「恢复默认」只调 actions.reset：复位该字段草稿，不发保存、不旁路编辑', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness texts={{ showMenuItems: 'false' }} actions={actions} />)
    expect([rowReset(0).disabled, rowReset(1).disabled, rowReset(2).disabled]).toEqual([false, true, true])

    fireEvent.click(rowReset(0))

    expect(actions.reset).toHaveBeenCalledTimes(1)
    expect(actions.reset).toHaveBeenCalledWith('showMenuItems')
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
    expect(rowSwitch(0).getAttribute('aria-checked')).toBe('true')
    expect(rowReset(0).disabled).toBe(true)
  })

  it('三个开关彼此独立：工作区菜单草稿为假时该项仍可编辑，说明文字各归其位', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness texts={{ showWorkspaceMenu: 'false' }} actions={actions} />)

    expect(rowSwitch(1).getAttribute('aria-checked')).toBe('false')
    expect(rowSwitch(1).disabled).toBe(false)
    expect(rowHint(fieldRows()[1]!)).toBe(zh[KEY.showWorkspaceMenuDescription])
    expect(rowHint(fieldRows()[2]!)).toBe(zh[KEY.showCopyDirectoryDescription])

    fireEvent.click(rowSwitch(1))
    expect(actions.edit).toHaveBeenCalledWith('showWorkspaceMenu', true)
  })

  it('只读与保存中：三个字段行与表格控件全部禁用，只读说明替代说明文字', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const { unmount } = render(<CardHarness stateOverrides={{ writable: false }} actions={actions} />)

    expect([0, 1, 2].map((index) => rowSwitch(index).disabled)).toEqual([true, true, true])
    expect([0, 1, 2].map((index) => rowReset(index).disabled)).toEqual([true, true, true])
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })
    expect(tableSwitch(zh[KEY.appVscode]!).disabled).toBe(true)
    expect(tableReset().disabled).toBe(true)
    expect(screen.getByText(zh[KEY.editorPreferencesReadOnly])).toBeTruthy()
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.reset).not.toHaveBeenCalled()
    unmount()

    render(<CardHarness stateOverrides={{ saving: true }} actions={actions} />)
    expect([0, 1, 2].map((index) => rowSwitch(index).disabled)).toEqual([true, true, true])
    expect(actions.edit).not.toHaveBeenCalled()
  })
})

describe('· 文案接线与无覆盖徽章', () => {
  it('三个字段的标签与说明在渲染期按键取词（t 透传，卡内不存成品文案）', () => {
    render(<CardHarness t={recordingTranslate} />)

    for (const [index, spec] of BOOLEAN_FIELDS.entries()) {
      const row = fieldRows()[index]!
      expect(rowLabel(row)).toBe(`[${spec.labelKey}]`)
      expect(rowHint(row)).toBe(`[${spec.hintKey}]`)
    }
    expect([0, 1, 2].map((index) => rowReset(index).textContent)).toEqual(
      BOOLEAN_FIELDS.map(() => `[${KEY.settingsResetDefault}]`),
    )
  })

  it('三个开关的显示名逐字为新文案，卡体不再出现旧「覆盖官方」口径', () => {
    render(<CardHarness />)

    expect(fieldRows().map(rowLabel)).toEqual(['会话菜单打开入口', '工作区菜单打开入口', '复制目录行'])
    expect([0, 1, 2].map((index) => rowHint(fieldRows()[index]!))).toEqual([
      zh[KEY.showMenuItemsDescription],
      zh[KEY.showWorkspaceMenuDescription],
      zh[KEY.showCopyDirectoryDescription],
    ])
    expect(document.body.textContent).not.toContain('覆盖')
  })

  it('卡体不渲染覆盖徽章与空徽章容器：字段行内零 Tag、禁用文案零命中', () => {
    render(<CardHarness texts={{ showMenuItems: 'false', showWorkspaceMenu: 'false' }} />)

    for (const row of fieldRows()) {
      expect(row.querySelectorAll('[data-tone]'), '字段行内出现 Tag 徽章节点').toHaveLength(0)
      expect(row.querySelectorAll('[data-host-field-badge]'), '宿主的覆盖徽章容器被渲染').toHaveLength(0)
    }
    for (const forbidden of ['已覆盖', '已更新']) {
      expect(document.body.textContent, `配置页出现覆盖徽章文案「${forbidden}」`).not.toContain(forbidden)
    }
  })
})

describe('· 表格接线：已安装软件探测', () => {
  it('挂载时绕过缓存强制探测一次，并带中止信号', () => {
    render(<CardHarness />)

    expect(probe).toHaveBeenCalledTimes(1)
    expect(probe.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal)
  })

  it('探测进行中表格显示加载态，三个开关与字段行仍可编辑', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    probe.mockImplementation(() => new Promise<readonly BuiltinEditorStatus[] | null>(() => {}))
    render(<CardHarness actions={actions} />)

    expect(screen.getByText(zh[KEY.editorPreferencesLoading])).toBeTruthy()
    expect(screen.queryAllByRole('switch')).toHaveLength(3)
    expect(tableReset().disabled).toBe(true)
    fireEvent.click(rowSwitch(0))
    expect(actions.edit).toHaveBeenCalledWith('showMenuItems', false)
  })

  it('探测成功按已安装列表渲染表格行，未安装软件不出现', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    render(<CardHarness />)

    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })
    const tableSwitches = within(screen.getByRole('table')).getAllByRole<HTMLButtonElement>('switch')
    expect(tableSwitches.map((button) => button.getAttribute('aria-label'))).toEqual([
      showAppLabel(zh[KEY.appCursor]!),
      showAppLabel(zh[KEY.appVscode]!),
    ])
    expect(screen.queryAllByRole('switch')).toHaveLength(5)
  })

  it('探测无已安装软件时显示空态，三个开关仍可编辑', async () => {
    render(<CardHarness />)

    await screen.findByText(zh[KEY.editorPreferencesEmpty])
    expect(screen.queryAllByRole('switch')).toHaveLength(3)
    expect(rowSwitch(2).disabled).toBe(false)
    expect(tableReset().disabled).toBe(true)
  })

  it('探测失败显示错误态，三个开关与字段行恢复默认仍可用', async () => {
    probe.mockResolvedValue(null)
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness actions={actions} />)

    await screen.findByText(zh[KEY.editorPreferencesError])
    expect(screen.queryAllByRole('switch')).toHaveLength(3)
    expect([0, 1, 2].map((index) => rowSwitch(index).disabled)).toEqual([false, false, false])
    expect([0, 1, 2].map((index) => rowReset(index).disabled)).toEqual([true, true, true])
    expect(tableReset().disabled).toBe(true)

    fireEvent.click(rowSwitch(0))
    expect(actions.edit).toHaveBeenCalledWith('showMenuItems', false)
  })

  it('卸载中止本次探测', () => {
    let signal: AbortSignal | undefined
    probe.mockImplementation((next) => {
      signal = next
      return new Promise<readonly BuiltinEditorStatus[] | null>(() => {})
    })
    const { unmount } = render(<CardHarness />)

    unmount()

    expect(signal?.aborted).toBe(true)
  })
})

describe('· 表格草稿与保存桥', () => {
  it('没有表格变更时 pending() 返回 undefined，布尔字段草稿不进入表格草稿', () => {
    const control = createEditorPreferencesDraftControl()
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness draftControl={control} actions={actions} />)

    fireEvent.click(rowSwitch(0))

    expect(control.pending()).toBeUndefined()
    expect(actions.edit).toHaveBeenCalledTimes(1)
    expect(actions.edit).not.toHaveBeenCalledWith('editorPreferences', expect.anything())
  })

  it('关闭表格行显示只 stage 标记字段：不写盘，pending() 交出完整偏好数组', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness draftControl={control} actions={actions} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    fireEvent.click(tableSwitch(zh[KEY.appVscode]!))

    expect(actions.edit).toHaveBeenCalledTimes(1)
    expect(actions.edit).toHaveBeenCalledWith(EDITOR_PREFERENCES_DRAFT_FIELD, 1)
    expect(actions.edit).not.toHaveBeenCalledWith(EDITOR_PREFERENCES_KEY, expect.anything())
    expect(actions.save).not.toHaveBeenCalled()
    expect(control.pending()).toEqual([
      { id: 'cursor', visible: true },
      { id: 'vscode', visible: false },
    ])
    expect(tableSwitch(zh[KEY.appVscode]!).getAttribute('aria-checked')).toBe('false')
  })

  it('上移/下移调整顺序后 pending() 按新顺序交出完整数组', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const value: Record<string, unknown> = {
      ...DEFAULT_VALUE,
      [EDITOR_PREFERENCES_KEY]: [
        { id: 'cursor', visible: true },
        { id: 'vscode', visible: true },
      ] satisfies readonly EditorPreference[],
    }
    render(<CardHarness draftControl={control} value={value} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    fireEvent.click(moveButton(zh[KEY.appCursor]!, zh[KEY.editorPreferencesMoveDown]!))

    expect(control.pending()).toEqual([
      { id: 'vscode', visible: true },
      { id: 'cursor', visible: true },
    ])
  })

  it('保存成功后已保存值等于草稿，pending() 回到 undefined', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const value = { ...DEFAULT_VALUE }
    const { rerender } = render(<CardHarness draftControl={control} value={value} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    fireEvent.click(tableSwitch(zh[KEY.appVscode]!))
    const pending = control.pending()
    expect(pending).toHaveLength(2)

    rerender(<CardHarness draftControl={control} value={{ ...value, [EDITOR_PREFERENCES_KEY]: pending }} />)
    expect(control.pending()).toBeUndefined()
  })

  it('保存失败时已保存值不变、失败态呈现，表格草稿保留待重试', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const value = { ...DEFAULT_VALUE }
    const { rerender } = render(<CardHarness draftControl={control} value={value} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    fireEvent.click(tableSwitch(zh[KEY.appVscode]!))
    const pending = control.pending()

    rerender(<CardHarness draftControl={control} value={value} stateOverrides={{ failed: true, dirty: true }} />)
    expect(control.pending()).toEqual(pending)
    expect(tableSwitch(zh[KEY.appVscode]!).getAttribute('aria-checked')).toBe('false')
  })

  it('恢复默认把偏好草稿置为空数组，并由保存桥写成空数组', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const value: Record<string, unknown> = {
      ...DEFAULT_VALUE,
      [EDITOR_PREFERENCES_KEY]: [{ id: 'cursor', visible: false }] satisfies readonly EditorPreference[],
    }
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness draftControl={control} value={value} actions={actions} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    fireEvent.click(tableReset())

    expect(control.pending()).toEqual([])
    expect(actions.edit).toHaveBeenCalledWith(EDITOR_PREFERENCES_DRAFT_FIELD, 1)
    expect(actions.reset).not.toHaveBeenCalled()

    const writes: SettingsFormPathOp[][] = []
    const scope: SettingsFormScope<Record<string, unknown>> = {
      getSnapshot: () => ({
        status: 'ready',
        value,
        base: {},
        user: {},
        writable: true,
        revision: 1,
      }),
      subscribe: () => () => {},
      mutate: (ops) => {
        writes.push([...ops])
        return Promise.resolve(true)
      },
    }
    const markerOp: SettingsFormPathOp = { op: 'set', path: [EDITOR_PREFERENCES_DRAFT_FIELD], value: 1 }

    await expect(wrapSettingsScope(scope, control).mutate([markerOp], 4)).resolves.toBe(true)
    expect(writes).toEqual([[{ op: 'set', path: [EDITOR_PREFERENCES_KEY], value: [] }]])
  })
})

describe('· 注册点接线', () => {
  it('注册点把同一个草稿控制注入卡片：表格变更后桥能读到待写入数组', async () => {
    probe.mockResolvedValue(TWO_INSTALLED)
    const control = createEditorPreferencesDraftControl()
    const Bound = bindSettingsCard(control)
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const state: ConfigCardState = {
      status: 'ready',
      value: { ...DEFAULT_VALUE },
      writable: true,
      dirty: false,
      saving: false,
      failed: false,
      invalid: false,
      field: () => ({ text: '', overridden: false, invalid: false }),
    }
    render(<Bound state={state} actions={actions} t={translate} />)
    await screen.findByRole('switch', { name: showAppLabel(zh[KEY.appVscode]!) })

    expect(control.pending()).toBeUndefined()
    fireEvent.click(tableSwitch(zh[KEY.appVscode]!))

    expect(control.pending()).toEqual([
      { id: 'cursor', visible: true },
      { id: 'vscode', visible: false },
    ])
    expect(actions.edit).toHaveBeenCalledWith(EDITOR_PREFERENCES_DRAFT_FIELD, 1)
  })

  it('注册形状不变：仍落宿主按包配置槽，槽 key 为包名、取词命名空间为 NS', () => {
    const registered: Readonly<Record<string, unknown>>[] = []
    const ctx = {
      slots: {
        inject: (_slot: string, callback: () => void) => {
          callback()
          return (): void => {}
        },
        register: (meta: Readonly<Record<string, unknown>>) => {
          registered.push(meta)
          return (): void => {}
        },
      },
    } as unknown as ConfigSlotContext

    registerSettingsCard(ctx)

    expect(registered).toHaveLength(1)
    expect(registered[0]).toMatchObject({ key: PLUGIN_PACKAGE_NAME, locale: NS })
  })
})
