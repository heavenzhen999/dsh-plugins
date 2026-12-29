/**
 * vitest-only stand-in for `@deepseek-ai/dsh-client-ui-primitives`：官方产物以 CSS Modules 值 import 打头，Node 无法加载，故由 `vitest.config.ts` 的 `stubs` 把裸 id 改写到本文件（别名按字符串前缀匹配，内部回引裸 id 会二次改写成本文件）。只镜像当前用例真正加载到的符号。
 *
 * @module dsh-open-design-mcp/tests/stubs/ui-primitives
 */
import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { JSX } from 'react'

/** 官方 `IconProps` 的最小面（真实包用 `currentColor` 取色，替身不画 path）。 */
export interface IconProps {
  size?: number
  className?: string
}

/** 图标替身：渲染一个同尺寸的空 svg（结构对得上，不产出官方图形）。 */
export function IconChevronDownOutlineRegular({ size = 16, className }: IconProps): ReactNode {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** 下拉菜单替身：受控面不实现（定位 / portal 不参与本包用例），渲染 `null`。 */
export function Menu(_props: Record<string, unknown>): ReactNode {
  return null
}

/** 设置表单 scope 快照的最小镜像（结构兼容官方 `SettingsFormScopeSnapshot`）。 */
export interface SettingsFormScopeSnapshotStub<T> {
  status: 'loading' | 'ready' | 'unavailable'
  value: T | undefined
  base: unknown
  user: unknown
  writable: boolean
  revision: number | undefined
}

/** 一次路径写的最小镜像（结构兼容官方 `SettingsFormPathOp`）。 */
export type SettingsFormPathOpStub =
  | { op: 'set'; path: readonly string[]; value: unknown }
  | { op: 'unset'; path: readonly string[] }

/** 宿主配置表单的读 / 写面（结构兼容官方 `SettingsFormScope`）。 */
export interface SettingsFormScopeStub<T> {
  getSnapshot(): SettingsFormScopeSnapshotStub<T>
  subscribe(listener: () => void): () => void
  mutate(ops: readonly SettingsFormPathOpStub[], expectedRevision?: number): Promise<boolean>
}

/** 字段草稿的写入计划。 */
export type SettingsFieldWriteStub = { kind: 'set'; value: unknown } | { kind: 'clear' }

/** 一个字段的取值 ↔ 草稿文本转换。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

/** 只写控件的写入面。 */
export interface SettingsSecretSpecStub {
  field: string
  write(text: string): Promise<boolean>
}

/** 卡级表单状态。 */
export interface SettingsFormShellStub {
  available: boolean
  writable: boolean
  dirty: boolean
  invalid: boolean
  saving: boolean
  failed: boolean
}

/** 单字段的草稿状态。 */
export interface SettingsFieldStateStub {
  text: string
  overridden: boolean
  invalid: boolean
}

/** 卡的草稿动作面。 */
export interface SettingsFormActionsStub {
  edit(field: string, text: string): void
  resetField(field: string): void
  save(): void
  discard(): void
}

/** 真实 `SettingsFormModel` 的替身：只保留注册器与整页包装实际调用的面，草稿语义与官方一致（编辑只入草稿、`save` 才调 `mutate`、空草稿按 `clear` 记）。 */
export class SettingsFormModel<T> {
  private readonly fields: ReadonlyMap<string, SettingsFieldSpecStub>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private failed = false
  private saving = false

  constructor(
    private readonly scope: SettingsFormScopeStub<T>,
    specs: SettingsFieldSpecStub[],
    secrets: SettingsSecretSpecStub[] = [],
  ) {
    void secrets
    this.fields = new Map(specs.map((spec) => [spec.field, spec]))
    this.unsubscribe = scope.subscribe(() => {
      this.publish()
    })
  }

  shell(): SettingsFormShellStub {
    const snapshot = this.scope.getSnapshot()
    return {
      available: snapshot.status === 'ready',
      writable: snapshot.writable,
      dirty: this.staged.size > 0,
      invalid: [...this.staged.keys()].some((field) => this.writeOf(field) === undefined),
      saving: this.saving,
      failed: this.failed,
    }
  }

  field(field: string): SettingsFieldStateStub {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    const value = (this.scope.getSnapshot().value as Readonly<Record<string, unknown>> | undefined)?.[field]
    if (spec === undefined) return { text: staged?.text ?? '', overridden: false, invalid: false }
    if (staged === undefined) return { text: spec.format(value), overridden: false, invalid: false }
    const write = staged.clear ? { kind: 'clear' as const } : spec.parse(staged.text)
    return { text: staged.text, overridden: write?.kind === 'set', invalid: write === undefined }
  }

  actions(): SettingsFormActionsStub {
    return {
      edit: (field, text) => {
        this.staged.set(field, { text, clear: false })
        this.publish()
      },
      resetField: (field) => {
        const spec = this.fields.get(field)
        this.staged.set(field, { text: spec?.format(undefined) ?? '', clear: true })
        this.publish()
      },
      save: () => {
        void this.save()
      },
      discard: () => {
        this.staged.clear()
        this.failed = false
        this.publish()
      },
    }
  }

  async save(): Promise<void> {
    const ops: SettingsFormPathOpStub[] = []
    for (const [field, staged] of this.staged) {
      const spec = this.fields.get(field)
      if (spec === undefined) continue
      if (staged.clear) {
        ops.push({ op: 'unset', path: [field] })
        continue
      }
      const write = spec.parse(staged.text)
      if (write?.kind === 'set') ops.push({ op: 'set', path: [field], value: write.value })
    }
    this.saving = true
    this.publish()
    try {
      const accepted = await this.scope.mutate(ops, this.scope.getSnapshot().revision)
      if (accepted) this.staged.clear()
      else this.failed = true
    } finally {
      this.saving = false
      this.publish()
    }
  }

  bind<S>(project: () => S): { getSnapshot(): S; subscribe(listener: () => void): () => void } {
    let cached = project()
    this.listeners.add(() => {
      cached = project()
    })
    return {
      getSnapshot: () => cached,
      subscribe: (listener) => {
        this.listeners.add(listener)
        return () => {
          this.listeners.delete(listener)
        }
      },
    }
  }

  dispose(): void {
    this.listeners.clear()
    this.unsubscribe()
  }

  private publish(): void {
    for (const listener of [...this.listeners]) listener()
  }

  private writeOf(field: string): SettingsFieldWriteStub | undefined {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    if (spec === undefined || staged === undefined) return undefined
    return staged.clear ? { kind: 'clear' } : spec.parse(staged.text)
  }
}

/** 宿主 `Button` 的 props 最小镜像（结构兼容官方 `ButtonHTMLAttributes` 的 used 子集）。 */
export interface ButtonPropsStub extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
  icon?: ReactNode
}

/** 真实 `Button` 的替身：原生按钮透传文本与 `data-*` 标记（共享复位按钮的计数标记因此可判）。 */
export function Button({ variant, size, icon, children, ...rest }: ButtonPropsStub): JSX.Element {
  void variant
  void size
  void icon
  return createElement('button', rest, children)
}

/** 宿主 `Switch` 的 props 最小镜像（结构兼容官方同名组件）。 */
export interface SwitchPropsStub {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 真实 `Switch` 的替身：`role="switch"` + 可访问名走 `label`（不渲染可见文字），点击交回「要切到的那一态」。 */
export function Switch({ checked, onChange, label, disabled, title }: SwitchPropsStub): JSX.Element {
  return createElement(
    'button',
    {
      type: 'button',
      role: 'switch',
      'aria-checked': checked,
      'aria-label': label,
      'data-switch': '',
      disabled,
      title,
      onClick: () => {
        onChange(!checked)
      },
    },
    checked ? 'on' : 'off',
  )
}

/** 宿主 `SettingsValueField` 的 props 最小镜像。 */
export interface SettingsValueFieldPropsStub {
  id: string
  label: string
  hint: string
  text: string
  overridden: boolean
  invalid: boolean
  overriddenLabel: string
  resetLabel: string
  invalidLabel: string
  disabled: boolean
  numeric?: boolean
  placeholder?: string
  onEdit: (text: string) => void
  onReset: () => void
}

/** 真实 `SettingsValueField` 的替身：覆盖徽章与字段自带复位只在 `overridden` 为真时渲染（与真实分支一致）。 */
export function SettingsValueField(props: SettingsValueFieldPropsStub): JSX.Element {
  const { id, label, hint, text, overridden, invalid, overriddenLabel, resetLabel, invalidLabel, disabled } = props
  return createElement(
    'div',
    { 'data-host-value-field': '', 'data-field': id, 'data-text': text, 'data-disabled': String(disabled) },
    createElement('label', { htmlFor: id, 'data-settings-field-label': '' }, label),
    createElement('input', {
      id,
      'data-host-value-input': '',
      type: 'text',
      inputMode: props.numeric === true ? 'numeric' : undefined,
      value: text,
      placeholder: props.placeholder ?? '',
      disabled,
      onChange: (event: { target: { value: string } }) => {
        props.onEdit(event.target.value)
      },
    }),
    createElement('p', { 'data-host-value-hint': '' }, invalid ? invalidLabel : hint),
    overridden ? createElement('span', { 'data-host-field-badge': '' }, overriddenLabel) : null,
    overridden
      ? createElement(
          'button',
          { type: 'button', 'data-host-field-reset': '', disabled, onClick: props.onReset },
          resetLabel,
        )
      : null,
  )
}

/** 宿主 `SettingsSecretField` 的 props 最小镜像。 */
export interface SettingsSecretFieldPropsStub {
  id: string
  label: string
  hint: string
  text: string
  disabled: boolean
  onEdit: (text: string) => void
  configured: boolean
  stateLabel: string
}

/** 真实 `SettingsSecretField` 的替身：密码输入 + 状态标签（明文不进文本节点）。 */
export function SettingsSecretField(props: SettingsSecretFieldPropsStub): JSX.Element {
  const { id, label, hint, text, disabled, configured, stateLabel } = props
  return createElement(
    'div',
    {
      'data-host-secret-field': '',
      'data-field': id,
      'data-text': text,
      'data-disabled': String(disabled),
      'data-configured': String(configured),
    },
    createElement('label', { htmlFor: id, 'data-settings-field-label': '' }, label),
    createElement('input', {
      id,
      'data-host-secret-input': '',
      type: 'password',
      value: text,
      disabled,
      onChange: (event: { target: { value: string } }) => {
        props.onEdit(event.target.value)
      },
    }),
    createElement('span', { 'data-host-secret-state': '' }, stateLabel),
    createElement('p', { 'data-host-secret-hint': '' }, hint),
  )
}

/** 宿主表单框架文案的最小镜像（结构兼容官方 `SettingsFormLabels`）。 */
export interface SettingsFormLabelsStub {
  unavailable: string
  readOnly: string
  saveFailed: string
  save: string
  saving: string
}

/** `SettingsForm` 的 props 最小镜像（结构兼容官方 `SettingsFormProps`）。 */
export interface SettingsFormPropsStub {
  labels: SettingsFormLabelsStub
  state: SettingsFormShellStub
  onSave: () => void
  onDiscard: () => void
  children?: ReactNode
}

/** 真实 `SettingsForm` 的替身：保留三处被断言的形态——`available` 闸门、只读提示压在控件上方、失败文案在保存键左侧。 */
export function SettingsForm(props: SettingsFormPropsStub): ReactNode {
  const { labels, state, children } = props
  if (!state.available) return createElement('p', { role: 'status' }, labels.unavailable)
  return createElement(
    'div',
    { 'data-host-form': 'settings' },
    state.writable ? null : createElement('p', { role: 'status' }, labels.readOnly),
    children,
    createElement(
      'div',
      { 'data-host-form-footer': '' },
      state.failed ? createElement('p', { role: 'status' }, labels.saveFailed) : null,
      createElement(
        'button',
        {
          type: 'button',
          disabled: !state.dirty || state.invalid || state.saving,
          onClick: props.onSave,
        },
        state.saving ? labels.saving : labels.save,
      ),
    ),
  )
}

/** 宿主 `Tag` 的色调联合（结构兼容官方 `TagTone`）。 */
export type TagTone = 'outline' | 'solid' | 'neutral' | 'quiet' | 'success' | 'info' | 'warning' | 'danger'

/** 真实 `Tag` 的替身：渲染承载档位色的 `data-tone` 与文案子节点。 */
export function Tag({
  tone = 'outline',
  className,
  children,
}: {
  tone?: TagTone
  className?: string | undefined
  children?: ReactNode
}): JSX.Element {
  return createElement('span', { className, 'data-tone': tone }, children)
}

/** 宿主 `StateDot` 的状态联合（结构兼容官方 `StateDotState`）。 */
export type StateDotState = 'done' | 'warning' | 'ongoing' | 'error' | 'idle'

/** 真实 `StateDot` 的替身：渲染 `data-state` 与 `aria-hidden`。 */
export function StateDot({
  state,
  size,
  className,
  appearance = 'dot',
}: {
  state: StateDotState
  size?: number | undefined
  className?: string | undefined
  appearance?: 'dot' | 'step'
}): JSX.Element {
  return createElement('span', {
    className,
    'data-state': state,
    'data-size': size === undefined ? undefined : String(size),
    'data-appearance': appearance,
    'aria-hidden': 'true',
  })
}
