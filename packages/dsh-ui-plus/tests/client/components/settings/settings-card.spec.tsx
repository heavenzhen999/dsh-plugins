// @vitest-environment jsdom
/** dsh-ui-plus 单字段配置卡的渲染与草稿接线。 */

import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConfigCardActions, ConfigCardState, ConfigPageTranslate } from '@heavenzhen999/dsh-plugin-shared/client'
import { ARMED_CLASS } from '../../../../src/client/behaviors/styles.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { ConfigValues } from '../../../../src/shared/types/index.ts'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const DICT: Readonly<Record<string, string>> = { ...zh }
const T: ConfigPageTranslate = (key) => DICT[key] ?? key

const ROWS = FIELDS.filter((spec) => spec.field !== undefined)

const DEFAULT_VALUE: ConfigValues = { ...CONFIG_DEFAULTS }

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.documentElement.classList.remove(ARMED_CLASS)
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmount()
  container.remove()
})

function mountCard(element: ReactElement): void {
  let created: Root | undefined
  act(() => {
    created = createRoot(container)
  })
  if (created === undefined) throw new Error('createRoot 未返回 root')
  const mounted = created
  root = mounted
  act(() => {
    mounted.render(element)
  })
}

function unmount(): void {
  if (root === undefined) return
  const current = root
  root = undefined
  act(() => {
    current.unmount()
  })
}

function makeState(
  overrides: {
    value?: ConfigValues
    writable?: boolean
    saving?: boolean
    draftOf?: (field: string) => string
  } = {},
): ConfigCardState {
  const { value: valueOverride, writable = true, saving = false, draftOf } = overrides
  const value: Record<string, unknown> = { ...(valueOverride ?? DEFAULT_VALUE) }
  return {
    status: 'ready',
    value,
    writable,
    dirty: false,
    saving,
    failed: false,
    invalid: false,
    field: (field) => ({
      text: draftOf === undefined ? String(value[field]) : draftOf(field),
      overridden: false,
      invalid: false,
    }),
  }
}

function makeActions(): {
  actions: ConfigCardActions
  edit: ReturnType<typeof vi.fn>
  reset: ReturnType<typeof vi.fn>
  save: ReturnType<typeof vi.fn>
} {
  const edit = vi.fn()
  const reset = vi.fn()
  const save = vi.fn()
  return { actions: { edit, reset, save }, edit, reset, save }
}

function cardOf(
  props: {
    state?: ConfigCardState
    actions?: ConfigCardActions
    t?: ConfigPageTranslate
  } = {},
): ReactElement {
  const handle = makeActions()
  return <SettingsCard state={props.state ?? makeState()} actions={props.actions ?? handle.actions} t={props.t ?? T} />
}

function fieldRows(): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-settings-field-row]')]
}

function fieldLabels(): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-settings-field-label]')]
}

function resetButtons(): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('[data-settings-reset]')]
}

function switches(): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('[role="switch"]')]
}

function selects(): HTMLSelectElement[] {
  return [...container.querySelectorAll<HTMLSelectElement>('select')]
}

function hintOf(row: HTMLElement): string {
  const hint = row.querySelector('[data-settings-field-hint]')
  if (hint === null) throw new Error('该行没有说明位节点')
  return hint.textContent ?? ''
}

function bodyText(): string {
  return container.textContent ?? ''
}

describe('SettingsCard 结构（共享字段行）', () => {
  it('默认值：恰一行开关，行数等于字段表登记项数，且无选择控件', () => {
    mountCard(cardOf())

    const rows = fieldRows()
    expect(rows).toHaveLength(ROWS.length)
    expect(rows).toHaveLength(1)

    const switchRow = switches()
    expect(switchRow).toHaveLength(1)
    expect(rows[0].contains(switchRow[0])).toBe(true)
    expect(switchRow[0].getAttribute('aria-checked')).toBe('true')

    expect(selects()).toHaveLength(0)
    expect(fieldLabels().map((node) => node.textContent)).toEqual([DICT[KEY.enabledLabel]])
  })

  it('单行各带一枚常驻「恢复默认」，默认值下禁用（不随偏离出现 / 消失）', () => {
    mountCard(cardOf())

    const buttons = resetButtons()
    expect(buttons).toHaveLength(ROWS.length)
    expect(buttons.map((button) => button.textContent)).toEqual(ROWS.map(() => DICT[KEY.settingsResetDefault]))
    expect(buttons.every((button) => button.disabled)).toBe(true)
  })

  it('说明位取字段表的 hintKey：常态说明逐字等于字典值', () => {
    mountCard(cardOf())

    expect(hintOf(fieldRows()[0])).toBe(DICT[KEY.enabledHint])
    expect(hintOf(fieldRows()[0])).not.toBe(DICT[KEY.enabledOffHint])
  })

  it('卡内不出现模型徽章行、卡头、版本行、保存键与「已覆盖」「已更新」类文案', () => {
    mountCard(cardOf())

    expect(container.querySelector('[aria-expanded]')).toBeNull()
    expect(container.querySelector('[data-settings-card-shell]')).toBeNull()
    expect(container.querySelector('[data-plugin-version]')).toBeNull()

    const buttons = [...container.querySelectorAll('button')]
    expect(buttons).toHaveLength(ROWS.length + 1)

    const text = bodyText()
    for (const forbidden of [
      '保存',
      '已覆盖',
      '已更新',
      '显示模型徽章',
      'settings.modelBadge',
      'settings.save',
      'settings.updated',
      'settings.updateFailed',
    ]) {
      expect(text).not.toContain(forbidden)
    }
  })
})

describe('草稿接线（actions.edit / actions.reset）', () => {
  it("布尔行 onEdit 把 'false' 还原成布尔再交 actions.edit", () => {
    const handle = makeActions()
    mountCard(cardOf({ actions: handle.actions }))

    act(() => {
      switches()[0].click()
    })

    expect(handle.edit).toHaveBeenCalledTimes(1)
    expect(handle.edit).toHaveBeenCalledWith('enabled', false)
    expect(handle.save).not.toHaveBeenCalled()
  })

  it('复位是常驻文字按钮，点击不写盘（actions.save 恒 0 次）', () => {
    const handle = makeActions()
    mountCard(cardOf({ state: makeState({ draftOf: () => 'false' }), actions: handle.actions }))

    const buttons = resetButtons()
    expect(buttons.every((button) => button.disabled)).toBe(false)
    act(() => {
      buttons[0].click()
    })

    expect(handle.reset).toHaveBeenCalledWith('enabled')
    expect(handle.edit).not.toHaveBeenCalled()
    expect(handle.save).not.toHaveBeenCalled()
  })

  it('复位启用态按草稿判：已保存取值偏离、草稿回到默认时仍禁用', () => {
    mountCard(
      cardOf({
        state: makeState({ value: { enabled: false }, draftOf: () => 'true' }),
      }),
    )

    const buttons = resetButtons()
    expect(buttons).toHaveLength(ROWS.length)
    expect(buttons.every((button) => button.disabled)).toBe(true)
  })

  it('disabled = !writable || saving：开关与复位按钮一并禁用', () => {
    mountCard(cardOf({ state: makeState({ writable: false }) }))
    expect(switches()[0].disabled).toBe(true)
    expect(selects()).toHaveLength(0)
    expect(resetButtons().every((button) => button.disabled)).toBe(true)
    unmount()

    mountCard(cardOf({ state: makeState({ saving: true }) }))
    expect(switches()[0].disabled).toBe(true)
    expect(resetButtons().every((button) => button.disabled)).toBe(true)
  })
})

describe('启用行的假态说明（需求 2.1 / 2.2）', () => {
  it("草稿为 'false' 时说明位换假态句", () => {
    mountCard(cardOf({ state: makeState({ draftOf: () => 'false' }) }))

    expect(hintOf(fieldRows()[0])).toBe(DICT[KEY.enabledOffHint])
    expect(hintOf(fieldRows()[0])).not.toBe(DICT[KEY.enabledHint])
  })

  it('按草稿文本选键，不按已保存取值：已保存为假、草稿为真时仍是常态句', () => {
    mountCard(
      cardOf({
        state: makeState({
          value: { ...DEFAULT_VALUE, enabled: false },
          draftOf: () => 'true',
        }),
      }),
    )

    expect(hintOf(fieldRows()[0])).toBe(DICT[KEY.enabledHint])
  })

  it('假态句点名恢复动作（打开启用字段并保存），不是只有状态词', () => {
    mountCard(cardOf({ state: makeState({ draftOf: () => 'false' }) }))

    const hint = hintOf(fieldRows()[0])
    expect(hint).toContain('未注册给模型')
    expect(hint).toContain('打开')
    expect(hint).toContain('保存')
  })
})

describe('样式同步（<html> 激活类只跟已保存取值）', () => {
  it('已保存 enabled 为真：挂载即武装（草稿为假也不改样式）', () => {
    mountCard(
      cardOf({
        state: makeState({ value: { ...DEFAULT_VALUE, enabled: true }, draftOf: () => 'false' }),
      }),
    )
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)
  })

  it('已保存取值翻转为假：重渲染后卸武装（保存后才生效）', () => {
    mountCard(cardOf({ state: makeState({ value: { ...DEFAULT_VALUE, enabled: true } }) }))
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)

    act(() => {
      root?.render(
        cardOf({
          state: makeState({ value: { ...DEFAULT_VALUE, enabled: false }, draftOf: () => 'true' }),
        }),
      )
    })
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(false)
  })
})
