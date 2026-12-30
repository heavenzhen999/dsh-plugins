/**
 * vitest-only stand-in for the platform-seed package @deepseek-ai/dsh-client-ui-primitives.
 * 不直接 re-export 真包：官方产物以 28 处 CSS Modules 值 import 打头，Node 无法加载；且 vitest 别名键是字符串前缀匹配，替身内回引真包会被二次改写成本文件形成自引用。故只能**忠实镜像**：逐条对齐官方签名与 DOM 契约。
 *
 * 观察面纪律：替身只渲染真机也渲染的属性（`data-tone`、`data-state`、`data-open` / `data-disclosure-row` / `data-expandable`，以及真机本就继承原生属性的 `...rest`）；加真机没有的 `data-*` 会让用例把替身专属属性当观察面。`MEASURE_STYLE` 不在官方导出面，本替身不导出它。
 */
import { createElement, useEffect, useRef } from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import type { ButtonHTMLAttributes, ChangeEvent, ReactNode, ReactPortal, RefObject } from 'react'

/** Same shape as the real package's IconProps ({ size?, className? }; color rides currentColor). */
export interface IconProps {
  size?: number
  className?: string
}

/** Generic icon stand-in for vitest: renders a plain svg. */
export function IconStub({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

/** ic_ds_chevron_down_outline_14 的忠实替身（官方根 index `export * from './icons/index.tsx'`）。 */
export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** 官方 `Switch` props 的同形镜像（完全受控；label 映射可访问名，无 testid/aria-label 入口）。 */
export interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
}

/** 官方 `Switch` 的忠实替身：`button[type=button][role=switch]` + `aria-checked` + `aria-label`（= label）+ `disabled`，点击回调 `onChange(!checked)`。 */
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

/** 官方 `Pill` props 的同形镜像（`onClick` 缺席 → 静态 `span`）。 */
export interface PillProps {
  active?: boolean
  className?: string
  children?: ReactNode
  onClick?: () => void
  title?: string
}

/** 官方 `Pill` 的忠实替身：交互态渲染 `button[type=button]`，否则渲染 `span`；`active` 在真机只落成 CSS class（`clsx(css.pill, active && css.active)`），没有 `data-*`。 */
export function Pill({ className, children, onClick, title }: PillProps): JSX.Element {
  if (onClick === undefined) {
    return createElement('span', { className }, children)
  }
  return createElement('button', { type: 'button', className, title, onClick }, children)
}

/** 官方 `DisclosureRowProps` 的同形镜像。 */
export interface DisclosureRowProps {
  icon: ReactNode
  title: string
  open: boolean
  expandable: boolean
  onToggle: () => void
  expandOnRowClick?: boolean
  previewChevron?: boolean
  keepContentWhenOpen?: boolean
  collapsedContent?: ReactNode
  children?: ReactNode
  className?: string
  rowClassName?: string
  leadingClassName?: string
  chevronClassName?: string
  titleClassName?: string
}

interface ClickLike {
  stopPropagation: () => void
}
interface KeyLike {
  key: string
  preventDefault: () => void
}

/** 官方 `DisclosureRow` 的忠实替身（受控；无 CSS Modules）：根 `div[data-open]` → 行 `div[data-disclosure-row][data-expandable]`。 */
export function DisclosureRow({
  icon,
  title,
  open,
  expandable,
  onToggle,
  expandOnRowClick = false,
  keepContentWhenOpen = false,
  collapsedContent,
  children,
  className,
  rowClassName,
  leadingClassName,
  titleClassName,
}: DisclosureRowProps): JSX.Element {
  const rowExpands = expandable && expandOnRowClick
  const chevron = createElement(IconChevronDownOutlineRegular, { size: 14 })
  const leading = open ? chevron : icon

  const row = createElement(
    'div',
    {
      className: rowClassName,
      'data-disclosure-row': true,
      ...(rowExpands ? { 'data-expandable': true } : {}),
      ...(rowExpands ? { role: 'button', tabIndex: 0, 'aria-expanded': open } : {}),
      ...(rowExpands
        ? {
            onClick: onToggle,
            onKeyDown: (event: KeyLike) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              onToggle()
            },
          }
        : {}),
    },
    expandable && !rowExpands
      ? createElement(
          'button',
          {
            type: 'button',
            className: leadingClassName,
            'aria-expanded': open,
            onClick: (event: ClickLike) => {
              event.stopPropagation()
              onToggle()
            },
          },
          leading,
        )
      : createElement('span', { className: leadingClassName }, leading),
    createElement('span', { className: titleClassName }, title),
    keepContentWhenOpen || !open ? collapsedContent : null,
  )

  return createElement('div', { className, 'data-open': open ? true : undefined }, row, open ? children : null)
}

/** 官方 `MenuItem` 的同形镜像（本包只用到普通可选行）。 */
export interface MenuItem {
  id: string
  label: ReactNode
  disabled?: boolean
  icon?: ReactNode
  danger?: boolean
  submenu?: readonly MenuItem[]
}

/** 官方 `MenuSeparator` 的同形镜像。 */
export interface MenuSeparator {
  type: 'separator'
  id: string
}

/** 官方 `MenuLabel` 的同形镜像。 */
export interface MenuLabel {
  type: 'label'
  id: string
  text: string
}

/** 官方 `MenuEntry` 同形。 */
export type MenuEntry = MenuItem | MenuSeparator | MenuLabel

/** Menu props 轻量镜像（结构兼容真实 MenuProps 的 used 子集；portal/定位不实现）。 */
export interface MenuProps {
  open: boolean
  anchor: ReactNode
  items: readonly MenuEntry[]
  footer?: readonly MenuEntry[]
  selectedId?: string
  selectedIds?: readonly string[]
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

/** 真实受控 `Menu` 的替身：始终渲染 anchor，`open` 时渲染 `role=menu` 列表；选中回调在点击时触发（真实包同样由 owner 负责关闭）。 */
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
          items
            .filter((entry): entry is MenuItem => !('type' in entry))
            .map((entry) =>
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

interface ModalBasePropsStub {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  className?: string
  contentClassName?: string
  shortcutModal?: string
  backdropBlur?: boolean
}

/** 官方 `Modal` props 的联合：`headless` 时没有 `closeLabel`，默认形态必须有。 */
export type ModalPropsStub = ModalBasePropsStub &
  ({ headless: true; closeLabel?: never } | { headless?: false; closeLabel: string })

const MODAL_STACK: { close: () => void }[] = []

/** 官方 `Modal` 的忠实替身（逐条对齐 `Modal.tsx` + `useModalLayer.ts` 的可观察面）：`open === false` → `null`；**门户到 `document.body`**。 */
export function Modal({
  open,
  onClose,
  title,
  closeLabel,
  description,
  children,
  footer,
  className,
  contentClassName,
  headless = false,
}: ModalPropsStub): ReactPortal | null {
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const layer = { close: () => close.current() }
    MODAL_STACK.push(layer)
    const onKeyDown = (event: KeyboardEvent): void => {
      if (MODAL_STACK.at(-1) !== layer) return
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key !== 'Escape' || event.shiftKey || event.repeat) return
      event.preventDefault()
      layer.close()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      const at = MODAL_STACK.indexOf(layer)
      if (at >= 0) MODAL_STACK.splice(at, 1)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!open) return null

  const card = createElement(
    'div',
    { tabIndex: -1, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, className },
    headless
      ? children
      : createElement(
          'div',
          { className: contentClassName },
          createElement(
            'div',
            null,
            createElement('h2', null, title),
            createElement(
              'button',
              {
                type: 'button',
                'aria-label': closeLabel,
                onClick: () => {
                  close.current()
                },
              },
              '×',
            ),
          ),
          description !== undefined && description !== '' ? createElement('p', null, description) : null,
          children === undefined ? null : createElement('div', null, children),
          footer === undefined ? null : createElement('div', null, footer),
        ),
  )

  return createPortal(
    createElement(
      'div',
      { role: 'presentation' },
      createElement('div', {
        'aria-hidden': 'true',
        onClick: () => {
          close.current()
        },
      }),
      card,
    ),
    document.body,
  )
}

/** 官方 `useDismissOnOutsidePointer` 的忠实替身：`open` 期间监听 `pointerdown`，target 既不在 root 也不在 portal 内 → 关闭。 */
export function useDismissOnOutsidePointer(
  root: RefObject<HTMLElement | null>,
  open: boolean,
  setOpen: (open: boolean) => void,
  portal?: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!open) return undefined
    const closeOutside = (event: PointerEvent): void => {
      if (
        event.target instanceof Node &&
        root.current?.contains(event.target) !== true &&
        portal?.current?.contains(event.target) !== true
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return (): void => {
      document.removeEventListener('pointerdown', closeOutside)
    }
  }, [root, open, setOpen, portal])
}

/** `Button` 的 props 轻量镜像（结构兼容真实 `Button` 的常用子集）。 */
export interface ButtonPropsStub extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'toolbar'
  size?: 'md' | 'sm'
  icon?: ReactNode
}

/** 真实 `Button` 的替身：原生属性照收照传（真机 `...rest` 同理），`variant` / `size` 只落成 CSS class、不落 DOM 属性。 */
export function Button({
  variant: _variant = 'ghost',
  size: _size = 'md',
  icon,
  children,
  ...rest
}: ButtonPropsStub): JSX.Element {
  return createElement('button', rest, icon, children)
}

/** `Checkbox` 的 props 轻量镜像：真机只有这六个键、没有 `...rest`，替身不得放宽。 */
export interface CheckboxPropsStub {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string | undefined
  className?: string | undefined
}

/** 真实 `Checkbox` 的替身：`label > input[type=checkbox] + span`（真机唯一的 DOM 契约，可访问名来自 label 文本），`onChange` 交回目标勾选值而非事件。 */
export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
  title,
  className,
}: CheckboxPropsStub): JSX.Element {
  return createElement(
    'label',
    { className, title },
    createElement('input', {
      type: 'checkbox',
      checked,
      disabled,
      onChange: (event: ChangeEvent<HTMLInputElement>): void => {
        onChange(event.target.checked)
      },
    }),
    createElement('span', null, label),
  )
}

/** `Tag` 的 props 轻量镜像：真机只有 `tone` / `className` / `children` 三个键、没有 `...rest`，替身不得放宽。 */
export interface TagPropsStub {
  tone?: string
  className?: string
  children?: ReactNode
}

/** 真实 `Tag` 的替身：`span` + `data-tone`（真机唯一的 DOM 契约），其余属性不透传。 */
export function Tag({ tone = 'outline', className, children }: TagPropsStub): JSX.Element {
  return createElement('span', { 'data-tone': tone, className }, children)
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

/** 宿主表单框架文案的最小镜像。 */
export interface SettingsFormLabelsStub {
  unavailable: string
  readOnly: string
  saveFailed: string
  save: string
  saving: string
}

/** `SettingsForm` 的 props 最小镜像。 */
export interface SettingsFormPropsStub {
  labels: SettingsFormLabelsStub
  state: SettingsFormShellStub
  onSave: () => void
  onDiscard: () => void
  children?: ReactNode
}

/** 真实 `SettingsForm` 的替身：`available` 闸门、只读提示压在控件上方、底部页脚为「失败文案在保存键左侧」；草稿非法 / 未变时保存键禁用。 */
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

/** 真实 `SettingsValueField` 的替身：标签、输入与说明位齐备；「已覆盖」徽章与字段复位控件只在 `overridden` 为真时渲染（徽章就是宿主 `Tag`，复位是原生按钮）。 */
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

/** 真实 `SettingsValueField` 的替身。 */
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
    createElement('p', null, invalid ? invalidLabel : (hint ?? '')),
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

/** 真实 `SettingsSecretField` 的替身：密码输入 + 状态徽章（徽章同样是宿主 `Tag`，包在一枚 `span` 里，没有 `data-*` 标识）。 */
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

/** 真实 `SettingsFormModel` 的替身：编辑只入草稿、`save` 才调 `mutate`、空草稿按 `clear` 记、任一草稿不可接受则整次保存不发写。 */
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
        // 与官方 `resetField` 同口径：草稿文本取**组合层**的格式化文本而不是空串——写成空串会让受控下拉无匹配档、替身比宿主更宽松，复位语义的真机行为就被掩盖了。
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
        // 与官方同口径：只有 **user 层存在该键** 时才排 `unset`；用户层本来没有它时 `dirty` 必须转假（否则保存键在复位后仍可点）。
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
