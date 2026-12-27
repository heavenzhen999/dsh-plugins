import { describe, expect, it, vi } from 'vitest'
import { createWorktreeStore } from '../../../src/client/behaviors/worktree-store.ts'

const ITEM = {
  name: 'x',
  path: '/r/.dsh/worktree/x',
  branch: 'x',
  head: 'abc',
  exists: true,
  dirty: false,
  state: 'working' as const,
  managed: true,
  baseCommit: null,
  createdAt: null,
  createdBy: null,
}

const BRANCH = { name: 'main', tip: 'c6bbd13', current: true, checkedOut: true }

const DEFAULT = { name: undefined, worktree: false, reuseStaged: null, branch: null, base: null }

describe('worktreeStore v2', () => {
  it('初始态 — stateOf 全默认字段；getList 空缓存', () => {
    const store = createWorktreeStore()
    expect(store.stateOf('s1')).toEqual(DEFAULT)
    expect(store.stateOf(undefined)).toEqual(DEFAULT)
    expect(store.getList()).toEqual({ worktreeList: [], listError: null })
  })

  it('declare 后 v2 字段保留（不重置）', () => {
    const store = createWorktreeStore()
    store.setBranch('s1', 'reuse')
    store.stageReuse('s1', { path: '/r/.dsh/worktree/x', name: 'x' })
    store.declare('s1', 'y')
    const state = store.stateOf('s1')
    expect(state.worktree).toBe(true)
    expect(state.name).toBe('y')
    expect(state.reuseStaged).toEqual({ path: '/r/.dsh/worktree/x', name: 'x' })
    expect(state.branch).toBe('reuse')
    expect(state.base).toBeNull()
  })

  it('S2b: v4 — declare 不改 base（惰性保留）', () => {
    const store = createWorktreeStore()
    store.setBase('s1', 'feat/add-log-msg')
    store.declare('s1', 'worktree/x')
    expect(store.stateOf('s1').base).toBe('feat/add-log-msg')
  })

  it('clear 回默认态；对不存在 sessionId clear 不 bump', () => {
    const store = createWorktreeStore()
    store.declare('s1', 'y')
    store.stageReuse('s1', { path: '/p', name: 'n' })
    store.clear('s1')
    expect(store.stateOf('s1')).toEqual(DEFAULT)
    const v = store.getVersion()
    store.clear('nope')
    expect(store.getVersion()).toBe(v)
  })

  it('stageReuse 写入；相同 sel 不 bump；null 清空；undefined no-op', () => {
    const store = createWorktreeStore()
    store.stageReuse('s1', { path: '/r/.dsh/worktree/x', name: 'x' })
    expect(store.stateOf('s1').reuseStaged).toEqual({ path: '/r/.dsh/worktree/x', name: 'x' })
    const v = store.getVersion()
    store.stageReuse('s1', { path: '/r/.dsh/worktree/x', name: 'x' })
    expect(store.getVersion()).toBe(v)
    store.stageReuse('s1', null)
    expect(store.stateOf('s1').reuseStaged).toBeNull()
    const v2 = store.getVersion()
    store.stageReuse(undefined, { path: '/p', name: 'n' })
    expect(store.getVersion()).toBe(v2)
  })

  it('clearReuse 清空暂存，worktree/name/branch 保留；已 null 再 clear 不 bump', () => {
    const store = createWorktreeStore()
    store.declare('s1', 'y')
    store.setBranch('s1', 'reuse')
    store.stageReuse('s1', { path: '/p', name: 'n' })
    store.clearReuse('s1')
    const state = store.stateOf('s1')
    expect(state.reuseStaged).toBeNull()
    expect(state.worktree).toBe(true)
    expect(state.name).toBe('y')
    expect(state.branch).toBe('reuse')
    const v = store.getVersion()
    store.clearReuse('s1')
    expect(store.getVersion()).toBe(v)
  })

  it('setBranch 三态迁移；相同值不 bump；undefined no-op', () => {
    const store = createWorktreeStore()
    store.setBranch('s1', 'reuse')
    expect(store.stateOf('s1').branch).toBe('reuse')
    store.setBranch('s1', 'create')
    expect(store.stateOf('s1').branch).toBe('create')
    store.setBranch('s1', null)
    expect(store.stateOf('s1').branch).toBeNull()
    const v = store.getVersion()
    store.setBranch('s1', null)
    expect(store.getVersion()).toBe(v)
    store.setBranch(undefined, 'reuse')
    expect(store.getVersion()).toBe(v)
  })

  it('setList 更新 + bump；未 setList 前 getList 两次返回同一引用', () => {
    const store = createWorktreeStore()
    const before = store.getList()
    expect(store.getList()).toBe(before) // useSyncExternalStore 稳定性
    store.setList({ worktreeList: [ITEM], listError: null })
    expect(store.getList().worktreeList).toEqual([ITEM])
    expect(store.getList().listError).toBeNull()
  })

  it('subscribe 通知 — declare/stageReuse/setList 均触发；unsubscribe 后不触发', () => {
    const store = createWorktreeStore()
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    store.declare('s1', 'y')
    expect(listener).toHaveBeenCalledTimes(1)
    store.stageReuse('s1', { path: '/p', name: 'n' })
    expect(listener).toHaveBeenCalledTimes(2)
    store.setList({ worktreeList: [ITEM], listError: null })
    expect(listener).toHaveBeenCalledTimes(3)
    unsubscribe()
    store.declare('s2', 'z')
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('setBase 写读 / 同值不 bump / clear 复位 / DEFAULT base null', () => {
    const store = createWorktreeStore()
    expect(store.stateOf('s1').base).toBeNull()
    store.setBase('s1', 'feat/add-log-msg')
    expect(store.stateOf('s1').base).toBe('feat/add-log-msg')
    const v = store.getVersion()
    store.setBase('s1', 'feat/add-log-msg') // 同值不 bump
    expect(store.getVersion()).toBe(v)
    store.setBase('s1', null) // 回当前分支
    expect(store.stateOf('s1').base).toBeNull()
    const v2 = store.getVersion()
    store.setBase(undefined, 'feat/x') // undefined no-op
    expect(store.getVersion()).toBe(v2)
    store.setBase('s1', 'feat/y')
    store.clear('s1') // clear 复位 base（随会话条目删除）
    expect(store.stateOf('s1').base).toBeNull()
  })

  it('setBranches 缓存 — 不可变替换 + bump；未 setBranches 前 getBranches 同一引用', () => {
    const store = createWorktreeStore()
    const before = store.getBranches()
    expect(store.getBranches()).toBe(before) // useSyncExternalStore 稳定性
    store.setBranches({ branches: [BRANCH], branchesError: null })
    expect(store.getBranches().branches).toEqual([BRANCH])
    expect(store.getBranches().branchesError).toBeNull()
    store.setBranches({ branches: [], branchesError: 'boom' })
    expect(store.getBranches()).toEqual({ branches: [], branchesError: 'boom' })
  })

  it('setBase/setBranches 触发 subscribe 通知', () => {
    const store = createWorktreeStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setBase('s1', 'feat/x')
    expect(listener).toHaveBeenCalledTimes(1)
    store.setBranches({ branches: [BRANCH], branchesError: null })
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
