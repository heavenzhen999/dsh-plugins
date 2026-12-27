/**
 * dsh-prompt-hub — 剪藏浮标：选区判定、监听与位置。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-action
 */

import { KEY, type PromptHubKey } from '../../i18n/index.ts'

/** 会话滚动容器：选区判根的唯一依据（不拿 body 兜底）。 */
export const CONVERSATION_SCROLL_SELECTOR = '[data-conversation-scroll]'

/** composer 座位容器：输入区整体不出浮标。 */
export const COMPOSER_SEAT_SELECTOR = '[data-composer-seat]'

/** composer 卡片：输入框本体，卡片内选中同样不出浮标（与座位标记各自独立）。 */
export const COMPOSER_CARD_EXCLUSION_SELECTOR = '[data-composer-card]'

/** 插件自身 portal 节点的稳定标记：浮标与后续面板共用。 */
export const PLUGIN_SURFACE_ATTRIBUTE = 'data-prompt-hub-surface'

/** 插件自身 portal 节点的选择器。 */
export const PLUGIN_SURFACE_SELECTOR = `[${PLUGIN_SURFACE_ATTRIBUTE}]`

/** 浮标的测试标识（也是一个稳定 data 属性，供 UI 断言与后续票定位）。 */
export const CLIP_ACTION_TEST_ID = 'prompt-hub-clip-action'

const GAP = 8

const EDGE = 8

/** 插件浮层的层级：高于词库浮层（990），剪藏提示在面板开着时也看得见。 */
export const PLUGIN_SURFACE_LAYER = 995

/** 浮标高度的一行估算：视口底部放不下时据此翻到选区上方（不引测量）。 */
export const BADGE_HEIGHT = 28

/** 选区矩形（视口坐标）。 */
export interface ClipSelectionRect {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly width: number
  readonly height: number
}

/** 消息角色；判不出时为 `null`（只写采集时间，不伪造）。 */
export type ClipSourceRole = 'user' | 'assistant' | null

/** 状态模型：矩形 + trim 后的文本 + 角色；无选区时整个状态为 `null`。 */
export interface ClipSelectionState {
  readonly rect: ClipSelectionRect
  readonly text: string
  readonly role: ClipSourceRole
}

/** 装配面交来的注入点与文案面。 */
export interface ClipActionShares {
  /** 字典取词（`KEY.clipSave` 等），文案不写死在组件里；键按类型收口，拼错即编译期报错。 */
  readonly t: (key: PromptHubKey) => string
  /** 点击「存为提示词」时交回当前选区；建档与反馈归 8.2。 */
  readonly onActivate?: (state: ClipSelectionState) => void
  /** 角色判定；缺省表示判不出（不伪造）。 */
  readonly resolveRole?: (anchor: Element | null) => ClipSourceRole
}

/** 浮标对外面：读状态、读节点、手动重算、回收。 */
export interface ClipActionHandle {
  /** 当前选区状态；无选区（含三种空）为 `null`。 */
  state(): ClipSelectionState | null
  /** 浮标节点；无选区时 `null`（节点已从 DOM 摘掉）。 */
  surface(): HTMLElement | null
  /** 按当前选区重算一次；推掉后的实例是死的，不再产出。 */
  recompute(): void
  /** 关浮标：清状态并摘节点（保存成功后的收尾）；监听不动，实例仍可重算。 */
  dismiss(): void
  /** 摘两个监听、摘浮标、置死。可重复调用。 */
  dispose(): void
}

/** 生命周期宿主（真实 `ctx`）：`effect` 的返回值即宿主侧的回收点。 */
export interface ClipActionEffectHost {
  effect(body: () => () => void, label?: string): unknown
}

/** 空矩形：连元素矩形都拿不到时的形状，位置仍可算（贴视口左上）。 */
const EMPTY_RECT: ClipSelectionRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
function elementOf(node: Node | null): Element | null {
  if (node === null) return null
  if (node.nodeType === 1) return node as Element
  return node.parentElement ?? null
}
function closestOf(node: Node | null, selector: string): Element | null {
  return elementOf(node)?.closest(selector) ?? null
}

/** 取选区矩形：Range 的矩形能力缺席时回落到所选元素的矩形。 */
function measureRect(range: Range, anchor: Element | null): ClipSelectionRect {
  const probe = range as unknown as { getBoundingClientRect?: () => DOMRect }
  let box: DOMRect | null = null
  if (typeof probe.getBoundingClientRect === 'function') box = probe.getBoundingClientRect()
  else if (anchor !== null) box = anchor.getBoundingClientRect()
  if (box === null) return EMPTY_RECT
  return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
}

/** 浮标落点：左缘对齐选区，下方留间隙；底部放不下就翻到上方，两端再夹回视口内。 */
export function positionOf(rect: ClipSelectionRect): { left: number; top: number } {
  const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
  const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
  const left = clamp(rect.left, EDGE, Math.max(EDGE, viewportWidth - EDGE))
  const below = rect.bottom + GAP
  const fitsBelow = viewportHeight === 0 || below + BADGE_HEIGHT <= viewportHeight
  const top = fitsBelow ? below : clamp(rect.top - GAP - BADGE_HEIGHT, EDGE, Math.max(EDGE, viewportHeight - EDGE))
  return { left, top }
}

/** 建一个浮标实例。 */
export function createClipAction(shares: ClipActionShares): ClipActionHandle {
  let current: ClipSelectionState | null = null
  let surface: HTMLButtonElement | null = null
  let disposed = false

  const onSurfaceMouseDown = (event: MouseEvent): void => {
    event.preventDefault()
  }

  /** 点击注入点：只把当前选区交出去，不做建档（建档在 `packages/dsh-prompt-hub/src/client/components/panels/clip-action-capture.ts`）。 */
  const onSurfaceClick = (event: MouseEvent): void => {
    event.preventDefault()
    if (current !== null) shares.onActivate?.(current)
  }
  const createSurface = (): HTMLButtonElement => {
    const element = document.createElement('button')
    element.type = 'button'
    element.setAttribute(PLUGIN_SURFACE_ATTRIBUTE, '')
    element.setAttribute('data-testid', CLIP_ACTION_TEST_ID)
    element.style.position = 'fixed'
    element.style.zIndex = String(PLUGIN_SURFACE_LAYER)
    element.style.pointerEvents = 'auto'
    element.addEventListener('mousedown', onSurfaceMouseDown)
    element.addEventListener('click', onSurfaceClick)
    document.body.append(element)
    return element
  }
  const removeSurface = (): void => {
    if (surface === null) return
    surface.removeEventListener('mousedown', onSurfaceMouseDown)
    surface.removeEventListener('click', onSurfaceClick)
    surface.remove()
    surface = null
  }
  const render = (state: ClipSelectionState): void => {
    const element = surface ?? createSurface()
    surface = element
    const label = shares.t(KEY.clipSave)
    element.setAttribute('aria-label', label)
    element.textContent = label
    const { left, top } = positionOf(state.rect)
    element.style.left = `${Math.round(left)}px`
    element.style.top = `${Math.round(top)}px`
  }

  const readSelection = (): ClipSelectionState | null => {
    if (typeof document === 'undefined') return null
    const selection = document.getSelection()
    // ① 没有范围（也覆盖「宿主没有选区能力」的环境）：getRangeAt(0) 在这里会抛，先挡住。
    if (selection === null || selection.rangeCount === 0) return null
    // ② 无实际内容：折叠与纯空白都落到这里（折叠选区的 toString 必然为空）。
    const text = selection.toString().trim()
    if (text === '') return null

    const range = selection.getRangeAt(0)
    const points: Node[] = [range.startContainer, range.endContainer, range.commonAncestorContainer]
    // 判根：三个点都要在会话滚动容器内；根外选区一律不出（不拿 body 兜底）。
    if (points.some((node) => closestOf(node, CONVERSATION_SCROLL_SELECTOR) === null)) return null
    // 排除面：composer 座位、composer 卡片、插件自身 portal 节点。
    const excluded = [COMPOSER_SEAT_SELECTOR, COMPOSER_CARD_EXCLUSION_SELECTOR, PLUGIN_SURFACE_SELECTOR]
    if (points.some((node) => excluded.some((selector) => closestOf(node, selector) !== null))) return null

    const anchor = elementOf(range.commonAncestorContainer)
    const role = shares.resolveRole?.(anchor) ?? null
    return { rect: measureRect(range, anchor), text, role }
  }

  /** 重算：状态为空即摘浮标（不是隐藏）。 */
  const recompute = (): void => {
    if (disposed) return
    current = readSelection()
    if (current === null) {
      removeSurface()
      return
    }
    render(current)
  }

  /** 关浮标：清状态 + 摘节点；监听留着，实例仍可被下一次选区唤回。 */
  const dismiss = (): void => {
    current = null
    removeSurface()
  }

  const dispose = (): void => {
    if (disposed) return
    disposed = true
    if (typeof document !== 'undefined') {
      document.removeEventListener('selectionchange', recompute)
      document.removeEventListener('scroll', recompute, true)
    }
    removeSurface()
    current = null
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('selectionchange', recompute)
    document.addEventListener('scroll', recompute, true)
  }
  recompute()

  return { state: () => current, surface: () => surface, recompute, dismiss, dispose }
}

/** 剪藏挂载面：装配面交出的「建实例 + 回收」二元组（浮标与其提示面同生共死）。 */
export interface ClipActionMount {
  /** 摘监听、摘浮标、回收提示宿主；可重复调用。 */
  dispose(): void
}

/** 把剪藏挂载面挂进 `ctx.effect`，宿主卸载（或槽位重跑）时调用返回的 disposer。 */
export function registerClipAction(
  ctx: ClipActionEffectHost,
  mount: () => ClipActionMount,
  label = 'prompt-hub/clip-action',
): void {
  ctx.effect(() => {
    const mounted = mount()
    return () => {
      mounted.dispose()
    }
  }, label)
}
