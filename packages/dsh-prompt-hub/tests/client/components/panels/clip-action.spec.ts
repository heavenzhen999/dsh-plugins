// @vitest-environment jsdom
/** clip-action.spec.ts — 选区监听与剪藏浮标：jsdom 的 `Range` 没有矩形能力，位置断言钉在元素矩形这条降级路径上。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  BADGE_HEIGHT,
  CLIP_ACTION_TEST_ID,
  COMPOSER_CARD_EXCLUSION_SELECTOR,
  COMPOSER_SEAT_SELECTOR,
  PLUGIN_SURFACE_ATTRIBUTE,
  PLUGIN_SURFACE_LAYER,
  createClipAction,
  positionOf,
  registerClipAction,
  type ClipActionHandle,
  type ClipSelectionState,
} from '../../../../src/client/components/panels/clip-action.ts'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

/** 本用例创建的浮标实例，逐例退订，避免监听跨例泄漏。 */
const live: ClipActionHandle[] = []

function makeAction(shares: Partial<Parameters<typeof createClipAction>[0]> = {}): ClipActionHandle {
  const action = createClipAction({ t: translate, ...shares })
  live.push(action)
  return action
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

  it('装配面把浮标挂进 ctx.effect，注销时一并摘监听', () => {
    const bodies: Array<() => (() => void) | void> = []
    const ctx = {
      effect: (body: () => (() => void) | void): undefined => {
        bodies.push(body)
        return undefined
      },
    }
    const action = makeAction()
    registerClipAction(ctx, () => ({ dispose: () => action.dispose() }))
    expect(bodies).toHaveLength(1)

    const dispose = (bodies[0] as () => (() => void) | void)()
    const { root, paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()

    dispose?.()
    expect(badge()).toBeNull()
    root.dispatchEvent(new Event('scroll'))
    expect(badge()).toBeNull()
  })

  it('注册面是挂载工厂的唯一调用方：注册时不建面，注销时把 dispose 转交（9.1 评审 I4）', () => {
    const bodies: Array<() => (() => void) | void> = []
    const labels: string[] = []
    const ctx = {
      effect: (body: () => (() => void) | void, label?: string): undefined => {
        bodies.push(body)
        labels.push(label ?? '')
        return undefined
      },
    }
    const dispose = vi.fn()
    const mount = vi.fn(() => ({ dispose }))

    registerClipAction(ctx, mount, 'prompt-hub/test-clip')

    expect(bodies).toHaveLength(1)
    expect(labels).toEqual(['prompt-hub/test-clip'])
    expect(mount).not.toHaveBeenCalled()

    const teardown = (bodies[0] as () => (() => void) | void)()
    expect(mount).toHaveBeenCalledTimes(1)
    expect(dispose).not.toHaveBeenCalled()
    teardown?.()
    expect(dispose).toHaveBeenCalledTimes(1)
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

describe('浮标落点：翻转、夹取与高度估算（8.1 评审 F-5）', () => {
  function rectOf(left: number, top: number, width: number, height: number) {
    return { left, top, right: left + width, bottom: top + height, width, height }
  }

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
