import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { JSX } from 'react'

/** 官方 `Switch` props 的同形镜像（完全受控；label 映射可访问名，无 testid/aria-label 入口）。 */
export interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 官方 `Switch` 的忠实替身： */
export function Switch({ checked, onChange, label, disabled = false, title, className }: SwitchProps): JSX.Element {
  return createElement('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': checked,
    'aria-label': label,
    title,
    disabled,
    className,
    onClick: () => {
      onChange(!checked)
    },
  })
}

/** 官方 `Button` props 的同形镜像（`variant` / `size` 是视觉档位，不落到 DOM 属性上）。 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
}

/** 官方 `Button` 的忠实替身：`button[type=button]` + 原生属性直通（`disabled` / `onClick`）。 */
export function Button({ variant: _variant, size: _size, children, ...rest }: ButtonProps): JSX.Element {
  return createElement('button', { type: 'button', ...rest }, children)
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

/** 字段草稿的写入计划（结构兼容官方 `SettingsFieldWrite`）。 */
export type SettingsFieldWriteStub = { kind: 'set'; value: unknown } | { kind: 'clear' }

/** 一个字段的取值 ↔ 草稿文本转换（结构兼容官方 `SettingsFieldSpec`）。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

/** 卡级表单状态（结构兼容官方 `SettingsFormShell`）。 */
export interface SettingsFormShellStub {
  available: boolean
  writable: boolean
  dirty: boolean
  invalid: boolean
  saving: boolean
  failed: boolean
}

/** 单字段的草稿状态（结构兼容官方 `SettingsFieldState`）。 */
export interface SettingsFieldStateStub {
  text: string
  overridden: boolean
  invalid: boolean
}

/** 卡的草稿动作面（结构兼容官方 `SettingsFormActions`）。 */
export interface SettingsFormActionsStub {
  edit(field: string, text: string): void
  resetField(field: string): void
  save(): void
  discard(): void
}

/** 真实 `SettingsFormModel` 的替身：草稿语义与官方一致——编辑只入草稿、`save` 才调 `mutate`、空草稿 / 复位按 `clear` 记、 */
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
        this.failed = false
        this.publish()
      },
      resetField: (field) => {
        const spec = this.fields.get(field)
        const base = this.scope.getSnapshot().base as Readonly<Record<string, unknown>> | undefined
        this.staged.set(field, { text: spec === undefined ? '' : spec.format(base?.[field]), clear: true })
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
        const user = snapshot.user as Readonly<Record<string, unknown>> | undefined
        if (user !== undefined && Object.hasOwn(user, field)) {
          plan.push({ field, op: { op: 'unset', path: [field] } })
        }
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

  private publish(): void {
    for (const listener of [...this.listeners]) listener()
  }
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

/** 真实 `SettingsForm` 的替身：保留三处被断言的形态——`available` 闸门（未就绪时只渲染一行提示）、只读提示压在控件上方、 */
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
