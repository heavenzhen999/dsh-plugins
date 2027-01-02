// @vitest-environment jsdom
/** 配置卡：共享卡面（`ConfigCardProps`）+ 两行共享布尔字段行。 */
import { act, createElement, useState } from 'react'
import type { JSX } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ConfigCardActions, ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { ConfigValues } from '../../../../src/shared/types/index.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const t = (key: string): string => (zh as Record<string, string>)[key] ?? key

const DEFAULT_VALUES: ConfigValues = { ...CONFIG_DEFAULTS }

/** 控件交回文本的形态（与宿主 `format` 同口径：布尔出 `'true'` / `'false'`，其余原样）。 */
function textOf(value: unknown): string {
  return value === true ? 'true' : value === false ? 'false' : String(value)
}

interface HarnessProps {
  value?: Partial<ConfigValues>
  stateOverrides?: Partial<ConfigCardState>
  actions?: Partial<ConfigCardActions>
}

function CardHarness({ value: valueOverrides, stateOverrides, actions }: HarnessProps): JSX.Element {
  const value: ConfigValues = { ...DEFAULT_VALUES, ...valueOverrides }
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(value).map(([field, current]) => [field, textOf(current)])),
  )

  const state: ConfigCardState = {
    status: 'ready',
    value: { ...value },
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field: string) => ({ text: drafts[field] ?? '', overridden: false, invalid: false }),
    ...stateOverrides,
  }

  const draftActions: ConfigCardActions = {
    edit: (field, next) => {
      actions?.edit?.(field, next)
      setDrafts((previous) => ({ ...previous, [field]: textOf(next) }))
    },
    reset: (field) => {
      actions?.reset?.(field)
      const key = field as keyof ConfigValues
      setDrafts((previous) => ({ ...previous, [field]: textOf(CONFIG_DEFAULTS[key]) }))
    },
    save: () => {
      actions?.save?.()
    },
  }

  return createElement(SettingsCard, { state, actions: draftActions, t })
}

let container: HTMLDivElement
let root: Root | undefined
let currentProps: HarnessProps = {}

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  const mounted = root
  if (mounted !== undefined) {
    act(() => {
      mounted.unmount()
    })
  }
  root = undefined
  currentProps = {}
  container.remove()
})

function mountCard(props: HarnessProps = {}) {
  const calls: { edit: Array<[string, unknown]>; reset: string[]; save: number } = {
    edit: [],
    reset: [],
    save: 0,
  }
  const actions: Partial<ConfigCardActions> = {
    edit: (field, next) => calls.edit.push([field, next]),
    reset: (field) => calls.reset.push(field),
    save: () => {
      calls.save += 1
    },
  }
  const mounted = createRoot(container)
  root = mounted
  currentProps = { ...props, actions: { ...props.actions, ...actions } }
  act(() => {
    mounted.render(createElement(CardHarness, currentProps))
  })
  return calls
}

/** 用宿主新快照重渲染同一张卡（模拟保存后宿主把新值推回卡面与草稿）。 */
function rerenderCard(next: HarnessProps): void {
  const mounted = root
  if (mounted === undefined) throw new Error('卡片未挂载')
  const value: ConfigValues = { ...DEFAULT_VALUES, ...currentProps.value, ...next.value }
  currentProps = {
    ...currentProps,
    ...next,
    stateOverrides: {
      ...currentProps.stateOverrides,
      ...next.stateOverrides,
      field: (field: string) => ({
        text: textOf(value[field as keyof ConfigValues]),
        overridden: false,
        invalid: false,
      }),
    },
  }
  act(() => {
    mounted.render(createElement(CardHarness, currentProps))
  })
}

function rowEls(): HTMLElement[] {
  return Array.from(container.querySelectorAll('[data-settings-field-row]')) as HTMLElement[]
}

function switchEls(): HTMLElement[] {
  return Array.from(container.querySelectorAll('[role="switch"]')) as HTMLElement[]
}

function resetEls(): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll('[data-settings-reset]')) as HTMLButtonElement[]
}

describe('两行共享字段行', () => {
  it('渲染两开关两行，每行一枚常驻「恢复默认」，无下拉', () => {
    mountCard()

    expect(rowEls()).toHaveLength(2)
    expect(switchEls()).toHaveLength(2)
    expect(container.querySelector('[data-settings-select]')).toBeNull()
    const resets = resetEls()
    expect(resets).toHaveLength(2)
    for (const reset of resets) expect(reset.textContent).toBe(zh[KEY.settingsResetDefault])
  })

  it('无卡头、无保存键、无覆盖徽章', () => {
    mountCard()

    expect(rowEls()).toHaveLength(2)
    expect(container.querySelector('button[aria-expanded]')).toBeNull()
    expect(container.querySelectorAll('[aria-haspopup]').length).toBe(0)
    for (const banned of ['保存', '已覆盖', '已更新']) {
      expect(container.textContent).not.toContain(banned)
    }
  })

  it('标签与说明按本包字典键取词', () => {
    mountCard()

    const labels = Array.from(container.querySelectorAll('[data-settings-field-label]')).map((node) => node.textContent)
    expect(labels).toEqual([zh[KEY.settingsRowPromptButton], zh[KEY.settingsClipButtonRow]])
    const hints = Array.from(container.querySelectorAll('[data-settings-field-hint]')).map((node) => node.textContent)
    expect(hints).toEqual([zh[KEY.settingsHintPromptButton], zh[KEY.settingsClipButtonHint]])
    expect(switchEls()[0]?.getAttribute('aria-label')).toBe(zh[KEY.settingsRowPromptButton])
    expect(switchEls()[1]?.getAttribute('aria-label')).toBe(zh[KEY.settingsClipButtonRow])
  })

  it('已保存取值落到控件上', () => {
    mountCard({ value: { promptButtonEnabled: false, clipButtonEnabled: true } })

    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('false')
    expect(switchEls()[1]?.getAttribute('aria-checked')).toBe('true')
  })

  it('保存后宿主推回新值即实时反映到控件', () => {
    mountCard({ value: { promptButtonEnabled: true, clipButtonEnabled: true } })
    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('true')

    rerenderCard({ value: { promptButtonEnabled: false, clipButtonEnabled: true } })

    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('false')
    expect(switchEls()[1]?.getAttribute('aria-checked')).toBe('true')
  })
})

describe('草稿动作', () => {
  it('拨动两个开关分别交布尔草稿，不保存、不写盘', () => {
    const calls = mountCard()

    act(() => {
      switchEls()[0]!.click()
    })
    act(() => {
      switchEls()[1]!.click()
    })

    expect(calls.edit).toEqual([
      ['promptButtonEnabled', false],
      ['clipButtonEnabled', false],
    ])
    expect(typeof calls.edit[0]?.[1]).toBe('boolean')
    expect(typeof calls.edit[1]?.[1]).toBe('boolean')
    expect(calls.save).toBe(0)
    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('false')
    expect(switchEls()[1]?.getAttribute('aria-checked')).toBe('false')
  })

  it('单字段复位只调 actions.reset 且不影响另一字段草稿', () => {
    const calls = mountCard()

    act(() => {
      switchEls()[1]!.click()
    })
    expect(resetEls()[1]?.disabled).toBe(false)
    expect(resetEls()[0]?.disabled).toBe(true)

    act(() => {
      resetEls()[1]!.click()
    })

    expect(calls.reset).toEqual(['clipButtonEnabled'])
    expect(switchEls()[1]?.getAttribute('aria-checked')).toBe('true')
    expect(resetEls()[1]?.disabled).toBe(true)
  })

  it('草稿等于默认值时复位禁用，偏离时可点', () => {
    mountCard()

    for (const reset of resetEls()) expect(reset.disabled).toBe(true)
    act(() => {
      switchEls()[0]!.click()
    })
    expect(resetEls()[0]?.disabled).toBe(false)
    expect(resetEls()[1]?.disabled).toBe(true)
  })
})

describe('禁用判据', () => {
  it('宿主文档只读时开关与复位一并禁用', () => {
    mountCard({ stateOverrides: { writable: false } })

    for (const box of switchEls()) expect(box.hasAttribute('disabled')).toBe(true)
    for (const reset of resetEls()) expect(reset.disabled).toBe(true)
  })

  it('保存进行中时开关与复位一并禁用', () => {
    mountCard({ stateOverrides: { saving: true } })

    for (const box of switchEls()) expect(box.hasAttribute('disabled')).toBe(true)
    for (const reset of resetEls()) expect(reset.disabled).toBe(true)
  })
})
