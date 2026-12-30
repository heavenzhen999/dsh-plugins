// @vitest-environment jsdom
/**
 * 设置卡测试（宿主按包配置槽的共享卡面 `{ state, actions, t }`）。
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { JSX } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ConfigCardActions, ConfigCardState, ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'

afterEach(cleanup)

type CardProps = Parameters<typeof SettingsCard>[0]
type Translate = CardProps['t']

type BooleanFieldSpec = Extract<ConfigFieldSpec, { kind: 'boolean' }> & { field: string }

const BOOLEAN_FIELDS: readonly BooleanFieldSpec[] = FIELDS.filter(
  (spec): spec is BooleanFieldSpec => spec.kind === 'boolean' && spec.field !== undefined,
)
const FIELD_NAMES: readonly string[] = BOOLEAN_FIELDS.map((spec) => spec.field)

const DEFAULT_VALUE: Record<string, unknown> = { ...CONFIG_DEFAULTS }

const DICT: Readonly<Record<string, string>> = { ...zh }

const translate: Translate = (key) => DICT[key] ?? key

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
  value?: Record<string, unknown>
  texts?: Readonly<Record<string, string>>
  stateOverrides?: Partial<ConfigCardState>
  actions?: ConfigCardActions
  t?: Translate
}

function CardHarness({
  value = DEFAULT_VALUE,
  texts,
  stateOverrides,
  actions,
  t = translate,
}: CardHarnessProps): JSX.Element {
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

  return <SettingsCard state={state} actions={draftActions} t={t} />
}

const switches = (): HTMLButtonElement[] => screen.getAllByRole<HTMLButtonElement>('switch')

const rows = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-settings-field-row]')]

const resets = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('[data-settings-reset]')]

function fieldOfRow(row: Element): string {
  const label = row.querySelector('[data-settings-field-label]')?.textContent ?? ''
  const spec = BOOLEAN_FIELDS.find((candidate) => translate(candidate.labelKey) === label)
  return spec?.field ?? `未登记（标签「${label}」）`
}

describe('· 卡体：两个布尔字段行', () => {
  it('两项字段各成一行：标签数 = 复位按钮数 = 2，行序与字段表逐位一致', () => {
    render(<CardHarness />)

    const fieldRows = rows()
    expect(fieldRows).toHaveLength(BOOLEAN_FIELDS.length)
    expect(fieldRows).toHaveLength(2)
    expect(document.querySelectorAll('[data-settings-field-label]')).toHaveLength(BOOLEAN_FIELDS.length)
    expect(resets()).toHaveLength(BOOLEAN_FIELDS.length)
    for (const row of fieldRows) expect(row.querySelectorAll('[data-settings-reset]')).toHaveLength(1)

    // 行序与字段表逐位一致（登记了没渲 / 渲了没登记 / 顺序漂移都会被这一条抓住）。
    expect(fieldRows.map(fieldOfRow)).toEqual(FIELD_NAMES)
    expect(switches()).toHaveLength(BOOLEAN_FIELDS.length)
    expect(switches().map((el) => el.getAttribute('aria-checked'))).toEqual(['true', 'true'])

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull()
  })

  it('改字段只改草稿：点开关只调 actions.edit(字段名, 布尔值)，不发保存', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const value = { ...DEFAULT_VALUE }
    render(<CardHarness value={value} actions={actions} />)

    fireEvent.click(switches()[0]!)

    expect(actions.edit).toHaveBeenCalledTimes(1)
    expect(actions.edit).toHaveBeenCalledWith('showMenuItems', false)
    expect(actions.reset).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
    expect(switches().map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'true'])
    expect(value).toEqual(DEFAULT_VALUE)
  })

  it('点「恢复默认」只调 actions.reset：复位该字段草稿，不发保存、不旁路编辑', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness texts={{ showMenuItems: 'false' }} actions={actions} />)
    expect(resets().map((button) => button.disabled)).toEqual([false, true])

    fireEvent.click(resets()[0]!)

    expect(actions.reset).toHaveBeenCalledTimes(1)
    expect(actions.reset).toHaveBeenCalledWith('showMenuItems')
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.save).not.toHaveBeenCalled()
    expect(switches()[0]!.getAttribute('aria-checked')).toBe('true')
    expect(resets()[0]!.disabled).toBe(true)
  })

  it('两个开关彼此独立：工作区菜单草稿为假时该项仍可编辑，无联动禁用原因', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    render(<CardHarness texts={{ showWorkspaceMenu: 'false' }} actions={actions} />)

    expect(rows()).toHaveLength(2)
    expect(switches()[1]!.getAttribute('aria-checked')).toBe('false')
    expect(switches()[1]!.disabled).toBe(false)
    expect(rows()[1]!.querySelector('[data-settings-field-hint]')?.textContent).toBe(
      zh[KEY.showWorkspaceMenuDescription],
    )

    fireEvent.click(switches()[1]!)
    expect(actions.edit).toHaveBeenCalledWith('showWorkspaceMenu', true)
  })

  it('只读与保存中：两个字段行全部禁用且零动作', () => {
    const actions: ConfigCardActions = { edit: vi.fn(), reset: vi.fn(), save: vi.fn() }
    const { unmount } = render(<CardHarness stateOverrides={{ writable: false }} actions={actions} />)
    expect(switches().every((el) => el.disabled)).toBe(true)
    expect(resets().every((button) => button.disabled)).toBe(true)
    expect(actions.edit).not.toHaveBeenCalled()
    expect(actions.reset).not.toHaveBeenCalled()
    unmount()

    render(<CardHarness stateOverrides={{ saving: true }} actions={actions} />)
    expect(switches().every((el) => el.disabled)).toBe(true)
    expect(actions.edit).not.toHaveBeenCalled()
  })
})

describe('· 文案接线与无覆盖徽章', () => {
  it('两个字段的标签与说明在渲染期按键取词（t 透传，卡内不存成品文案）', () => {
    render(<CardHarness t={recordingTranslate} />)

    for (const [index, spec] of BOOLEAN_FIELDS.entries()) {
      const row = rows()[index]!
      expect(row.querySelector('[data-settings-field-label]')?.textContent).toBe(`[${spec.labelKey}]`)
      expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(`[${spec.hintKey}]`)
    }
    expect(resets().map((button) => button.textContent)).toEqual(
      BOOLEAN_FIELDS.map(() => `[${KEY.settingsResetDefault}]`),
    )
  })

  it('会话菜单开关显示名与说明逐字为新文案，卡体不再出现旧「覆盖官方」口径', () => {
    render(<CardHarness />)

    const row = rows()[0]!
    expect(row.querySelector('[data-settings-field-label]')?.textContent).toBe('会话菜单打开方式')
    expect(row.querySelector('[data-settings-field-hint]')?.textContent).toBe(
      '在会话头「更多」菜单与会话行菜单提供本包的「打开方式」子菜单（已装编辑器与「复制目录」）；关闭后这两个菜单里不显示本包的入口。本开关与「工作区菜单打开行」彼此独立，任一开关的改动不影响另一个菜单。',
    )
    expect(document.body.textContent).not.toContain('覆盖')
  })

  it('卡体不渲染覆盖徽章与空徽章容器：字段行内零 Tag、禁用文案零命中', () => {
    render(<CardHarness texts={{ showMenuItems: 'false', showWorkspaceMenu: 'false' }} />)

    for (const row of rows()) {
      expect(row.querySelectorAll('[data-tone]'), '字段行内出现 Tag 徽章节点').toHaveLength(0)
      expect(row.querySelectorAll('[data-host-field-badge]'), '宿主的覆盖徽章容器被渲染').toHaveLength(0)
    }
    expect(document.querySelectorAll('[data-settings-field-row] [data-tone]:empty')).toHaveLength(0)
    for (const forbidden of ['已覆盖', '已更新']) {
      expect(document.body.textContent, `配置页出现覆盖徽章文案「${forbidden}」`).not.toContain(forbidden)
    }
  })
})
