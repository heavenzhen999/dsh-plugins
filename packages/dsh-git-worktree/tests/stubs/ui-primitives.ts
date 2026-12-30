/**
 * packages/dsh-git-worktree/tests/stubs/ui-primitives.ts —— vitest-only 替身，替代平台种子包 @deepseek-ai/dsh-client-ui-primitives（别名见 vitest.config.ts）。
 * 导出面与客户端实际 value-imports 同步，stub 只补不改组件行为；stub 内的 data-testid 是 jsdom 区分组件身份的唯一手段。
 */
import {
  createElement,
  Fragment,
  useEffect,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type ReactPortal,
} from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'

/** Same shape as the real package's IconProps ({ size?, className? }; color rides currentColor). */
export interface IconProps {
  size?: number
  className?: string
}

export function IconCodeOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconBranchOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', {
    width: size,
    height: size,
    className,
    viewBox: '0 0 16 16',
    'data-testid': 'icon-branch-outline-16',
  })
}

export function IconFolderOpenOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconCopyOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', {
    width: size,
    height: size,
    className,
    viewBox: '0 0 16 16',
    'data-testid': 'icon-copy-outline-16',
  })
}

export function IconFolderOpenRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', {
    width: size,
    height: size,
    className,
    viewBox: '0 0 16 16',
    'data-testid': 'icon-folder-open-16',
  })
}

export function IconCheckOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', {
    width: size,
    height: size,
    className,
    viewBox: '0 0 16 16',
    'data-testid': 'icon-check-outline-16',
  })
}

export function IconCloseOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconRefreshOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconTrashOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconWarningOutlineRegular({ size = 16, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 16 16' })
}

export function IconChevronDownOutlineRegular({ size = 14, className }: IconProps): JSX.Element {
  return createElement('svg', { width: size, height: size, className, viewBox: '0 0 14 14' })
}

/** 无 children、无 data-testid；`label` 映射为 aria-label）。 */
export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  title,
  className,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string | undefined
  className?: string | undefined
}): JSX.Element {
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
  selectedIds?: readonly string[]
  selection?: 'check' | 'fill'
  onSelect: (id: string) => void
  onClose: () => void
  align?: 'start' | 'end'
  side?: 'bottom' | 'top' | 'right'
  portal?: boolean
  closeOnPointerLeave?: boolean
  dense?: boolean
  compact?: boolean
  className?: string
}

function isSeparator(entry: MenuEntryStub): entry is MenuSeparatorStub {
  return 'type' in entry && entry.type === 'separator'
}

function isLabel(entry: MenuEntryStub): entry is MenuLabelStub {
  return 'type' in entry && entry.type === 'label'
}

/** list (role=menu + role=menuitem buttons) only while open. Selection closes via onSelect */
export function Menu({
  open,
  anchor,
  items,
  selectedId,
  selectedIds,
  footer = [],
  onSelect,
  className,
  align = 'start',
  side = 'bottom',
  portal = false,
}: MenuProps): JSX.Element {
  const renderEntry = (entry: MenuEntryStub): JSX.Element => {
    if (isSeparator(entry)) {
      return createElement('div', { key: entry.id, role: 'separator' })
    }
    if (isLabel(entry)) {
      return createElement('div', { key: entry.id, role: 'presentation' }, entry.text)
    }
    const selected = entry.id === selectedId || selectedIds?.includes(entry.id) === true
    return createElement(
      'button',
      {
        key: entry.id,
        type: 'button',
        role: 'menuitem',
        'aria-selected': selected,
        disabled: entry.disabled === true,
        onClick: () => {
          onSelect(entry.id)
        },
      },
      entry.icon !== undefined
        ? createElement('span', { key: 'icon', 'data-testid': `menu-item-icon-${entry.id}` }, entry.icon)
        : null,
      entry.label,
    )
  }
  return createElement(
    'span',
    {
      className,
      'data-menu-portal': String(portal),
      'data-menu-align': align,
      'data-menu-side': side,
    },
    anchor,
    open
      ? createElement('div', { key: 'menu-list', role: 'menu' }, [
          ...items.map(renderEntry),
          ...footer.map(renderEntry),
        ])
      : null,
  )
}

/** Tooltip props 轻量镜像（只覆盖用到的面：动态 label 求值 + 包住 anchor 渲染）。 */
export interface TooltipProps {
  label: string | (() => string)
  side?: 'right' | 'bottom' | 'top'
  delayMs?: number
  disabled?: boolean
  maxWidth?: number
  children: ReactNode
}

/** (functions evaluated at render) and exposed via a data-tooltip attribute for hover tests. */
export function Tooltip({ label, children }: TooltipProps): JSX.Element {
  const text = typeof label === 'function' ? label() : label
  return createElement('div', { 'data-tooltip': text }, children)
}

/** Modal props 轻量镜像（与真实 Modal.d.ts 一致；headless 分支渲染 children 直入 dialog）。 */
export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  closeLabel?: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  className?: string
  contentClassName?: string
  headless?: boolean
}

/** Faithful stand-in for the real Modal primitive (portal body + mask + Escape + */
export function Modal({
  open,
  onClose,
  title,
  closeLabel = 'Close',
  description,
  children,
  footer,
  className,
  contentClassName,
  headless = false,
}: ModalProps): ReactPortal | null {
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])
  if (!open) return null
  const chrome = createElement(
    Fragment,
    null,
    createElement(
      'div',
      { className: contentClassName },
      description !== undefined && description !== '' ? createElement('p', null, description) : null,
      children,
    ),
    footer !== undefined && footer !== null ? createElement('div', null, footer) : null,
  )
  const content = headless
    ? children
    : createElement(
        Fragment,
        null,
        createElement('h2', null, title),
        createElement('button', { type: 'button', 'aria-label': closeLabel, onClick: onClose }),
        chrome,
      )
  return createPortal(
    createElement(
      'div',
      { className, role: 'presentation' },
      createElement('div', { 'aria-hidden': 'true', 'data-testid': 'modal-mask', onClick: onClose }),
      createElement('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, content),
    ),
    document.body,
  )
}

/** RiskConfirmation props 轻量镜像（与真实 RiskConfirmation.d.ts 一致；无 closeLabel 等额外 prop）。 */
export interface RiskConfirmationProps {
  open: boolean
  title: string
  description: string
  acknowledgeLabel: string
  cancelLabel: string
  confirmLabel: string
  acknowledged: boolean
  disabled?: boolean
  onAcknowledgedChange: (acknowledged: boolean) => void
  onCancel: () => void
  onConfirm: () => void
}

/** Faithful stand-in for the real RiskConfirmation（真实实现 = 嵌套一个 Modal： */
export function RiskConfirmation({
  open,
  title,
  description,
  acknowledgeLabel,
  cancelLabel,
  confirmLabel,
  acknowledged,
  disabled = false,
  onAcknowledgedChange,
  onCancel,
  onConfirm,
}: RiskConfirmationProps): JSX.Element {
  return createElement(
    Modal,
    {
      open,
      onClose: onCancel,
      title,
      footer: createElement(
        Fragment,
        null,
        createElement('button', { type: 'button', onClick: onCancel }, cancelLabel),
        createElement(
          'button',
          {
            type: 'button',
            disabled: disabled || !acknowledged,
            onClick: onConfirm,
          },
          confirmLabel,
        ),
      ),
    },
    createElement('p', null, description),
    createElement(
      'label',
      null,
      createElement('input', {
        type: 'checkbox',
        checked: acknowledged,
        disabled,
        onChange: (event: { currentTarget: HTMLInputElement }) => {
          onAcknowledgedChange(event.currentTarget.checked)
        },
      }),
      createElement('span', null, acknowledgeLabel),
    ),
  )
}

/** Button props（与真实 Button 一致：variant/size/icon + native attributes）。 */
export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'toolbar'

export function Button({
  variant = 'ghost',
  size,
  icon,
  children,
  ...rest
}: {
  variant?: ButtonVariant
  size?: 'md' | 'sm'
  icon?: ReactNode
  className?: string
  children?: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>): JSX.Element {
  return createElement('button', { type: 'button', variant, size, ...rest }, icon, children)
}

/** Pill props（同真实：静态 span；onClick 提供时渲染 button）。 */
export function Pill({
  active,
  children,
  onClick,
  ...rest
}: {
  active?: boolean
  className?: string
  children?: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>): JSX.Element {
  const props = { active, ...rest }
  if (typeof onClick === 'function') {
    return createElement('button', { type: 'button', onClick, ...props }, children)
  }
  return createElement('span', props, children)
}

/** Input props（同真实：wrapper span + native input，icon 前导）。 */
export function Input({
  icon,
  children,
  ...rest
}: {
  icon?: ReactNode
  className?: string
} & InputHTMLAttributes<HTMLInputElement>): JSX.Element {
  return createElement('span', null, icon, createElement('input', rest), children)
}

/** Faithful stand-in for the real useAnchoredPosition：恒返回 fixed 零位移坐标 */
export function useAnchoredPosition(_options: {
  open: boolean
  anchorRef: { current: HTMLElement | null }
  panelRef: { current: HTMLElement | null }
  gap: number
  margin: number
}): CSSProperties | null {
  return { position: 'fixed', left: 0, top: 0 }
}

let clipboardResult = true
let clipboardImpl: ((text: string) => Promise<boolean>) | undefined

export const __setWriteClipboardResult = (next: boolean): void => {
  clipboardResult = next
}

export const __setWriteClipboardImpl = (impl: ((text: string) => Promise<boolean>) | undefined): void => {
  clipboardImpl = impl
}

export const writeClipboard = (text: string): Promise<boolean> =>
  clipboardImpl !== undefined ? clipboardImpl(text) : Promise.resolve(clipboardResult)

/** Toast props 轻量镜像（与真实 Toast.tsx 一致：text / icon / anchor / holdMs / onDone）。 */
export interface ToastProps {
  text: string
  icon?: ReactNode
  anchor?: HTMLElement | null
  holdMs?: number
  onDone: () => void
}

let lastToastDone: (() => void) | undefined

/** 手动触发最近一次 Toast 的 onDone（= 真实实现的淡出结束回调）。 */
export const __fireToastDone = (): void => {
  lastToastDone?.()
}

/** 真实 Toast 的替身：镜像结构契约（portal 到 body / role=alert / 文案 / 图标槽 / 锚点传参），但不实现计时与动画。
 * 自动淡出后的卸载路径由 `__fireToastDone()` 手动驱动；定位走 data-testid。 */
export function Toast({ text, icon, anchor, onDone }: ToastProps): ReactPortal {
  lastToastDone = onDone
  return createPortal(
    createElement(
      'div',
      {
        role: 'alert',
        'data-testid': 'ui-toast',
        'data-toast-anchored': String(anchor !== undefined && anchor !== null),
      },
      icon !== undefined ? createElement('span', { key: 'icon', 'data-testid': 'ui-toast-icon' }, icon) : null,
      createElement('span', { key: 'text' }, text),
    ),
    document.body,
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

/** 真实 `SettingsForm` 的替身：`available` 闸门、只读提示压在控件上方、底部页脚为 */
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

/** 真实 `Tag` 的替身：`span` + `data-tone`（真机唯一的 DOM 契约），其余属性不透传。 */
export interface TagPropsStub {
  tone?: string
  className?: string
  children?: ReactNode
}

export function Tag({ tone = 'outline', className, children }: TagPropsStub): JSX.Element {
  return createElement('span', { 'data-tone': tone, className }, children)
}

/** `SettingsValueField` 的 props 轻量镜像。 */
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

/** 真实 `SettingsValueField` 的替身：标签、输入与说明位齐备；宿主自带的「已覆盖」徽章与字段 */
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

/** 真实 `SettingsSecretField` 的替身：密码输入 + 状态徽章（宿主 `Tag`，包在一枚 `span` 里）。 */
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

/** 真实 `SettingsFormModel` 的替身：草稿语义与官方一致——编辑只入草稿、`save` 才调 `mutate`、 */
export class SettingsFormModel {
  private readonly fields: ReadonlyMap<string, SettingsFieldSpecStub>
  private readonly staged = new Map<string, { text: string; clear: boolean }>()
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void
  private failed = false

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
      saving: false,
      failed: this.failed,
    }
  }

  field(field: string): { text: string; overridden: boolean; invalid: boolean } {
    const spec = this.fields.get(field)
    const staged = this.staged.get(field)
    if (spec === undefined) return { text: staged?.text ?? '', overridden: false, invalid: false }
    if (staged === undefined) {
      return {
        text: spec.format(this.scope.getSnapshot().value?.[field]),
        overridden: this.stored(field),
        invalid: false,
      }
    }
    const write: SettingsFieldWriteStub | undefined = staged.clear ? { kind: 'clear' } : spec.parse(staged.text)
    return { text: staged.text, overridden: write?.kind === 'set', invalid: write === undefined }
  }

  private stored(field: string): boolean {
    const user = this.scope.getSnapshot().user
    return user !== undefined && Object.hasOwn(user, field)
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
