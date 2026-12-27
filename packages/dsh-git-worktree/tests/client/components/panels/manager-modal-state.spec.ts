/**
 * manager-modal-state.spec.ts —— 管理弹窗打开态状态源：稳定快照、开合通知、退订与幂等。
 *
 * 只读订阅契约，不涉渲染；关闭态快照必须是同一个 `null`，打开态快照在无状态变更时引用不变，
 * 这是 `useSyncExternalStore` 不空转重渲染的前提。
 */
import { describe, expect, it, vi } from 'vitest'
import { createManagerModalState } from '../../../../src/client/components/panels/manager-modal-state.ts'

describe('createManagerModalState', () => {
  it('初始态快照为稳定 null', () => {
    const state = createManagerModalState()

    expect(state.getSnapshot()).toBeNull()
    expect(state.getSnapshot()).toBeNull()
  })

  it('open 写入目标工作区 path 并通知订阅者一次', () => {
    const state = createManagerModalState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.open('/repo/.dsh/worktree/x')

    expect(state.getSnapshot()).toEqual({ path: '/repo/.dsh/worktree/x' })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('无状态变更时打开态快照引用稳定', () => {
    const state = createManagerModalState()
    state.open('/repo/.dsh/worktree/x')

    expect(state.getSnapshot()).toBe(state.getSnapshot())
  })

  it('close 归 null 并通知订阅者一次', () => {
    const state = createManagerModalState()
    const listener = vi.fn()
    state.subscribe(listener)
    state.open('/repo/.dsh/worktree/x')
    listener.mockClear()

    state.close()

    expect(state.getSnapshot()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('重复关闭不通知订阅者', () => {
    const state = createManagerModalState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.close()
    state.close()

    expect(listener).not.toHaveBeenCalled()

    state.open('/repo/.dsh/worktree/x')
    state.close()
    listener.mockClear()
    state.close()

    expect(listener).not.toHaveBeenCalled()
    expect(state.getSnapshot()).toBeNull()
  })

  it('退订后不再收到通知', () => {
    const state = createManagerModalState()
    const listener = vi.fn()
    const unsubscribe = state.subscribe(listener)

    unsubscribe()
    state.open('/repo/.dsh/worktree/x')
    state.close()

    expect(listener).not.toHaveBeenCalled()
  })

  it('关闭后再次打开携带新目标，不残留上次目标', () => {
    const state = createManagerModalState()
    const listener = vi.fn()
    state.subscribe(listener)

    state.open('/repo/.dsh/worktree/a')
    const first = state.getSnapshot()
    state.close()
    state.open('/repo/.dsh/worktree/b')

    expect(state.getSnapshot()).toEqual({ path: '/repo/.dsh/worktree/b' })
    expect(state.getSnapshot()).not.toBe(first)
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('同一路径重复打开保持可用目标', () => {
    const state = createManagerModalState()
    state.open('/repo/.dsh/worktree/a')

    state.open('/repo/.dsh/worktree/a')

    expect(state.getSnapshot()).toEqual({ path: '/repo/.dsh/worktree/a' })
  })
})
