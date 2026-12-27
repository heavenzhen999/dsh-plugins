/**
 * 按会话的 worktree 模式响应式 store（slot 组件经 `useSyncExternalStore` 消费）。
 *
 * @module dsh-git-worktree/client/behaviors/worktree-store
 */
import type { WorktreeBranch, WorktreeListItem } from '../../shared/protocol.ts'

/** 组件所需的当前会话状态。 */
export interface WorktreeSessionState {
  name: string | undefined
  worktree: boolean
  /** 复用暂存选择（Select 选中项；path 是唯一 value，name 仅展示）。 */
  reuseStaged: { path: string; name: string } | null
  /** 复用|新建分支（主 Switch ON 时右半区选择；OFF 时为 null）。 */
  branch: 'reuse' | 'create' | null
  /** 新建「基于分支」暂存；null = 当前分支（默认，不传 baseCommit）。 */
  base: string | null
}

/** 列表缓存快照（refreshWorktrees 写入；面板经 useSyncExternalStore 读取）。 */
export interface WorktreeListSnapshot {
  /** 最近一次成功请求的 worktree 列表（未请求过或失败 = []）。 */
  worktreeList: WorktreeListItem[]
  listError: string | null
}

/** 分支列表缓存快照（refreshBranches 写入；「基于分支」下拉数据）。 */
export interface BranchListSnapshot {
  branches: WorktreeBranch[]
  branchesError: string | null
}

const DEFAULT_STATE: WorktreeSessionState = {
  name: undefined,
  worktree: false,
  reuseStaged: null,
  branch: null,
  base: null,
}

/** 按会话 id 键入的纯可观察 store。 */
export interface WorktreeStore {
  subscribe(listener: () => void): () => void
  getVersion(): number
  stateOf(sessionId: string | undefined): WorktreeSessionState
  /** 武装宿主：worktree 模式 + 名称（name 恒为确定名；只写 name/worktree，字段惰性保留）。 */
  declare(sessionId: string | undefined, name: string): void
  clear(sessionId: string | undefined): void
  /** 暂存复用选择（null 清除）；与现值相同则不 bump。 */
  stageReuse(sessionId: string | undefined, sel: { path: string; name: string } | null): void
  /** 清空复用暂存（等价 stageReuse(sessionId, null)；保留 worktree/name/branch）。 */
  clearReuse(sessionId: string | undefined): void
  setBranch(sessionId: string | undefined, branch: 'reuse' | 'create' | null): void
  /** 列表快照（useSyncExternalStore 稳定引用：未 setList 前必须返回同一对象）。 */
  getList(): WorktreeListSnapshot
  setList(next: WorktreeListSnapshot): void
  /** 设置「基于分支」暂存（null = 当前分支默认）；与现值相同则不 bump。 */
  setBase(sessionId: string | undefined, branch: string | null): void
  /** 分支列表快照（useSyncExternalStore 稳定引用：未 setBranches 前必须返回同一对象）。 */
  getBranches(): BranchListSnapshot
  setBranches(next: BranchListSnapshot): void
}

/** 客户端会话态仓库的装配口：版本号加订阅者集合，写入即通知。 */
export function createWorktreeStore(): WorktreeStore {
  let byId = new Map<string, WorktreeSessionState>()
  let version = 0
  const listeners = new Set<() => void>()
  // 模块级（非 per-session）列表缓存：未 setList 前引用必须稳定
  let listState: WorktreeListSnapshot = { worktreeList: [], listError: null }
  let branchListState: BranchListSnapshot = { branches: [], branchesError: null }

  const bump = (next: Map<string, WorktreeSessionState>): void => {
    byId = next
    version += 1
    for (const listener of listeners) listener()
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getVersion() {
      return version
    },
    stateOf(sessionId) {
      if (sessionId === undefined) return { ...DEFAULT_STATE }
      return byId.get(sessionId) ?? { ...DEFAULT_STATE }
    },
    declare(sessionId, name) {
      if (sessionId === undefined) return
      const current = byId.get(sessionId)
      const next: WorktreeSessionState = {
        name: name ?? undefined,
        worktree: true,
        reuseStaged: current?.reuseStaged ?? null,
        branch: current?.branch ?? null,
        base: current?.base ?? null, // declare 不改 base（面板持有；惰性保留）
      }
      if (current !== undefined && current.name === next.name && current.worktree === next.worktree) return
      const cloned = new Map(byId)
      cloned.set(sessionId, next)
      bump(cloned)
    },
    clear(sessionId) {
      if (sessionId === undefined) return
      if (!byId.has(sessionId)) return
      const cloned = new Map(byId)
      cloned.delete(sessionId)
      bump(cloned)
    },
    stageReuse(sessionId, sel) {
      if (sessionId === undefined) return
      const current = byId.get(sessionId) ?? DEFAULT_STATE
      const same = current.reuseStaged?.path === sel?.path && current.reuseStaged?.name === sel?.name
      if (same) return
      const cloned = new Map(byId)
      cloned.set(sessionId, { ...current, reuseStaged: sel })
      bump(cloned)
    },
    clearReuse(sessionId) {
      if (sessionId === undefined) return
      const current = byId.get(sessionId)
      if (current?.reuseStaged === null || current === undefined) {
        if (current === undefined) return
        return
      }
      const cloned = new Map(byId)
      cloned.set(sessionId, { ...current, reuseStaged: null })
      bump(cloned)
    },
    setBranch(sessionId, branch) {
      if (sessionId === undefined) return
      const current = byId.get(sessionId) ?? DEFAULT_STATE
      if (current.branch === branch) return
      const cloned = new Map(byId)
      cloned.set(sessionId, { ...current, branch })
      bump(cloned)
    },
    setBase(sessionId, base) {
      if (sessionId === undefined) return
      const current = byId.get(sessionId) ?? DEFAULT_STATE
      if (current.base === base) return
      const cloned = new Map(byId)
      cloned.set(sessionId, { ...current, base })
      bump(cloned)
    },
    getList() {
      return listState
    },
    setList(next) {
      listState = next
      version += 1
      for (const listener of listeners) listener()
    },
    getBranches() {
      return branchListState
    },
    setBranches(next) {
      branchListState = next
      version += 1
      for (const listener of listeners) listener()
    },
  }
}
