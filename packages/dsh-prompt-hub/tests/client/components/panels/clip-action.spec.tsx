// @vitest-environment jsdom
/** clip-action.spec.tsx — 剪藏建档与反馈。 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ERROR_KEY_BY_CODE, KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  CLIP_ACTION_TEST_ID,
  type ClipSourceRole,
  type ClipSelectionState,
} from '../../../../src/client/components/panels/clip-action.ts'
import {
  CLIP_BODY_MAX_LENGTH,
  buildClipCapture,
  buildClipDraft,
  createClipCapture,
  mountClipAction,
  type ClipActionMount,
  type ClipActionMountShares,
  type ClipNotice,
  type ClipTextSelection,
} from '../../../../src/client/components/panels/clip-action-capture.ts'
import { CLIP_TOAST_TEST_ID, ClipActionToast } from '../../../../src/client/components/panels/clip-action-toast.tsx'
import type { PromptHubApiResult } from '../../../../src/client/behaviors/api.ts'
import { createClientShares } from '../../../../src/client/behaviors/shares.ts'
import { PROMPT_DISPLAY_TITLE_LENGTH, type PromptEntry } from '../../../../src/shared/prompt-entry.ts'
import type { CreatePromptRequest } from '../../../../src/shared/protocol.ts'
import type { ClipAnchorDirection } from '../../../../src/shared/types/index.ts'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

const CAPTURED_AT = '2026-11-14T06:30:00.000Z'

const ENTRY: PromptEntry = {
  id: 'e1',
  title: '选中的聊天原文',
  body: '选中的聊天原文',
  tags: [],
  createdAt: CAPTURED_AT,
  updatedAt: CAPTURED_AT,
}

interface ComposerSurfaces {
  readonly setDraft: ReturnType<typeof vi.fn>
  readonly openPanel: ReturnType<typeof vi.fn>
}

/** 本用例装配的剪藏实例，逐例回收，避免监听跨例泄漏。 */
const live: ClipActionMount[] = []

function badge(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`[data-testid="${CLIP_ACTION_TEST_ID}"]`)
}

function makeConversation(text = '选中的聊天原文  '): { root: HTMLElement; paragraph: HTMLElement } {
  const root = document.createElement('div')
  root.setAttribute('data-conversation-scroll', '')
  const paragraph = document.createElement('p')
  paragraph.textContent = text
  root.append(paragraph)
  document.body.append(root)
  return { root, paragraph }
}

/** 把元素矩形钉成给定值（jsdom 的实测矩形恒为零，浮标定位需要可控输入）。 */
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

function clickBadge(): void {
  const element = badge()
  if (element === null) throw new Error('浮标不在 DOM 里，点不到')
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

const RECT = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }

function selectionOf(text: string, role: ClipSourceRole = null): ClipSelectionState {
  return { rect: RECT, text, role }
}

function mountClip(extras: Record<string, unknown> = {}): {
  readonly mount: ClipActionMount
  readonly created: CreatePromptRequest[]
  readonly notices: ClipNotice[]
  readonly surfaces: ComposerSurfaces
} {
  const created: CreatePromptRequest[] = []
  const notices: ClipNotice[] = []
  const surfaces: ComposerSurfaces = { setDraft: vi.fn(), openPanel: vi.fn() }
  const shares = {
    t: translate,
    create: async (input: CreatePromptRequest): Promise<PromptHubApiResult<PromptEntry>> => {
      created.push(input)
      return { ok: true, value: ENTRY }
    },
    notify: (notice: ClipNotice): void => {
      notices.push(notice)
    },
    ...surfaces,
    ...extras,
  }
  const mount = mountClipAction(shares as unknown as ClipActionMountShares)
  live.push(mount)
  return { mount, created, notices, surfaces }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  while (live.length > 0) live.pop()?.dispose()
  act(() => {
    root?.unmount()
  })
  root = undefined
  container.remove()
  document.getSelection()?.removeAllRanges()
  document.body.innerHTML = ''
})

describe('剪藏建档 · 打包', () => {
  it('多行选中：标题取第一个有内容的行，正文为整段（未超阈值不截断）', () => {
    const draft = buildClipDraft('\n  第一行有内容  \n第二行不进行标题\n')
    expect(draft).not.toBeNull()
    expect(draft?.title).toBe('第一行有内容')
    expect(draft?.body).toBe('第一行有内容  \n第二行不进行标题')
    expect(draft?.truncated).toBe(false)
  })

  it('单行无换行：标题截到 40 码点，正文保持整行', () => {
    const line = '提示词'.repeat(30)
    const draft = buildClipDraft(line)
    expect(draft?.title).toBe(line.slice(0, PROMPT_DISPLAY_TITLE_LENGTH))
    expect(Array.from(draft?.title ?? '')).toHaveLength(PROMPT_DISPLAY_TITLE_LENGTH)
    expect(draft?.body).toBe(line)

    const emoji = buildClipDraft('😀'.repeat(60))
    expect(emoji?.title).toBe('😀'.repeat(PROMPT_DISPLAY_TITLE_LENGTH))
  })

  it('前置空行被整段修剪吃掉，标题仍取第一个有内容的行；全空白不建条目', () => {
    expect(buildClipDraft('   \n  首行内容  \r\n第二行')?.title).toBe('首行内容')
    expect(buildClipDraft('第一行\n\n第三行')?.title).toBe('第一行')
    expect(buildClipDraft('   \n\t \n  ')).toBeNull()
  })

  it('恰好 8000 码点不截断；超过则截前 8000 并标记截断', () => {
    const exact = 'a'.repeat(CLIP_BODY_MAX_LENGTH)
    const atLimit = buildClipDraft(exact)
    expect(atLimit?.truncated).toBe(false)
    expect(atLimit?.body).toBe(exact)

    const over = buildClipDraft('a'.repeat(CLIP_BODY_MAX_LENGTH + 1))
    expect(over?.truncated).toBe(true)
    expect(Array.from(over?.body ?? '')).toHaveLength(CLIP_BODY_MAX_LENGTH)

    const emoji = buildClipDraft('😀'.repeat(CLIP_BODY_MAX_LENGTH + 1))
    expect(emoji?.truncated).toBe(true)
    expect(emoji?.body).toBe('😀'.repeat(CLIP_BODY_MAX_LENGTH))
  })
})

describe('剪藏建档 · 来源标记', () => {
  it('source.capturedAt 取时钟（换时钟即换值），角色判得出时一并写入', () => {
    const composed = buildClipCapture(selectionOf('一句话', 'assistant'), () => new Date(CAPTURED_AT))
    expect(composed?.payload.source).toEqual({ role: 'assistant', capturedAt: CAPTURED_AT })

    const later = buildClipCapture(selectionOf('一句话', 'user'), () => new Date('2026-11-15T01:00:00.000Z'))
    expect(later?.payload.source).toEqual({ role: 'user', capturedAt: '2026-11-15T01:00:00.000Z' })
  })

  it('角色判不出时 source 里没有 role 键（不写 undefined、不猜一个）', () => {
    const composed = buildClipCapture(selectionOf('一句话', null), () => new Date(CAPTURED_AT))
    expect(composed?.payload.source).toBeDefined()
    expect(composed?.payload.source !== undefined && 'role' in composed.payload.source).toBe(false)
    expect(composed?.payload.source?.capturedAt).toBe(CAPTURED_AT)
  })

  it('载荷只有标题、正文与来源三键（标签不预填）', () => {
    const composed = buildClipCapture(selectionOf('一句话', 'user'), () => new Date(CAPTURED_AT))
    expect(Object.keys(composed?.payload ?? {}).sort()).toEqual(['body', 'source', 'title'])
  })

  it('空白选区不产出载荷（不建空条目）', () => {
    expect(buildClipCapture(selectionOf('   \n\t ', null), () => new Date(CAPTURED_AT))).toBeNull()
  })

  it('buildClipCapture 接受文本与角色入参（无矩形）并保留角色与采集时间', () => {
    const selection: ClipTextSelection = { text: '一句话', role: 'assistant' }
    const composed = buildClipCapture(selection, () => new Date(CAPTURED_AT))
    expect(composed?.payload.title).toBe('一句话')
    expect(composed?.payload.body).toBe('一句话')
    expect(composed?.payload.source).toEqual({ role: 'assistant', capturedAt: CAPTURED_AT })
  })
})

describe('剪藏建档 · 保存与反馈', () => {
  it('点浮标即建档：载荷含来源、给成功提示、清选区、关浮标，且不开面板不改草稿', async () => {
    const { created, notices, surfaces } = mountClip({ now: () => new Date(CAPTURED_AT) })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()).not.toBeNull()
    expect(document.getSelection()?.rangeCount).toBe(1)

    clickBadge()
    await vi.waitFor(() => {
      expect(notices).toHaveLength(1)
    })

    expect(created).toHaveLength(1)
    expect(created[0]?.body).toBe('选中的聊天原文')
    expect(created[0]?.title).toBe('选中的聊天原文')
    expect(created[0]?.source?.capturedAt).toBe(CAPTURED_AT)

    expect(notices[0]?.tone).toBe('success')
    expect(notices[0]?.message).toBe(zh[KEY.clipSaved])
    expect(notices[0]?.hint).toBeUndefined()

    expect(document.getSelection()?.rangeCount).toBe(0)
    expect(badge()).toBeNull()

    expect(surfaces.openPanel).not.toHaveBeenCalled()
    expect(surfaces.setDraft).not.toHaveBeenCalled()
  })

  it('超 8000 码点：只存前 8000，并在提示里带上截断说明', async () => {
    const { created, notices } = mountClip()
    const long = '长'.repeat(CLIP_BODY_MAX_LENGTH + 5)
    const { paragraph } = makeConversation(long)
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    clickBadge()
    await vi.waitFor(() => {
      expect(notices).toHaveLength(1)
    })

    expect(Array.from(created[0]?.body ?? '')).toHaveLength(CLIP_BODY_MAX_LENGTH)
    expect(created[0]?.title).toBe('长'.repeat(PROMPT_DISPLAY_TITLE_LENGTH))
    expect(notices[0]?.tone).toBe('success')
    expect(notices[0]?.message).toBe(zh[KEY.clipSaved])
    expect(notices[0]?.hint).toBe(zh[KEY.clipTruncated])
  })

  it('保存失败：不关浮标、不清选区，给可读错误文案', async () => {
    const failure: PromptHubApiResult<PromptEntry> = {
      ok: false,
      error: { kind: 'write-failed', code: 'store-write-failed', key: ERROR_KEY_BY_CODE['store-write-failed'] },
    }
    const { notices } = mountClip({ create: async () => failure })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    clickBadge()
    await vi.waitFor(() => {
      expect(notices).toHaveLength(1)
    })

    expect(notices[0]?.tone).toBe('error')
    expect(notices[0]?.message).toBe(zh[ERROR_KEY_BY_CODE['store-write-failed']])

    expect(badge()).not.toBeNull()
    expect(document.getSelection()?.rangeCount).toBe(1)
  })

  it('同一选区在飞期间连点两次只建一条', async () => {
    const created: CreatePromptRequest[] = []
    let release: ((value: PromptHubApiResult<PromptEntry>) => void) | undefined
    const { notices } = mountClip({
      create: (input: CreatePromptRequest) => {
        created.push(input)
        return new Promise<PromptHubApiResult<PromptEntry>>((resolve) => {
          release = resolve
        })
      },
    })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    clickBadge()
    clickBadge()
    await vi.waitFor(() => {
      expect(created).toHaveLength(1)
    })
    expect(created).toHaveLength(1)

    release?.({ ok: true, value: ENTRY })
    await vi.waitFor(() => {
      expect(badge()).toBeNull()
    })
    expect(notices).toHaveLength(1)
  })

  it('时钟缺省时取真实时间（不是写死常量）', async () => {
    const { created, notices } = mountClip()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    clickBadge()
    await vi.waitFor(() => {
      expect(notices).toHaveLength(1)
    })

    const capturedAt = created[0]?.source?.capturedAt ?? ''
    expect(capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    expect(Math.abs(Date.now() - new Date(capturedAt).getTime())).toBeLessThan(60_000)
  })
})

describe('剪藏建档 · ClipTextSelection 公共入参', () => {
  it('createClipCapture.save 以文本与角色入参建档：成功提示、清选区、关浮标与刷新', async () => {
    const created: CreatePromptRequest[] = []
    const notices: ClipNotice[] = []
    const onSaved = vi.fn()
    const clearSelection = vi.fn()
    const dismiss = vi.fn()
    const capture = createClipCapture({
      create: async (input: CreatePromptRequest): Promise<PromptHubApiResult<PromptEntry>> => {
        created.push(input)
        return { ok: true, value: ENTRY }
      },
      notify: (notice: ClipNotice): void => {
        notices.push(notice)
      },
      t: translate,
      now: () => new Date(CAPTURED_AT),
      clearSelection,
      dismiss,
      onSaved,
    })
    const selection: ClipTextSelection = { text: '  一句话\n第二行  ', role: 'user' }
    const outcome = await capture.save(selection)

    expect(outcome).toEqual({ ok: true, entry: ENTRY, truncated: false })
    expect(created).toHaveLength(1)
    expect(created[0]?.title).toBe('一句话')
    expect(created[0]?.body).toBe('一句话\n第二行')
    expect(created[0]?.source).toEqual({ role: 'user', capturedAt: CAPTURED_AT })
    expect(notices).toEqual([{ tone: 'success', message: zh[KEY.clipSaved] }])
    expect(clearSelection).toHaveBeenCalledTimes(1)
    expect(dismiss).toHaveBeenCalledTimes(1)
    expect(onSaved).toHaveBeenCalledWith(ENTRY)
  })
})

describe('剪藏浮标 · 手势', () => {
  it('mousedown 阶段 preventDefault（真浏览器里 mousedown 会先折叠选区）', () => {
    mountClip()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 100, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    element?.dispatchEvent(down)

    expect(down.defaultPrevented).toBe(true)
    expect(badge()).not.toBeNull()
  })
})

describe('剪藏浮标 · 网页挂载方向读取', () => {
  it('未提供 getDirection 时网页浮标按默认方向 down 定位', () => {
    mountClip()
    const { paragraph } = makeConversation()
    stubRect(paragraph, 40, 300, 120, 18)
    selectText(paragraph.firstChild as Text)

    const element = badge()
    expect(element).not.toBeNull()
    expect((element as HTMLElement).style.left).toBe('40px')
    expect((element as HTMLElement).style.top).toBe('326px')
  })

  it('mountClipAction 把 getDirection 贯穿到浮标，方向切换后 recompute 按新方向重排', () => {
    let direction: ClipAnchorDirection = 'down'
    const { mount } = mountClip({ getDirection: () => direction })
    const { paragraph } = makeConversation()
    stubRect(paragraph, 200, 300, 120, 18)
    selectText(paragraph.firstChild as Text)
    expect(badge()?.style.left).toBe('200px')
    expect(badge()?.style.top).toBe('326px')

    direction = 'up'
    mount.action.recompute()
    expect(badge()?.style.left).toBe('200px')
    expect(badge()?.style.top).toBe('264px')
  })
})

describe('剪藏提示 · 渲染', () => {
  it('成功提示按 status 渲染，截断说明与主文案同屏', () => {
    act(() => {
      root?.render(
        <ClipActionToast notice={{ tone: 'success', message: zh[KEY.clipSaved], hint: zh[KEY.clipTruncated] }} />,
      )
    })
    const node = container.querySelector<HTMLElement>(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)
    expect(node?.getAttribute('role')).toBe('status')
    expect(node?.textContent).toContain(zh[KEY.clipSaved])
    expect(node?.textContent).toContain(zh[KEY.clipTruncated])
  })

  it('错误提示按 alert 渲染；没有提示时不渲染任何节点', () => {
    act(() => {
      root?.render(<ClipActionToast notice={{ tone: 'error', message: zh[KEY.errorNetwork] }} />)
    })
    expect(container.querySelector<HTMLElement>(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)?.getAttribute('role')).toBe(
      'alert',
    )

    act(() => {
      root?.render(<ClipActionToast notice={null} />)
    })
    expect(container.querySelector(`[data-testid="${CLIP_TOAST_TEST_ID}"]`)).toBeNull()
  })
})

describe('建档成功的收尾不碰面板与草稿（8.2 评审 F-3：接真实通道后的鉴别力）', () => {
  it('同一面板状态与同一数据适配器上：保存成功后未打开面板、未开表单、未改筛选，只刷新了词库', async () => {
    const calls: Array<{ readonly url: string; readonly method: string }> = []
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : String(input)
      calls.push({ url, method: init?.method ?? 'GET' })
      if (init?.method === 'POST') {
        return Promise.resolve(
          new Response(JSON.stringify({ entry: ENTRY }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(
        new Response(JSON.stringify({ entries: [ENTRY] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
    })

    const shares = createClientShares()
    const notices: ClipNotice[] = []
    const mount = mountClipAction({
      create: (input) => shares.api.create(input),
      notify: (notice) => notices.push(notice),
      t: translate,
      onSaved: () => {
        void shares.refresh()
      },
    })

    const outcome = await mount.capture.save({
      rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
      text: '选中的聊天原文',
      role: null,
    })

    expect(outcome.ok).toBe(true)
    // `onSaved` 触发的刷新是异步的：等它落定再断言状态（否则断的是刷新之前那一帧）。
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(notices.map((notice) => notice.message)).toEqual([translate(KEY.clipSaved)])
    const state = shares.sessionOf('session-a').state
    expect(state.getSnapshot().open).toBe(false)
    expect(state.getSnapshot().form).toBeNull()
    expect(state.getSnapshot().filter).toEqual({ query: '', tags: [] })
    expect(state.getSnapshot().entries.map((entry) => entry.id)).toEqual(['e1'])
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1)
    expect(calls.some((call) => call.url.includes('/polish'))).toBe(false)

    mount.dispose()
    vi.unstubAllGlobals()
  })
})
