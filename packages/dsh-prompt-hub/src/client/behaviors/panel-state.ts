/**
 * dsh-prompt-hub — 面板的可观察状态：共享词库投影 + 按会话 UI 状态。
 *
 * @module dsh-prompt-hub/client/behaviors/panel-state
 */
import type { PromptHubDegrade } from './api.ts'
import type { PromptEntry } from '../../shared/prompt-entry.ts'

/** 空标签集：跨快照复用同一引用，`clearFilter` 的「已清空」判据靠它。 */
const NO_TAGS: readonly string[] = Object.freeze([])

/** 空筛选：初始态与清空后的唯一形态。 */
const EMPTY_FILTER: PanelFilterState = Object.freeze({ query: '', tags: NO_TAGS })

/** 空词库：跨快照复用同一引用，`setEntries([], null)` 重复调用不换引用。 */
const NO_ENTRIES: readonly PromptEntry[] = Object.freeze([])

/** 面板筛选条件：关键词与选中的标签集（标签按「同时具备」解读，求交在调用方）。 */
export interface PanelFilterState {
  /** 搜索词；空串表示不按关键词过滤。 */
  readonly query: string
  /** 选中的标签集，按点击顺序累积；空表示不按标签过滤。 */
  readonly tags: readonly string[]
}

/** 面板内的表单目标；`entry === null` 是**新建**；非空是**编辑该条**。 */
export interface PromptHubFormTarget {
  /** 编辑中的条目；`null` 表示新建。 */
  readonly entry: PromptEntry | null
}

/** 共享库快照：所有会话读取同一份词库数据与降级标记。 */
export interface PanelLibrarySnapshot {
  /** 词库快照（装配面写入；空数组即引导态的数据面）。 */
  readonly entries: readonly PromptEntry[]
  /** 数据面降级标记（缺文件 / 损坏）；`null` 表示正常。 */
  readonly degraded: PromptHubDegrade | null
}

/** 共享库对外面：一次快照读取 + 一份订阅 + 一次写入。 */
export interface PanelLibrary {
  /** 读当前库快照；内容不变时引用也不变。 */
  read(): PanelLibrarySnapshot
  subscribe(listener: () => void): () => void
  /** 写入词库与降级标记；两者都不变时不通知。 */
  write(entries: readonly PromptEntry[], degraded?: PromptHubDegrade | null): void
}

/** 会话私有的 UI 状态：开合、筛选、表单目标，三者不进共享库。 */
interface SessionUiState {
  open: boolean
  filter: PanelFilterState
  form: PromptHubFormTarget | null
}

/** 面板状态快照：开合、筛选、表单目标、词库快照，四组互不覆盖。 */
export interface PanelStateSnapshot {
  readonly open: boolean
  readonly filter: PanelFilterState
  /** 面板内的表单目标；`null` 表示列表态。 */
  readonly form: PromptHubFormTarget | null
  /** 词库快照（装配面写入；空数组即引导态的数据面）。 */
  readonly entries: readonly PromptEntry[]
  /** 数据面降级标记（缺文件 / 损坏）；`null` 表示正常。 */
  readonly degraded: PromptHubDegrade | null
}

/** 面板状态对外面：一次快照读取 + 一份订阅 + 六个写入动作。 */
export interface PanelStateApi {
  /** 读当前快照；内容不变时引用也不变。 */
  getSnapshot(): PanelStateSnapshot
  subscribe(listener: () => void): () => void
  /** 写入开合；与当前值相同时不通知。关闭时一并清掉表单目标。 */
  setOpen(open: boolean): void
  /** 写入搜索词；与当前值相同时不通知。 */
  setQuery(query: string): void
  /** 切换一个标签：未选中则并入末尾，已选中则移除。 */
  toggleTag(tag: string): void
  /** 清空搜索词与标签；已经是空筛选时不通知。 */
  clearFilter(): void
  /** 打开 / 收起表单：`null` 回列表，`{ entry: null }` 新建，`{ entry }` 编辑。 */
  setForm(target: PromptHubFormTarget | null): void
  /** 写入词库快照与降级标记；两者都不变时不通知。 */
  setEntries(entries: readonly PromptEntry[], degraded?: PromptHubDegrade | null): void
}

/** 建一份共享词库快照；所有会话读它、装配面写它。 */
export function createPanelLibrary(): PanelLibrary {
  let snapshot: PanelLibrarySnapshot = Object.freeze({ entries: NO_ENTRIES, degraded: null })
  const listeners = new Set<() => void>()

  return {
    read: () => snapshot,

    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    write: (entries, degraded = null) => {
      if (entries === snapshot.entries && degraded === snapshot.degraded) return
      snapshot = Object.freeze({ entries, degraded })
      for (const listener of [...listeners]) listener()
    },
  }
}

/** 建一个绑定共享库的会话状态：开合/筛选/表单归本会话，词库投影共享库。 */
export function createSessionPanelState(library: PanelLibrary): PanelStateApi {
  const ui: SessionUiState = { open: false, filter: EMPTY_FILTER, form: null }
  const listeners = new Set<() => void>()

  /** 把会话 UI 状态与共享库当前值合成一份快照。 */
  const project = (): PanelStateSnapshot => {
    const shared = library.read()
    return Object.freeze({
      open: ui.open,
      filter: ui.filter,
      form: ui.form,
      entries: shared.entries,
      degraded: shared.degraded,
    })
  }

  let snapshot = project()

  /** 重投影并通知本会话订阅者（先拷一份，监听器在回调里退订不会打乱遍历）。 */
  const commit = (): void => {
    snapshot = project()
    for (const listener of [...listeners]) listener()
  }

  /** 只换筛选、保留其余三项；引用相同时视为无变化。 */
  const commitFilter = (filter: PanelFilterState): void => {
    if (filter === ui.filter) return
    ui.filter = filter
    commit()
  }

  // 库写入后本会话快照随之重投影，再把变化交给本会话订阅者。
  library.subscribe(commit)

  return {
    getSnapshot: () => snapshot,

    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    setOpen: (open) => {
      if (open === ui.open) return
      // 关闭是表单的唯一复位点：重开面板总是列表，不残留上一次的表单目标。
      ui.open = open
      if (!open) ui.form = null
      commit()
    },

    setQuery: (query) => {
      if (query === ui.filter.query) return
      commitFilter(Object.freeze({ query, tags: ui.filter.tags }))
    },

    toggleTag: (tag) => {
      const tags = ui.filter.tags
      const next = tags.includes(tag) ? tags.filter((current) => current !== tag) : [...tags, tag]
      commitFilter(Object.freeze({ query: ui.filter.query, tags: Object.freeze(next) }))
    },

    clearFilter: () => {
      commitFilter(EMPTY_FILTER)
    },

    setForm: (target) => {
      if (target === ui.form) return
      ui.form = target
      commit()
    },

    setEntries: (entries, degraded = null) => {
      library.write(entries, degraded)
    },
  }
}

/** 建一个不与其他状态共享词库的独立面板状态（无参兼容既有调用点）。 */
export function createPanelState(): PanelStateApi {
  return createSessionPanelState(createPanelLibrary())
}
