// @vitest-environment jsdom
/** panel-anchor.spec.ts — 槽条目探针元素的矩形透传、无效几何与订阅退订。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPanelAnchor, type PanelAnchorTarget } from '../../../src/client/behaviors/panel-anchor.ts'

/** 探针实测矩形：与 jsdom 的零值区分开，才能证明取的是实测而非零宽。 */
const PROBE_BOX = { left: 120, width: 640, top: 300 }

/** 夹具：探针挂在容器里（面板随窗口缩放、侧栏收展与滚动容器滚动更新都靠这两层）。 */
let container: HTMLElement | null = null

let probe: HTMLElement | null = null

/** 探针当前矩形；用例改它来模拟卡片宽度/位置变化。 */
let probeBox: { left: number; width: number; top: number } = { ...PROBE_BOX }

let frames = new Map<number, FrameRequestCallback>()

let nextFrameHandle = 0

class FakeResizeObserver implements ResizeObserver {
  static instances: FakeResizeObserver[] = []

  readonly observed: Element[] = []

  disconnected = false

  readonly #notify: ResizeObserverCallback

  constructor(notify: ResizeObserverCallback) {
    this.#notify = notify
    FakeResizeObserver.instances.push(this)
  }

  observe(target: Element): void {
    this.observed.push(target)
  }

  unobserve(): void {}

  disconnect(): void {
    this.disconnected = true
  }

  emit(): void {
    if (this.disconnected) return
    this.#notify([], this)
  }

  static get last(): FakeResizeObserver {
    const instance = FakeResizeObserver.instances.at(-1)
    if (instance === undefined) throw new Error('ResizeObserver 从未被构造')
    return instance
  }
}

/** 探针节点本身的引用：每次读当前夹具，目标元素被换掉时也能取到新的。 */
function probeTarget(): PanelAnchorTarget {
  return { current: probe }
}

function flushFrames(): void {
  const pending = [...frames.values()]
  frames.clear()
  for (const notify of pending) notify(0)
}

function boxOf(box: { left: number; width: number; top: number }): DOMRect {
  return {
    x: box.left,
    y: box.top,
    left: box.left,
    top: box.top,
    right: box.left + box.width,
    bottom: box.top + 32,
    width: box.width,
    height: 32,
    toJSON: () => ({}),
  } as DOMRect
}

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  probe = document.createElement('div')
  container.append(probe)
  document.body.append(container)

  probeBox = { ...PROBE_BOX }
  frames = new Map()
  nextFrameHandle = 0
  FakeResizeObserver.instances = []

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element): DOMRect {
    return boxOf(this === probe ? probeBox : { left: 0, width: 0, top: 0 })
  })

  vi.stubGlobal('requestAnimationFrame', (notify: FrameRequestCallback): number => {
    nextFrameHandle += 1
    frames.set(nextFrameHandle, notify)
    return nextFrameHandle
  })
  vi.stubGlobal('cancelAnimationFrame', (handle: number): void => {
    frames.delete(handle)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  container = null
  probe = null
})

describe('createPanelAnchor', () => {
  it('按探针元素的实测矩形透传左边缘、宽度与上沿', () => {
    const anchor = createPanelAnchor(probeTarget())

    expect(anchor.measure()).toEqual({ left: 120, width: 640, top: 300 })

    // 卡片宽度/位置变了，下一次测量跟到新值：宽度唯一来源仍是探针本身。
    probeBox = { left: 60, width: 800, top: 280 }
    expect(anchor.measure()).toEqual({ left: 60, width: 800, top: 280 })
  })

  it('目标元素缺失时返回 null 且不抛错', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const anchor = createPanelAnchor({ current: null })

    expect(() => anchor.measure()).not.toThrow()
    expect(anchor.measure()).toBeNull()

    const listener = vi.fn()
    const unsubscribe = anchor.subscribe(listener)
    expect(FakeResizeObserver.instances).toHaveLength(0)

    window.dispatchEvent(new Event('resize'))
    flushFrames()
    expect(listener).toHaveBeenCalledExactlyOnceWith(null)

    unsubscribe()
  })

  it('宽度不大于 0 时返回 null', () => {
    const anchor = createPanelAnchor(probeTarget())

    probeBox = { left: 120, width: 0, top: 300 }
    expect(anchor.measure()).toBeNull()

    probeBox = { left: 120, width: -8, top: 300 }
    expect(anchor.measure()).toBeNull()
  })

  it('任一数值非有限时返回 null', () => {
    const anchor = createPanelAnchor(probeTarget())

    probeBox = { left: 120, width: Number.NaN, top: 300 }
    expect(anchor.measure()).toBeNull()

    probeBox = { left: 120, width: Number.POSITIVE_INFINITY, top: 300 }
    expect(anchor.measure()).toBeNull()

    probeBox = { left: Number.NaN, width: 640, top: 300 }
    expect(anchor.measure()).toBeNull()

    probeBox = { left: 120, width: 640, top: Number.NaN }
    expect(anchor.measure()).toBeNull()
  })

  it('订阅目标是探针与它的父容器，窗口缩放与捕获阶段滚动合帧只回调一次', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const anchor = createPanelAnchor(probeTarget())
    const listener = vi.fn()
    const unsubscribe = anchor.subscribe(listener)

    // 两层都要观察：探针跟着卡片走，父容器收展/折行时探针自身矩形未必先变。
    expect(FakeResizeObserver.last.observed).toEqual([probe, container])

    window.dispatchEvent(new Event('resize'))
    // 滚动容器上的不冒泡 scroll：只有捕获阶段监听能收到（证明真按捕获注册）。
    container?.dispatchEvent(new Event('scroll'))
    FakeResizeObserver.last.emit()
    expect(listener).not.toHaveBeenCalled()
    expect(frames.size).toBe(1)

    flushFrames()
    expect(listener).toHaveBeenCalledExactlyOnceWith({ left: 120, width: 640, top: 300 })

    probeBox = { left: 60, width: 800, top: 280 }
    window.dispatchEvent(new Event('resize'))
    flushFrames()
    expect(listener).toHaveBeenCalledTimes(2)
    expect(listener).toHaveBeenLastCalledWith({ left: 60, width: 800, top: 280 })

    unsubscribe()
  })

  it('退订后断开观察器、摘掉窗口监听并取消挂起的帧回调', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const anchor = createPanelAnchor(probeTarget())
    const listener = vi.fn()
    const unsubscribe = anchor.subscribe(listener)

    const observer = FakeResizeObserver.last
    expect(observer.observed).toEqual([probe, container])

    // 先排一个挂起帧，再退订：该帧必须被取消，不能追着已退订的订阅回调。
    window.dispatchEvent(new Event('resize'))
    expect(frames.size).toBe(1)
    unsubscribe()
    expect(observer.disconnected).toBe(true)
    expect(frames.size).toBe(0)

    observer.emit()
    window.dispatchEvent(new Event('resize'))
    container?.dispatchEvent(new Event('scroll'))
    flushFrames()
    expect(listener).not.toHaveBeenCalled()
  })

  it('ResizeObserver 缺失时不抛错，退化为窗口缩放重测', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const anchor = createPanelAnchor(probeTarget())
    const listener = vi.fn()
    const unsubscribe = anchor.subscribe(listener)

    expect(FakeResizeObserver.instances).toHaveLength(0)

    probeBox = { left: 10, width: 500, top: 200 }
    window.dispatchEvent(new Event('resize'))
    flushFrames()
    expect(listener).toHaveBeenCalledExactlyOnceWith({ left: 10, width: 500, top: 200 })

    unsubscribe()
  })
})
