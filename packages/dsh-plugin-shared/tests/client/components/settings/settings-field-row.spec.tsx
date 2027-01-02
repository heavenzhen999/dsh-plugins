/** `SettingsFieldRow` / `SettingsResetButton`· 缝 = 「一条字段规格 + 当前取值 →宿主字段 + 同级常驻复位按钮」。 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConfigFieldSpec } from '../../../../src/client/components/settings/config-field-specs.ts'
import {
  SettingsFieldRow,
  booleanOnlyFieldRowLabels,
  isCredentialShaped,
  type SettingsFieldRowLabels,
  type SettingsFieldRowProps,
} from '../../../../src/client/components/settings/settings-field-row.tsx'
import css from '../../../../src/client/components/settings/settings-field-row.module.css'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const LABELS: SettingsFieldRowLabels = {
  reset: '恢复默认',
  invalid: '取值不合法',
  secretConfigured: '已配置',
  secretUnconfigured: '未配置',
  secretShow: '显示',
  secretHide: '隐藏',
}

const TEXT_ZH: Readonly<Record<string, string>> = {
  'settings.greeting': '问候语',
  'settings.greetingHint': '一句问候',
  'settings.refreshInterval': '刷新间隔',
  'settings.enabled': '启用',
  'settings.limitMode': '限制模式',
  'settings.limitModeSoft': '软限',
  'settings.limitModeHard': '硬限',
  'settings.rawConfig': '配置原文',
  'settings.currentState': '当前状态',
  'settings.currentSecretKey': '当前密钥',
  'settings.threshold': '阈值',
  'settings.apiKey': 'API Key',
  'settings.usage': '用量',
  'settings.fontSizeToken': '字号标记',
  'settings.secretName': '密钥名',
  'settings.apiKeyEnv': '密钥环境变量',
  'settings.endpoint': '端点',
  'settings.displayName': '展示名',
  'settings.volume': '音量',
  'settings.advanced': '高级',
  'settings.offset': '偏移',
  'settings.locked': '锁定项',
  'settings.lockedHint': '该字段由宿主管理',
  'settings.greetingPlaceholder': '说点什么',
  thresholdLocked: '阈值由宿主管理',
}

const TEXT_EN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.keys(TEXT_ZH).map((key) => [key, `en:${key}`]),
)

const t = (key: string): string => TEXT_ZH[key] ?? key

const tEn = (key: string): string => TEXT_EN[key] ?? key

const TEXT_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'greeting',
  labelKey: 'settings.greeting',
  hintKey: 'settings.greetingHint',
  defaultValue: 'hello',
}

const PLACEHOLDER_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'greeting',
  labelKey: 'settings.greeting',
  placeholderKey: 'settings.greetingPlaceholder',
  defaultValue: 'hello',
}

const NUMBER_SPEC: ConfigFieldSpec = {
  kind: 'number',
  field: 'refreshMs',
  labelKey: 'settings.refreshInterval',
  defaultValue: 5000,
  min: 1000,
  max: 60000,
}

const BOOLEAN_SPEC: ConfigFieldSpec = {
  kind: 'boolean',
  field: 'enabled',
  labelKey: 'settings.enabled',
  defaultValue: false,
}

const SELECT_SPEC: ConfigFieldSpec = {
  kind: 'select',
  field: 'limitMode',
  labelKey: 'settings.limitMode',
  options: [
    { value: 'soft', labelKey: 'settings.limitModeSoft' },
    { value: 'hard', labelKey: 'settings.limitModeHard' },
  ],
  defaultValue: 'soft',
}

const MULTILINE_SPEC: ConfigFieldSpec = {
  kind: 'multiline',
  field: 'rawConfig',
  labelKey: 'settings.rawConfig',
  defaultValue: '',
}

const SLIDER_SPEC: ConfigFieldSpec = {
  kind: 'slider',
  field: 'volume',
  labelKey: 'settings.volume',
  defaultValue: 80,
  min: 0,
  max: 100,
  unit: '%',
}

/** 带提示文案的覆盖规格：提示位判据只看最终文案是否为空，四个自绘形态各要一份有文案的样本。 */
const BOOLEAN_HINT_SPEC: ConfigFieldSpec = { ...BOOLEAN_SPEC, hintKey: 'settings.greetingHint' }
const SELECT_HINT_SPEC: ConfigFieldSpec = { ...SELECT_SPEC, hintKey: 'settings.greetingHint' }
const SLIDER_HINT_SPEC: ConfigFieldSpec = { ...SLIDER_SPEC, hintKey: 'settings.greetingHint' }
const MULTILINE_HINT_SPEC: ConfigFieldSpec = { ...MULTILINE_SPEC, hintKey: 'settings.greetingHint' }

const READONLY_SPEC: ConfigFieldSpec = { kind: 'readonly', labelKey: 'settings.currentState' }

const READONLY_SECRET_SPEC: ConfigFieldSpec = {
  kind: 'readonly',
  field: 'apiKey',
  labelKey: 'settings.currentSecretKey',
}

const LOCKED_SPEC: ConfigFieldSpec = {
  kind: 'number',
  field: 'threshold',
  labelKey: 'settings.threshold',
  defaultValue: 5,
  min: 0,
  max: 100,
  disabledReasonKey: 'thresholdLocked',
}

const SECRET_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'apiKey',
  labelKey: 'settings.apiKey',
  defaultValue: '',
  secret: true,
}

const MULTILINE_SECRET_SPEC: ConfigFieldSpec = {
  kind: 'multiline',
  field: 'rawConfig',
  labelKey: 'settings.rawConfig',
  defaultValue: '',
  secret: true,
}

const API_KEY_SPEC: ConfigFieldSpec = { kind: 'text', field: 'apiKey', labelKey: 'settings.apiKey', defaultValue: '' }

const TOKEN_USAGE_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'tokenUsage',
  labelKey: 'settings.usage',
  defaultValue: '0',
}

const FONT_SIZE_TOKEN_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'fontSizeToken',
  labelKey: 'settings.fontSizeToken',
  defaultValue: '',
}

const SECRET_NAME_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'secretName',
  labelKey: 'settings.secretName',
  defaultValue: '',
}

const API_KEY_ENV_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'apiKeyEnv',
  labelKey: 'settings.apiKeyEnv',
  defaultValue: '',
}

const ENDPOINT_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'endpoint',
  labelKey: 'settings.endpoint',
  defaultValue: '',
}

/** 引用名收尾但无凭据词元：取值含空格也不得遮蔽（豁免只收窄，不自造命中）。 */
const DISPLAY_NAME_SPEC: ConfigFieldSpec = {
  kind: 'text',
  field: 'displayName',
  labelKey: 'settings.displayName',
  defaultValue: '',
}

const LOCKED_SELECT_SPEC: ConfigFieldSpec = {
  kind: 'select',
  field: 'limitMode',
  labelKey: 'settings.limitMode',
  options: [
    { value: 'soft', labelKey: 'settings.limitModeSoft' },
    { value: 'hard', labelKey: 'settings.limitModeHard' },
  ],
  defaultValue: 'soft',
  disabledReasonKey: 'thresholdLocked',
}

const GROUP_SPEC: ConfigFieldSpec = { kind: 'group', labelKey: 'settings.advanced' }

/** 默认值 0 的数字字段：判复位启用态时不能按真值判（`!value` 式实现会红）。 */
const ZERO_DEFAULT_SPEC: ConfigFieldSpec = {
  kind: 'number',
  field: 'offset',
  labelKey: 'settings.offset',
  defaultValue: 0,
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  host.remove()
})

function mountRow(props: SettingsFieldRowProps): void {
  act(() => {
    root.render(createElement(SettingsFieldRow, props))
  })
}

function mountRows(rows: readonly SettingsFieldRowProps[]): void {
  act(() => {
    root.render(
      createElement('div', null, ...rows.map((row, index) => createElement(SettingsFieldRow, { ...row, key: index }))),
    )
  })
}

function rowOf(spec: ConfigFieldSpec, overrides: Partial<SettingsFieldRowProps> = {}): SettingsFieldRowProps {
  return {
    spec,
    value: undefined,
    labels: LABELS,
    t,
    onEdit: () => undefined,
    onReset: () => undefined,
    ...overrides,
  }
}

function mustQuery(selector: string): Element {
  const element = host.querySelector(selector)
  if (element === null) throw new Error(`缺少节点：${selector}`)
  return element
}

/** 点击一个元素（真实挂载下走 React 合成事件）。 */
function click(element: Element): void {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

function setControlValue(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string): void {
  act(() => {
    // React 在元素实例上装了值追踪器：直接赋 `.value` 会被它记成「已同步」
    // 事件里看不到变化。走原型 setter 才能让 React 收到一次真实变更。
    const prototype =
      element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : element instanceof HTMLSelectElement
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    if (setter === undefined) throw new Error('控件没有 value setter')
    setter.call(element, value)
    const eventName = element.tagName === 'SELECT' ? 'change' : 'input'
    element.dispatchEvent(new Event(eventName, { bubbles: true }))
  })
}

function usesSecretControl(): boolean {
  return host.querySelector('[data-host-secret-field]') !== null
}

describe('SettingsFieldRow 默认态与偏离态', () => {
  it('默认态下复位按钮常驻且禁用，宿主字段收到 overridden: false', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hello' }))

    const field = mustQuery('[data-host-value-field]')
    expect(field.getAttribute('data-overridden')).toBe('false')
    expect(field.getAttribute('data-label')).toBe('问候语')
    expect(host.querySelector('[data-host-field-badge]')).toBeNull()

    const reset = mustQuery('[data-settings-reset]') as HTMLButtonElement
    expect(reset.textContent).toBe('恢复默认')
    expect(reset.disabled).toBe(true)
  })

  it('未保存取值视同默认态：复位按钮同样禁用', () => {
    mountRow(rowOf(TEXT_SPEC))

    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('偏离态下复位按钮可点，点击只触发 onReset，不触发 onEdit', () => {
    const onEdit = vi.fn()
    const onReset = vi.fn()
    mountRow(rowOf(TEXT_SPEC, { value: 'hi', onEdit, onReset }))

    const reset = mustQuery('[data-settings-reset]') as HTMLButtonElement
    expect(reset.disabled).toBe(false)

    click(reset)
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('行级 disabled 同时作用到控件与复位按钮', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hi', disabled: true }))

    expect((mustQuery('[data-host-value-input]') as HTMLInputElement).disabled).toBe(true)
    // 取值偏离默认值，但整行不可用：复位同样禁用（与宿主内部复位口径一致）。
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('比较面：默认值 false / 0 在行上也算默认态，复位按钮禁用', () => {
    // `isAtDefault` 的判别力在单元层。这里守的是字段行不把真值（`true` / `1`）当成默认态
    // 即真的接了 `isAtDefault`，而不是「真值即默认」的硬编码判据。
    mountRows([rowOf(BOOLEAN_SPEC, { value: false }), rowOf(ZERO_DEFAULT_SPEC, { value: 0 })])
    const atDefault = host.querySelectorAll('[data-settings-reset]')
    expect(atDefault).toHaveLength(2)
    expect((atDefault[0] as HTMLButtonElement).disabled).toBe(true)
    expect((atDefault[1] as HTMLButtonElement).disabled).toBe(true)

    mountRows([rowOf(BOOLEAN_SPEC, { value: true }), rowOf(ZERO_DEFAULT_SPEC, { value: 1 })])
    const deviated = host.querySelectorAll('[data-settings-reset]')
    expect((deviated[0] as HTMLButtonElement).disabled).toBe(false)
    expect((deviated[1] as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('SettingsFieldRow 只读项与计数', () => {
  it('只读展示项只出文本，不出复位按钮，也不计入字段标签数', () => {
    mountRows([rowOf(TEXT_SPEC, { value: 'hello' }), rowOf(READONLY_SPEC, { value: '正常' })])

    expect(host.textContent).toContain('当前状态')
    expect(host.textContent).toContain('正常')
    expect(host.querySelectorAll('[data-settings-readonly]')).toHaveLength(1)
    expect(host.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(host.querySelectorAll('[data-settings-reset]')).toHaveLength(1)
  })

  it('只读遮蔽项的切换节点不参与计数：零字段标签、零复位按钮', () => {
    mountRow(rowOf(READONLY_SECRET_SPEC, { value: 'super-secret' }))

    expect(host.querySelectorAll('[data-settings-secret-toggle]')).toHaveLength(1)
    expect(host.querySelectorAll('[data-settings-field-label]')).toHaveLength(0)
    expect(host.querySelectorAll('[data-settings-reset]')).toHaveLength(0)
  })

  it('字段标签数与复位按钮数相等：只读项两边都不计', () => {
    mountRows([
      rowOf(TEXT_SPEC, { value: 'hello' }),
      rowOf(LOCKED_SPEC, { value: 5 }),
      rowOf(SECRET_SPEC, { value: '' }),
      rowOf(LOCKED_SELECT_SPEC, { value: 'soft' }),
      rowOf(READONLY_SPEC, { value: '正常' }),
    ])

    const labels = host.querySelectorAll('[data-settings-field-label]')
    const resets = host.querySelectorAll('[data-settings-reset]')
    expect(labels.length).toBe(4)
    expect(labels.length).toBe(resets.length)
  })

  it('原生控件自身不占复位标记：不可用态只有同级一枚禁用复位', () => {
    mountRow(rowOf(LOCKED_SELECT_SPEC, { value: 'soft' }))

    expect(host.querySelectorAll('[data-settings-field-label]')).toHaveLength(1)
    expect(mustQuery('[data-settings-field-label]').hasAttribute('data-settings-reset')).toBe(false)
    expect(mustQuery('[data-settings-select]').hasAttribute('data-settings-reset')).toBe(false)
    const resets = host.querySelectorAll('[data-settings-reset]')
    expect(resets).toHaveLength(1)
    expect((resets[0] as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('SettingsFieldRow 不可用态', () => {
  it('控件保留并置 disabled，原因占据说明位', () => {
    mountRow(rowOf(LOCKED_SPEC, { value: 5 }))

    const input = mustQuery('[data-host-value-input]') as HTMLInputElement
    expect(input.disabled).toBe(true)
    expect(input.value).toBe('5')

    const field = mustQuery('[data-host-value-field]')
    expect(field.getAttribute('data-disabled')).toBe('true')
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('阈值由宿主管理')

    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('缺表时不把原因键名当文案上屏', () => {
    const unknownKeySpec: ConfigFieldSpec = {
      kind: 'text',
      field: 'locked',
      labelKey: 'settings.locked',
      defaultValue: '',
      disabledReasonKey: 'someUnmappedReason',
    }
    mountRow(rowOf(unknownKeySpec))

    // 说明位不得出现 camelCase 键名；缺表且缺 hint 时该说明位为空。
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('')
    expect(host.textContent).not.toContain('someUnmappedReason')
  })

  it('原因键缺表时回退说明位（hintKey 同样经 `t` 取词）', () => {
    const unknownKeySpec: ConfigFieldSpec = {
      kind: 'text',
      field: 'locked',
      labelKey: 'settings.locked',
      hintKey: 'settings.lockedHint',
      defaultValue: '',
      disabledReasonKey: 'someUnmappedReason',
    }
    mountRow(rowOf(unknownKeySpec))

    expect(mustQuery('[data-host-value-hint]').textContent).toBe('该字段由宿主管理')
    expect(host.textContent).not.toContain('someUnmappedReason')
  })

  it('原因键与标签走同一个 `t`：命中字典时原因占据说明位，标签同时可取到', () => {
    mountRow(rowOf(LOCKED_SPEC, { value: 5 }))

    expect(mustQuery('[data-host-value-hint]').textContent).toBe('阈值由宿主管理')
    expect(mustQuery('[data-settings-field-label]').textContent).toBe('阈值')
  })
})

describe('SettingsFieldRow 取词键 · 渲染期取词', () => {
  it('标签 / 说明 / 下拉项都从键取词：同一份规格换词典后文字随之更新', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hello' }))
    expect(mustQuery('[data-settings-field-label]').textContent).toBe('问候语')
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('一句问候')

    mountRow(rowOf(TEXT_SPEC, { value: 'hello', t: tEn }))
    expect(mustQuery('[data-settings-field-label]').textContent).toBe('en:settings.greeting')
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('en:settings.greetingHint')
  })

  it('切成英文后字段标签不含中文字符（成品文案不再随规格固化）', () => {
    mountRows([
      rowOf(BOOLEAN_SPEC, { value: false, t: tEn }),
      rowOf(SELECT_SPEC, { value: 'soft', t: tEn }),
      rowOf(TEXT_SPEC, { value: 'hello', t: tEn }),
    ])

    const labels = [...host.querySelectorAll('[data-settings-field-label]')].map((node) => node.textContent ?? '')
    expect(labels).toEqual(['en:settings.enabled', 'en:settings.limitMode', 'en:settings.greeting'])
    for (const label of labels) expect(label).not.toMatch(/[\u4e00-\u9fff]/)

    const options = [...(mustQuery('[data-settings-select]') as HTMLSelectElement).options].map(
      (option) => option.textContent,
    )
    expect(options).toEqual(['en:settings.limitModeSoft', 'en:settings.limitModeHard'])
  })

  it('键在字典里查不到时不上屏键名（不建提示位、标签为空，不泄键名）', () => {
    const unmapped: ConfigFieldSpec = {
      kind: 'boolean',
      field: 'enabled',
      labelKey: 'settings.notInDictionary',
      hintKey: 'settings.notInDictionaryEither',
      defaultValue: false,
    }
    mountRow(rowOf(unmapped, { value: false }))

    // 缺键与「没登记 hintKey」走同一条判据：文案为空即不建节点，键名既不上说明位，也不再留一个空节点。
    expect(host.querySelector('[data-settings-field-hint]')).toBeNull()
    expect(mustQuery('[data-settings-field-label]').textContent).toBe('')
    expect(host.textContent).not.toContain('notInDictionary')
  })

  it('占位文案经 `t` 取词：换词典后控件占位随之更新，规格里没有成品文案', () => {
    mountRow(rowOf(PLACEHOLDER_SPEC, { value: 'hello' }))
    expect(mustQuery('[data-host-value-input]').getAttribute('placeholder')).toBe('说点什么')

    mountRow(rowOf(PLACEHOLDER_SPEC, { value: 'hello', t: tEn }))
    expect(mustQuery('[data-host-value-input]').getAttribute('placeholder')).toBe('en:settings.greetingPlaceholder')
  })

  it('占位键缺表或没登记时不带任何占位文案（不把键名当占位）', () => {
    const unmappedPlaceholder: ConfigFieldSpec = {
      kind: 'text',
      field: 'greeting',
      labelKey: 'settings.greeting',
      placeholderKey: 'settings.notInDictionary',
      defaultValue: '',
    }
    mountRow(rowOf(unmappedPlaceholder, { value: '' }))
    expect(mustQuery('[data-host-value-input]').getAttribute('placeholder')).toBe('')

    mountRow(rowOf(TEXT_SPEC, { value: 'hello' }))
    expect(mustQuery('[data-host-value-input]').getAttribute('placeholder')).toBe('')
    expect(host.textContent).not.toContain('notInDictionary')
  })
})

describe('SettingsFieldRow 控件形态分派', () => {
  it('数字字段走宿主数字字段', () => {
    mountRow(rowOf(NUMBER_SPEC, { value: 5000 }))

    const field = mustQuery('[data-host-value-field]')
    expect(field.getAttribute('data-numeric')).toBe('true')
    expect(field.getAttribute('data-text')).toBe('5000')
  })

  it('布尔字段走宿主开关，切换回写布尔草稿文本', () => {
    const onEdit = vi.fn()
    mountRow(rowOf(BOOLEAN_SPEC, { value: false, onEdit }))

    expect(host.querySelector('[data-host-value-field]')).toBeNull()
    const toggle = mustQuery('[data-host-switch]')
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(toggle.getAttribute('aria-label')).toBe('启用')

    click(toggle)
    expect(onEdit).toHaveBeenCalledWith('true')
  })

  it('有限集合走原生下拉，选项等于值域', () => {
    const onEdit = vi.fn()
    mountRow(rowOf(SELECT_SPEC, { value: 'soft', onEdit }))

    const select = mustQuery('[data-settings-select]') as HTMLSelectElement
    expect(select.value).toBe('soft')
    expect([...select.options].map((option) => option.value)).toEqual(['soft', 'hard'])
    expect([...select.options].map((option) => option.textContent)).toEqual(['软限', '硬限'])
    expect(host.querySelector('[data-host-value-field]')).toBeNull()

    setControlValue(select, 'hard')
    expect(onEdit).toHaveBeenCalledWith('hard')
  })

  it('多行走 textarea，不套遮蔽', () => {
    const onEdit = vi.fn()
    mountRow(rowOf(MULTILINE_SPEC, { value: '第一行\n第二行', onEdit }))

    const textarea = mustQuery('[data-settings-textarea]') as HTMLTextAreaElement
    expect(textarea.value).toBe('第一行\n第二行')
    expect(usesSecretControl()).toBe(false)
    expect(host.querySelector('[data-host-value-field]')).toBeNull()

    setControlValue(textarea, '改过的原文')
    expect(onEdit).toHaveBeenCalledWith('改过的原文')
  })

  it('invalid 透传到宿主字段与说明位', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hello', invalid: true }))

    expect(mustQuery('[data-host-value-field]').getAttribute('data-invalid')).toBe('true')
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('取值不合法')
  })

  it('group 形态不渲染任何节点', () => {
    mountRow(rowOf(GROUP_SPEC))

    expect(host.innerHTML).toBe('')
  })
})

describe('SettingsFieldRow 滑块形态', () => {
  it('直接渲染原生范围输入：带 min / max / 当前草稿值 / disabled 与相邻读数节点，不走宿主数字字段', () => {
    mountRow(rowOf(SLIDER_SPEC, { value: 80 }))

    const range = mustQuery('input[type="range"]') as HTMLInputElement
    expect(range.min).toBe('0')
    expect(range.max).toBe('100')
    expect(range.value).toBe('80')
    expect(range.disabled).toBe(false)
    expect(host.querySelector('[data-host-value-field]')).toBeNull()
    expect(mustQuery('[data-settings-slider-value]').textContent).toBe('80%')
    expect(mustQuery('[data-settings-field-label]').textContent).toBe('音量')
  })

  it('草稿文本驱动控件与读数；空 / 非法草稿回落已保存取值，无已保存值回落默认值', () => {
    mountRow(rowOf(SLIDER_SPEC, { value: 80, text: '55' }))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).value).toBe('55')
    expect(mustQuery('[data-settings-slider-value]').textContent).toBe('55%')
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)

    mountRow(rowOf(SLIDER_SPEC, { value: 60, text: '' }))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).value).toBe('60')
    expect(mustQuery('[data-settings-slider-value]').textContent).toBe('60%')

    mountRow(rowOf(SLIDER_SPEC, { value: 60, text: 'abc' }))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).value).toBe('60')
    expect(mustQuery('[data-settings-slider-value]').textContent).toBe('60%')

    mountRow(rowOf(SLIDER_SPEC))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).value).toBe('80')
    expect(mustQuery('[data-settings-slider-value]').textContent).toBe('80%')
  })

  it('拖动只把草稿数值文本交给 onEdit，不触发复位', () => {
    const onEdit = vi.fn()
    const onReset = vi.fn()
    mountRow(rowOf(SLIDER_SPEC, { value: 80, onEdit, onReset }))

    setControlValue(mustQuery('input[type="range"]') as HTMLInputElement, '35')
    expect(onEdit).toHaveBeenCalledWith('35')
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onReset).not.toHaveBeenCalled()
  })

  it('复位沿用既有按钮与默认值判据：默认禁用，偏离可点且只调 onReset', () => {
    mountRow(rowOf(SLIDER_SPEC, { value: 80 }))
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)

    const onEdit = vi.fn()
    const onReset = vi.fn()
    mountRow(rowOf(SLIDER_SPEC, { value: 80, text: '55', onEdit, onReset }))
    const reset = mustQuery('[data-settings-reset]') as HTMLButtonElement
    expect(reset.textContent).toBe('恢复默认')
    expect(reset.disabled).toBe(false)

    click(reset)
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('禁用态作用到范围输入与复位，原因占据说明位', () => {
    mountRow(rowOf(SLIDER_SPEC, { value: 30, disabled: true }))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).disabled).toBe(true)
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)

    const locked: ConfigFieldSpec = { ...SLIDER_SPEC, disabledReasonKey: 'thresholdLocked' }
    mountRow(rowOf(locked, { value: 30 }))
    expect((mustQuery('input[type="range"]') as HTMLInputElement).disabled).toBe(true)
    expect(mustQuery('[data-settings-field-hint]').textContent).toBe('阈值由宿主管理')
  })

  it('滑块控件与读数使用共享层模块样式：几何与读数档位对齐稿面 00 底座', () => {
    mountRow(rowOf(SLIDER_SPEC, { value: 80 }))

    expect(css.slider).not.toBe('')
    expect(css.sliderValue).not.toBe('')
    expect(mustQuery('input[type="range"]').className).toBe(css.slider)
    expect(mustQuery('[data-settings-slider-value]').className).toBe(css.sliderValue)
    expect(mustQuery(`.${css.slider}`).parentElement?.className).toBe(css.sliderControl)

    expect(declarationValue('sliderControl', 'gap'), '容器间隙应为 12px').toBe('12px')

    expect(declarationValue('slider', 'appearance'), '范围输入应去掉原生外观').toBe('none')
    expect(declarationValue('slider', 'flex'), '范围输入应占满余宽').toBe('1')
    expect(declarationValue('slider', 'height'), '范围输入命中高应为 24px').toBe('24px')
    expect(declarationValue('slider', 'margin')).toBe('0')
    expect(declarationValue('slider', 'background')).toBe('transparent')
    expect(declarationValue('slider', 'cursor')).toBe('pointer')

    for (const track of ['.slider::-webkit-slider-runnable-track', '.slider::-moz-range-track']) {
      expect(ruleDeclarationValue(track, 'height'), `${track} 轨道高`).toBe('4px')
      expect(ruleDeclarationValue(track, 'border-radius'), `${track} 轨道圆角`).toBe('4px')
    }
    for (const thumb of ['.slider::-webkit-slider-thumb', '.slider::-moz-range-thumb']) {
      expect(ruleDeclarationValue(thumb, 'appearance'), `${thumb} 外观`).toBe('none')
      expect(ruleDeclarationValue(thumb, 'width'), `${thumb} 滑块宽`).toBe('16px')
      expect(ruleDeclarationValue(thumb, 'height'), `${thumb} 滑块高`).toBe('16px')
      expect(ruleDeclarationValue(thumb, 'border-radius'), `${thumb} 滑块圆角`).toBe('8px')
    }

    expect(declarationValue('sliderValue', 'flex')).toBe('none')
    expect(declarationValue('sliderValue', 'min-width'), '读数列最小宽应为 40px').toBe('40px')
    expect(declarationValue('sliderValue', 'font-size'), '读数档位应为 12px').toBe('12px')
    expect(declarationValue('sliderValue', 'color')).toBe('var(--dsw-alias-label-secondary)')
    expect(declarationValue('sliderValue', 'font-family'), '读数应使用等宽字体').toMatch(/monospace/)
    expect(declarationValue('sliderValue', 'text-align')).toBe('right')
  })
})

describe('SettingsFieldRow 草稿文本与已保存取值', () => {
  it('控件渲染草稿文本：取的是 `text` 而不是已保存取值', () => {
    // 已保存 5000、草稿 9000：受控控件必须回显草稿，否则选完立刻被打回旧值。
    mountRow(rowOf(NUMBER_SPEC, { value: 5000, text: '9000' }))

    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('9000')
    expect((mustQuery('[data-host-value-input]') as HTMLInputElement).value).toBe('9000')
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)
  })

  it('下拉与开关同样按草稿文本渲染（已保存取值不参与控件的取值位）', () => {
    mountRows([
      rowOf(SELECT_SPEC, { value: 'soft', text: 'hard' }),
      rowOf(BOOLEAN_SPEC, { value: false, text: 'true' }),
    ])

    expect((mustQuery('[data-settings-select]') as HTMLSelectElement).value).toBe('hard')
    expect(mustQuery('[data-host-switch]').getAttribute('aria-checked')).toBe('true')
  })

  it('复位启用态按草稿与默认值比较：已保存偏离但草稿回到默认时禁用', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hi', text: 'hello' }))

    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('已保存是默认值但草稿偏离时按钮可点（判据不退回已保存取值）', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hello', text: 'hi' }))

    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)
  })

  it('空草稿按清除记（回落默认值），复位禁用；越界草稿则按钮保持可点', () => {
    mountRow(rowOf(NUMBER_SPEC, { value: 42, text: '' }))
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(true)

    mountRow(rowOf(NUMBER_SPEC, { value: 5000, text: '99999', invalid: true }))
    expect((mustQuery('[data-settings-reset]') as HTMLButtonElement).disabled).toBe(false)
    expect(mustQuery('[data-host-value-hint]').textContent).toBe('取值不合法')
  })

  it('凭据遮蔽同时看已保存取值与草稿文本：任一侧命中都走遮蔽控件', () => {
    // 草稿是新粘进来的凭据形态、已保存的是引用名：仍须遮蔽，否则明文上屏。
    mountRow(rowOf(API_KEY_ENV_SPEC, { value: 'OPENAI_API_KEY', text: 'sk-live-123' }))

    expect(usesSecretControl()).toBe(true)
    expect(host.textContent).not.toContain('sk-live-123')

    mountRow(rowOf(API_KEY_ENV_SPEC, { value: 'sk-live-123', text: '' }))

    expect(usesSecretControl()).toBe(true)
    expect(mustQuery('[data-host-secret-field]').getAttribute('data-configured')).toBe('true')
  })

  it('只读展示项仍按已保存取值出文本（只读项没有草稿面）', () => {
    mountRow(rowOf(READONLY_SPEC, { value: '正常', text: '草稿不该出现在只读项' }))

    expect(mustQuery('[data-settings-readonly]').textContent).toContain('正常')
    expect(host.textContent).not.toContain('草稿不该出现在只读项')
  })
})

describe('SettingsFieldRow 凭据遮蔽', () => {
  it('apiKey 只靠字段名也默认遮蔽并可切换', () => {
    const onEdit = vi.fn()
    mountRow(rowOf(API_KEY_SPEC, { value: 'sk-live-123', onEdit }))

    expect(usesSecretControl()).toBe(true)
    expect(host.textContent).not.toContain('sk-live-123')
    expect(mustQuery('[data-settings-secret-toggle]').textContent).toBe('显示')

    click(mustQuery('[data-settings-secret-toggle]'))
    expect(onEdit).not.toHaveBeenCalled()
    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('sk-live-123')
  })

  it('tokenUsage 走计量限定词出路，不遮蔽', () => {
    mountRow(rowOf(TOKEN_USAGE_SPEC, { value: '10' }))

    expect(usesSecretControl()).toBe(false)
    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('10')
  })

  it('fontSizeToken 走刻度限定词出路，不遮蔽', () => {
    mountRow(rowOf(FONT_SIZE_TOKEN_SPEC, { value: 'sm' }))

    expect(usesSecretControl()).toBe(false)
    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('sm')
  })

  it('secretName 存含连字符的取值仍命中', () => {
    mountRow(rowOf(SECRET_NAME_SPEC, { value: 'sk-live-123' }))

    expect(usesSecretControl()).toBe(true)
    expect(host.textContent).not.toContain('sk-live-123')
  })

  it('apiKeyEnv 取值是标识符时不遮蔽，取值是凭据形态时遮蔽', () => {
    mountRow(rowOf(API_KEY_ENV_SPEC, { value: 'OPENAI_API_KEY' }))
    expect(usesSecretControl()).toBe(false)
    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('OPENAI_API_KEY')

    mountRow(rowOf(API_KEY_ENV_SPEC, { value: 'sk-live-123' }))
    expect(usesSecretControl()).toBe(true)
    expect(host.textContent).not.toContain('sk-live-123')
  })

  it('取值以 Bearer 开头即命中，字段名中性也遮蔽', () => {
    mountRow(rowOf(ENDPOINT_SPEC, { value: 'Bearer abc.def' }))

    expect(usesSecretControl()).toBe(true)
    expect(host.textContent).not.toContain('Bearer abc.def')
  })

  it('多行原文即使带密钥标记也不套遮蔽', () => {
    mountRow(rowOf(MULTILINE_SECRET_SPEC, { value: '{\n  "a": 1\n}' }))

    expect(usesSecretControl()).toBe(false)
    expect((mustQuery('[data-settings-textarea]') as HTMLTextAreaElement).value).toBe('{\n  "a": 1\n}')
  })

  it('多行原文含密钥形态也不遮蔽', () => {
    mountRow(rowOf(MULTILINE_SPEC, { value: '-----BEGIN KEY-----\nabc\n-----END KEY-----' }))

    expect(usesSecretControl()).toBe(false)
    expect((mustQuery('[data-settings-textarea]') as HTMLTextAreaElement).value).toContain('-----BEGIN KEY-----')
  })

  it('引用名收尾但无凭据词元：含空格的展示名仍走宿主文本字段', () => {
    mountRow(rowOf(DISPLAY_NAME_SPEC, { value: 'John Doe' }))

    // 引用名豁免只收窄字段名触发，不自己造命中：展示名不是凭据，不得换成密码控件。
    expect(usesSecretControl()).toBe(false)
    expect(host.querySelector('[data-settings-secret-toggle]')).toBeNull()
    expect(mustQuery('[data-host-value-field]').getAttribute('data-text')).toBe('John Doe')
  })

  it('只读项命中时遮蔽文本并给切换节点，切换不触发 onEdit', () => {
    const onEdit = vi.fn()
    mountRow(rowOf(READONLY_SECRET_SPEC, { value: 'super-secret', onEdit }))

    expect(usesSecretControl()).toBe(false)
    expect(host.textContent).not.toContain('super-secret')
    expect(host.querySelector('[data-settings-secret-masked]')).not.toBeNull()

    // 切换节点不得带复位标记，否则 4.1 的计数被破。
    const toggle = mustQuery('[data-settings-secret-toggle]')
    expect(toggle.hasAttribute('data-settings-reset')).toBe(false)
    expect(host.querySelectorAll('[data-settings-reset]')).toHaveLength(0)

    click(toggle)
    expect(onEdit).not.toHaveBeenCalled()
    expect(host.textContent).toContain('super-secret')
    expect(toggle.textContent).toBe('隐藏')
  })
})

describe('isCredentialShaped 机械判据', () => {
  // 空值两行按「空串只掐取值信号、字段名信号仍生效」的读法判（作用对象是取值信号）：
  // 空值的 `apiKey` / `token` 仍遮蔽，否则写通道凭据会以明文控件呈现。
  // `secretName + ''` 判假：引用名收尾字段须并看取值，空取值没有值信号，①② 不单独构成遮蔽。
  it.each([
    ['apiKey', 'x', true],
    ['API_KEY', 'x', true],
    ['api-key', 'x', true],
    ['tokenUsage', 'x', false],
    ['apiKeyCount', 'x', false],
    ['fontSizeToken', 'x', false],
    ['fontToken', 'x', false],
    ['maxToken', 'x', true],
    ['tokenizer', 'x', false],
    ['accessToken', 'x', true],
    ['secretName', 'sk-live-123', true],
    ['secretName', 'MY_SECRET_NAME', false],
    ['secretName', '', false],
    ['apiKeyEnv', 'OPENAI_API_KEY', false],
    ['apiKeyEnv', 'sk-live-123', true],
    ['displayName', 'John Doe', false],
    ['name', '工作账号', false],
    ['extraPath', '/srv/a b', false],
    ['endpoint', 'Bearer abc', true],
    ['endpoint', 'see Bearer x in docs', false],
    ['rawConfig', '-----BEGIN KEY-----', true],
    ['endpoint', 'https://api.example.com/v1', false],
    ['apiKey', '', true],
    ['token', '', true],
  ])('%s + %s → %s', (field, value, expected) => {
    expect(isCredentialShaped(field, value)).toBe(expected)
  })
})

describe('booleanOnlyFieldRowLabels 布尔形态文案集', () => {
  it('复位与非法值逐字取调用方传入的文案', () => {
    const labels = booleanOnlyFieldRowLabels('恢复默认', '取值不合法')
    expect(labels.reset).toBe('恢复默认')
    expect(labels.invalid).toBe('取值不合法')
  })

  it('凭据三态与显示 / 隐藏四项为空串（布尔形态不可达）', () => {
    const labels = booleanOnlyFieldRowLabels('恢复默认', '取值不合法')
    expect(labels.secretConfigured).toBe('')
    expect(labels.secretUnconfigured).toBe('')
    expect(labels.secretShow).toBe('')
    expect(labels.secretHide).toBe('')
  })
})

const HOST_SHEET_CSS = `
.zzz_field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }
.zzz_field + .zzz_field { border-top: 0.5px solid currentColor; }
.zzz_labelGroup > .zzz_label { flex: 0 1 auto; }
.zzz_label { font-size: 13px; }
.zzz_input { height: 34px; }
.zzz_hint { font-size: 12px; }
.zzz_invalid { color: currentColor; }
`

/** 提示位存在判据：节点存在 ⇔ 最终文案非空。带文案的规格用于证明「有文案仍渲染」。 */
describe('SettingsFieldRow 提示位存在判据', () => {
  let hostSheet: HTMLStyleElement

  beforeEach(() => {
    hostSheet = document.createElement('style')
    hostSheet.textContent = HOST_SHEET_CSS
    document.head.append(hostSheet)
  })

  afterEach(() => {
    hostSheet.remove()
  })

  it('无提示文案的自绘形态不建提示位节点：壳内只剩标签与控件', () => {
    mountRows([
      rowOf(BOOLEAN_SPEC, { value: false }),
      rowOf(SELECT_SPEC, { value: 'soft' }),
      rowOf(SLIDER_SPEC, { value: 80 }),
      rowOf(MULTILINE_SPEC, { value: '原文' }),
    ])

    expect(host.querySelectorAll('[data-settings-field-shell]')).toHaveLength(4)
    expect(host.querySelector('[data-settings-field-hint]')).toBeNull()
    // 节点不存在不等于标签也丢了：四行标签都还在（布尔行的标签在头行内）。
    expect(host.querySelectorAll('[data-settings-field-label]')).toHaveLength(4)
    const shells = [...host.querySelectorAll('[data-settings-field-shell]')]
    expect(shells[0]?.children, '布尔壳里多出节点').toHaveLength(1)
    for (const shell of shells.slice(1)) {
      expect(shell.children, '非布尔壳里多余节点（标签 + 控件之外还有东西）').toHaveLength(2)
    }
  })

  it('有提示文案的自绘形态仍渲染提示位：文案照取，类为宿主 hint 角色', () => {
    mountRows([
      rowOf(BOOLEAN_HINT_SPEC, { value: false }),
      rowOf(SELECT_HINT_SPEC, { value: 'soft' }),
      rowOf(SLIDER_HINT_SPEC, { value: 80 }),
      rowOf(MULTILINE_HINT_SPEC, { value: '原文' }),
    ])

    const hints = [...host.querySelectorAll('[data-settings-field-hint]')]
    expect(hints, '有文案却没建提示位').toHaveLength(4)
    for (const hint of hints) {
      expect(hint.textContent).toBe('一句问候')
      expect(hint.className).toBe('zzz_hint')
      expect(hint.getAttribute('data-invalid')).toBe('false')
    }
    // 布尔形态的另一处措辞入口与提示位同源：文案非空才挂 `title`。
    expect(mustQuery('[data-host-switch]').getAttribute('title')).toBe('一句问候')
  })

  it('非法态必带文案：规格没有提示文案也建提示位，类切到宿主非法态角色', () => {
    expect(LABELS.invalid.trim(), '非法态文案为空时判据会把原因吞掉').not.toBe('')
    mountRows([
      rowOf(BOOLEAN_SPEC, { value: false, invalid: true }),
      rowOf(SELECT_SPEC, { value: 'soft', invalid: true }),
      rowOf(SLIDER_SPEC, { value: 80, invalid: true }),
      rowOf(MULTILINE_SPEC, { value: '原文', invalid: true }),
    ])

    const hints = [...host.querySelectorAll('[data-settings-field-hint]')]
    expect(hints, '非法态没有建提示位').toHaveLength(4)
    for (const hint of hints) {
      expect(hint.textContent).toBe(LABELS.invalid)
      expect(hint.className).toBe('zzz_invalid')
      expect(hint.getAttribute('data-invalid')).toBe('true')
    }
  })
})

describe('SettingsFieldRow 宿主字段类借用（A-09）', () => {
  let hostSheet: HTMLStyleElement

  beforeEach(() => {
    hostSheet = document.createElement('style')
    hostSheet.textContent = HOST_SHEET_CSS
    document.head.append(hostSheet)
  })

  afterEach(() => {
    hostSheet.remove()
  })

  it('三种自绘形态：字段壳 / 标签 / 控件 / 说明都挂宿主字段类', () => {
    mountRows([
      rowOf(BOOLEAN_HINT_SPEC),
      rowOf(SELECT_HINT_SPEC, { value: 'soft' }),
      rowOf(MULTILINE_HINT_SPEC, { value: '原文' }),
    ])

    for (const shell of host.querySelectorAll('[data-settings-field-shell]')) {
      expect(shell.className).toBe('zzz_field')
    }
    for (const label of host.querySelectorAll('[data-settings-field-label]')) {
      expect(label.className).toBe('zzz_label')
    }
    expect(mustQuery('[data-settings-select]').className).toBe('zzz_input')
    expect(mustQuery('[data-settings-textarea]').className).toBe('zzz_input')
    const hints = [...host.querySelectorAll('[data-settings-field-hint]')]
    // 无固定文案的规格根本不建提示位：先钉节点数，下面的类断言才不会落进空集合里恒真。
    expect(hints, '三行的提示位没有全部建出来').toHaveLength(3)
    for (const hint of hints) {
      expect(hint.className).toBe('zzz_hint')
    }
  })

  it('非法态说明挂宿主的非法态类：说明位的类随 invalid 在同一角色上切换', () => {
    mountRow(rowOf(SELECT_SPEC, { value: 'soft', invalid: true }))

    expect(mustQuery('[data-settings-field-hint]').className).toBe('zzz_invalid')
  })

  it('滑块形态：字段壳 / 标签 / 说明仍挂宿主字段类，范围输入与读数不挂宿主输入类', () => {
    mountRow(rowOf(SLIDER_HINT_SPEC, { value: 80 }))

    expect(mustQuery('[data-settings-field-shell]').className).toBe('zzz_field')
    expect(mustQuery('[data-settings-field-label]').className).toBe('zzz_label')
    // 说明位的类断言必须落在真有提示文案的规格上：无文案的规格不建节点，断言会空转。
    expect(mustQuery('[data-settings-field-hint]').className).toBe('zzz_hint')
    expect(mustQuery('input[type="range"]').className).toBe(css.slider)
    expect(mustQuery('input[type="range"]').className).not.toBe('zzz_input')
    expect(mustQuery('[data-settings-slider-value]').className).toBe(css.sliderValue)
  })

  it('开关形态：控件只挂共享定位类，不挂宿主字段类（开关样式来自宿主组件本身）', () => {
    mountRow(rowOf(BOOLEAN_HINT_SPEC, { value: true }))

    const toggle = mustQuery('[data-host-switch]')
    expect(toggle.className, '开关没挂共享定位类').toBe(css.switchEnd)
    expect(toggle.className, '开关挂了宿主输入类').not.toContain('zzz_input')
    // 开关所在字段壳仍借用宿主字段类：控件与壳的类来源不同，两条证据各记一处。
    expect(mustQuery('[data-settings-field-shell]').className).toBe('zzz_field')
  })
})

describe('SettingsFieldRow 宿主字段类借不到 → 包内兜底（A-09）', () => {
  it('页面没有宿主字段表：字段壳退回 `.fieldFallback`，标签与原生控件不挂类', () => {
    mountRow(rowOf(SELECT_SPEC, { value: 'soft' }))

    const shell = mustQuery('[data-settings-field-shell]')
    expect(shell.className).toBe(css.fieldFallback)
    expect(mustQuery('[data-settings-field-label]').className).toBe('')
    expect(mustQuery('[data-settings-select]').className).toBe('')
  })
})

const ROW_MODULE_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/client/components/settings/settings-field-row.module.css'),
  'utf8',
)

const ROW_MODULE_RULES = ROW_MODULE_SOURCE.replace(/\/\*[\s\S]*?\*\//g, '')

function declarationsOf(className: string): string {
  const match = new RegExp(`\\.${className}\\s*\\{([^}]*)\\}`).exec(ROW_MODULE_RULES)
  if (match === null) throw new Error(`module 里没有 .${className} 规则`)
  return match[1]!
}

function declarationValue(className: string, property: string): string | undefined {
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(declarationsOf(className))
  return match?.[1]?.trim()
}

function ruleDeclarationsOf(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(ROW_MODULE_RULES)
  if (match === null) throw new Error(`module 里没有 ${selector} 规则`)
  return match[1]!
}

function ruleDeclarationValue(selector: string, property: string): string | undefined {
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(ruleDeclarationsOf(selector))
  return match?.[1]?.trim()
}

function childWithClass(parent: Element, className: string): Element | undefined {
  return [...parent.children].find((child) => child.className === className)
}

describe('SettingsFieldRow 布尔行：自建头行与三盒同右缘', () => {
  it('布尔行在行根内自建头行：头行是本组件自有节点且为 flex 容器，标签在头行内', () => {
    mountRow(rowOf(BOOLEAN_SPEC, { value: true }))

    const row = mustQuery('[data-settings-field-row]')
    const head = row.firstElementChild
    expect(head?.className, '头行不是本组件 module 的类').toBe(css.rowHead)
    expect(declarationsOf('rowHead'), '头行不是 flex 容器').toContain('display: flex')
    expect(head?.querySelector('[data-settings-field-label]')?.textContent).toBe('启用')
  })

  it('复位键是头行的流内末项：走流内定位类，布尔行内没有绝对定位的复位壳', () => {
    mountRow(rowOf(BOOLEAN_SPEC, { value: true }))

    const row = mustQuery('[data-settings-field-row]')
    const head = row.firstElementChild!
    const resetItem = head.lastElementChild
    expect(resetItem?.className, '复位键不在头行末项').toBe(css.resetInline)
    expect(resetItem?.querySelector('[data-settings-reset]')?.textContent).toBe('恢复默认')
    expect(declarationValue('resetInline', 'margin-left')).toBe('auto')
    expect(declarationValue('resetInline', 'position')).toBeUndefined()
    expect(childWithClass(row, css.reset), '布尔行仍带绝对定位复位壳').toBeUndefined()
  })

  it('布尔行用修饰类撤掉 72px 右内衬，`.row` 的 72px 保留给其余形态', () => {
    mountRow(rowOf(BOOLEAN_SPEC, { value: true }))

    const row = mustQuery('[data-settings-field-row]')
    expect(row.className).toBe(`${css.row} ${css.rowIsBoolean}`)
    expect(declarationValue('row', 'padding-right'), '`.row` 的 72px 被顺手改掉了').toBe('72px')
    expect(declarationValue('rowIsBoolean', 'padding-right')).toBe('0')
    expect(ROW_MODULE_RULES.indexOf('.row {'), '`.rowIsBoolean` 必须排在 `.row` 之后才压得住 72px').toBeLessThan(
      ROW_MODULE_RULES.indexOf('.rowIsBoolean {'),
    )
  })

  it('布尔行头行子节点恒 2，控件在头行下一行且不在头行内', () => {
    for (const value of [false, true, undefined]) {
      mountRow(rowOf(BOOLEAN_SPEC, { value }))

      const row = mustQuery('[data-settings-field-row]')
      const head = row.firstElementChild!
      expect(head.children, `取值 ${String(value)} 时头行子节点数`).toHaveLength(2)
      expect(head.children[0]!.hasAttribute('data-settings-field-label')).toBe(true)
      expect(head.querySelector('[data-host-switch]'), '开关跑进了头行').toBeNull()
      const shell = mustQuery('[data-settings-field-shell]')
      expect(head.nextElementSibling).toBe(shell)
      expect(shell.querySelector('[data-host-switch]')).not.toBeNull()
    }
  })

  it('布尔行三类节点的类名逐字等于本组件 module 的键值（形态不来自别处）', () => {
    mountRow(rowOf(BOOLEAN_SPEC, { value: true }))

    const row = mustQuery('[data-settings-field-row]')
    const head = row.firstElementChild!
    for (const key of ['row', 'rowHead', 'rowIsBoolean', 'resetInline'] as const) {
      expect(css[key], `module 缺 ${key} 键`).not.toBe('')
      expect(declarationsOf(key), `module 源码里没有 .${key} 规则`).not.toBe('')
    }
    expect([row.className, head.className, head.lastElementChild!.className]).toEqual([
      `${css.row} ${css.rowIsBoolean}`,
      css.rowHead,
      css.resetInline,
    ])
  })

  it('堆叠布局下开关取行末端对齐：各行开关挂同一末端类，规则给 `align-self: flex-end`', () => {
    mountRows([rowOf(BOOLEAN_SPEC, { value: true }), rowOf(BOOLEAN_SPEC, { value: false })])

    const toggles = [...host.querySelectorAll('[data-host-switch]')]
    expect(toggles).toHaveLength(2)
    for (const toggle of toggles) {
      expect(toggle.className, '开关没挂末端对齐类').toBe(css.switchEnd)
    }
    expect(css.switchEnd, 'module 缺 switchEnd 键').not.toBe('')
    expect(declarationValue('switchEnd', 'align-self'), '开关没有取末端对齐').toBe('flex-end')
    const rows = [...host.querySelectorAll('[data-settings-field-row]')]
    for (const row of rows) {
      expect(row.firstElementChild?.lastElementChild?.className, '复位键不在头行末端').toBe(css.resetInline)
    }
  })

  it('开关禁用只改可用性：位置类与节点归属不变，仅多出 disabled', () => {
    mountRow(rowOf(BOOLEAN_SPEC, { value: true }))
    const enabledToggle = mustQuery('[data-host-switch]') as HTMLButtonElement
    expect(enabledToggle.className).toBe(css.switchEnd)
    expect(enabledToggle.disabled).toBe(false)

    const lockedBoolean: ConfigFieldSpec = { ...BOOLEAN_SPEC, disabledReasonKey: 'thresholdLocked' }
    for (const overrides of [{ disabled: true }, { spec: lockedBoolean }] as Partial<SettingsFieldRowProps>[]) {
      mountRow(rowOf(BOOLEAN_SPEC, { value: true, ...overrides }))
      const row = mustQuery('[data-settings-field-row]')
      const head = row.firstElementChild!
      const shell = mustQuery('[data-settings-field-shell]')
      const toggle = mustQuery('[data-host-switch]') as HTMLButtonElement
      expect(toggle.parentElement, '开关不再直属字段壳').toBe(shell)
      expect(head.nextElementSibling, '开关壳不再紧跟头行').toBe(shell)
      expect(toggle.className, '禁用后开关丢了末端对齐类').toBe(css.switchEnd)
      expect(toggle.disabled, '禁用态没有落到开关可用性上').toBe(true)
      expect(head.lastElementChild?.className, '禁用后复位键不在头行末端').toBe(css.resetInline)
    }
  })
})

/** 非布尔行防回归：`.row` 的 72px 右内衬与 `.reset` 的绝对定位是既有形态，本批不得顺手改掉。 */
describe('SettingsFieldRow 非布尔行：既有形态零变化（防回归）', () => {
  it('文本行仍带 72px 右内衬与绝对定位复位壳，不出头行', () => {
    mountRow(rowOf(TEXT_SPEC, { value: 'hello' }))

    const row = mustQuery('[data-settings-field-row]')
    expect(row.className).toBe(css.row)
    expect(declarationValue('row', 'padding-right')).toBe('72px')
    expect(row.querySelector(`.${css.rowHead}`)).toBeNull()

    const resetWrap = childWithClass(row, css.reset)
    expect(resetWrap, '横向行的复位壳不再走绝对定位类').toBeDefined()
    expect(resetWrap!.querySelector('[data-settings-reset]')).not.toBeNull()
    expect(declarationValue('reset', 'position'), '`.reset` 的绝对定位被顺手改掉了').toBe('absolute')
  })

  it('自绘有限集合行同样保持 72px 内衬与绝对定位复位键，不带布尔修饰类', () => {
    mountRow(rowOf(SELECT_SPEC, { value: 'soft' }))

    const row = mustQuery('[data-settings-field-row]')
    expect(row.className).toBe(css.row)
    expect(row.querySelector(`.${css.rowIsBoolean}`)).toBeNull()
    expect(childWithClass(row, css.reset)?.querySelector('[data-settings-reset]')).not.toBeNull()
    expect(declarationValue('reset', 'position')).toBe('absolute')
  })
})

describe('SettingsFieldRow 直接相邻字段行：共享分隔线规则', () => {
  it('相邻行选择器带 0.5px 上边线并取共享边界色', () => {
    const selector = '[data-settings-field-row] + [data-settings-field-row]'
    expect(ruleDeclarationValue(selector, 'border-top')).toBe('0.5px solid var(--dsw-alias-border-l2)')
  })
})
