// @vitest-environment jsdom
/** clip-action.spec.ts — 选区监听与剪藏浮标：jsdom 的 `Range` 没有矩形能力，位置断言钉在元素矩形这条降级路径上。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import type { ClipAnchorDirection } from '../../../../src/shared/types/index.ts'
import {
  BADGE_HEIGHT,
  BADGE_WIDTH,
  CLIP_ACTION_TEST_ID,
  COMPOSER_CARD_EXCLUSION_SELECTOR,
  COMPOSER_SEAT_SELECTOR,
  PLUGIN_SURFACE_ATTRIBUTE,
  PLUGIN_SURFACE_LAYER,
  createClipAction,
  positionOf,
  type ClipActionHandle,
  type ClipSelectionRect,
  type ClipSelectionState,
} from '../../../../src/client/components/panels/clip-action.ts'
import { mountClipAction, type ClipActionMount } from '../../../../src/client/components/panels/clip-action-capture.ts'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

/** 本用例创建的浮标实例，逐例退订，避免监听跨例泄漏。 */
const live: ClipActionHandle[] = []
const liveMounts: ClipActionMount[] = []

function makeAction(shares: Partial<Parameters<typeof createClipAction>[0]> = {}): ClipActionHandle {
  const action = createClipAction({ t: translate, ...shares })
  live.push(action)
  return action
}

function makeMount(): ClipActionMount {
  const mount = mountClipAction({
    t: translate,
    create: () => Promise.reject(new Error('unused')),
    notify: () => {},
  })
  liveMounts.push(mount)
  return mount
}

/** 浮标节点；未渲染时为 `null`（实现不得用 `display:none` 留节点）。 */
function badge(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`[data-testid="${CLIP_ACTION_TEST_ID}"]`)
}

function makeConversation(): { root: HTMLElement; paragraph: HTMLElement } {
  const root = document.createElement('div')
  root.setAttribute('data-conversation-scroll', '')
  const paragraph = document.createElement('p')
  paragraph.textContent = '选中的聊天原文  '
  root.append(paragraph)
  document.body.append(root)
  return { root, paragraph }
}

/** 把元素的矩形钉成给定值（jsdom 的实测矩形恒为零，位置断言需要可控输入）。 */
function stubRect(element: Element, left: number, top: number, width: number, height: number): void {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }),
  })
}

function selectText(node: Text, start = 0, end = node.data.length): void {
  const selection = document.getSelection()
  if (selection === null) throw new Error('jsdom 未提供 selection')
  selection.removeAllRanges()
  const range = document.createRange()
  range.setStart(node, start)
  range.setEnd(node, end)
  selection.addRange(range)
  document.dispatchEvent(new Event('selectionchange'))
}

afterEach(() => {
  while (liveMounts.length > 0) liveMounts.pop()?.dispose()
  while (live.length > 0) live.pop()?.dispose()
  vi.restoreAllMocks()
  document.getSelection()?.removeAllRanges()
  document.body.innerHTML = ''
})

describe('剪藏浮标 · 选区判定', () => {
  it('根内选中文字时，浮标出现在选区矩形旁并 portal 到 body', () => {
    const action = makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)

    expect(badge()).toBeNull()

    selectText(paragraph.firstChild as Text)
    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).parentElement).toBe(document.body)

    expect((element as HTMLElement).tagName).toBe('BUTTON')
    expect((element as HTMLElement).getAttribute('aria-label')).toBe(zh[KEY.clipSave])
    expect((element as HTMLElement).textContent).toBe(zh[KEY.clipSave])

    expect((element as HTMLElement).style.left).toBe('40px')
    expect((element as HTMLElement).style.top).toBe('126px')

    expect(action.state()).toEqual({
      rect: { left: 40, top: 100, right: 160, bottom: 118, width: 120, height: 18 },
      text: '选中的聊天原文',
      role: null,
    })
  })

  it('composer 容器内的选中不出浮标', () => {
    const action = makeAction()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    const seat = document.createElement('div')
    seat.setAttribute('data-composer-seat', '')
    const draft = document.createElement('p')
    draft.textContent = '草稿里的文字'
    seat.append(draft)
    root.append(seat)
    stubRect(draft, 20, 500, 200, 24)

    selectText(draft.firstChild as Text)
    expect(badge()).toBeNull()
    expect(action.state()).toBeNull()
  })

  it('composer 卡片内的选中不出浮标', () => {
    const action = makeAction()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    const card = document.createElement('div')
    card.setAttribute('data-composer-card', '')
    const field = document.createElement('p')
    field.textContent = '卡片里的草稿'
    card.append(field)
    root.append(card)
    stubRect(field, 20, 500, 200, 24)

    selectText(field.firstChild as Text)
    expect(badge()).toBeNull()
    expect(action.state()).toBeNull()
  })

  it('插件自身 portal 节点内的选中不出浮标', () => {
    const action = makeAction()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    const surface = document.createElement('div')
    surface.setAttribute(PLUGIN_SURFACE_ATTRIBUTE, '')
    const owned = document.createElement('p')
    owned.textContent = '插件自己的浮层文字'
    surface.append(owned)
    root.append(surface)
    stubRect(owned, 10, 10, 50, 12)

    selectText(owned.firstChild as Text)
    expect(badge()).toBeNull()
    expect(action.state()).toBeNull()
  })

  it('根外的选区不出浮标（body 不是判根的兜底）', () => {
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    const outside = document.createElement('p')
    outside.textContent = '会话之外的文字'
    document.body.append(outside)
    stubRect(outside, 10, 10, 50, 12)

    selectText(outside.firstChild as Text)
    expect(badge()).toBeNull()
  })

  it('空选区（无范围 / 折叠 / 纯空白）都不出浮标，且不把节点留在 DOM 里', () => {
    const action = makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    const textNode = paragraph.firstChild as Text

    selectText(textNode)
    expect(badge()).not.toBeNull()
    document.getSelection()?.removeAllRanges()
    document.dispatchEvent(new Event('selectionchange'))
    expect(badge()).toBeNull()
    expect(action.state()).toBeNull()

    selectText(textNode, 2, 2)
    expect(badge()).toBeNull()

    const blank = document.createElement('p')
    blank.textContent = '   \n\t '
    paragraph.after(blank)
    selectText(blank.firstChild as Text)
    expect(badge()).toBeNull()
  })
})

describe('剪藏浮标 · 排除选择器自持', () => {
  it('两个 composer 排除选择器由本模块定义，取值与宿主标记一致', () => {
    expect(COMPOSER_SEAT_SELECTOR).toBe('[data-composer-seat]')
    expect(COMPOSER_CARD_EXCLUSION_SELECTOR).toBe('[data-composer-card]')
  })
})

describe('剪藏浮标 · 重算与回收', () => {
  it('滚动时按当前选区重算位置（派发在不冒泡的子节点上，只有捕获阶段能收到）', () => {
    makeAction()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()?.style.left).toBe('40px')

    stubRect(paragraph, 200, 300, 120, 18)
    root.dispatchEvent(new Event('scroll'))
    expect(badge()?.style.left).toBe('200px')
    expect(badge()?.style.top).toBe('326px')
  })

  it('浮标是可点击入口：点击把当前选区交回注入点', () => {
    const activations: ClipSelectionState[] = []
    makeAction({
      onActivate: (state) => {
        activations.push(state)
      },
      resolveRole: () => 'user',
    })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    ;(element as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(activations).toHaveLength(1)
    expect(activations[0]?.text).toBe('选中的聊天原文')
    expect(activations[0]?.role).toBe('user')
  })

  it('dispose 摘掉两个监听并移除浮标，之后不再重算', () => {
    const action = makeAction()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    action.dispose()
    expect(badge()).toBeNull()

    document.dispatchEvent(new Event('selectionchange'))
    root.dispatchEvent(new Event('scroll'))
    expect(badge()).toBeNull()
    expect(action.state()).toBeNull()

    action.recompute()
    expect(badge()).toBeNull()
  })

  it('mountClipAction 挂载后按选区出浮标，dispose 摘监听与浮标且不再响应', () => {
    const mount = makeMount()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    mount.dispose()
    expect(badge()).toBeNull()

    selectText(paragraph.firstChild as Text)
    root.dispatchEvent(new Event('scroll'))
    expect(badge()).toBeNull()

    expect(() => {
      mount.dispose()
    }).not.toThrow()
  })

  it('mountClipAction 由组合根门控挂载：挂载即响应选区，dispose 后重挂才恢复', () => {
    const first = makeMount()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    first.dispose()
    expect(badge()).toBeNull()

    const second = makeMount()
    expect(second.action).not.toBe(first.action)
    expect(badge()).not.toBeNull()

    second.dispose()
    expect(badge()).toBeNull()
  })

  it('dispose 把注册时那两个处理器从 document 上摘掉（同一引用、同一捕获标记）', () => {
    // 「dispose 之后不再重算」这一条被 `disposed` 标志佐着，摘不摘监听都绿；所以监听是否真的
    // 摘掉必须单独钉：删掉 dispose 里的 removeEventListener 两行，本用例必须变红。
    const added = vi.spyOn(document, 'addEventListener')
    const removed = vi.spyOn(document, 'removeEventListener')

    const action = makeAction()
    const listenerOf = (type: string): unknown => added.mock.calls.find(([eventType]) => eventType === type)?.[1]

    const selectionListener = listenerOf('selectionchange')
    const scrollListener = listenerOf('scroll')
    expect(selectionListener).toBeTypeOf('function')
    expect(scrollListener).toBeTypeOf('function')

    action.dispose()

    const removedOf = (type: string): unknown[] =>
      removed.mock.calls.filter(([eventType]) => eventType === type).map((call) => call.slice(0, call.length))
    expect(removedOf('selectionchange')).toEqual([['selectionchange', selectionListener]])
    // 滚动监听挂在捕获阶段：第三个参数必须一起对上，否则摘掉的是另一个登记。
    expect(removedOf('scroll')).toEqual([['scroll', scrollListener, true]])
  })
})

function rectOf(left: number, top: number, width: number, height: number): ClipSelectionRect {
  return { left, top, right: left + width, bottom: top + height, width, height }
}

describe('浮标落点：翻转、夹取与高度估算（8.1 评审 F-5）', () => {
  it('下方放得下：落在选区底边下方 8px，左缘对齐选区', () => {
    const rect = rectOf(120, 100, 200, 20)
    const { top, left } = positionOf(rect)
    expect(left).toBe(120)
    expect(top).toBe(100 + 20 + 8)
  })

  it('下方放不下：按一行高度估算翻到选区上方', () => {
    const viewportHeight = window.innerHeight
    const rect = rectOf(120, viewportHeight - 40, 200, 20)
    expect(rect.bottom + 8 + BADGE_HEIGHT).toBeGreaterThan(viewportHeight)
    const { top } = positionOf(rect)
    expect(top).toBe(rect.top - 8 - BADGE_HEIGHT)
  })

  it('恰好放得下时不翻转（边界取闭区间）', () => {
    const viewportHeight = window.innerHeight
    const rect = rectOf(120, viewportHeight - 8 - BADGE_HEIGHT - 20, 200, 20)
    expect(rect.bottom + 8 + BADGE_HEIGHT).toBe(viewportHeight)
    expect(positionOf(rect).top).toBe(rect.bottom + 8)
  })

  it('左缘与翻转后的上边缘都夹回视口内', () => {
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const { left, top } = positionOf(rectOf(-100, 0, 50, 10))
    expect(left).toBe(8)
    expect(top).toBeGreaterThanOrEqual(8)
    expect(top + BADGE_HEIGHT).toBeLessThanOrEqual(Math.max(8, viewportHeight - 8))
    expect(left).toBeLessThanOrEqual(Math.max(8, viewportWidth - 8))
  })

  it('浮标层级高于词库浮层（面板开着时提示也不被盖）', () => {
    expect(PLUGIN_SURFACE_LAYER).toBeGreaterThan(990)
  })
})

function rectBox(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect
}

describe('浮标落点 · 四向定位与视口回退', () => {
  const VIEWPORT = { width: 800, height: 600 }
  const BADGE = { width: 100, height: 30 }

  it('四向落点：down/up 左缘对齐选区，left/right 与选区上缘对齐（注入视口与浮标尺寸）', () => {
    const rect = rectOf(200, 200, 120, 20)
    expect(positionOf(rect, 'down', VIEWPORT, BADGE)).toEqual({ left: 200, top: 228 })
    expect(positionOf(rect, 'up', VIEWPORT, BADGE)).toEqual({ left: 200, top: 162 })
    expect(positionOf(rect, 'left', VIEWPORT, BADGE)).toEqual({ left: 92, top: 200 })
    expect(positionOf(rect, 'right', VIEWPORT, BADGE)).toEqual({ left: 328, top: 200 })
  })

  it('默认方向为向下：不传方向与显式 down 结果一致', () => {
    const rect = rectOf(200, 200, 120, 20)
    expect(positionOf(rect, undefined, VIEWPORT, BADGE)).toEqual({ left: 200, top: 228 })
    expect(positionOf(rect, undefined, VIEWPORT, BADGE)).toEqual(positionOf(rect, 'down', VIEWPORT, BADGE))
  })

  it('首选方向放不下时先尝试对侧：down↔up、left↔right', () => {
    expect(positionOf(rectOf(200, 560, 120, 20), 'down', VIEWPORT, BADGE)).toEqual({ left: 200, top: 522 })
    expect(positionOf(rectOf(200, 20, 120, 20), 'up', VIEWPORT, BADGE)).toEqual({ left: 200, top: 48 })
    expect(positionOf(rectOf(50, 200, 120, 20), 'left', VIEWPORT, BADGE)).toEqual({ left: 178, top: 200 })
    expect(positionOf(rectOf(650, 200, 120, 20), 'right', VIEWPORT, BADGE)).toEqual({ left: 542, top: 200 })
  })

  it('对侧也放不下时夹回视口并保持浮标完整可见', () => {
    const crampedWidth = { width: 180, height: 600 }
    const horizontal = positionOf(rectOf(30, 200, 120, 20), 'left', crampedWidth, BADGE)
    expect(horizontal).toEqual({ left: 8, top: 200 })
    expect(horizontal.left + BADGE.width).toBeLessThanOrEqual(crampedWidth.width)

    const crampedHeight = { width: 800, height: 110 }
    const vertical = positionOf(rectOf(200, 5, 120, 100), 'down', crampedHeight, BADGE)
    expect(vertical.top).toBe(72)
    expect(vertical.top + BADGE.height).toBeLessThanOrEqual(crampedHeight.height)
    expect(vertical.top).toBeGreaterThanOrEqual(0)

    const rightEdge = positionOf(rectOf(750, 100, 100, 20), 'down', VIEWPORT, BADGE)
    expect(rightEdge).toEqual({ left: 692, top: 128 })
  })

  it('不注入视口时取 window 尺寸；未注入浮标尺寸时用本地回退宽高', () => {
    const rect = rectOf(window.innerWidth - 20, 100, 10, 10)
    const { left, top } = positionOf(rect)
    expect(left).toBe(window.innerWidth - 8 - BADGE_WIDTH)
    expect(top).toBe(118)
  })

  it('返回整数像素', () => {
    const { left, top } = positionOf(
      { left: 10.4, top: 20.6, right: 40.6, bottom: 30.7, width: 30.2, height: 10.1 },
      'down',
      VIEWPORT,
      { width: 50.5, height: 20.5 },
    )
    expect(left).toBe(10)
    expect(top).toBe(39)
  })
})

describe('浮标渲染 · 实测尺寸与渲染调用兼容', () => {
  function spyBadgeSize(width: number, height: number): void {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement): DOMRect {
      if (this.getAttribute('data-testid') === CLIP_ACTION_TEST_ID) return rectBox(0, 0, width, height)
      return rectBox(0, 0, 0, 0)
    })
  }

  it('渲染时读取浮标实测宽高并传入定位：实测宽度参与右缘夹取', () => {
    spyBadgeSize(200, 44)
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, window.innerWidth - 60, 100, 40, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe(`${window.innerWidth - 8 - 200}px`)
    expect((element as HTMLElement).style.top).toBe('126px')
  })

  it('渲染时实测高度参与垂直回退：底部放不下时按实测高度翻到上方', () => {
    spyBadgeSize(96, 60)
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 100, 700, 120, 20)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe('100px')
    expect((element as HTMLElement).style.top).toBe(`${700 - 8 - 60}px`)
  })

  it('实测宽高为 0 时回落本地回退宽高常量', () => {
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, window.innerWidth - 20, 100, 10, 10)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe(`${window.innerWidth - 8 - BADGE_WIDTH}px`)
    expect((element as HTMLElement).style.top).toBe('118px')
  })

  it('实测不可用（读取尺寸抛错）时不阻断渲染并回落常量', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement): DOMRect {
      if (this.getAttribute('data-testid') === CLIP_ACTION_TEST_ID) throw new Error('measure failed')
      return rectBox(0, 0, 0, 0)
    })
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, window.innerWidth - 20, 100, 10, 10)
    expect(() => selectText(paragraph.firstChild as Text)).not.toThrow()

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe(`${window.innerWidth - 8 - BADGE_WIDTH}px`)
  })
})

describe('剪藏浮标 · 方向读取', () => {
  it('未提供 getDirection 时按默认方向 down 定位', () => {
    makeAction()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 300, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe('40px')
    expect((element as HTMLElement).style.top).toBe('326px')
  })

  it('getDirection 返回 up 时浮标落在选区上方', () => {
    makeAction({ getDirection: () => 'up' })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 300, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe('40px')
    expect((element as HTMLElement).style.top).toBe('264px')
  })

  it('getDirection 返回 right 时浮标落在选区右侧', () => {
    makeAction({ getDirection: () => 'right' })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 300, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe('168px')
    expect((element as HTMLElement).style.top).toBe('300px')
  })

  it('方向切换后 recompute 按新的 getDirection 重排已显示浮标', () => {
    let direction: ClipAnchorDirection = 'down'
    const action = makeAction({ getDirection: () => direction })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 200, 300, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()?.style.left).toBe('200px')
    expect(badge()?.style.top).toBe('326px')

    direction = 'up'
    action.recompute()
    expect(badge()?.style.left).toBe('200px')
    expect(badge()?.style.top).toBe('264px')

    direction = 'right'
    action.recompute()
    expect(badge()?.style.left).toBe('328px')
    expect(badge()?.style.top).toBe('300px')
  })
})
