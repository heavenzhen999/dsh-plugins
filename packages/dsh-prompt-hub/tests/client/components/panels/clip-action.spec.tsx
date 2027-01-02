// @vitest-environment jsdom
/** clip-action.spec.tsx — 剪藏建档引擎：打包、来源、保存反馈与提示渲染。 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ERROR_KEY_BY_CODE, KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  CLIP_BODY_MAX_LENGTH,
  buildClipCapture,
  buildClipDraft,
  createClipCapture,
  type ClipCaptureShares,
  type ClipNotice,
  type ClipTextSelection,
} from '../../../../src/client/components/panels/clip-action-capture.ts'
import { CLIP_TOAST_TEST_ID, ClipActionToast } from '../../../../src/client/components/panels/clip-action-toast.tsx'
import type { PromptHubApiResult } from '../../../../src/client/behaviors/api.ts'
import { createClientShares } from '../../../../src/client/behaviors/shares.ts'
import { PROMPT_DISPLAY_TITLE_LENGTH, type PromptEntry } from '../../../../src/shared/prompt-entry.ts'
import type { CreatePromptRequest } from '../../../../src/shared/protocol.ts'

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

const SELECTED_TEXT = '选中的聊天原文'

function selectionOf(text: string, role: ClipTextSelection['role'] = null): ClipTextSelection {
  return { text, role }
}

/** 造一份静态选区：引擎若仍自行清选区，这里会观察到 range 被清空。 */
function seedSelection(): Text {
  const paragraph = document.createElement('p')
  const text = document.createTextNode(SELECTED_TEXT)
  paragraph.append(text)
  document.body.append(paragraph)
  const selection = document.getSelection()
  if (selection === null) throw new Error('jsdom 未提供 selection')
  selection.removeAllRanges()
  const range = document.createRange()
  range.selectNodeContents(paragraph)
  selection.addRange(range)
  return text
}

interface CaptureSetup {
  readonly created: CreatePromptRequest[]
  readonly notices: ClipNotice[]
  readonly onSaved: ReturnType<typeof vi.fn>
  readonly capture: ReturnType<typeof createClipCapture>
}

function setupCapture(extras: Partial<ClipCaptureShares> = {}): CaptureSetup {
  const created: CreatePromptRequest[] = []
  const notices: ClipNotice[] = []
  const onSaved = vi.fn()
  const capture = createClipCapture({
    create: async (input: CreatePromptRequest): Promise<PromptHubApiResult<PromptEntry>> => {
      created.push(input)
      return { ok: true, value: ENTRY }
    },
    notify: (notice: ClipNotice): void => {
      notices.push(notice)
    },
    t: translate,
    onSaved,
    ...extras,
  })
  return { created, notices, onSaved, capture }
}

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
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
})

describe('剪藏建档 · 保存与反馈', () => {
  it('成功：载荷含来源与采集时间、给成功提示、刷新词库，且不自行清选区', async () => {
    const { created, notices, onSaved, capture } = setupCapture({ now: () => new Date(CAPTURED_AT) })
    seedSelection()

    const outcome = await capture.save(selectionOf(`  ${SELECTED_TEXT}\n第二行  `, 'user'))

    expect(outcome).toEqual({ ok: true, entry: ENTRY, truncated: false })
    expect(created).toHaveLength(1)
    expect(created[0]?.title).toBe(SELECTED_TEXT)
    expect(created[0]?.body).toBe(`${SELECTED_TEXT}\n第二行`)
    expect(created[0]?.source).toEqual({ role: 'user', capturedAt: CAPTURED_AT })
    expect(notices).toEqual([{ tone: 'success', message: zh[KEY.clipSaved] }])
    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(onSaved).toHaveBeenCalledWith(ENTRY)

    // 收尾归动作组件（宿主 clearSelection/dismiss），引擎保留选区与入口。
    expect(document.getSelection()?.rangeCount).toBe(1)
    expect(document.getSelection()?.toString()).toBe(SELECTED_TEXT)
  })

  it('超 8000 码点：只存前 8000，并在提示里带上截断说明', async () => {
    const { created, notices, capture } = setupCapture({ now: () => new Date(CAPTURED_AT) })
    const long = '长'.repeat(CLIP_BODY_MAX_LENGTH + 5)

    const outcome = await capture.save(selectionOf(long, 'assistant'))

    expect(Array.from(created[0]?.body ?? '')).toHaveLength(CLIP_BODY_MAX_LENGTH)
    expect(created[0]?.title).toBe('长'.repeat(PROMPT_DISPLAY_TITLE_LENGTH))
    expect(notices).toEqual([{ tone: 'success', message: zh[KEY.clipSaved], hint: zh[KEY.clipTruncated] }])
    expect(outcome).toEqual({ ok: true, entry: ENTRY, truncated: true })
  })

  it('失败：给可读错误文案、返回 error 键，保留选区且不建条目', async () => {
    const failure: PromptHubApiResult<PromptEntry> = {
      ok: false,
      error: { kind: 'write-failed', code: 'store-write-failed', key: ERROR_KEY_BY_CODE['store-write-failed'] },
    }
    const { created, notices, onSaved, capture } = setupCapture({ create: async () => failure })
    seedSelection()

    const outcome = await capture.save(selectionOf(SELECTED_TEXT, null))

    expect(outcome).toEqual({ ok: false, error: { key: ERROR_KEY_BY_CODE['store-write-failed'] } })
    expect(created).toEqual([])
    expect(notices).toEqual([{ tone: 'error', message: zh[ERROR_KEY_BY_CODE['store-write-failed']] }])
    expect(onSaved).not.toHaveBeenCalled()
    expect(document.getSelection()?.rangeCount).toBe(1)
  })

  it('空白文本：只给警告提示，不建条目、不刷新', async () => {
    const { created, notices, onSaved, capture } = setupCapture()

    const outcome = await capture.save(selectionOf('   \n\t ', null))

    expect(outcome.ok).toBe(false)
    expect(created).toEqual([])
    expect(notices).toEqual([{ tone: 'warning', message: zh[KEY.clipNoSelection] }])
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('在飞期间连点两次只建一条（共用同一次请求）', async () => {
    const created: CreatePromptRequest[] = []
    let release: ((value: PromptHubApiResult<PromptEntry>) => void) | undefined
    const { notices, capture } = setupCapture({
      create: (input: CreatePromptRequest) => {
        created.push(input)
        return new Promise<PromptHubApiResult<PromptEntry>>((resolve) => {
          release = resolve
        })
      },
    })

    const first = capture.save(selectionOf(SELECTED_TEXT, null))
    const second = capture.save(selectionOf(SELECTED_TEXT, null))
    await vi.waitFor(() => {
      expect(created).toHaveLength(1)
    })
    expect(second).toBe(first)

    release?.({ ok: true, value: ENTRY })
    await expect(first).resolves.toEqual({ ok: true, entry: ENTRY, truncated: false })
    expect(created).toHaveLength(1)
    expect(notices).toHaveLength(1)
  })

  it('时钟缺省时取真实时间（不是写死常量）', async () => {
    const { created, capture } = setupCapture()

    await capture.save(selectionOf(SELECTED_TEXT, null))

    const capturedAt = created[0]?.source?.capturedAt ?? ''
    expect(capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    expect(Math.abs(Date.now() - new Date(capturedAt).getTime())).toBeLessThan(60_000)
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

describe('建档成功的收尾不碰面板与草稿', () => {
  it('接真实通道后：保存成功未打开面板、未开表单、未改筛选，只刷新了词库', async () => {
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
    const capture = createClipCapture({
      create: (input) => shares.api.create(input),
      notify: (notice) => notices.push(notice),
      t: translate,
      onSaved: () => {
        void shares.refresh()
      },
    })

    const outcome = await capture.save(selectionOf(SELECTED_TEXT, null))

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

    vi.unstubAllGlobals()
  })
})
