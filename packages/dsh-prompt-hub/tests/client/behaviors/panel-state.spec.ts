import { describe, expect, it, vi } from 'vitest'
import type { PromptHubDegrade } from '../../../src/client/behaviors/api.ts'
import {
  createPanelLibrary,
  createPanelState,
  createSessionPanelState,
} from '../../../src/client/behaviors/panel-state.ts'
import type { PromptEntry } from '../../../src/shared/prompt-entry.ts'

const EMPTY = { query: '', tags: [] }

const ENTRY: PromptEntry = {
  id: '8f1d1c62-0000-4000-8000-000000000001',
  title: '提交前检查',
  body: '跑一遍门禁再提交',
  tags: ['review'],
  createdAt: '2026-12-17T00:00:00.000Z',
  updatedAt: '2026-12-17T00:00:00.000Z',
}

const DEGRADED: PromptHubDegrade = {
  kind: 'degraded',
  reason: 'corrupt',
  path: '/tmp/prompts.json',
  key: 'empty.corrupt',
}

describe('初始态', () => {
  it('默认关闭且筛选为空：快照含开合、筛选、表单目标、词库与降级（9.1 评审 S3）', () => {
    const state = createPanelState()

    expect(state.getSnapshot()).toMatchObject({ open: false, filter: EMPTY, form: null, entries: [], degraded: null })
  })
})

describe('开合', () => {
  it('setOpen(true) 换快照并通知订阅者一次', () => {
    const state = createPanelState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.setOpen(true)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(state.getSnapshot().open).toBe(true)
  })

  it('同一开合值重复写入不通知，快照引用不变', () => {
    const state = createPanelState()
    const listener = vi.fn()
    state.subscribe(listener)
    const before = state.getSnapshot()

    state.setOpen(false)

    expect(listener).not.toHaveBeenCalled()
    expect(state.getSnapshot()).toBe(before)
  })

  it('关闭再开启回落为一次各自的通知', () => {
    const state = createPanelState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.setOpen(true)
    state.setOpen(false)

    expect(listener).toHaveBeenCalledTimes(2)
    expect(state.getSnapshot().open).toBe(false)
  })
})

describe('筛选', () => {
  it('setQuery 写入搜索词并通知一次', () => {
    const state = createPanelState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.setQuery('commit')

    expect(listener).toHaveBeenCalledTimes(1)
    expect(state.getSnapshot().filter.query).toBe('commit')
  })

  it('同一搜索词重复写入不通知', () => {
    const state = createPanelState()
    state.setQuery('commit')
    const listener = vi.fn()
    state.subscribe(listener)

    state.setQuery('commit')

    expect(listener).not.toHaveBeenCalled()
  })

  it('toggleTag 首次选中、再次调用取消', () => {
    const state = createPanelState()

    state.toggleTag('writing')
    expect(state.getSnapshot().filter.tags).toEqual(['writing'])

    state.toggleTag('writing')
    expect(state.getSnapshot().filter.tags).toEqual([])
  })

  it('多个标签按点击顺序累积，且不改写先前拿到的快照', () => {
    const state = createPanelState()
    const first = state.getSnapshot()

    state.toggleTag('writing')
    state.toggleTag('review')

    expect(state.getSnapshot().filter.tags).toEqual(['writing', 'review'])
    expect(first.filter.tags).toEqual([])
  })

  it('toggleTag 只动标签，不覆盖已有的搜索词', () => {
    const state = createPanelState()
    state.setQuery('commit')

    state.toggleTag('writing')

    expect(state.getSnapshot().filter).toEqual({ query: 'commit', tags: ['writing'] })
  })

  it('clearFilter 清空搜索词与标签，但不动开合', () => {
    const state = createPanelState()
    state.setOpen(true)
    state.setQuery('commit')
    state.toggleTag('writing')

    state.clearFilter()

    expect(state.getSnapshot()).toMatchObject({ open: true, filter: EMPTY, form: null })
  })

  it('已经是空筛选时 clearFilter 不再通知', () => {
    const state = createPanelState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.clearFilter()

    expect(listener).not.toHaveBeenCalled()
  })
})

describe('订阅', () => {
  it('多个订阅者各收一次，退订者之后不再收到', () => {
    const state = createPanelState()
    const kept = vi.fn()
    const dropped = vi.fn()
    state.subscribe(kept)
    const unsubscribe = state.subscribe(dropped)

    state.setOpen(true)
    unsubscribe()
    state.setOpen(false)

    expect(kept).toHaveBeenCalledTimes(2)
    expect(dropped).toHaveBeenCalledTimes(1)
  })

  it('筛选变化同样走订阅，开合不受影响', () => {
    const state = createPanelState()
    state.setOpen(true)
    const listener = vi.fn()
    state.subscribe(listener)

    state.setQuery('commit')

    expect(listener).toHaveBeenCalledTimes(1)
    expect(state.getSnapshot().open).toBe(true)
  })
})

describe('共享库', () => {
  it('新建的库为空词库且无降级标记', () => {
    expect(createPanelLibrary().read()).toEqual({ entries: [], degraded: null })
  })

  it('write 写入词库与降级后 read 返回该份数据并通知一次', () => {
    const library = createPanelLibrary()
    const listener = vi.fn()
    library.subscribe(listener)

    library.write([ENTRY], DEGRADED)

    expect(library.read()).toEqual({ entries: [ENTRY], degraded: DEGRADED })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('同一数组与降级标记重复 write 不通知，read 引用不变', () => {
    const library = createPanelLibrary()
    const entries = [ENTRY]
    library.write(entries, DEGRADED)
    const before = library.read()
    const listener = vi.fn()
    library.subscribe(listener)

    library.write(entries, DEGRADED)

    expect(library.read()).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })

  it('退订后不再收到库写入', () => {
    const library = createPanelLibrary()
    const listener = vi.fn()
    const unsubscribe = library.subscribe(listener)

    unsubscribe()
    library.write([ENTRY])

    expect(listener).not.toHaveBeenCalled()
  })
})

describe('按会话状态', () => {
  it('两个会话的开合、搜索词、标签与表单目标互不影响', () => {
    const library = createPanelLibrary()
    const first = createSessionPanelState(library)
    const second = createSessionPanelState(library)

    first.setOpen(true)
    first.setQuery('commit')
    first.toggleTag('writing')
    first.setForm({ entry: ENTRY })

    expect(second.getSnapshot()).toMatchObject({ open: false, filter: EMPTY, form: null })

    second.setOpen(true)
    second.toggleTag('review')
    second.setForm({ entry: null })

    expect(first.getSnapshot()).toMatchObject({
      open: true,
      filter: { query: 'commit', tags: ['writing'] },
      form: { entry: ENTRY },
    })
    expect(second.getSnapshot()).toMatchObject({
      open: true,
      filter: { query: '', tags: ['review'] },
      form: { entry: null },
    })
  })

  it('库写入同时被两个会话读到，各自通知一次', () => {
    const library = createPanelLibrary()
    const first = createSessionPanelState(library)
    const second = createSessionPanelState(library)
    const firstListener = vi.fn()
    const secondListener = vi.fn()
    first.subscribe(firstListener)
    second.subscribe(secondListener)

    library.write([ENTRY], DEGRADED)

    expect(first.getSnapshot()).toMatchObject({ entries: [ENTRY], degraded: DEGRADED })
    expect(second.getSnapshot()).toMatchObject({ entries: [ENTRY], degraded: DEGRADED })
    expect(firstListener).toHaveBeenCalledTimes(1)
    expect(secondListener).toHaveBeenCalledTimes(1)
  })

  it('会话 setEntries 委托共享库写入，另一会话读到同一份数据', () => {
    const library = createPanelLibrary()
    const first = createSessionPanelState(library)
    const second = createSessionPanelState(library)
    const listener = vi.fn()
    second.subscribe(listener)

    first.setEntries([ENTRY], DEGRADED)

    expect(library.read()).toEqual({ entries: [ENTRY], degraded: DEGRADED })
    expect(second.getSnapshot()).toMatchObject({ entries: [ENTRY], degraded: DEGRADED })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('一个会话的筛选变化不通知另一个会话的订阅者', () => {
    const library = createPanelLibrary()
    const first = createSessionPanelState(library)
    const second = createSessionPanelState(library)
    const listener = vi.fn()
    second.subscribe(listener)

    first.toggleTag('writing')

    expect(listener).not.toHaveBeenCalled()
    expect(second.getSnapshot().filter.tags).toEqual([])
  })

  it('关闭会话清掉该会话表单，其他会话的开合与表单保持', () => {
    const library = createPanelLibrary()
    const first = createSessionPanelState(library)
    const second = createSessionPanelState(library)
    first.setOpen(true)
    first.setForm({ entry: ENTRY })
    second.setOpen(true)
    second.setForm({ entry: null })

    first.setOpen(false)

    expect(first.getSnapshot()).toMatchObject({ open: false, form: null })
    expect(second.getSnapshot()).toMatchObject({ open: true, form: { entry: null } })
  })
})

describe('独立状态', () => {
  it('两次无参创建的状态不共享词库与开合', () => {
    const first = createPanelState()
    const second = createPanelState()

    first.setEntries([ENTRY], DEGRADED)
    first.setOpen(true)

    expect(second.getSnapshot()).toMatchObject({ open: false, entries: [], degraded: null })
  })

  it('独立状态的 setEntries 写入自身快照，降级缺省为空', () => {
    const state = createPanelState()

    state.setEntries([ENTRY])

    expect(state.getSnapshot()).toMatchObject({ entries: [ENTRY], degraded: null })
  })

  it('独立状态关闭同样清表单', () => {
    const state = createPanelState()
    state.setOpen(true)
    state.setForm({ entry: null })

    state.setOpen(false)

    expect(state.getSnapshot()).toMatchObject({ open: false, form: null })
  })
})
