/**
 * dsh-prompt-hub — 输入区浮层槽条目的锚点测量：只从探针元素读矩形，不查宿主私有标记、不读宿主 CSS 变量。
 *
 * @module dsh-prompt-hub/client/behaviors/panel-anchor
 */

/** 锚定矩形：面板定位与定宽所需的三项，全部来自探针元素的实测边界。 */
export interface PanelAnchorRect {
  /** 左边缘的视口横坐标。 */
  readonly left: number
  /** 探针宽度（面板与之同宽）。 */
  readonly width: number
  /** 上边缘的视口纵坐标（面板底边据此上移）。 */
  readonly top: number
}

/** 测量目标：由槽条目渲染的探针节点持有，缺失时 `current` 为 `null`。 */
export interface PanelAnchorTarget {
  readonly current: HTMLElement | null
}

/** 锚点对外面：一次读取 + 一份订阅，退订靠返回的函数。 */
export interface PanelAnchorApi {
  /** 读当前矩形；目标缺失、宽度不为正或数值非有限时返回 `null`。 */
  measure(): PanelAnchorRect | null
  /** 订阅目标、父容器、窗口与滚动变化，返回退订函数。 */
  subscribe(listener: (rect: PanelAnchorRect | null) => void): () => void
}

/** 建一个锚点实例。 */
export function createPanelAnchor(target: PanelAnchorTarget): PanelAnchorApi {
  const probe = (): HTMLElement | null => target?.current ?? null

  const measure = (): PanelAnchorRect | null => {
    const element = probe()
    if (element === null) return null
    const { left, top, width } = element.getBoundingClientRect()
    if (!Number.isFinite(left) || !Number.isFinite(top) || !Number.isFinite(width) || width <= 0) return null
    return { left, width, top }
  }

  const subscribe = (listener: (rect: PanelAnchorRect | null) => void): (() => void) => {
    if (typeof window === 'undefined') return (): void => {}

    let frame: number | null = null
    const schedule = (): void => {
      if (frame !== null) return
      frame = window.requestAnimationFrame(() => {
        frame = null
        listener(measure())
      })
    }

    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)

    // 观察探针与它的父容器：窗口缩放与父容器收展都经由这两层传到探针。
    let observer: ResizeObserver | null = null
    const element = probe()
    if (typeof ResizeObserver !== 'undefined' && element !== null) {
      observer = new ResizeObserver(schedule)
      observer.observe(element)
      const parent = element.parentElement
      if (parent !== null) observer.observe(parent)
    }

    return (): void => {
      observer?.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule, true)
      if (frame !== null) {
        window.cancelAnimationFrame(frame)
        frame = null
      }
    }
  }

  return { measure, subscribe }
}
