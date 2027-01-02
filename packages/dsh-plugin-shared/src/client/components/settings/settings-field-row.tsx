/**
 * 字段行 `SettingsFieldRow`；分组标题不进字段行：调用方（卡）用标题节点承接（设计前置条件 `spec.kind !== 'group'`）。
 *
 * @module dsh-plugin-shared/client/components/settings/settings-field-row
 */

import { createElement, useState } from 'react'
import type { JSX } from 'react'
import { Button, SettingsSecretField, SettingsValueField, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import { configFieldText, type ConfigPageTranslate } from '../../i18n/plugin-config-page-text.ts'
import {
  draftTextOf,
  isAtDefault,
  parseDraft,
  isDraftAtDefault,
  isEditableFieldSpec,
  type ConfigFieldSpec,
  type EditableConfigFieldSpec,
} from './config-field-specs.ts'
import { borrowFieldClasses } from './host-field-classes.ts'
import { SettingsResetButton } from './settings-reset-button.tsx'
import css from './settings-field-row.module.css'

/** 行内文案：全部由调用方传入（组件不内建中文）。 */
export interface SettingsFieldRowLabels {
  /** 复位按钮文案（宿主词典「恢复默认」）。 */
  reset: string
  invalid: string
  secretConfigured: string
  secretUnconfigured: string
  secretShow: string
  secretHide: string
}

/** 布尔形态字段行的文案集：复位 / 非法值取调用方字典，凭据四项给空串。 */
export function booleanOnlyFieldRowLabels(reset: string, invalid: string): SettingsFieldRowLabels {
  return {
    reset,
    invalid,
    secretConfigured: '',
    secretUnconfigured: '',
    secretShow: '',
    secretHide: '',
  }
}

/** 一行的 props：字段规格、草稿文本、已保存取值、状态旗标、文案与两个草稿动作。 */
export interface SettingsFieldRowProps {
  spec: ConfigFieldSpec
  value: unknown
  text?: string
  invalid?: boolean
  /** 整页是否只读（宿主文档只读或命名空间不可写）。 */
  disabled?: boolean
  labels: SettingsFieldRowLabels
  /** 取词函数（宿主合成的 `t`）：标签、说明、下拉项与不可用原因都在**渲染期**按键取值，语言切换后随之更新。 */
  t: ConfigPageTranslate
  onEdit(value: unknown): void
  onReset(): void
}

/** 宿主没有字段组件、由本组件直接渲染控件的四种形态。 */
type NativeConfigFieldSpec = Extract<EditableConfigFieldSpec, { kind: 'boolean' | 'select' | 'slider' | 'multiline' }>

const SECRET_TOGGLE_MARK = { 'data-settings-secret-toggle': '' } as const

const MASKED_TEXT = '••••••••'

const CREDENTIAL_TOKENS: ReadonlySet<string> = new Set(['token', 'secret', 'password', 'bearer'])

const MEASURE_QUALIFIERS: ReadonlySet<string> = new Set([
  'usage',
  'count',
  'size',
  'length',
  'limit',
  'quota',
  'budget',
  'cost',
  'price',
  'rate',
  'total',
])

const SCALE_QUALIFIERS: ReadonlySet<string> = new Set(['font', 'size', 'width', 'height', 'spacing', 'radius'])

const REFERENCE_SUFFIXES: ReadonlySet<string> = new Set(['env', 'ref', 'path', 'name'])

const REFERENCE_VIOLATION = /[-.\s]/

const VALUE_PREFIX_MARKERS: readonly string[] = ['Bearer ']

const VALUE_INLINE_MARKERS: readonly string[] = ['-----BEGIN ']

function tokenizeFieldName(fieldName: string): readonly string[] {
  const isUpper = (char: string): boolean => char >= 'A' && char <= 'Z'
  const isLower = (char: string): boolean => char >= 'a' && char <= 'z'
  const isDigit = (char: string): boolean => char >= '0' && char <= '9'
  const tokens: string[] = []
  for (const chunk of fieldName.split(/[^A-Za-z0-9]+/)) {
    let index = 0
    while (index < chunk.length) {
      const start = index
      if (isUpper(chunk[index])) {
        while (index < chunk.length && isUpper(chunk[index])) index += 1
        if (index < chunk.length && isLower(chunk[index])) {
          if (index - start > 1) {
            tokens.push(chunk.slice(start, index - 1).toLowerCase())
            index -= 1
            continue
          }
          while (index < chunk.length && isLower(chunk[index])) index += 1
        }
        tokens.push(chunk.slice(start, index).toLowerCase())
        continue
      }
      if (isLower(chunk[index])) {
        while (index < chunk.length && isLower(chunk[index])) index += 1
        tokens.push(chunk.slice(start, index).toLowerCase())
        continue
      }
      while (index < chunk.length && isDigit(chunk[index])) index += 1
      tokens.push(chunk.slice(start, index).toLowerCase())
    }
  }
  return tokens
}

function hasCredentialNameSignal(tokens: readonly string[]): boolean {
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token === undefined) continue
    if (CREDENTIAL_TOKENS.has(token)) {
      const next = tokens[index + 1]
      if (next !== undefined && MEASURE_QUALIFIERS.has(next)) continue
      const previous = tokens[index - 1]
      if (index === tokens.length - 1 && previous !== undefined && SCALE_QUALIFIERS.has(previous)) continue
      return true
    }
    if (token === 'api' && tokens[index + 1] === 'key') {
      const afterKey = tokens[index + 2]
      if (afterKey !== undefined && MEASURE_QUALIFIERS.has(afterKey)) continue
      return true
    }
  }
  return false
}

function isReferenceShapedValue(text: string): boolean {
  if (hasCredentialValueSignal(text)) return false
  if (REFERENCE_VIOLATION.test(text)) return false
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(text) || text.includes('/')
}

function hasCredentialValueSignal(text: string): boolean {
  return (
    VALUE_PREFIX_MARKERS.some((marker) => text.startsWith(marker)) ||
    VALUE_INLINE_MARKERS.some((marker) => text.includes(marker))
  )
}

/** 凭据命中判定：按的机械判据派生。 */
export function isCredentialShaped(fieldName: string | undefined, value: unknown): boolean {
  const text = draftTextOf(value)
  const tokens = fieldName === undefined ? [] : tokenizeFieldName(fieldName)
  if (text !== '' && hasCredentialValueSignal(text)) return true
  if (!hasCredentialNameSignal(tokens)) return false
  const lastToken = tokens[tokens.length - 1]
  if (lastToken !== undefined && REFERENCE_SUFFIXES.has(lastToken)) {
    return text !== '' && !isReferenceShapedValue(text)
  }
  return true
}

/** 判一条可编辑规格是否由本组件直接渲染控件（宿主没有对应字段组件的四种形态）。 */
function isNativeFieldSpec(spec: EditableConfigFieldSpec): spec is NativeConfigFieldSpec {
  return spec.kind === 'boolean' || spec.kind === 'select' || spec.kind === 'slider' || spec.kind === 'multiline'
}

/** 滑块的当前展示值：合法草稿优先，空 / 非法草稿回落已保存取值，再回落规格默认值。 */
function sliderValueOf(
  spec: Extract<NativeConfigFieldSpec, { kind: 'slider' }>,
  text: string,
  savedValue: unknown,
): number {
  const fromDraft = parseDraft(spec, text)
  if (fromDraft?.kind === 'set' && typeof fromDraft.value === 'number') return fromDraft.value
  const fromSaved = parseDraft(spec, draftTextOf(savedValue))
  if (fromSaved?.kind === 'set' && typeof fromSaved.value === 'number') return fromSaved.value
  return spec.defaultValue
}

function reasonTextOf(spec: EditableConfigFieldSpec, t: ConfigPageTranslate): string {
  const key = spec.disabledReasonKey
  const hint = configFieldText(t, spec.hintKey)
  if (key === undefined) return hint
  return configFieldText(t, key) || hint
}

function isConfigured(value: unknown): boolean {
  return value !== undefined && value !== null && String(value) !== ''
}

interface NativeFieldParts {
  headLabel: JSX.Element | null
  shell: JSX.Element
}

function labelElementOf(controlId: string, labelText: string, className: string | undefined): JSX.Element {
  return createElement('label', { htmlFor: controlId, 'data-settings-field-label': '', className }, labelText)
}

/** 渲染宿主没有字段组件的四种形态：宿主 `Switch` / 原生 `select` / `input[type="range"]` / `textarea`。 */
function nativeFieldOf(
  spec: NativeConfigFieldSpec,
  text: string,
  savedValue: unknown,
  fieldDisabled: boolean,
  invalid: boolean,
  hint: string,
  labelText: string,
  t: ConfigPageTranslate,
  labels: SettingsFieldRowLabels,
  onEdit: (next: string) => void,
): NativeFieldParts {
  const controlId = spec.field
  const host = borrowFieldClasses()
  let control: JSX.Element
  let headLabel: JSX.Element | null = null
  let label: JSX.Element | null = null
  if (spec.kind === 'boolean') {
    control = createElement(Switch, {
      checked: text === 'true',
      onChange: (next: boolean) => {
        onEdit(next ? 'true' : 'false')
      },
      label: labelText,
      disabled: fieldDisabled,
      className: css.switchEnd,
      ...(hint === '' ? {} : { title: hint }),
    })
    headLabel = createElement('span', { 'data-settings-field-label': '', className: host.label }, labelText)
  } else if (spec.kind === 'select') {
    control = createElement(
      'select',
      {
        id: controlId,
        className: host.input,
        value: text,
        disabled: fieldDisabled,
        'data-settings-select': '',
        onChange: (event: { target: { value: string } }) => {
          onEdit(event.target.value)
        },
      },
      ...spec.options.map((option) =>
        createElement('option', { key: option.value, value: option.value }, configFieldText(t, option.labelKey)),
      ),
    )
    label = labelElementOf(controlId, labelText, host.label)
  } else if (spec.kind === 'slider') {
    const current = sliderValueOf(spec, text, savedValue)
    control = createElement(
      'div',
      { className: css.sliderControl },
      createElement('input', {
        id: controlId,
        type: 'range',
        min: spec.min,
        max: spec.max,
        value: current,
        disabled: fieldDisabled,
        className: css.slider,
        'data-settings-slider': '',
        onChange: (event: { target: { value: string } }) => {
          onEdit(event.target.value)
        },
      }),
      createElement(
        'span',
        { 'data-settings-slider-value': '', className: css.sliderValue },
        `${current}${spec.unit ?? ''}`,
      ),
    )
    label = labelElementOf(controlId, labelText, host.label)
  } else {
    control = createElement('textarea', {
      id: controlId,
      className: host.input,
      value: text,
      rows: 4,
      disabled: fieldDisabled,
      'data-settings-textarea': '',
      onChange: (event: { target: { value: string } }) => {
        onEdit(event.target.value)
      },
    })
    label = labelElementOf(controlId, labelText, host.label)
  }

  // 提示位只在最终文案非空时创建：无文案的节点仍占列向 `gap`，会多出一层本不存在的留白。
  const hintText = invalid ? labels.invalid : hint
  const hintNode =
    hintText === ''
      ? null
      : createElement(
          'p',
          {
            'data-settings-field-hint': '',
            'data-invalid': String(invalid),
            className: invalid ? (host.invalid ?? host.hint) : host.hint,
          },
          hintText,
        )

  return {
    headLabel,
    shell: createElement(
      'div',
      {
        'data-settings-field-shell': spec.kind,
        'data-disabled': String(fieldDisabled),
        className: host.field ?? css.fieldFallback,
      },
      // 布尔形态的标签已在头行，壳里只剩开关与说明（否则同一字段会出现两个标签）。
      ...(label === null ? [] : [label]),
      control,
      ...(hintNode === null ? [] : [hintNode]),
    ),
  }
}

/** 一行字段。 */
export function SettingsFieldRow(props: SettingsFieldRowProps): JSX.Element | null {
  const { spec, value, text, invalid = false, disabled = false, labels, t } = props
  // 状态钩子必须在分支之前调用，行内规格切换时钩子顺序才稳定。
  const [revealed, setRevealed] = useState(false)

  const labelText = configFieldText(t, spec.labelKey)

  if (spec.kind === 'group') return null
  if (spec.kind === 'readonly') {
    const savedText = draftTextOf(value)
    const masked = savedText !== '' && (spec.secret === true || isCredentialShaped(spec.field, value))
    return createElement(
      'p',
      { 'data-settings-readonly': '' },
      createElement('span', null, labelText),
      ' ',
      createElement(
        'span',
        masked ? { 'data-settings-secret-masked': '' } : null,
        masked && !revealed ? MASKED_TEXT : savedText,
      ),
      masked
        ? createElement(
            Button,
            {
              variant: 'ghost',
              size: 'sm',
              type: 'button',
              'aria-pressed': revealed,
              onClick: () => {
                setRevealed(!revealed)
              },
              ...SECRET_TOGGLE_MARK,
            },
            revealed ? labels.secretHide : labels.secretShow,
          )
        : null,
    )
  }
  if (!isEditableFieldSpec(spec)) return null

  const fieldId = spec.field
  const draft = text ?? draftTextOf(value)
  const locked = spec.disabledReasonKey !== undefined
  const hint = locked ? reasonTextOf(spec, t) : configFieldText(t, spec.hintKey)
  const fieldDisabled = disabled || locked
  // 只有单行文本可能承载凭据取值：`spec.secret` 与命中判定都只对 `kind === 'text'` 生效
  // 布尔 / 有限集合 / 数字与多行原文不参与遮蔽。
  // 判定同时看**已保存取值**与**草稿文本**：任一命中即遮蔽——已存的是凭据不能明文回显
  // 刚粘进来的草稿同样不能。两者都无命中时才走普通文本控件。
  const secret =
    spec.kind === 'text' &&
    (spec.secret === true || isCredentialShaped(spec.field, value) || isCredentialShaped(spec.field, draft))
  const placeholder = spec.kind === 'text' ? configFieldText(t, spec.placeholderKey) : ''
  const onEdit = (next: string): void => {
    props.onEdit(next)
  }

  let field: JSX.Element
  let headLabel: JSX.Element | null = null
  if (secret && !revealed) {
    const configured = isConfigured(value)
    field = createElement(SettingsSecretField, {
      id: fieldId,
      label: labelText,
      hint,
      text: draft,
      disabled: fieldDisabled,
      onEdit,
      configured,
      stateLabel: configured ? labels.secretConfigured : labels.secretUnconfigured,
    })
  } else if (isNativeFieldSpec(spec)) {
    const native = nativeFieldOf(spec, draft, value, fieldDisabled, invalid, hint, labelText, t, labels, onEdit)
    field = native.shell
    headLabel = native.headLabel
  } else {
    field = createElement(SettingsValueField, {
      id: secret ? `${fieldId}-revealed` : fieldId,
      label: labelText,
      hint,
      text: draft,
      overridden: false,
      invalid,
      // 宿主在这两个标签分支不渲染（overridden 为假），仍按契约给调用方文案。
      overriddenLabel: labels.reset,
      resetLabel: labels.reset,
      invalidLabel: labels.invalid,
      disabled: fieldDisabled,
      onEdit,
      onReset: props.onReset,
      numeric: spec.kind === 'number',
      ...(placeholder === '' ? {} : { placeholder }),
    })
  }

  const toggle = secret
    ? createElement(
        Button,
        {
          variant: 'ghost',
          size: 'sm',
          type: 'button',
          'aria-pressed': revealed,
          onClick: () => {
            setRevealed(!revealed)
          },
          ...SECRET_TOGGLE_MARK,
        },
        revealed ? labels.secretHide : labels.secretShow,
      )
    : null

  const resetButton = createElement(SettingsResetButton, {
    label: labels.reset,
    // 启用态按**草稿**与默认值比较（有草稿面时），否则退回已保存取值；越界草稿保持可点
    // 用户可据此跳出非法输入。
    disabled: (text === undefined ? isAtDefault(spec, value) : isDraftAtDefault(spec, text)) || disabled,
    onClick: props.onReset,
  })
  const booleanRow = spec.kind === 'boolean'

  return createElement(
    'div',
    {
      'data-settings-field-row': '',
      className: booleanRow ? `${css.row} ${css.rowIsBoolean}` : css.row,
    },
    booleanRow
      ? createElement(
          'div',
          { className: css.rowHead },
          headLabel,
          createElement('div', { className: css.resetInline }, resetButton),
        )
      : null,
    field,
    toggle,
    booleanRow ? null : createElement('div', { className: css.reset }, resetButton),
  )
}
