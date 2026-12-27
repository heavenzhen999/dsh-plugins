/**
 * 管理弹窗打开态状态源（`shell.overlay` 条目经 `useSyncExternalStore` 消费）。
 *
 * @module dsh-git-worktree/client/components/panels/manager-modal-state
 */

/** 打开态目标：管理弹窗要展示的工作区 path。 */
export interface ManagerModalTarget {
  readonly path: string
}

/** 管理弹窗打开态订阅源；同一时刻至多一个目标。 */
export interface ManagerModalState {
  subscribe(listener: () => void): () => void
  getSnapshot(): ManagerModalTarget | null
  open(path: string): void
  close(): void
}

/** 创建状态源：快照在无状态变更时引用不变，`close()` 幂等。 */
export function createManagerModalState(): ManagerModalState {
  const listeners = new Set<() => void>()
  let target: ManagerModalTarget | null = null

  const emit = (): void => {
    for (const listener of listeners) listener()
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      return target
    },
    open(path) {
      target = { path }
      emit()
    },
    close() {
      if (target === null) return
      target = null
      emit()
    },
  }
}
