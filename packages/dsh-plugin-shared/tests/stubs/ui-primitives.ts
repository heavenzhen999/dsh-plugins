import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { JSX } from 'react'

/** 与真实包 IconProps 同形（size / className；颜色走 currentColor）。 */
export interface IconProps {
  size?: number
  className?: string
}

/** ic_ds_chevron_down_outline_14 的忠实替身。 */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** `Button` 的 props 轻量镜像（结构兼容真实 `Button` 的常用子集）。 */
export interface ButtonPropsStub extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
  icon?: ReactNode
}

/** 真实 `Button` 的替身：保留 `variant` / `size` 与原生按钮属性（含 `disabled`、`onClick` */
export function Button({ variant = 'ghost', size = 'md', icon, children, ...rest }: ButtonPropsStub): JSX.Element {
  return createElement('button', { 'data-host-button': variant, 'data-size': size, ...rest }, icon, children)
}

/** `Switch` 的 props 轻量镜像（结构兼容真实 `Switch`）。 */
export interface SwitchPropsStub {
  checked: boolean
  onChange(next: boolean): void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 真实 `Switch` 的替身：`role=switch` 的按钮 + `aria-checked`，点击回传下一态。 */
export function Switch({ checked, onChange, label, disabled = false, title, className }: SwitchPropsStub): JSX.Element {
  return createElement('button', {
    type: 'button',
    role: 'switch',
    'data-host-switch': '',
    'aria-checked': checked,
    'aria-label': label,
    disabled,
    title,
    className,
    onClick: () => {
      onChange(!checked)
    },
  })
}

/** `StateDot` 的 props 轻量镜像（结构兼容真实 `StateDot` 的常用子集）。 */
export interface StateDotPropsStub {
  state: 'done' | 'warning' | 'ongoing' | 'error' | 'idle'
  size?: number
  className?: string
}

/** 真实 `StateDot` 的替身：只渲染真机也渲染的属性——`data-state`（DOM 契约）与 `aria-hidden`，外加透传的 `className`。 */
export function StateDot({ state, className }: StateDotPropsStub): JSX.Element {
  return createElement('span', { 'data-state': state, className, 'aria-hidden': 'true' })
}

/** `Tag` 的 props 轻量镜像（结构兼容真实 `Tag`）。 */ export interface TagPropsStub {
  tone?: string
  className?: string
  children?: ReactNode
}

/** 真实 `Tag` 的替身：`tone` 落成 `data-tone`，供按档断言。 */
export function Tag({ tone = 'outline', className, children }: TagPropsStub): JSX.Element {
  return createElement('span', { 'data-host-tag': '', 'data-tone': tone, className }, children)
}

/** `SettingsValueField` 的 props 轻量镜像（结构兼容官方同名组件；`help` 只占位不实现）。 */
export interface SettingsValueFieldPropsStub {
  id: string
  label: string
  hint?: string
  text: string
  overridden: boolean
  invalid: boolean
  overriddenLabel: string
  resetLabel: string
  invalidLabel: string
  disabled: boolean
  onEdit: (text: string) => void
  onReset: () => void
  numeric?: boolean
  placeholder?: string
  help?: { label: string; content: ReactNode }
}

/** 真实 `SettingsValueField` 的替身：标签、输入与说明位齐备，徽章与字段自带复位控件只在`overridden` 为真时渲染——与真实实现的分支一致， */
export function SettingsValueField(props: SettingsValueFieldPropsStub): JSX.Element {
  const { id, label, hint, text, overridden, invalid, overriddenLabel, resetLabel, invalidLabel, disabled } = props
  return createElement(
    'div',
    {
      'data-host-value-field': '',
      'data-field': id,
      'data-label': label,
      'data-text': text,
      'data-overridden': String(overridden),
      'data-invalid': String(invalid),
      'data-disabled': String(disabled),
      'data-numeric': String(props.numeric === true),
      'data-placeholder': props.placeholder ?? '',
    },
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
    createElement('p', { 'data-host-value-hint': '' }, invalid ? invalidLabel : (hint ?? '')),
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

/** `SettingsSecretField` 的 props 轻量镜像（结构兼容官方同名组件）。 */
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

/** 真实 `SettingsSecretField` 的替身：密码输入（`type=password`）、状态标签与说明位。 */
export function SettingsSecretField(props: SettingsSecretFieldPropsStub): JSX.Element {
  const { id, label, hint, text, disabled, configured, stateLabel } = props
  return createElement(
    'div',
    {
      'data-host-secret-field': '',
      'data-field': id,
      'data-label': label,
      'data-text': text,
      'data-disabled': String(disabled),
      'data-configured': String(configured),
      'data-state-label': stateLabel,
    },
    createElement('label', { htmlFor: id, 'data-settings-field-label': '' }, label),
    createElement('input', {
      id,
      'data-host-secret-input': '',
      type: 'password',
      autoComplete: 'new-password',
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

/** MenuEntry 轻量镜像（共享包只用到普通可选行）。 */
export interface MenuItemStub {
  id: string
  label: ReactNode
  disabled?: boolean
}

/** Menu props 轻量镜像（结构兼容真实 MenuProps 的 used 子集；placement/portal 不实现）。 */
export interface MenuProps {
  open: boolean
  anchor: ReactNode
  items: readonly MenuItemStub[]
  footer?: readonly MenuItemStub[]
  selectedId?: string
  onSelect: (id: string) => void
  onClose: () => void
  align?: 'start' | 'end'
  side?: 'bottom' | 'top' | 'right'
  portal?: boolean
  closeOnPointerLeave?: boolean
  dense?: boolean
  compact?: boolean
  getAnchorRect?: () => DOMRect | null
  className?: string
}

/** 每次渲染留档（只增不删）——供 spec 断言 `selectedId` 等 props 形态。 */
export const menuRenderLog: MenuProps[] = []

/** 清空 {@link menuRenderLog}（spec 的 beforeEach）。 */
export function resetMenuRenderLog(): void {
  menuRenderLog.length = 0
}

/** 真实受控 `Menu` 的替身：始终渲染 anchor，`open` 时渲染 `role=menu` 列表； */
export function Menu(props: MenuProps): JSX.Element {
  menuRenderLog.push(props)
  const { open, anchor, items, className } = props
  return createElement(
    'span',
    { className },
    anchor,
    open
      ? createElement(
          'div',
          { role: 'menu' },
          items.map((entry) =>
            createElement(
              'button',
              {
                key: entry.id,
                type: 'button',
                role: 'menuitem',
                disabled: entry.disabled === true,
                onClick: () => {
                  props.onSelect(entry.id)
                },
              },
              entry.label,
            ),
          ),
        )
      : null,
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

/** 真实 `SettingsForm` 的替身：保留三处**被断言**的形态——`available` 闸门（未就绪时只渲染一行提示）、只读提示压在控件上方、 */
export function SettingsForm(props: SettingsFormPropsStub): JSX.Element {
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

/** 宿主配置表单的读/写面（结构兼容官方 `SettingsFormScope`）。 */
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

/** 每次构造的表单模型留档（只增不删）——供 spec 断言「注册时造了模型、规格来自字段表」。 */
export interface SettingsFormModelLogEntry {
  readonly model: SettingsFormModel<unknown>
  readonly scope: SettingsFormScopeStub<unknown>
  readonly specs: readonly SettingsFieldSpecStub[]
  readonly secrets: readonly SettingsSecretSpecStub[]
}

/** 每次 `new SettingsFormModel` 的构造留档。 */
export const settingsFormModelLog: SettingsFormModelLogEntry[] = []

/** 清空 {@link settingsFormModelLog}（spec 的 beforeEach）。 */
export function resetSettingsFormModelLog(): void {
  settingsFormModelLog.length = 0
}

/** 真实 `SettingsFormModel` 的替身： */
export class SettingsFormModel<T> {
  private readonly fields: ReadonlyMap<string, SettingsFieldSpecStub>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private failed = false
  bindCount = 0

  constructor(
    private readonly scope: SettingsFormScopeStub<T>,
    specs: SettingsFieldSpecStub[],
    secrets: SettingsSecretSpecStub[] = [],
  ) {
    this.fields = new Map(specs.map((spec) => [spec.field, spec]))
    this.unsubscribe = scope.subscribe(() => {
      this.publish()
    })
    settingsFormModelLog.push({
      model: this as unknown as SettingsFormModel<unknown>,
      scope: scope as unknown as SettingsFormScopeStub<unknown>,
      specs,
      secrets,
    })
  }

  shell(): SettingsFormShellStub {
    const snapshot = this.scope.getSnapshot()
    return {
      available: snapshot.status === 'ready',
      writable: snapshot.writable,
      dirty: this.staged.size > 0,
      invalid: [...this.staged.keys()].some((field) => this.writeOf(field) === undefined),
      saving: false,
      failed: this.failed,
    }
  }

  field(field: string): SettingsFieldStateStub {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    const value = (this.scope.getSnapshot().value as Readonly<Record<string, unknown>> | undefined)?.[field]
    if (spec === undefined) return { text: staged?.text ?? '', overridden: false, invalid: false }
    if (staged === undefined) {
      // 官方口径：没有草稿时覆盖位看 `user` 层里该字段的**存在性**（不是取值比较）。
      const user = this.scope.getSnapshot().user as Readonly<Record<string, unknown>> | undefined
      const overridden = user !== undefined && Object.hasOwn(user, field)
      return { text: spec.format(value), overridden, invalid: false }
    }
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
        // 官方口径：复位后的草稿文本是**组合层**（`base`）取值经 `format` 的结果——
        // 组合层已解析出默认值时，复位回到的是默认文本而不是空控件。
        const spec = this.fields.get(field)
        const base = (this.scope.getSnapshot().base as Readonly<Record<string, unknown>> | undefined)?.[field]
        this.staged.set(field, { text: spec?.format(base) ?? '', clear: true })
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
    const accepted = await this.scope.mutate(ops, this.scope.getSnapshot().revision)
    if (accepted) this.staged.clear()
    else this.failed = true
    this.publish()
  }

  bind<S>(project: () => S): { getSnapshot(): S; subscribe(listener: () => void): () => void } {
    this.bindCount += 1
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

  get listenerCount(): number {
    return this.listeners.size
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
