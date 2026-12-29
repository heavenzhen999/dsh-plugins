/**
 * dsh-prompt-hub — 词库浮层外壳：portal 出口、几何、对话框语义与焦点/关闭语义。
 *
 * @module dsh-prompt-hub/client/components/panels/prompt-hub-panel
 */
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import { KEY } from '../../i18n/index.ts'
import type { PromptEntry } from '../../../shared/prompt-entry.ts'
import type { PanelAnchorApi, PanelAnchorRect } from '../../behaviors/panel-anchor.ts'
import { resolveListState } from './filter.ts'
import type { PanelStateApi } from '../../behaviors/panel-state.ts'
import type { PromptHubDegrade } from '../../behaviors/api.ts'
import { EntryForm, type EntryDeleteResult, type EntrySaveResult, type PromptFormDraft } from './entry-form.tsx'
import { DeleteConfirmModal } from './delete-confirm-modal.tsx'
import { PLUGIN_SURFACE_ATTRIBUTE } from './clip-action.ts'
import css from './prompt-hub-panel.module.css'

/** 面板下边缘与卡片上边缘之间的间距。 */
export const PANEL_GAP = 8

/** 面板与视口边缘之间保留的距离（水平夹取与高度上限共用）。 */
export const VIEWPORT_EDGE = 8

/** 面板的可见高度下限：贴合视口顶时也不把面板压到看不见（内容区自己滚）。 */
export const PANEL_MIN_HEIGHT = 120

/** 循环 Tab 的成员集合：可聚焦、未禁用、且不是显式移出 Tab 序的元素。 */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')
interface ViewportSize {
  /** 视口宽（横向收口用）。 */
  readonly width: number
  /** 视口高（纵向定位与高度上限用）。 */
  readonly height: number
}

/** 一次几何计算的结果：形态（写进 `data-panel-placement`）+ 行内样式；无有效几何时整份为 `null`。 */
interface PanelPlacement {
  readonly kind: 'anchor'
  readonly style: CSSProperties
}

/** 宿主插入面里的选区快照：`draftRev` 是草稿修订号，写入时据此判定有没有漂移。 */
export interface PromptInsertionSpan {
  readonly start: number
  /** 选区终点；与起点相同表示插入而不是替换。 */
  readonly end: number
  /** 捕获时的草稿修订号；与写入时不一致即说明草稿已被改过。 */
  readonly draftRev: number
}

/** 宿主的草稿写入面（`InputActions` 的最小可用子集）；装配票把会话标准 props 的 `inputActions` 直接传进来即可，结构兼容。 */
export interface PromptDraftActions {
  captureInsertion(): PromptInsertionSpan
  /** 在快照位置上写入文本；草稿已漂移或编辑器锁定时返回 `false`。 */
  insertText(text: string, span: PromptInsertionSpan): boolean
  /** 整段替换草稿（清除行内引用块）。 */
  setDraft(text: string): void
}

/** 浮层外壳的 props。 */
export interface PromptHubPanelProps {
  /** 锚点实例：由启动按钮持有并转交，面板只在卸载时退订。 */
  readonly anchor: PanelAnchorApi
  /** 开合与筛选的极小订阅：与启动按钮共享同一实例。 */
  readonly state: PanelStateApi
  /** 词库条目：列表渲染的输入（装配点注入）。 */
  readonly entries?: readonly PromptEntry[]
  /** 数据面降级：取数层透传的缺文件 / 损坏标记（带 `path` 与 `empty.*` 文案键）；`null` / 缺省表示数据面正常；非空时面板给引导态或只读提示，不再叠两种空态。 */
  readonly degraded?: PromptHubDegrade | null
  /** 宿主的草稿写入面；面板只经由它改字，不碰 DOM 选区。 */
  readonly inputActions: PromptDraftActions
  /** 读当前草稿全文：追加的换行分隔与覆盖的二次确认都靠它。 */
  readonly readDraft: () => string
  /** 平台合成的 `t`；缺省时用键名兜底（直接渲染的用例与无 locale 的宿主都能跑）。 */
  readonly t?: (key: string) => string
  /** 关闭后把键盘还给输入框：装配点传进来的回焦动词，面板只调用、不解析。 */
  readonly onReturnFocus: () => void
  /** 保存表单：`entry === null` 是新增，否则更新该条。 */
  readonly saveEntry?: (draft: PromptFormDraft, entry: PromptEntry | null) => Promise<EntrySaveResult>
  /** 删除一条（表单已过二次确认）；失败回可读错误键，由表单渲染进同一提示位。 */
  readonly deleteEntry?: (entry: PromptEntry) => Promise<EntryDeleteResult> | EntryDeleteResult
  /** 触发按钮（启动它的那颗按钮）的引用。 */
  readonly trigger?: { readonly current: HTMLElement | null }
}

const identityTranslate = (key: string): string => key
function readViewport(): ViewportSize {
  return { width: window.innerWidth, height: window.innerHeight }
}

/** 把值夹在闭区间内；区间非法（下界大于上界）时取下列界。 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** 元素是否真的看得见：隐藏子树里的控件不进循环——真机上对它们调 `focus` 会静默失败，循环一旦把焦点交给它们，键盘就凭空消失。 */
function isRendered(element: HTMLElement, root: HTMLElement): boolean {
  let current: HTMLElement | null = element
  while (current !== null) {
    if (current.hidden) return false
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden') return false
    if (current === root) break
    current = current.parentElement
  }
  return true
}

/** 浮层内按 DOM 顺序排队的可聚焦节点。 */
function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => element.tabIndex >= 0 && isRendered(element, root),
  )
}

/**
 * 由锚点矩形算出面板几何：`rect === null`（锚点给不出有效矩形）时返回 `null`，
 * 调用方据此不渲染浮层。几何只有锚定一种形态。
 */
function panelPlacement(rect: PanelAnchorRect | null, viewport: ViewportSize): PanelPlacement | null {
  if (rect === null) return null

  // 下边缘 = 卡片上边缘 − 间距；宽度取实测宽；超出可用宽度时先收宽度，再夹水平位置。
  const bottom = clamp(viewport.height - (rect.top - PANEL_GAP), VIEWPORT_EDGE, viewport.height - VIEWPORT_EDGE)
  const width = Math.max(0, Math.min(rect.width, viewport.width - VIEWPORT_EDGE * 2))
  const left = clamp(rect.left, VIEWPORT_EDGE, viewport.width - width - VIEWPORT_EDGE)

  return {
    kind: 'anchor',
    style: {
      left,
      width,
      bottom,
      // 高度上限给可见下限：卡片贴近视口顶时上式会算成 0，面板整块不可见。
      maxHeight: Math.max(PANEL_MIN_HEIGHT, viewport.height - bottom - VIEWPORT_EDGE),
    },
  }
}

/** 降级提示的正文与「是否另给一行路径」。 */
function degradeNoticeOf(
  degraded: PromptHubDegrade,
  t: (key: string) => string,
): { readonly text: string; readonly path: string | null } {
  const template = t(degraded.key)
  // 取数失败（`unavailable`）没有可给的路径：此时不渲染路径行，也不把空串塞进句子里。
  const readablePath = degraded.path === '' ? null : degraded.path
  if (template.includes('{path}')) {
    return { text: template.replace('{path}', readablePath ?? ''), path: null }
  }
  return { text: template, path: readablePath }
}

/** 列表行的显示标题：标题为空时退回正文首行（纯显示兜底，不回写条目）。 */
function displayTitleOf(entry: PromptEntry): string {
  return entry.title === '' ? (entry.body.split('\n', 1)[0] ?? '') : entry.title
}

/** 渲染词库浮层外壳。 */
export function PromptHubPanel(props: PromptHubPanelProps): JSX.Element | null {
  const {
    anchor,
    state,
    entries: entriesProp,
    degraded: degradedProp,
    inputActions,
    readDraft,
    t = identityTranslate,
    onReturnFocus,
    saveEntry,
    deleteEntry,
    trigger,
  } = props
  const snapshot = useSyncExternalStore(state.subscribe, state.getSnapshot)
  // 两个来源择一：显式 prop 优先，缺省读面板状态里的词库快照（装配面的写入点）。
  const entries = entriesProp ?? snapshot.entries
  const degraded = degradedProp === undefined ? snapshot.degraded : degradedProp
  // 插件自身 portal 节点的稳定标记：剪藏浮标的「排除自身 portal」判据依赖它。
  const surfaceMark = { [PLUGIN_SURFACE_ATTRIBUTE]: '' }
  // 首帧就取实测值再渲染：有几何就一次画到卡片上方，不必等订阅回调。
  const [rect, setRect] = useState<PanelAnchorRect | null>(() => anchor.measure())
  const [viewport, setViewport] = useState<ViewportSize>(readViewport)
  // 插入被拒后的回落提示；`null` 表示没有提示。
  const [notice, setNotice] = useState<string | null>(null)
  // 待确认覆盖的条目 id；非空时那一行就地展开二次确认。
  const [pendingOverwrite, setPendingOverwrite] = useState<string | null>(null)
  // 待确认删除的条目 id；与覆盖确认互斥（同一条目上两条确认条会把用户点错行）。
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  // 打开删除弹窗的那颗按钮：打开前把焦点交给它，宿主 Modal 据此把它记为关闭后的落点。
  const deleteTriggerRef = useRef<HTMLElement | null>(null)
  // 条目删除成功会连同按钮一起卸载：等词库刷新后再把焦点交给相邻条目，不留到页面根上。
  const pendingDeleteFocusRef = useRef<{ readonly entryId: string; readonly neighborId: string | null } | null>(null)
  const deleteButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  // 外点监听不随 `pendingDelete` 重挂（重挂会让关闭弹窗的同一次 click 落到新监听上），
  // 所以这里用 ref 读最新的打开态：弹窗打开期间挂起外点关闭。
  const pendingDeleteRef = useRef<string | null>(null)
  pendingDeleteRef.current = pendingDelete
  // 关掉弹窗的那一次 click 仍会继续冒泡到 document，这个同步标记让外点监听放行它。
  const suppressOutsideCloseRef = useRef(false)

  useEffect(() => {
    const apply = (next: PanelAnchorRect | null): void => {
      setRect(next)
      setViewport(readViewport())
    }
    // 先订阅再读首帧：挂载即定位，不等第一次尺寸或滚动事件。
    const unsubscribe = anchor.subscribe(apply)
    apply(anchor.measure())
    return unsubscribe
  }, [anchor])

  // 打开即把焦点交给搜索框：展开浮层后的第一件事通常是搜词。无几何时面板不渲染、搜索框
  // 还不存在，要等几何到位后再落焦；每次打开只落一次，否则缩放/滚动引起的几何重算会把
  // 用户已经移走的焦点抢回搜索框。
  const focusMovedRef = useRef(false)
  useEffect(() => {
    if (!snapshot.open) {
      focusMovedRef.current = false
      return
    }
    if (rect === null || focusMovedRef.current) return
    focusMovedRef.current = true
    searchRef.current?.focus()
  }, [snapshot.open, rect])

  // 删除成功后条目行的按钮会随刷新卸载：等它从词库列表消失再落焦相邻条目的删除按钮，
  // 列表已空则回到搜索框；删除失败时条目仍在，焦点仍由宿主 Modal 还给原按钮。
  useEffect(() => {
    const pending = pendingDeleteFocusRef.current
    if (pending === null) return
    if (entries.some((entry) => entry.id === pending.entryId)) return
    pendingDeleteFocusRef.current = null
    const neighbor = pending.neighborId === null ? undefined : deleteButtonRefs.current.get(pending.neighborId)
    ;(neighbor ?? searchRef.current)?.focus()
  }, [entries])

  // 浮层外点击（含再次点击触发按钮）即关闭。监听挂在 document 的冒泡阶段：触发按钮自己的
  // 点击先跑完，再落到这里——两步都只写 `setOpen(false)`，不会把面板重新打开。
  // 判定用 `composedPath` 而不是 `target + contains`：路径在事件分发时就定好了，因此
  // 「点一下就把自己卸载掉」的控件（空态里的清除筛选就是这种）仍算浮层内点击，不会被
  // 误判成外点而连带关掉浮层。
  // 触发按钮必须整条路径排除：真实指针点击时，按钮 `onClick` 里的开合让 React 同步冲刷被动
  // effect，本监听就在**同一个 click 仍在冒泡**时装好，随后被这个 click 自己命中——先开后关
  // 用户看到的是「点了没反应」。合成 `element.click` 不经过指针阶段，effect 在事件之后才
  // 冲刷，所以只有真鼠标能复现。
  useEffect(() => {
    if (!snapshot.open) return
    const onDocumentClick = (event: MouseEvent): void => {
      // 删除确认打开期间外点关闭挂起，交互归宿主 Modal；关掉它的那一次 click 靠标记放行。
      if (suppressOutsideCloseRef.current) return
      if (pendingDeleteRef.current !== null) return
      const dialog = dialogRef.current
      if (dialog === null) return
      const path = event.composedPath()
      if (path.includes(dialog)) return
      const launcher = trigger?.current
      if (launcher !== null && launcher !== undefined && path.includes(launcher)) return
      state.setOpen(false)
    }
    document.addEventListener('click', onDocumentClick)
    return () => {
      document.removeEventListener('click', onDocumentClick)
    }
  }, [snapshot.open, state, trigger])

  // 开合是唯一复位点：收起时清掉上一次的回落提示与已展开的确认条。面板关闭后依然挂着
  // （只是不渲染），这几处临时态不清就会一直留到下一次打开。
  useEffect(() => {
    if (snapshot.open) return
    setNotice(null)
    setPendingOverwrite(null)
    setPendingDelete(null)
    pendingDeleteFocusRef.current = null
  }, [snapshot.open])

  // 关闭唯一出口：开合只写面板状态，Esc 额外把键盘还给输入框。
  // `onReturnFocus` 由装配层的 `resolveReturnFocus` 产出：宿主面 `focus` 可调就用它，否则回落
  // 到 composer 内输入元素的 DOM 回焦；两条路都不抛错，面板不在这里再套一层 try/catch。
  const close = (returnFocus: boolean): void => {
    state.setOpen(false)
    if (returnFocus) onReturnFocus()
  }

  /** 追加一条：走宿主的插入面，草稿非空时以换行分隔。 */
  const appendEntry = (entry: PromptEntry): void => {
    const existing = readDraft()
    const payload = existing === '' ? entry.body : `\n${entry.body}`
    if (inputActions.insertText(payload, inputActions.captureInsertion())) {
      close(true)
      return
    }
    if (inputActions.insertText(payload, inputActions.captureInsertion())) {
      close(true)
      return
    }
    inputActions.setDraft(`${existing}${payload}`)
    setNotice(t(KEY.panelInsertFallback))
  }

  /** 覆盖：草稿为空直接替换；非空先展开二次确认，确认后才动手。 */
  const requestOverwrite = (entry: PromptEntry): void => {
    if (readDraft() !== '') {
      setPendingOverwrite(entry.id)
      return
    }
    inputActions.setDraft(entry.body)
    close(true)
  }

  /** 确认覆盖：整段替换后关浮层并回焦（光标落文末由 `setDraft` 的语义保证）。 */
  const confirmOverwrite = (entry: PromptEntry): void => {
    setPendingOverwrite(null)
    inputActions.setDraft(entry.body)
    close(true)
  }

  /** 行内删除：先展开二次确认（且文案说明不可恢复），确认后才删。 */
  const requestDelete = (entry: PromptEntry, trigger?: HTMLElement): void => {
    if (deleteEntry === undefined) return
    setPendingOverwrite(null)
    // 先把焦点交给这一行的删除按钮：宿主 Modal 打开时记录的原焦点就是它，关闭时还原到它。
    deleteTriggerRef.current = trigger ?? null
    pendingDeleteFocusRef.current = null
    deleteTriggerRef.current?.focus()
    setPendingDelete(entry.id)
  }

  /** 关闭弹窗的那一次 click 还会冒泡到 document：同步置位抑制标记，下一个宏任务复位。 */
  const suppressOutsideClose = (): void => {
    suppressOutsideCloseRef.current = true
    window.setTimeout(() => {
      suppressOutsideCloseRef.current = false
    }, 0)
  }

  /** 确认删除：交给装配面（它负责删成功后刷新词库），失败把可读原因放进提示位；面板不改词库快照：删除的唯一写入点是装配面的 `deleteEntry`，这里只收起弹窗并转述结果。 */
  const confirmDelete = (entry: PromptEntry): void => {
    if (deleteEntry === undefined) return
    suppressOutsideClose()
    const index = entries.findIndex((candidate) => candidate.id === entry.id)
    const neighborId = (index >= 0 ? (entries[index + 1] ?? entries[index - 1]) : undefined)?.id ?? null
    pendingDeleteFocusRef.current = { entryId: entry.id, neighborId }
    setPendingDelete(null)
    void (async () => {
      const removed = await deleteEntry(entry)
      if (!removed.ok) {
        pendingDeleteFocusRef.current = null
        setNotice(t(removed.error.key))
      }
    })()
  }

  /** 收起删除弹窗：焦点回删除按钮由宿主 Modal 还原打开前记录的原焦点完成。 */
  const cancelDelete = (): void => {
    suppressOutsideClose()
    setPendingDelete(null)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    // 删除确认打开时键盘整段让给宿主 Modal：Tab/Esc 都由它的层栈接管，面板不能提前
    // `preventDefault()`，否则宿主的监听会把事件当成已被处理而跳过。
    if (pendingDelete !== null) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key !== 'Tab') return
    const focusables = focusableIn(event.currentTarget)
    if (focusables.length === 0) return
    const first = focusables[0] as HTMLElement
    const last = focusables[focusables.length - 1] as HTMLElement
    const active = document.activeElement
    const inside = active instanceof Node && event.currentTarget.contains(active)
    if (event.shiftKey) {
      // 反向：在第一个（或焦点已不在浮层内）时把焦点送到最后一个。
      if (!inside || active === first) {
        event.preventDefault()
        last.focus()
      }
      return
    }
    // 正向：在最后一个（或焦点已不在浮层内）时把焦点送回第一个。
    if (!inside || active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!snapshot.open) return null

  // 没有有效几何就什么都不渲染：宁可不出浮层，也不在错误的位置/宽度上画一个错位节点。
  const placement = panelPlacement(rect, viewport)
  if (placement === null) return null
  const listState = resolveListState(entries, snapshot.filter)
  const degradeNotice = degraded === null ? null : degradeNoticeOf(degraded, t)
  // 表单目标与保存面：两者都在才渲染表单（没有写入面的宿主不出现点不动的入口）。
  const form = snapshot.form
  const formSaver = form !== null && saveEntry !== undefined ? saveEntry : undefined
  // 词库零条（不是「筛选零命中」）：此时「新建」是唯一入口，站在空态中间而不是工具栏左上角。
  const libraryEmpty = entries.length === 0
  // 待删条目按 id 现查：条目可能已被别处删掉，查不到就不弹（不弹一个指向空气的确认）。
  const pendingDeleteEntry =
    pendingDelete === null ? null : (entries.find((entry) => entry.id === pendingDelete) ?? null)
  const newButton =
    saveEntry === undefined ? null : (
      <button
        type="button"
        className={css.action}
        data-testid="prompt-hub-new"
        onClick={() => {
          state.setForm({ entry: null })
        }}
      >
        {t(KEY.panelNew)}
      </button>
    )

  return createPortal(
    <div
      ref={dialogRef}
      {...surfaceMark}
      className={css.panel}
      role="dialog"
      aria-modal="false"
      aria-label={t(KEY.panelTitle)}
      data-testid="prompt-hub-panel"
      data-panel-placement={placement.kind}
      style={placement.style}
      onKeyDown={handleKeyDown}
    >
      {/* 搜索框：受控于筛选状态——输入即写关键词，清空筛选后框也跟着清空。 */}
      <div className={css.searchBar}>
        <input
          ref={searchRef}
          type="search"
          className={css.search}
          value={snapshot.filter.query}
          onChange={(event) => {
            state.setQuery(event.target.value)
          }}
          placeholder={t(KEY.panelSearchPlaceholder)}
          aria-label={t(KEY.panelSearchPlaceholder)}
          data-testid="prompt-hub-search"
        />
      </div>
      {/* 内容区：列表 / 两种空态二选一；滚动容器就位在这一层。 */}
      <div className={css.content} data-testid="prompt-hub-panel-content">
        {form !== null && formSaver !== undefined ? (
          // 表单：`key` 把「换了编辑目标」当成不同的组件实例——切条目时输入不残留上一条的内容。
          <EntryForm
            key={form.entry?.id ?? 'new'}
            entry={form.entry}
            t={t}
            onSave={(draft) => formSaver(draft, form.entry)}
            onSaved={() => {
              state.setForm(null)
            }}
            onCancel={() => {
              state.setForm(null)
            }}
            {...(deleteEntry === undefined
              ? {}
              : {
                  onDelete: (entry: PromptEntry) => deleteEntry(entry),
                  // 删除成功即收起表单：表单不能停在一个已经不存在的条目上（否则再保存会对已删
                  // id 发 PATCH，用户只看到「未知错误」）。
                  onDeleted: () => {
                    state.setForm(null)
                  },
                })}
          />
        ) : (
          <>
            {saveEntry === undefined || libraryEmpty ? null : <div className={css.toolbar}>{newButton}</div>}
            {notice === null ? null : (
              <p className={css.notice} role="status" data-testid="prompt-hub-notice">
                {notice}
              </p>
            )}
            {degradeNotice === null ? null : (
              // 数据面降级：缺文件给引导态、损坏给只读提示，两条都带文件路径；此时不叠两种空态。
              <div className={css.emptyState} data-testid="prompt-hub-degraded" data-degrade={degraded?.reason}>
                <p className={css.emptyText}>{degradeNotice.text}</p>
                {degradeNotice.path === null ? null : (
                  <p className={css.degradedPath} data-testid="prompt-hub-degraded-path">
                    {degradeNotice.path}
                  </p>
                )}
                {/* 词库零条时「新建」跟引导文案一起居中：它此刻是唯一的入口，不该缩在左上角。 */}
                {libraryEmpty ? newButton : null}
              </div>
            )}
            {degradeNotice !== null ? null : listState.empty === 'no-match' ? (
              // 有条目但零命中：给「清除筛选」，点它只清筛选、不关浮层。
              <div className={css.emptyState} data-testid="prompt-hub-empty-no-match">
                <p className={css.emptyText}>{t(KEY.emptyNoMatch)}</p>
                <button
                  type="button"
                  className={css.action}
                  data-testid="prompt-hub-clear-filter"
                  onClick={() => {
                    state.clearFilter()
                  }}
                >
                  {t(KEY.panelClearFilter)}
                </button>
              </div>
            ) : listState.empty === 'no-entries' ? (
              // 本来零条：引导态。两个空态互斥——零条时没有可清除的筛选。
              <div className={css.emptyState} data-testid="prompt-hub-empty-no-entries">
                <p className={css.emptyText}>{t(KEY.emptyNoEntries)}</p>
                {libraryEmpty ? newButton : null}
              </div>
            ) : (
              <ul className={css.list}>
                {listState.entries.map((entry) => (
                  <li key={entry.id} className={css.item} data-testid="prompt-hub-entry">
                    <p className={css.itemTitle}>{displayTitleOf(entry)}</p>
                    {entry.tags.length === 0 ? null : (
                      // 标签 chip：点击只切筛选条件（`toggleTag`，再点取消），不改条目数据。
                      <div className={css.tagRow}>
                        {entry.tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className={css.tag}
                            aria-pressed={snapshot.filter.tags.includes(tag)}
                            data-testid="prompt-hub-entry-tag"
                            onClick={() => {
                              state.toggleTag(tag)
                            }}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className={css.itemActions}>
                      <button
                        type="button"
                        className={css.action}
                        data-testid="prompt-hub-entry-insert"
                        onClick={() => {
                          appendEntry(entry)
                        }}
                      >
                        {t(KEY.panelInsert)}
                      </button>
                      <button
                        type="button"
                        className={css.action}
                        data-testid="prompt-hub-entry-overwrite"
                        onClick={() => {
                          requestOverwrite(entry)
                        }}
                      >
                        {t(KEY.panelOverwrite)}
                      </button>
                      {saveEntry === undefined ? null : (
                        <button
                          type="button"
                          className={css.action}
                          data-testid="prompt-hub-entry-edit"
                          onClick={() => {
                            state.setForm({ entry })
                          }}
                        >
                          {t(KEY.panelEdit)}
                        </button>
                      )}
                      {/* 删除固定排在这一组的最后一格（最右），与其它三个动作拉开距离，减少误点。 */}
                      {deleteEntry === undefined ? null : (
                        <button
                          type="button"
                          className={`${css.action} ${css.danger}`}
                          data-testid="prompt-hub-entry-delete"
                          ref={(element) => {
                            if (element === null) deleteButtonRefs.current.delete(entry.id)
                            else deleteButtonRefs.current.set(entry.id, element)
                          }}
                          onClick={(event) => {
                            requestDelete(entry, event.currentTarget)
                          }}
                        >
                          {t(KEY.panelDelete)}
                        </button>
                      )}
                    </div>
                    {pendingOverwrite === entry.id ? (
                      <div className={css.confirm} role="group">
                        <p className={css.confirmText}>{t(KEY.panelOverwriteConfirm)}</p>
                        <button
                          type="button"
                          className={css.action}
                          data-testid="prompt-hub-overwrite-confirm"
                          onClick={() => {
                            confirmOverwrite(entry)
                          }}
                        >
                          {t(KEY.panelOverwrite)}
                        </button>
                        <button
                          type="button"
                          className={css.action}
                          data-testid="prompt-hub-overwrite-cancel"
                          onClick={() => {
                            setPendingOverwrite(null)
                          }}
                        >
                          {t(KEY.formCancel)}
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      {/* 删除确认交给宿主 Modal：遮罩、居中层、Esc/Tab 与焦点还原都不再由面板自绘。 */}
      <DeleteConfirmModal
        open={pendingDeleteEntry !== null}
        title={t(KEY.panelDelete)}
        message={t(KEY.formDeleteConfirm)}
        confirmLabel={t(KEY.panelDelete)}
        cancelLabel={t(KEY.formCancel)}
        onCancel={cancelDelete}
        onConfirm={() => {
          if (pendingDeleteEntry !== null) confirmDelete(pendingDeleteEntry)
        }}
      />
    </div>,
    document.body,
  )
}
