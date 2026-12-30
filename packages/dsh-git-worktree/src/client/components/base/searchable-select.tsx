/**
 * 自绘可搜索下拉：受控纯展示 + portal 面板，closed trigger 是唯一 role=combobox、面板 role=listbox/option。
 *
 * @module dsh-git-worktree/client/components/base/searchable-select
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import css from '../panels/worktree-panel.module.css'

/** 可检索下拉的一项：唯一值与展示文案。 */
export interface SearchableOption {
  /** 唯一值（Reuse=path；Branch=分支短名）；'' 预留 = 顶置空行专用。 */
  value: string
  /** 主显示（role=option 的 accessible name 主源）；仅单行，不设副行。 */
  label: string
  /** 状态行（如空态项）：aria-disabled，点击/Enter 跳过。 */
  disabled?: boolean
  /** 钉住行（顶置「当前分支/空选择」）：恒显示、不被过滤。 */
  pinned?: boolean
}

/** 可检索下拉的入参：候选、当前值与空态语义。 */
export interface SearchableSelectProps {
  options: SearchableOption[]
  /** 当前选中 value（'' = 空/无选择；BranchSelect 的空 = null 语义由 wrapper 映射）。 */
  value: string
  placeholder: string
  disabled: boolean
  /** 行提交（同步一次）：选中行 value；空行（pinned 空选择）→ ''。 */
  onChange(value: string): void
  searchPlaceholder: string
  noMatchText: string
  /** 复用 reuse-select / base-select（根 trigger；防 panel 集成测试破坏）。 */
  testId: string
  ariaLabel: string
  display?: string
}

const PANEL_MAX_HEIGHT = 260 // 面板滚动上限 px（视口 clamp 与 flip 估算共用）

/** 大小写不敏感子串匹配，haystack = label + value（路径与分支名都可搜）。 */
function matchesQuery(option: SearchableOption, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (q === '') return true
  return `${option.label} ${option.value}`.toLowerCase().includes(q)
}

/** 带检索框的下拉：按输入过滤候选并回传所选值。 */
export function SearchableSelect(props: SearchableSelectProps): JSX.Element {
  const {
    options,
    value,
    placeholder,
    disabled,
    onChange,
    searchPlaceholder,
    noMatchText,
    testId,
    ariaLabel,
    display,
  } = props

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const [panelPos, setPanelPos] = useState<{ left: number; top: number; width: number } | null>(null)

  const triggerRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  // 恒在面板第一段的钉住行（query 过滤不过它们）+ 普通匹配行（query '' 全量）。
  const visible = options.filter((o) => o.pinned || matchesQuery(o, query))
  const normalCount = visible.filter((o) => !o.pinned).length
  const showNoMatch = normalCount === 0

  /** 面板按 trigger 底部定位、空间不足 flip 上方；宽度自适应最长可见行并夹到视口余量。 */
  const placePanel = (): void => {
    const trigger = triggerRef.current
    if (trigger === null) return
    const rect = trigger.getBoundingClientRect()
    const viewportH = window.innerHeight
    const below = rect.bottom + 4 + Math.min(PANEL_MAX_HEIGHT, 120) // 估算展开高度
    const top =
      below > viewportH && rect.top > PANEL_MAX_HEIGHT ? Math.max(4, rect.top - PANEL_MAX_HEIGHT - 4) : rect.bottom + 4
    const triggerW = Math.max(rect.width, 120)
    const longest = visible.reduce((m, o) => Math.max(m, o.label.length), 0)
    const estW = Math.min(680, longest * 7.2 + 32)
    const maxRight = Math.max(triggerW, window.innerWidth - rect.left - 8)
    const width = Math.min(Math.max(estW, triggerW), maxRight)
    setPanelPos({ left: rect.left, top, width })
  }

  const openPanel = (): void => {
    if (disabled) return
    setQuery('')
    setOpen(true)
  }

  const closePanel = (): void => {
    setOpen(false)
    setQuery('')
    setActiveIndex(-1)
  }

  /** 默认 active 位：query 空 → 当前选中值所在行；query 非空 → 有已选值则锚定该行，否则首个非 pinned 匹配行。默认位从不落在 pinned 空行。 */
  const resolveDefaultActive = (rows: SearchableOption[], currentValue: string, currentQuery: string): number => {
    if (currentQuery.trim() === '' || currentValue !== '') {
      const byValue = rows.findIndex((o) => o.value === currentValue && !o.disabled)
      if (byValue !== -1) return byValue
    }
    return rows.findIndex((o) => !o.pinned && !o.disabled)
  }

  // 打开 / query 变化 → activeIndex 归默认位（clamp：不硬归 0 = pinned 空行）。
  useEffect(() => {
    if (!open) return
    setActiveIndex(resolveDefaultActive(visible, value, query))
    // eslint 保守：visible 每渲染新引用；open/query 才是归位触发键（value 同步经渲染闭包取最新）。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query])

  useLayoutEffect(() => {
    if (open) placePanel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return
    const active = panelRef.current?.querySelector<HTMLElement>('[data-active-row="true"]')
    active?.scrollIntoView?.({ block: 'nearest' })
  }, [open, activeIndex])

  /** 提交 visible[activeIndex]（无 active/越界不动作；提交行即当前已选值 → 只关面板不重发 onChange）。 */
  const commitActive = (): void => {
    if (activeIndex < 0 || activeIndex >= visible.length) return
    const option = visible[activeIndex]
    if (option === undefined || option.disabled) return
    if (option.value === value) {
      // 原生 select 语义：Enter 已选值 = 保持选择（不丢 staged/selected，不重复触发 wrapper）
      closePanel()
      return
    }
    onChange(option.value)
    closePanel()
  }

  const step = (delta: number): void => {
    if (visible.length === 0) return
    setActiveIndex((cur) => {
      const base = cur < 0 ? 0 : cur
      return (base + delta + visible.length) % visible.length
    })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) {
          openPanel()
          return
        }
        step(1)
        return
      case 'ArrowUp':
        e.preventDefault()
        if (!open) return
        step(-1)
        return
      case 'Enter':
        e.preventDefault()
        if (open) commitActive()
        return
      case 'Escape':
        e.preventDefault()
        if (open) closePanel() // 关面板不提交（query 同步复位）
        return
      case 'Home':
        e.preventDefault()
        if (open && visible.length > 0) setActiveIndex(0)
        return
      case 'End':
        e.preventDefault()
        if (open && visible.length > 0) setActiveIndex(visible.length - 1)
        return
      default:
        if (!open && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          openPanel()
        }
    }
  }

  const onInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setQuery(e.target.value)
    if (!open) setOpen(true)
  }

  const selectedLabel = options.find((o) => o.value === value)?.label ?? ''
  const triggerText = open ? query : (display ?? selectedLabel)
  const triggerPlaceholder = open ? searchPlaceholder : placeholder

  const rows: Array<SearchableOption & { index: number }> = visible.map((o, index) => ({ ...o, index }))

  return (
    <>
      <input
        ref={triggerRef}
        type="text"
        role="combobox"
        data-testid={testId}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-autocomplete="list"
        className={css.select} // opt-in：pointer-events:auto（面板 .root none 继承下必须）
        value={triggerText}
        placeholder={triggerPlaceholder}
        disabled={disabled}
        autoComplete="off"
        spellCheck={false}
        onFocus={openPanel}
        onClick={() => {
          if (!open) openPanel()
        }}
        onChange={onInputChange}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (open) closePanel()
        }} // Tab/外点/blur：关不提交
      />
      {open &&
        !disabled &&
        panelPos !== null &&
        createPortal(
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className={css.comboPanel}
            style={{ left: panelPos.left, top: panelPos.top, width: panelPos.width, maxHeight: PANEL_MAX_HEIGHT }}
          >
            {rows.map((option) => (
              <div
                key={option.value === '' ? 'pinned-empty' : option.value}
                role="option"
                aria-selected={value === option.value}
                aria-disabled={option.disabled === true}
                data-active-row={activeIndex === option.index}
                className={
                  option.index === activeIndex ? `${css.comboOption} ${css.comboOptionActive}` : css.comboOption
                }
                onPointerDown={(e) => e.preventDefault()} // 防 blur 抢关（行点击提交路径）
                onClick={() => {
                  if (option.disabled) return
                  onChange(option.value)
                  closePanel()
                }}
              >
                <span className={css.comboLabel}>{option.label}</span>
              </div>
            ))}
            {showNoMatch && <div className={css.comboNoMatch}>{noMatchText}</div>}
          </div>,
          document.body,
        )}
    </>
  )
}
