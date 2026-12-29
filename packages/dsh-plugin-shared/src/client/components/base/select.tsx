/**
 * 共享 `Select` 单选下拉组件：trigger 与选项菜单复用官方 primitives 的 `Menu`。
 *
 * @module dsh-plugin-shared/client/components/base/select
 */
import { useState, type CSSProperties } from 'react'
import type { JSX } from 'react'
import { IconChevronDownOutlineRegular, Menu } from '@deepseek-ai/dsh-client-ui-primitives'

/** 单选下拉的一项。 */
export interface SelectOption {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

/** 共享 `Select` 的 props。 */
export interface SelectProps {
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  label: string
  disabled?: boolean
  placeholder?: string
  align?: 'start' | 'end'
  portal?: boolean
  dense?: boolean
  testId?: string
  className?: string
}

const TRIGGER_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 12,
  height: 36,
  /** 统一最小宽度：同一张卡里的多个下拉必须等宽（否则每个都按自己的文案收紧，一行里四个控件宽度各异）。 */
  minWidth: 112,
  padding: '0 14px',
  border: 0,
  borderRadius: 18,
  background: 'var(--dsw-alias-bg-module-platform)',
  font: 'inherit',
  fontSize: 14,
  lineHeight: '22px',
  color: 'var(--dsw-alias-label-primary)',
  cursor: 'pointer',
}

const TRIGGER_HOVER_STYLE: CSSProperties = { background: 'var(--dsw-alias-interactive-bg-hover)' }

/** disabled 态（官方 `Menu` 行的 0.4 不透明度；选择器本身用 0.5，取选择器口径）。 */
const TRIGGER_DISABLED_STYLE: CSSProperties = { opacity: 0.5, cursor: 'default' }

/** 文案槽：吸收 `minWidth` 留出的余量，**chevron 因此恒贴右缘**（否则多出来的空白落在 chevron 之后，箭头会吊在文字后面、离右缘一截）。 */
const LABEL_STYLE: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  textAlign: 'left',
}

const CHEVRON_STYLE: CSSProperties = { display: 'inline-flex', flex: 'none', alignItems: 'center' }

/** 官方 `Menu` 封装的受控下拉（官方无 `Select` 原语）。 */
export function Select(props: SelectProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState(false)
  // `''` = 空/未选：绝不命中 `{ value: '' }` 的空行（否则 trigger 会显示空选项文案而非 placeholder）
  const selected = props.value === '' ? undefined : props.options.find((o) => o.value === props.value)
  const triggerStyle: CSSProperties = {
    ...TRIGGER_STYLE,
    ...(hover && props.disabled !== true ? TRIGGER_HOVER_STYLE : {}),
    ...(props.disabled === true ? TRIGGER_DISABLED_STYLE : {}),
  }
  return (
    <Menu
      open={open}
      align={props.align ?? 'end'}
      dense={props.dense}
      portal={props.portal ?? true}
      items={props.options.map((o) => ({ id: o.value, label: o.label, disabled: o.disabled }))}
      selectedId={props.value === '' ? undefined : props.value}
      onSelect={(id) => {
        setOpen(false)
        props.onChange(id)
      }}
      onClose={() => {
        setOpen(false)
      }}
      anchor={
        <button
          type="button"
          disabled={props.disabled}
          data-testid={props.testId}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={props.label}
          className={props.className}
          style={triggerStyle}
          onMouseEnter={() => {
            setHover(true)
          }}
          onMouseLeave={() => {
            setHover(false)
          }}
          onClick={() => {
            setOpen((v) => !v)
          }}
        >
          <span style={LABEL_STYLE}>{selected?.label ?? props.placeholder ?? ''}</span>
          <span style={CHEVRON_STYLE}>
            <IconChevronDownOutlineRegular size={14} />
          </span>
        </button>
      }
    />
  )
}
