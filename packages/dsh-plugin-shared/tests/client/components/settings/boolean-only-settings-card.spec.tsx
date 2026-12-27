/** `createBooleanOnlySettingsCard` · 缝 =「字段表 + 根标记 +两枚文案键 → 一张布尔字段卡」。 */
// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ConfigFieldSpec } from '../../../../src/client/components/settings/config-field-specs.ts'
import { createBooleanOnlySettingsCard } from '../../../../src/client/components/settings/boolean-only-settings-card.ts'
import type {
  ConfigCardActions,
  ConfigCardState,
} from '../../../../src/client/components/settings/plugin-config-page.tsx'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ALPHA = 'alphaEnabled'
const BETA = 'betaEnabled'
const FIELDS: readonly ConfigFieldSpec[] = [
  { kind: 'boolean', field: ALPHA, labelKey: 'label.alpha', hintKey: 'hint.alpha', defaultValue: true },
  { kind: 'group', labelKey: 'label.group' },
  { kind: 'readonly', field: 'shownPath', labelKey: 'label.path' },
  { kind: 'boolean', field: BETA, labelKey: 'label.beta', hintKey: 'hint.beta', defaultValue: false },
]

const TEXT: Readonly<Record<string, string>> = {
  'label.alpha': '甲开关',
  'hint.alpha': '甲的说明',
  'label.beta': '乙开关',
  'hint.beta': '乙的说明',
  'label.group': '分组标题',
  'label.path': '只读路径',
  'probe.reset': '恢复默认',
  'probe.invalid': '取值不合法',
}

/** 查表翻译替身（缺键返回空串，与共享字段行的缺键口径一致）。 */
const t = (key: string): string => TEXT[key] ?? ''

const Card = createBooleanOnlySettingsCard({
  fields: FIELDS,
  rootAttribute: 'data-probe-settings-card',
  resetLabelKey: 'probe.reset',
  invalidLabelKey: 'probe.invalid',
})

interface Calls {
  edit: Array<[string, unknown]>
  reset: string[]
  save: number
}

function stateOf(
  overrides: Partial<ConfigCardState> = {},
  drafts: Readonly<Record<string, { text: string; invalid?: boolean }>> = {},
): ConfigCardState {
  const saved: Record<string, unknown> = { [ALPHA]: true, [BETA]: false }
  return {
    status: 'ready',
    value: saved,
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    field: (field: string) => {
      const draft = drafts[field]
      return {
        text: draft?.text ?? String(saved[field]),
        overridden: false,
        invalid: draft?.invalid ?? false,
      }
    },
    ...overrides,
  }
}

function actionsOf(calls: Calls): ConfigCardActions {
  return {
    edit: (field, next) => {
      calls.edit.push([field, next])
    },
    reset: (field) => {
      calls.reset.push(field)
    },
    save: () => {
      calls.save += 1
    },
  }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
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

function mountCard(state: ConfigCardState, actions: ConfigCardActions): void {
  act(() => {
    root!.render(createElement(Card, { state, actions, t }))
  })
}

function mustQuery(selector: string): Element {
  const element = container.querySelector(selector)
  if (element === null) throw new Error(`缺少节点：${selector}`)
  return element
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

describe('行集与根标记', () => {
  it('只渲染布尔行、行序等于声明序', () => {
    mountCard(stateOf(), actionsOf({ edit: [], reset: [], save: 0 }))

    expect(rowEls()).toHaveLength(2)
    expect(switchEls().map((sw) => sw.getAttribute('aria-label'))).toEqual(['甲开关', '乙开关'])
  })

  it('根容器带调用方给的 data-* 标记，值恒空串', () => {
    mountCard(stateOf(), actionsOf({ edit: [], reset: [], save: 0 }))

    const rootElement = mustQuery('[data-probe-settings-card]')
    expect(rootElement.tagName).toBe('DIV')
    expect(rootElement.getAttribute('data-probe-settings-card')).toBe('')
  })
})

describe('文案两键在工厂内解析', () => {
  it('复位文案取工厂入参给的复位键，非法值文案取非法值键', () => {
    mountCard(stateOf({}, { [BETA]: { text: 'false', invalid: true } }), actionsOf({ edit: [], reset: [], save: 0 }))

    expect(resetEls()).toHaveLength(2)
    for (const reset of resetEls()) {
      expect(reset.textContent).toBe('恢复默认')
    }
    const [alphaRow, betaRow] = rowEls()
    expect(alphaRow?.querySelector('[data-settings-field-hint]')?.textContent).toBe('甲的说明')
    expect(betaRow?.querySelector('[data-settings-field-hint]')?.textContent).toBe('取值不合法')
  })
})

describe('草稿动作', () => {
  it('拨开关交布尔草稿、只调 actions.edit，不调 save', () => {
    const calls: Calls = { edit: [], reset: [], save: 0 }
    mountCard(stateOf(), actionsOf(calls))

    act(() => {
      switchEls()[0]!.click()
    })

    expect(calls.edit).toEqual([[ALPHA, false]])
    expect(typeof calls.edit[0]?.[1]).toBe('boolean')
    expect(calls.reset).toEqual([])
    expect(calls.save).toBe(0)
  })

  it('复位只调 actions.reset，按钮启用态按草稿与默认值比较', () => {
    const calls: Calls = { edit: [], reset: [], save: 0 }
    mountCard(stateOf({}, { [ALPHA]: { text: 'false' } }), actionsOf(calls))

    const [alphaReset, betaReset] = resetEls()
    expect(alphaReset?.disabled).toBe(false)
    expect(betaReset?.disabled).toBe(true)

    act(() => {
      alphaReset!.click()
    })

    expect(calls.reset).toEqual([ALPHA])
    expect(calls.edit).toEqual([])
    expect(calls.save).toBe(0)
  })
})

describe('禁用判据', () => {
  it('宿主文档不可写时所有开关与复位按钮一并禁用', () => {
    mountCard(stateOf({ writable: false }), actionsOf({ edit: [], reset: [], save: 0 }))

    for (const sw of switchEls()) expect(sw.hasAttribute('disabled')).toBe(true)
    for (const reset of resetEls()) expect(reset.disabled).toBe(true)
  })

  it('保存进行中时所有开关与复位按钮一并禁用', () => {
    mountCard(stateOf({ saving: true }), actionsOf({ edit: [], reset: [], save: 0 }))

    for (const sw of switchEls()) expect(sw.hasAttribute('disabled')).toBe(true)
    for (const reset of resetEls()) expect(reset.disabled).toBe(true)
  })
})
