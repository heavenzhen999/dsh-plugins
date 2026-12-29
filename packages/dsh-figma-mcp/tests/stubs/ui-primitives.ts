/**
 * 本包自持的 vitest 替身（不跨目录引他包 stub）：生产包 lib 打头 28 处 CSS Modules 值 import，Node 无法加载，故 `vitest.config.ts` 的 `resolve.alias` 指向本文件；只镜像共享包 client 半区实际值 import 的面。
 *
 * @module dsh-figma-mcp/tests/stubs/ui-primitives
 */
import { createElement, type ButtonHTMLAttributes, type JSX, type ReactNode } from 'react'

/** 与真实包 IconProps 同形（size / className；颜色走 currentColor）。 */
export interface IconProps {
  size?: number
  className?: string
}

/** ic_ds_chevron_down_outline_14 的忠实替身。 */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** 官方 `Switch` props 的同形镜像（完全受控；label 映射可访问名）。 */
export interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 官方 `Switch` 的忠实替身：`button[type=button][role=switch]` + `aria-checked` + `aria-label` + `disabled`，点击回调 `onChange(!checked)`（DOM 契约与官方一致）。 */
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

/** MenuEntry 轻量镜像（本卡不用下拉；仅为共享包 `select.tsx` 的静态依赖保留）。 */
export interface MenuItemStub {
  id: string
  label: ReactNode
  disabled?: boolean
}

/** Menu props 轻量镜像（结构兼容真实 MenuProps 的 used 子集；定位/portal 不实现）。 */
export interface MenuProps {
  open: boolean
  anchor: ReactNode
  items: readonly MenuItemStub[]
  selectedId?: string
  onSelect: (id: string) => void
  onClose: () => void
  className?: string
}

/** 轻量 `Menu` 替身：始终渲染 anchor，`open` 时渲染 `role=menu` 列表。 */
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

/** 真实 `Button` 的替身：原生属性照收照传，`variant` / `size` 只落成 CSS class、不落 DOM 属性。 */
export function Button({
  variant: _variant = 'ghost',
  size: _size = 'md',
  icon,
  children,
  ...rest
}: ButtonPropsStub): JSX.Element {
  return createElement('button', rest, icon, children)
}

/** `Tag` 的 props 轻量镜像（真机签名只有 `tone` / `className` / `children`，无 `...rest`）。 */
export interface TagPropsStub {
  tone?: string
  className?: string
  children?: ReactNode
}

/** 真实 `Tag` 的替身：`span` + `data-tone`（真机唯一的 DOM 契约），其余属性不透传。 */
export function Tag({ tone = 'outline', className, children }: TagPropsStub): JSX.Element {
  return createElement('span', { 'data-tone': tone, className }, children)
}

/** 官方 `StateDotState` 同形。 */
export type StateDotState = 'done' | 'warning' | 'ongoing' | 'error' | 'idle'

const MATRIX_CELLS: readonly (readonly [number, number])[] = [
  [0, 0],
  [4, 0],
  [8, 0],
  [8, 4],
  [8, 8],
  [4, 8],
  [0, 8],
  [0, 4],
]

/** 官方 `StateDot` 的忠实替身：`ongoing` → 动画 svg，其余 → `span`；一律带 `data-state`（DOM 契约）且 `aria-hidden`。 */
export function StateDot({
  state,
  size = 10,
  className,
}: {
  state: StateDotState
  size?: number
  className?: string
}): JSX.Element {
  if (state === 'ongoing') {
    return createElement(
      'svg',
      {
        className,
        'data-state': 'ongoing',
        width: size,
        height: size,
        viewBox: '0 0 10 10',
        shapeRendering: 'crispEdges',
        'aria-hidden': 'true',
      },
      MATRIX_CELLS.map(([x, y], index) =>
        createElement('rect', {
          key: `${x}-${y}`,
          x,
          y,
          width: 2,
          height: 2,
          style: { animationDelay: `${(index - MATRIX_CELLS.length) * 125}ms` },
        }),
      ),
    )
  }
  return createElement('span', {
    className,
    'data-state': state,
    style: { width: size, height: size },
    'aria-hidden': 'true',
  })
}

/** `SettingsValueField` 的 props 轻量镜像（共享字段行只用到这几项）。 */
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
  onEdit: (text: string) => void
  onReset: () => void
  numeric?: boolean
  placeholder?: string
}

/** 真实 `SettingsValueField` 的替身：标签、输入与说明位齐备；覆盖徽章与复位控件只在 `overridden` 为真时渲染，真机不挂 `data-*`，此处同样不挂。 */
export function SettingsValueField(props: SettingsValueFieldPropsStub): JSX.Element {
  const { id, label, hint, text, overridden, invalid, overriddenLabel, resetLabel, invalidLabel, disabled } = props
  return createElement(
    'div',
    null,
    createElement(
      'div',
      null,
      createElement('label', { htmlFor: id }, label),
      overridden
        ? createElement(
            'span',
            null,
            createElement(Tag, { tone: 'neutral' }, overriddenLabel),
            createElement('button', { type: 'button', disabled, onClick: props.onReset }, resetLabel),
          )
        : null,
    ),
    createElement('input', {
      id,
      type: 'text',
      inputMode: props.numeric === true ? 'numeric' : undefined,
      value: text,
      placeholder: props.placeholder ?? '',
      disabled,
      onChange: (event: { target: { value: string } }) => {
        props.onEdit(event.target.value)
      },
    }),
    createElement('p', null, invalid ? invalidLabel : hint),
  )
}

/** `SettingsSecretField` 的 props 轻量镜像。 */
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

/** 真实 `SettingsSecretField` 的替身：密码输入 + 状态徽章（`configured` 决定 tone）。 */
export function SettingsSecretField(props: SettingsSecretFieldPropsStub): JSX.Element {
  const { id, label, hint, text, disabled, configured, stateLabel } = props
  return createElement(
    'div',
    null,
    createElement(
      'div',
      null,
      createElement('label', { htmlFor: id }, label),
      createElement('span', null, createElement(Tag, { tone: configured ? 'neutral' : 'quiet' }, stateLabel)),
    ),
    createElement('input', {
      id,
      type: 'password',
      autoComplete: 'new-password',
      value: text,
      disabled,
      onChange: (event: { target: { value: string } }) => {
        props.onEdit(event.target.value)
      },
    }),
    createElement('p', null, hint),
  )
}

/** 字段的取值 ↔ 草稿文本转换（结构兼容官方 `SettingsFieldSpec`）。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

/** 宿主配置表单的读面快照（`value` 是组合层解析后的段取值）。 */
export interface SettingsFormScopeSnapshotStub<T> {
  status: 'loading' | 'ready' | 'unavailable'
  value: T | undefined
  base: Record<string, unknown> | undefined
  user: Record<string, unknown> | undefined
  writable: boolean
  revision: number | undefined
}

/** 一次路径写的最小镜像。 */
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

/** 卡级表单状态。 */
export interface SettingsFormShellStub {
  available: boolean
  writable: boolean
  dirty: boolean
  invalid: boolean
  saving: boolean
  failed: boolean
}

/** 卡的草稿动作面。 */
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

/** 真实 `SettingsForm` 的替身：保留三处被断言的形态——`available` 闸门、只读提示压在控件上方、失败文案在保存键左侧；真机只挂 `css.form` / `css.footer` 两个 class，故用例靠页脚那枚保存键定位。 */
export function SettingsForm(props: SettingsFormPropsStub): JSX.Element {
  const { labels, state, children } = props
  if (!state.available) return createElement('p', { role: 'status' }, labels.unavailable)
  return createElement(
    'div',
    null,
    state.writable ? null : createElement('p', { role: 'status' }, labels.readOnly),
    children,
    createElement(
      'div',
      null,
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
export class SettingsFormModel {
  private readonly fields: ReadonlyMap<string, SettingsFieldSpecStub>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private failed = false
  private saving = false

  constructor(
    private readonly scope: SettingsFormScopeStub<Record<string, unknown>>,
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
      saving: this.saving,
      failed: this.failed,
    }
  }

  field(field: string): { text: string; overridden: boolean; invalid: boolean } {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    const value = this.scope.getSnapshot().value?.[field]
    if (spec === undefined) return { text: staged?.text ?? '', overridden: false, invalid: false }
    if (staged === undefined) return { text: spec.format(value), overridden: false, invalid: false }
    const write: SettingsFieldWriteStub | undefined = staged.clear ? { kind: 'clear' } : spec.parse(staged.text)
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
        const base = this.scope.getSnapshot().base?.[field]
        this.staged.set(field, { text: spec === undefined ? '' : spec.format(base), clear: true })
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
    // 重入闸：一次保存未落定时再点一次不产生第二次写（真机同样只发一次）。
    if (this.saving) return
    const plan = this.plan()
    if (plan.length === 0 || plan.some((item) => item.op === undefined)) return
    if (!this.scope.getSnapshot().writable) return
    const ops = plan.flatMap((item) => (item.op === undefined ? [] : [item.op]))
    this.saving = true
    this.publish()
    try {
      const accepted = await this.scope.mutate(ops, this.scope.getSnapshot().revision)
      if (accepted) this.staged.clear()
      else this.failed = true
    } catch {
      this.failed = true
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

  private plan(): Array<{ field: string; op?: SettingsFormPathOpStub }> {
    const plan: Array<{ field: string; op?: SettingsFormPathOpStub }> = []
    for (const [field, staged] of this.staged) {
      const spec = this.fields.get(field)
      if (spec === undefined) continue
      const snapshot = this.scope.getSnapshot()
      const section = snapshot.value?.[field]
      if (staged.clear) {
        const user = snapshot.user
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
