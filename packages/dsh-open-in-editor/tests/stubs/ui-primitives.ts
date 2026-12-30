import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { JSX } from 'react'

/** Same shape as the real package's IconProps ({ size?, className? */
export interface IconProps {
  size?: number
  className?: string
}

/** Faithful stand-in for ic_ds_code_outline_16: identical props, plain svg. */
export function IconCodeOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** Faithful stand-in for ic_ds_folder_open_16: identical props, plain svg. */
export function IconFolderOpenRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** Faithful stand-in for ic_ds_chevron_down_outline_14: identical props, plain svg. */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** open-in-editor：调序上移（14px）。 */
export function IconChevronUpOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** open-in-editor：行删除（16px）。 */
export function IconTrashOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** Faithful stand-in for ic_ds_copy_outline_16（菜单复制项仍消费）。 */
export function IconCopyOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** 父动作图标替身：官方同款右上方箭头（菜单行为 14px）。 */
export function IconRightUpOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** 宿主对勾图标替身：上下文菜单默认变体的可辨认标记。 */
export function IconCheckOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/**
 * 剪贴板替身——默认成功（true）；测试用 vi.spyOn 覆盖失败态。
 */
export async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard?.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Switch props 轻量镜像（官方 0.1.5-rc.1 起导出的受控开关；label 必填）。 */
export interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/**
 * Faithful stand-in for the real controlled Switch: a `button[role=switch]` carrying `aria-checked` / `aria-label` / `disabled`, click → `onChange(!checked)`.
 */
export function Switch({ checked, onChange, label, disabled = false, title, className }: SwitchProps): JSX.Element {
  return createElement(
    'button',
    {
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
    },
    createElement('span', null),
  )
}

/** MenuEntry 轻量镜像（只覆盖插件用到的面：普通行 + 分隔/标题行）。 */
export interface MenuItemStub {
  id: string
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
  danger?: boolean
}
export interface MenuSeparatorStub {
  type: 'separator'
  id: string
}
export interface MenuLabelStub {
  type: 'label'
  id: string
  text: string
}
export type MenuEntryStub = MenuItemStub | MenuSeparatorStub | MenuLabelStub

/** Menu props 轻量镜像（结构兼容真实 MenuProps 的 used 子集；onClose 由真实包用于外部点击/Escape，此处不实现）。 */
export interface MenuProps {
  open: boolean
  anchor: ReactNode
  items: readonly MenuEntryStub[]
  footer?: readonly MenuEntryStub[]
  selectedId?: string
  onSelect: (id: string) => void
  onClose: () => void
  align?: 'start' | 'end'
  side?: 'bottom' | 'top' | 'right'
  portal?: boolean
  closeOnPointerLeave?: boolean
  dense?: boolean
  compact?: boolean
  selection?: 'check' | 'fill'
  className?: string
}

function isSeparator(entry: MenuEntryStub): entry is MenuSeparatorStub {
  return 'type' in entry && entry.type === 'separator'
}

function isLabel(entry: MenuEntryStub): entry is MenuLabelStub {
  return 'type' in entry && entry.type === 'label'
}

/**
 * vitest stand-in for the real controlled Menu: renders the anchor always, the option list (role=menu + role=menuitem buttons) only while open.
 */
export function Menu({
  open,
  anchor,
  items,
  footer = [],
  selectedId,
  onSelect,
  selection = 'check',
  className,
}: MenuProps): JSX.Element {
  const renderEntry = (entry: MenuEntryStub): JSX.Element => {
    if (isSeparator(entry)) {
      return createElement('div', { key: entry.id, role: 'separator' })
    }
    if (isLabel(entry)) {
      return createElement('div', { key: entry.id, role: 'presentation' }, entry.text)
    }
    return createElement(
      'button',
      {
        key: entry.id,
        type: 'button',
        role: 'menuitem',
        disabled: entry.disabled === true,
        'data-selected': entry.id === selectedId ? 'true' : undefined,
        // 与真实包一致：danger 只改视觉，本替身把它落成 data-*，供测试断言契约（非按 CSS class 断言）。
        'data-danger': entry.danger === true ? 'true' : undefined,
        onClick: () => {
          onSelect(entry.id)
        },
      },
      entry.icon === undefined ? null : createElement('span', { key: 'icon', 'aria-hidden': 'true' }, entry.icon),
      entry.label,
    )
  }
  return createElement(
    'span',
    { className },
    anchor,
    open
      ? createElement('div', { key: 'menu-list', role: 'menu', 'data-selection': selection }, [
          ...items.map(renderEntry),
          ...footer.map(renderEntry),
        ])
      : null,
  )
}

/** `Button` 的 props 轻量镜像（结构兼容真实 `Button` 的常用子集）。 */
export interface ButtonPropsStub extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
  icon?: ReactNode
}

/**
 * 真实 `Button` 的替身：原生属性照收照传（真机签名是 `ButtonHTMLAttributes` 的继受，实现体里同样有 `...rest`），
 * `variant` / `size` 只落成 CSS class、不落 DOM 属性。
 */
export function Button({
  variant: _variant = 'ghost',
  size: _size = 'md',
  icon,
  children,
  ...rest
}: ButtonPropsStub): JSX.Element {
  return createElement('button', rest, icon, children)
}

/** 字段的取值 ↔ 草稿文本转换（结构兼容官方 `SettingsFieldSpec`）。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

/** 宿主配置表单的读/写面快照（结构兼容官方 `SettingsFormScope` 的快照面）。 */
export interface SettingsFormScopeSnapshotStub<T> {
  status: 'loading' | 'ready' | 'unavailable'
  value: T | undefined
  base: unknown
  user: unknown
  writable: boolean
  revision: number | undefined
}

/** 一次路径写的最小镜像。 */
export type SettingsFormPathOpStub =
  | { op: 'set'; path: readonly string[]; value: unknown }
  | { op: 'unset'; path: readonly string[] }

/** 宿主配置表单的读/写面。 */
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

/**
 * 真实 `SettingsFormModel` 的替身：草稿语义与官方一致——编辑只入草稿、`save` 才调 `mutate`、空草稿按 `clear` 记、
 * **任一草稿不可接受则整次保存不发写**（与官方 `plan()` 的阻塞口径一致）。
 */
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
        // 与官方同口径：只有 **user 层存在该键** 时才排 `unset`。用户层本来就没有它时，
        // 「复位到组合层」没有待写内容，`dirty` 必须转假（否则保存键在复位后仍可点）。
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
