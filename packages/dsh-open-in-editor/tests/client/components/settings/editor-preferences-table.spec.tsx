// @vitest-environment jsdom
/**
 * 已安装软件表格：行构成、显隐与排序回调、恢复默认、按传入状态渲染、只读与字典文案。
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ConfigPageTranslate } from '@heavenzhen999/dsh-plugin-shared/client'
import {
  EditorPreferencesTable,
  type EditorListStatus,
} from '../../../../src/client/components/settings/editor-preferences-table.tsx'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import type { EditorId } from '../../../../src/shared/protocol.ts'
import type { BuiltinEditorStatus } from '../../../../src/shared/protocol.ts'
import type { EditorPreference } from '../../../../src/shared/types/index.ts'

afterEach(cleanup)

function translatedFrom(dict: Readonly<Record<string, string>>): ConfigPageTranslate {
  return (key, vars) => {
    const template = dict[key]
    if (template === undefined) throw new Error(`缺少字典键：${key}`)
    if (vars === undefined) return template
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = vars[name]
      return value === undefined ? placeholder : String(value)
    })
  }
}

/** 严格取词：渲染期命中的键必须在 zh 字典里，否则抛错。 */
const translate = translatedFrom(zh)

function installedEditor(id: EditorId): BuiltinEditorStatus {
  return { id, name: id, resolved: `/apps/${id}`, default: false, icon: null }
}

const CURSOR = installedEditor('cursor')
const VSCODE = installedEditor('vscode')
const ZED = installedEditor('zed')
const THREE_INSTALLED = [VSCODE, CURSOR, ZED]

const EMPTY_PREFERENCES: readonly EditorPreference[] = []

interface TableHarnessProps {
  installed?: readonly BuiltinEditorStatus[]
  status?: EditorListStatus
  value?: readonly EditorPreference[]
  disabled?: boolean
  t?: ConfigPageTranslate
}

function renderTable(props: TableHarnessProps = {}): {
  readonly onChange: ReturnType<typeof vi.fn>
  readonly onReset: ReturnType<typeof vi.fn>
} {
  const onChange = vi.fn()
  const onReset = vi.fn()
  render(
    <EditorPreferencesTable
      installed={props.installed ?? THREE_INSTALLED}
      status={props.status ?? 'ready'}
      value={props.value ?? EMPTY_PREFERENCES}
      disabled={props.disabled ?? false}
      t={props.t ?? translate}
      onChange={onChange}
      onReset={onReset}
    />,
  )
  return { onChange, onReset }
}

function dataRows(): readonly HTMLElement[] {
  return within(screen.getByRole('table')).getAllByRole('row').slice(1)
}

function rowNames(): readonly string[] {
  return dataRows().map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '')
}

function rowNamed(name: string): HTMLElement {
  const row = dataRows().find((candidate) => within(candidate).getAllByRole('cell')[0]?.textContent === name)
  if (row === undefined) throw new Error(`未找到行：${name}`)
  return row
}

function moveButton(row: HTMLElement, label: string): HTMLButtonElement {
  return within(row).getByRole('button', { name: label }) as HTMLButtonElement
}

const MOVE_UP = zh[KEY.editorPreferencesMoveUp]
const MOVE_DOWN = zh[KEY.editorPreferencesMoveDown]
const RESET_LABEL = zh[KEY.settingsResetDefault]

describe('EditorPreferencesTable', () => {
  it('只渲染本机已安装的软件行，未安装软件不出现在表格中', () => {
    renderTable({ installed: [VSCODE] })

    expect(rowNames()).toEqual([zh[KEY.appVscode]])
    expect(screen.queryByText(zh[KEY.appCursor])).toBeNull()
    expect(screen.queryByText(zh[KEY.appZed])).toBeNull()
  })

  it('偏好含本机未安装的名册 id 与名册外 id 时不出行、不占位、不报错', () => {
    renderTable({
      value: [
        { id: 'webstorm', visible: false },
        { id: 'not-in-roster', visible: true },
        { id: 'vscode', visible: false },
      ],
    })

    expect(rowNames()).toEqual([zh[KEY.appVscode], zh[KEY.appCursor], zh[KEY.appZed]])
    expect(within(rowNamed(zh[KEY.appVscode])).getByRole('switch').getAttribute('aria-checked')).toBe('false')
  })

  it('按偏好顺序排列行，未列入偏好的已安装软件按名册顺序追加并默认显示', () => {
    renderTable({
      value: [
        { id: 'zed', visible: false },
        { id: 'vscode', visible: true },
      ],
    })

    expect(rowNames()).toEqual([zh[KEY.appZed], zh[KEY.appVscode], zh[KEY.appCursor]])
    const zedSwitch = within(rowNamed(zh[KEY.appZed])).getByRole('switch')
    expect(zedSwitch.getAttribute('aria-checked')).toBe('false')
    expect(within(rowNamed(zh[KEY.appCursor])).getByRole('switch').getAttribute('aria-checked')).toBe('true')
  })

  it('首行上移与末行下移不可用，中间行两个方向都可用', () => {
    renderTable()

    const rows = dataRows()
    const first = rows[0] as HTMLElement
    const middle = rows[1] as HTMLElement
    const last = rows[2] as HTMLElement

    expect(moveButton(first, MOVE_UP).disabled).toBe(true)
    expect(moveButton(first, MOVE_DOWN).disabled).toBe(false)
    expect(moveButton(middle, MOVE_UP).disabled).toBe(false)
    expect(moveButton(middle, MOVE_DOWN).disabled).toBe(false)
    expect(moveButton(last, MOVE_UP).disabled).toBe(false)
    expect(moveButton(last, MOVE_DOWN).disabled).toBe(true)
  })

  it('关闭某行显示开关时，按当前完整顺序把新偏好交给回调', () => {
    const { onChange } = renderTable()

    fireEvent.click(within(rowNamed(zh[KEY.appVscode])).getByRole('switch'))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([
      { id: 'cursor', visible: true },
      { id: 'vscode', visible: false },
      { id: 'zed', visible: true },
    ])
  })

  it('点击上移把该行与上一行互换位置', () => {
    const { onChange } = renderTable({
      value: [
        { id: 'zed', visible: true },
        { id: 'cursor', visible: false },
      ],
    })

    fireEvent.click(moveButton(rowNamed(zh[KEY.appCursor]), MOVE_UP))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([
      { id: 'cursor', visible: false },
      { id: 'zed', visible: true },
      { id: 'vscode', visible: true },
    ])
  })

  it('点击下移把该行与下一行互换位置', () => {
    const { onChange } = renderTable({
      value: [
        { id: 'zed', visible: true },
        { id: 'cursor', visible: false },
      ],
    })

    fireEvent.click(moveButton(rowNamed(zh[KEY.appZed]), MOVE_DOWN))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([
      { id: 'cursor', visible: false },
      { id: 'zed', visible: true },
      { id: 'vscode', visible: true },
    ])
  })

  it('点击块级恢复默认把复位动作交给回调，不由表格自行改值', () => {
    const { onChange, onReset } = renderTable({ value: [{ id: 'vscode', visible: false }] })

    fireEvent.click(screen.getByRole('button', { name: RESET_LABEL }))

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('偏好与默认值一致时恢复默认按钮不可用', () => {
    renderTable()

    expect((screen.getByRole('button', { name: RESET_LABEL }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('加载中显示加载文案，不渲染行开关与行操作', () => {
    renderTable({ status: 'loading' })

    expect(screen.getByText(zh[KEY.editorPreferencesLoading])).toBeTruthy()
    expect(screen.queryAllByRole('switch')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: MOVE_UP })).toBeNull()
    expect((screen.getByRole('button', { name: RESET_LABEL }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('探测失败显示错误文案，不渲染行开关与行操作', () => {
    renderTable({ status: 'error' })

    expect(screen.getByText(zh[KEY.editorPreferencesError])).toBeTruthy()
    expect(screen.queryAllByRole('switch')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: MOVE_DOWN })).toBeNull()
    expect((screen.getByRole('button', { name: RESET_LABEL }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('本机没有已安装软件时显示空态文案', () => {
    renderTable({ installed: [] })

    expect(screen.getByText(zh[KEY.editorPreferencesEmpty])).toBeTruthy()
    expect(screen.queryAllByRole('switch')).toHaveLength(0)
  })

  it('只读时禁用行开关、上下移动与恢复默认，并显示只读说明', () => {
    renderTable({ value: [{ id: 'vscode', visible: true }], disabled: true })

    const switches = screen.getAllByRole('switch') as HTMLButtonElement[]
    expect(switches.length).toBeGreaterThan(0)
    for (const input of switches) expect(input.disabled).toBe(true)

    const moveButtons = screen.getAllByRole('button', { name: MOVE_UP }) as HTMLButtonElement[]
    expect(moveButtons.length).toBeGreaterThan(0)
    for (const button of moveButtons) expect(button.disabled).toBe(true)
    for (const button of screen.getAllByRole('button', { name: MOVE_DOWN }) as HTMLButtonElement[]) {
      expect(button.disabled).toBe(true)
    }
    expect((screen.getByRole('button', { name: RESET_LABEL }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(zh[KEY.editorPreferencesReadOnly])).toBeTruthy()
    expect(screen.queryByText(zh[KEY.editorPreferencesDescription])).toBeNull()
  })

  it('全部可见文案命中包内中英字典', () => {
    const cases = [
      { dict: zh, t: translatedFrom(zh) },
      { dict: en, t: translatedFrom(en) },
    ]

    for (const { dict, t } of cases) {
      cleanup()
      renderTable({ t })

      expect(screen.getByText(dict[KEY.editorPreferencesLabel])).toBeTruthy()
      expect(screen.getByText(dict[KEY.editorPreferencesDescription])).toBeTruthy()
      expect(screen.getByText(dict[KEY.editorPreferencesColumnApp])).toBeTruthy()
      expect(screen.getByText(dict[KEY.editorPreferencesColumnVisible])).toBeTruthy()
      expect(screen.getByText(dict[KEY.editorPreferencesColumnOrder])).toBeTruthy()
      expect(screen.getAllByText(dict[KEY.editorPreferencesMoveUp]).length).toBeGreaterThan(0)
      expect(screen.getAllByText(dict[KEY.editorPreferencesMoveDown]).length).toBeGreaterThan(0)
      expect(screen.getByRole('button', { name: dict[KEY.settingsResetDefault] })).toBeTruthy()
      expect(
        screen.getByRole('switch', {
          name: (dict[KEY.editorPreferencesShowApp] as string).replace('{app}', dict[KEY.appVscode] as string),
        }),
      ).toBeTruthy()
      cleanup()
    }
  })
})
