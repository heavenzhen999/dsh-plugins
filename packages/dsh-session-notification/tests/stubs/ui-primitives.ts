/** vitest-only stand-in for @deepseek-ai/dsh-client-ui-primitives：真实包 dist 内的 `.module.css` Node 无法加载，vitest 按 `resolve.alias` 把包根指到本替身；替身只实现 spec 依赖的可观察语义（role / aria / disabled / 点击回调）。 */
import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { JSX } from 'react'

/** Same shape as the real package's IconProps ({ size?, className? }; color rides currentColor). */
export interface IconProps {
  size?: number
  className?: string
}

/** Generic icon stand-in for vitest: renders a plain svg. */
export function IconStub({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** ic_ds_chevron_down_outline_14 的忠实替身。 */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** 官方 `Switch` 替身：`role="switch"` + `aria-label` + `aria-checked`，点击（未禁用时）回调 `onChange(!checked)`（真实控件为完全受控）。 */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  title,
  className,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}): JSX.Element {
  return createElement('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': checked,
    'aria-label': label,
    title,
    className,
    disabled,
    onClick: () => {
      if (disabled !== true) onChange(!checked)
    },
  })
}

/** MenuEntry 轻量镜像（共享包只用到普通可选行）。 */
export interface MenuItemStub {
  id: string
  label: ReactNode
  disabled?: boolean
}

/** Menu props 轻量镜像（结构兼容真实 MenuProps 的 used 子集）。 */
export interface MenuProps {
  open: boolean
  anchor: ReactNode
  items: readonly MenuItemStub[]
  selectedId?: string
  onSelect: (id: string) => void
  onClose: () => void
  align?: 'start' | 'end'
  portal?: boolean
  dense?: boolean
  className?: string
}

/** 真实受控 `Menu` 的替身：始终渲染 anchor，`open` 时渲染 `role=menu` 列表；点击 `role=menuitem` 触发选中回调（真实包同样由 owner 负责关闭）。 */
export function Menu(props: MenuProps): JSX.Element {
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

/** `Button` 的 props 轻量镜像（结构兼容真实 `Button` 的常用子集）。 */
export interface ButtonPropsStub extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
  icon?: ReactNode
}

/** 真实 `Button` 的替身：保留 `variant` / `size` 与原生按钮属性。 */
export function Button({ variant = 'ghost', size = 'md', icon, children, ...rest }: ButtonPropsStub): JSX.Element {
  return createElement('button', { 'data-host-button': variant, 'data-size': size, ...rest }, icon, children)
}

/** `Tag` 的 props 轻量镜像（结构兼容真实 `Tag`）。 */
export interface TagPropsStub {
  tone?: string
  className?: string
  children?: ReactNode
}

/** 真实 `Tag` 的替身：`tone` 落成 `data-tone`。 */
export function Tag({ tone = 'outline', className, children }: TagPropsStub): JSX.Element {
  return createElement('span', { 'data-host-tag': '', 'data-tone': tone, className }, children)
}

/** `SettingsValueField` 的 props 轻量镜像（结构兼容官方同名组件）。 */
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
}

/** 真实 `SettingsValueField` 的替身：标签、输入、说明位齐备；宿主自带徽章与字段复位控件只在 `overridden` 为真时渲染；`inputMode` 随 `numeric` 落成数字键盘提示。 */
export function SettingsValueField(props: SettingsValueFieldPropsStub): JSX.Element {
  const { id, label, hint, text, overridden, invalid, overriddenLabel, resetLabel, invalidLabel, disabled } = props
  return createElement(
    'div',
    { 'data-host-value-field': '', 'data-field': id },
    createElement('label', { htmlFor: id }, label),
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

/** 真实 `SettingsSecretField` 的替身：密码输入 + 状态标签。 */
export function SettingsSecretField(props: SettingsSecretFieldPropsStub): JSX.Element {
  const { id, label, hint, text, disabled, configured, stateLabel } = props
  return createElement(
    'div',
    { 'data-host-secret-field': '', 'data-field': id },
    createElement('label', { htmlFor: id }, label),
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
    createElement('span', { 'data-host-secret-state': '' }, configured ? stateLabel : ''),
    createElement('p', { 'data-host-secret-hint': '' }, hint),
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

export type SettingsFieldWriteStub = { kind: 'set'; value: unknown } | { kind: 'clear' }

/** 一个字段的取值 ↔ 草稿文本转换。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

export interface SettingsFormShellStub {
  available: boolean
  writable: boolean
  dirty: boolean
  invalid: boolean
  saving: boolean
  failed: boolean
}

export interface SettingsFormActionsStub {
  edit(field: string, text: string): void
  resetField(field: string): void
  save(): void
  discard(): void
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

/** 真实 `SettingsForm` 的替身：保留三处被断言的形态——`available` 闸门、只读提示压在控件上方、页脚「失败文案在保存键左侧」；草稿非法/未变时保存键禁用。 */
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

/** 真实 `SettingsFormModel` 的替身：编辑只入草稿、`save` 才调 `mutate`、空草稿按 `clear` 记、任一草稿不可接受则整次保存不发写（与官方 `plan()` 的阻塞口径一致）。 */
export class SettingsFormModel<T> {
  private readonly fields: ReadonlyMap<string, SettingsFieldSpecStub>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private failed = false

  constructor(
    private readonly scope: SettingsFormScopeStub<T>,
    specs: SettingsFieldSpecStub[],
  ) {
    this.fields = new Map(specs.map((spec) => [spec.field, spec]))
    this.unsubscribe = scope.subscribe(() => {
      this.publish()
    })
  }

  shell(): SettingsFormShellStub {
    const snapshot = this.scope.getSnapshot()
    const plan = this.plan()
    return {
      available: snapshot.status === 'ready',
      writable: snapshot.writable,
      dirty: plan.length > 0,
      invalid: plan.some((item) => item.op === undefined),
      saving: false,
      failed: this.failed,
    }
  }

  field(field: string): { text: string; overridden: boolean; invalid: boolean } {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    const value = (this.scope.getSnapshot().value as Readonly<Record<string, unknown>> | undefined)?.[field]
    if (spec === undefined) return { text: staged?.text ?? '', overridden: false, invalid: false }
    if (staged === undefined) {
      // 官方口径：没有草稿时覆盖位看 `user` 层里该字段的**存在性**（不是取值比较）。
      return { text: spec.format(value), overridden: this.stored(field), invalid: false }
    }
    const write = staged.clear ? { kind: 'clear' as const } : spec.parse(staged.text)
    return { text: staged.text, overridden: write?.kind === 'set', invalid: write === undefined }
  }

  actions(): SettingsFormActionsStub {
    return {
      edit: (field, text) => {
        this.staged.set(field, { text, clear: false })
        this.failed = false
        this.publish()
      },
      resetField: (field) => {
        // 官方口径：复位后的草稿文本是组合层（`base`）取值经 `format` 的结果，回到默认文本而不是空控件。
        const spec = this.fields.get(field)
        const base = (this.scope.getSnapshot().base as Readonly<Record<string, unknown>> | undefined)?.[field]
        this.staged.set(field, { text: spec?.format(base) ?? '', clear: true })
        this.failed = false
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
    const plan = this.plan()
    if (plan.length === 0 || plan.some((item) => item.op === undefined)) return
    if (!this.scope.getSnapshot().writable) return
    const ops = plan.flatMap((item) => (item.op === undefined ? [] : [item.op]))
    const accepted = await this.scope.mutate(ops, this.scope.getSnapshot().revision)
    if (accepted) this.staged.clear()
    else this.failed = true
    this.publish()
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

  private plan(): Array<{ field: string; op?: SettingsFormPathOpStub }> {
    const plan: Array<{ field: string; op?: SettingsFormPathOpStub }> = []
    for (const [field, staged] of this.staged) {
      const spec = this.fields.get(field)
      if (spec === undefined) continue
      const snapshot = this.scope.getSnapshot()
      const section = (snapshot.value as Readonly<Record<string, unknown>> | undefined)?.[field]
      if (staged.clear) {
        // 官方口径：清除只在 `user` 层**存在**该字段时才写 `unset`——没有覆盖可清时不产生写入。
        if (this.stored(field)) plan.push({ field, op: { op: 'unset', path: [field] } })
        continue
      }
      if (staged.text === spec.format(section)) continue
      const write = spec.parse(staged.text)
      if (write === undefined) plan.push({ field })
      else if (write.kind === 'clear') plan.push({ field, op: { op: 'unset', path: [field] } })
      else plan.push({ field, op: { op: 'set', path: [field], value: write.value } })
    }
    return plan
  }

  /** 该字段在 `user` 层是否存在（官方 `stored(field)`：覆盖位与清除计划的同一闸门）。 */
  private stored(field: string): boolean {
    const user = this.scope.getSnapshot().user as Readonly<Record<string, unknown>> | undefined
    return user !== undefined && Object.hasOwn(user, field)
  }

  private publish(): void {
    for (const listener of [...this.listeners]) listener()
  }
}
