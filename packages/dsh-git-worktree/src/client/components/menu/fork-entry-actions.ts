/**
 * 「⋯ 更多操作」菜单的两个分叉动作；「分叉新会话」走官方 `uiWorkspace.openWorkspace`，不注册 workspace、不切换工作区。
 *
 * @module dsh-git-worktree/client/components/menu/fork-entry-actions
 */
import { fmt } from '../../i18n/index.ts'
import { fetchWorktrees, postActivate } from '../../behaviors/worktree-api.ts'

/** 动作依赖面（由组合根构造）；`sessions` / `workspaces` 用 lite 面。 */
export interface ForkEntryActionsDeps {
  sessions: {
    list: {
      getSnapshot(): {
        ids: string[]
        byId: Record<string, { cwd?: string; blank?: boolean } | undefined>
      }
    }
    fork(opts: { sessionId: string; increaseTitle?: boolean }): Promise<string>
  }
  /** 打开子会话：由组合根绑定 `uiWorkspace.openSession`（rc.2 唯一导航入口）。 */
  openSession(id: string): void
  /** 工作区服务（只读 lite 面；`items` 需含 `path` 与 `sessionIds` 才能反查归属）。 */
  workspaces: {
    list: {
      getSnapshot(): {
        items: Array<{ workspaceId: string; path: string; sessionIds?: string[] }>
        archivedSessionIds?: string[]
      }
    }
  }
  /** 官方导航服务（inject 的必需服务）：开新会话的唯一入口。 */
  uiWorkspace: {
    openWorkspace(workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void>
  }
  t: (key: string) => string
  /** 失败呈现（接到插件常驻 holder；本模块保证不抛）。 */
  showError(message: string): void
  /** 成功呈现与 `showError` 同一条通道：client `sessions` 契约无插消息能力，故复用本包提示通道。 */
  showNotice(message: string): void
  /** 新会话复用态声明面；调用形态与字段口径逐字对齐既有 `mode-on reuse` 路径。 */
  store: {
    setBranch(sessionId: string | undefined, branch: 'reuse' | 'create' | null): void
    stageReuse(sessionId: string | undefined, sel: { path: string; name: string } | null): void
    declare(sessionId: string | undefined, name: string): void
  }
  /** 分叉会话继承 worktree 的开关读取面；缺省为关闭（保持旧调用方的零 fetch 行为）。 */
  inheritWorktree?: () => boolean
}

/** 两行菜单的回调面（`packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts` 的动作消费）。 */
export interface ForkEntryHandlers {
  forkSession(sessionId: string, worktree?: { name: string; path: string }): Promise<void>
  forkNewSession(sessionId: string, worktree: { name: string; path: string }): Promise<void>
}

/** 把候选名（path 末段）校正为 manifest 既有口径：`/worktrees` 已回 `manifest.name`，`/lookup` 只回两字段故不可用；任何失败一律回退候选名，绝不阻断 activate。 */
async function resolveManifestName(
  deps: ForkEntryActionsDeps,
  sourceCwd: string,
  worktree: { name: string; path: string },
): Promise<string> {
  try {
    const list = await fetchWorktrees(sourceCwd, deps.t)
    const hit = list.find((item) => item.path === worktree.path)
    if (hit === undefined || hit.managed !== true || hit.name === '') return worktree.name
    return hit.name
  } catch {
    return worktree.name
  }
}

/** 「分叉新会话」：在源会话所属 workspace 开一条空白会话再绑定既有 worktree；顺序 = 取 cwd → 反查 workspaceId → `openWorkspace` → `postActivate` → store 三态 → 提示。 */
async function forkNewSession(
  deps: ForkEntryActionsDeps,
  sourceSessionId: string,
  worktree: { name: string; path: string },
): Promise<void> {
  try {
    const sessions = deps.sessions.list.getSnapshot()
    const sourceCwd = sessions.byId[sourceSessionId]?.cwd
    if (typeof sourceCwd !== 'string' || sourceCwd === '') {
      deps.showError(deps.t('errorForkNoWorkspace'))
      return
    }

    // 按「源会话归属」反查 workspaceId：不注册、不切换工作区，新会话仍落在主仓 workspace。
    const ws = deps.workspaces.list.getSnapshot()
    const workspaceId =
      ws.items.find((item) => item.sessionIds?.includes(sourceSessionId))?.workspaceId ??
      ws.items.find((item) => item.path === sourceCwd)?.workspaceId
    if (workspaceId === undefined) {
      deps.showError(deps.t('errorForkNoWorkspace'))
      return
    }

    let targetSessionId: string | undefined
    await deps.uiWorkspace.openWorkspace(workspaceId, (id: string) => {
      targetSessionId = id
    })
    if (targetSessionId === undefined) {
      return // 被后续导航取代（navigation.ts:146 的 isCurrent 早退）→ 静默放弃，不提示
    }

    // 校正 name → 绑定并武装 worktree 模式；必须在 open 之后，activate 要校验 sessionId 存在。
    const name = await resolveManifestName(deps, sourceCwd, worktree)
    // `cwd` 传目标会话的真实 cwd（主仓路径）：协议要求 cwd 由 client 从会话快照取。
    await postActivate({ sessionId: targetSessionId, cwd: sourceCwd, name, path: worktree.path }, deps.t)

    // 把新会话声明为该 worktree 的复用态：三态一次写齐，不发明新的 store 语义。
    deps.store.setBranch(targetSessionId, 'reuse')
    deps.store.stageReuse(targetSessionId, { name, path: worktree.path })
    deps.store.declare(targetSessionId, name)

    deps.showNotice(fmt(deps.t('forkNewSessionNotice'), { name }))
  } catch (error) {
    // 网络层/端点失败：会话内 plugin 提示由 host 端点负责；这里只做用户可见的兜底呈现
    deps.showError(deps.t('errorActivateFailed'))
    void error
  }
}

/** 「分叉会话」：fork 出带历史的子会话并打开；forkInherit 开启且父会话有 worktree 归属时补记子会话绑定。 */
async function forkSession(
  deps: ForkEntryActionsDeps,
  sourceSessionId: string,
  worktree?: { name: string; path: string },
): Promise<void> {
  try {
    const childId = await deps.sessions.fork({ sessionId: sourceSessionId, increaseTitle: true })
    if (worktree !== undefined && deps.inheritWorktree?.() === true) {
      const sourceCwd = deps.sessions.list.getSnapshot().byId[sourceSessionId]?.cwd
      if (typeof sourceCwd === 'string' && sourceCwd !== '') {
        const name = await resolveManifestName(deps, sourceCwd, worktree)
        await postActivate({ sessionId: childId, cwd: sourceCwd, name, path: worktree.path }, deps.t)
      }
    }
    deps.openSession(childId)
  } catch (error) {
    // `increaseTitle` 的 rename 失败会抛错，而子会话可能已存在——故按失败呈现。
    deps.showError(deps.t('errorForkFailed'))
    void error
  }
}

/** 构造两行菜单的动作面：两个动作均恒 resolve，失败一律经 `deps.showError`。 */
export function createForkEntryActions(deps: ForkEntryActionsDeps): ForkEntryHandlers {
  return {
    forkSession: (sourceSessionId: string, worktree?: { name: string; path: string }): Promise<void> =>
      forkSession(deps, sourceSessionId, worktree),
    forkNewSession: (sourceSessionId: string, worktree: { name: string; path: string }): Promise<void> =>
      forkNewSession(deps, sourceSessionId, worktree),
  }
}
