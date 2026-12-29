// @vitest-environment jsdom
/** 配置卡：共享卡面（`ConfigCardProps`）+ 单行共享字段行。 */
import { act, createElement, useState } from 'react'
import type { JSX } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ConfigCardActions, ConfigCardState } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'

interface ActEnv {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
;(globalThis as unknown as ActEnv).IS_REACT_ACT_ENVIRONMENT = true

const t = (key: string): string => (zh as Record<string, string>)[key] ?? key

const FIELD = 'promptButtonEnabled'

/** 控件交回文本的形态（与宿主 `format` 同口径：布尔出 `'true'` / `'false'`）。 */
function textOf(value: unknown): string {
  return value === true ? 'true' : 'false'
}

interface HarnessProps {
  value?: boolean
  stateOverrides?: Partial<ConfigCardState>
  actions?: Partial<ConfigCardActions>
}

function CardHarness({ value = true, stateOverrides, actions }: HarnessProps): JSX.Element {
  const [drafts, setDrafts] = useState<Record<string, string>>({ [FIELD]: textOf(value) })

  const state: ConfigCardState = {
    status: 'ready',
    value: { [FIELD]: value },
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
      setDrafts((previous) => ({ ...previous, [field]: textOf(value) }))
    },
    save: () => {
      actions?.save?.()
    },
  }

  return createElement(SettingsCard, { state, actions: draftActions, t })
}

let container: HTMLDivElement
let root: Root | undefined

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
  act(() => {
    mounted.render(createElement(CardHarness, { ...props, actions: { ...props.actions, ...actions } }))
  })
  return calls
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

describe('单行共享字段行', () => {
  it('只渲染一行：一个开关行 + 一枚常驻「恢复默认」', () => {
    mountCard()

    expect(rowEls()).toHaveLength(1)
    expect(switchEls()).toHaveLength(1)
    const resets = resetEls()
    expect(resets).toHaveLength(1)
    expect(resets[0]?.textContent).toBe(zh[KEY.settingsResetDefault])
  })

  it('无卡头、无保存键、无覆盖徽章', () => {
    mountCard()

    expect(rowEls()).toHaveLength(1)
    expect(container.querySelector('button[aria-expanded]')).toBeNull()
    expect(container.querySelectorAll('[aria-haspopup]').length).toBe(0)
    for (const banned of ['保存', '已覆盖', '已更新']) {
      expect(container.textContent).not.toContain(banned)
    }
  })

  it('标签与说明按本包字典键取词', () => {
    mountCard()

    const label = container.querySelector('[data-settings-field-label]')
    expect(label?.textContent).toBe(zh[KEY.settingsRowPromptButton])
    expect(container.querySelector('[data-settings-field-hint]')?.textContent).toBe(zh[KEY.settingsHintPromptButton])
    expect(switchEls()[0]?.getAttribute('aria-label')).toBe(zh[KEY.settingsRowPromptButton])
  })
})

describe('草稿动作', () => {
  it('拨动开关交布尔草稿，不保存、不写盘', () => {
    const calls = mountCard()

    const box = switchEls()[0]
    expect(box).toBeDefined()
    act(() => {
      box!.click()
    })

    expect(calls.edit).toEqual([[FIELD, false]])
    expect(typeof calls.edit[0]?.[1]).toBe('boolean')
    expect(calls.save).toBe(0)
    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('false')
  })

  it('复位交 actions.reset，草稿回到默认值', () => {
    const calls = mountCard()

    act(() => {
      switchEls()[0]!.click()
    })
    const reset = resetEls()[0]
    expect(reset?.disabled).toBe(false)
    act(() => {
      reset!.click()
    })

    expect(calls.reset).toEqual([FIELD])
    expect(switchEls()[0]?.getAttribute('aria-checked')).toBe('true')
  })

  it('草稿等于默认值时复位禁用，偏离时可点', () => {
    mountCard()

    expect(resetEls()[0]?.disabled).toBe(true)
    act(() => {
      switchEls()[0]!.click()
    })
    expect(resetEls()[0]?.disabled).toBe(false)
  })
})

describe('禁用判据', () => {
  it('宿主文档只读时开关与复位一并禁用', () => {
    mountCard({ stateOverrides: { writable: false } })

    expect(switchEls()[0]?.hasAttribute('disabled')).toBe(true)
    expect(resetEls()[0]?.disabled).toBe(true)
  })

  it('保存进行中时开关与复位一并禁用', () => {
    mountCard({ stateOverrides: { saving: true } })

    expect(switchEls()[0]?.hasAttribute('disabled')).toBe(true)
    expect(resetEls()[0]?.disabled).toBe(true)
  })
})
