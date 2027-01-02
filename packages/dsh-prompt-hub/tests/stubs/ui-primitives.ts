import {
  createElement,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'

/** 与真实包 IconProps 同形（size / className；颜色走 currentColor）。 */
export interface IconProps {
  size?: number
  className?: string
}

/** ic_ds_chevron_down_outline_14 的忠实替身。 */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** MenuEntry 轻量镜像（共享包只用到普通可选行）。 */
export interface MenuItemStub {
  id: string
  label: ReactNode
  disabled?: boolean
}

/** Menu props 轻量镜像（placement / portal 不实现）。 */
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

/** 真实受控 `Menu` 的替身：始终渲染 anchor，`open` 时渲染 `role=menu` 列表； */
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

/** 官方 `Switch` props 的同形镜像（完全受控）。 */
export interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 官方 `Switch` 的忠实替身：`button[type=button][role=switch]` + `aria-checked` + */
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

/** 可聚焦控件的选择器：与宿主 `useModalLayer` 的 Tab 循环同面。 */
const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

/** 官方 `Modal` headless 形态的 props 同形镜像（本包只消费 headless）。 */
export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  headless: true
  className?: string
  children?: ReactNode
}

/** 真实 headless `Modal` 的忠实替身：portal 到 body，遮罩点击与 Esc 走 `onClose`，打开落焦 `data-modal-autofocus`、关闭还原原焦点，Tab 循环留在弹窗内。 */
export function Modal({ open, onClose, title, className, children }: ModalProps): JSX.Element | null {
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useLayoutEffect(() => {
    if (!open) return
    const element = dialog.current
    if (element === null) return
    const doc = element.ownerDocument
    const previous = doc.activeElement
    const initial =
      element.querySelector<HTMLElement>('[data-modal-autofocus]') ??
      element.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
      element
    if (!element.contains(doc.activeElement)) initial.focus()

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key === 'Escape' && !event.shiftKey) {
        event.preventDefault()
        if (!event.repeat) close.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = [...element.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
      const first = items[0] ?? element
      const last = items[items.length - 1] ?? element
      const atEdge = event.shiftKey ? doc.activeElement === first : doc.activeElement === last
      if (doc.activeElement === element || !element.contains(doc.activeElement) || atEdge) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    doc.addEventListener('keydown', onKeyDown)
    return () => {
      doc.removeEventListener('keydown', onKeyDown)
      const target = previous instanceof HTMLElement && previous.isConnected ? previous : null
      target?.focus()
    }
  }, [open])

  if (!open) return null
  return createPortal(
    createElement(
      'div',
      { role: 'presentation' },
      createElement('div', { 'aria-hidden': 'true', onClick: onClose }),
      createElement(
        'div',
        {
          ref: dialog,
          tabIndex: -1,
          className,
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': title,
        },
        children,
      ),
    ),
    document.body,
  )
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

/** 字段的取值 ↔ 草稿文本转换（结构兼容官方 `SettingsFieldSpec`）。 */
export interface SettingsFieldSpecStub {
  field: string
  format(value: unknown): string
  parse(text: string): SettingsFieldWriteStub | undefined
}

/** 宿主配置表单的读/写面（结构兼容官方 `SettingsFormScope`）。 */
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

/** 真实 `SettingsFormModel` 的替身：草稿语义与官方一致——编辑只入草稿、`save` 才调 `mutate`、空草稿按 `clear` 记、**任一草稿不可接受则整次保存不发写**（与官方 `plan` 的阻塞口径一致）。 */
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
        // 与官方 `SettingsFormModel.actions.resetField` 同口径：草稿文本取**组合层**
        // （`base`）的格式化文本，而不是空串。写成空串会让受控下拉无匹配档、退回第一档
        // 替身比宿主更宽松，复位语义的真机行为就被掩盖了。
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
        // 与官方同口径：只有 **user 层存在该键** 时才排 `unset`。用户层本来就没有它时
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

/** `useAnchoredMaxHeight` 的一次调用：cap 是调用方给的上限，signal 是驱动重算的信号。 */
export interface AnchoredMaxHeightCall {
  readonly cap: number
  readonly signal: unknown
  readonly margin: number | undefined
}

const anchoredMaxHeightCalls: AnchoredMaxHeightCall[] = []
let anchoredMaxHeightOverride: number | null = null

/** 注入下一次 `useAnchoredMaxHeight` 的返回值：真实 hook 靠布局测量，jsdom 没有布局，只能由用例给受控值。传 `null` 回落到 cap（真实 hook 首帧的口径）。 */
export function setAnchoredMaxHeight(value: number | null): void {
  anchoredMaxHeightOverride = value
}

/** 清掉受控值与调用记录：用例之间不互相污染。 */
export function resetAnchoredMaxHeight(): void {
  anchoredMaxHeightOverride = null
  anchoredMaxHeightCalls.length = 0
}

/** 替身收到的全部调用参数（按渲染顺序）。 */
export function anchoredMaxHeightCallsSnapshot(): readonly AnchoredMaxHeightCall[] {
  return [...anchoredMaxHeightCalls]
}

/** `useAnchoredMaxHeight` 的同形替身：签名对齐真实 hook，返回值受用例控制。 */
export function useAnchoredMaxHeight(
  _ref: RefObject<HTMLElement | null>,
  cap: number,
  signal: unknown,
  margin?: number,
): number {
  anchoredMaxHeightCalls.push({ cap, signal, margin })
  return anchoredMaxHeightOverride ?? cap
}

const clipboardWrites: string[] = []

/** `writeClipboard` 的替身：镜像真实签名 `(text) => Promise<boolean>`。 */
export function writeClipboard(text: string): Promise<boolean> {
  clipboardWrites.push(text)
  return Promise.resolve(true)
}

/** 替身收到的全部剪贴板写入。 */
export function clipboardWritesSnapshot(): readonly string[] {
  return clipboardWrites
}
