/**
 * 客户端半区入口装配；创建与复用均不注册 workspace、不切换会话（武装式）。
 *
 * @module dsh-git-worktree/client
 */
import { createElement as h } from 'react'
import {
  CONVERSATION_HERO_OPTIONS_SLOT,
  CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
  SHELL_OVERLAY_SLOT,
  registerPluginLocale,
  type ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, NS, en, zh } from './i18n/index.ts'
import { WorktreeBadge } from './components/badge/worktree-badge.tsx'
import { HeroArmingSlot } from './components/panels/hero-arming-slot.tsx'
import { ManagerModalHolder } from './components/panels/manager-modal-holder.tsx'
import { createManagerModalState } from './components/panels/manager-modal-state.ts'
import type { WorktreePanelProps } from './components/panels/worktree-panel.tsx'
import type { OpenInAppMenuLike } from './components/base/worktree-manager-modal.tsx'
import { createWorktreeStore } from './behaviors/worktree-store.ts'
import { fetchBranches, fetchWorktrees } from './behaviors/worktree-api.ts'
import { WORKTREE_SESSION_LOOKUP_SERVICE, createWorktreeSessionLookup } from './behaviors/session-lookup.ts'
import { registerSettingsCard, type ConfigFormsLike } from './components/settings/register.ts'
import { readWorktreeSwitches } from './components/settings/switches.ts'
import { registerForkEntryContribution } from './components/menu/fork-entry-contribution.ts'
import { registerWorkspaceMenuContribution } from './components/menu/workspace-menu-contribution.ts'
import { registerContextMenuIcons, type ContextMenuSlotsLike } from './components/menu/context-menu-register.ts'
import type { WorktreeBranch, WorktreeListItem } from '../shared/protocol.ts'

/** 空 disposer：`ctx.effect` 的「回调必须返回 disposer」契约在只做注册时用它补齐。 */
const NOOP = (): void => {}

interface SlotsService {
  /** 宿主席位协商：同步只读探测子槽是否已声明（undefined = 本包是先到者）。 */
  spec(name: string): unknown | undefined
  inject(slot: string, register: () => unknown): () => void
  register(meta: Record<string, unknown>, component: (props: never) => unknown): unknown
}

interface LocaleService {
  register(namespace: string, dicts: { zh: Record<string, string>; en: Record<string, string> }): unknown
  bind(namespace: string): (key: string) => string
}

interface SessionSnapshotRow {
  id?: string
  cwd?: string
  blank?: boolean
  /** 本地引用计数（rc.2 起可用）：「当前会话」由 `retainedBy.mainView > 0` 表达。 */
  retainedBy?: Readonly<Record<string, number>>
}

interface SessionListSnapshot {
  ids: string[]
  byId: Record<string, SessionSnapshotRow>
}

/** 当前会话按 rc.2 语义取会话列表中主视图保留引用计数大于 0 的首行。 */
function currentSessionIdOf(snapshot: SessionListSnapshot): string | undefined {
  // 行键即 sessionId（byId 以此索引），故按键返回而不是依赖行内 id 字段。
  const hit = Object.entries(snapshot.byId).find(([, row]) => (row?.retainedBy?.mainView ?? 0) > 0)
  return hit?.[0]
}

interface SessionListObservable {
  getSnapshot(): SessionListSnapshot
  /** 可选订阅：会话列表变化时通知；缺失时调用方静默降级。 */
  subscribe?(): () => void
}

interface SessionFaceLite {
  command(line: string): Promise<{ ok: boolean; value: { matched: boolean } }>
}

interface SessionBindingLite {
  session: SessionFaceLite
}

/** 宿主 `remote.commands.execute` 返回的完整命令结果（与 session.command 的 admission 摘要不同）。 */
interface CommandOutcomeLike {
  kind: 'success' | 'error'
  text?: string
}

interface CommandExecutionLike {
  result: CommandOutcomeLike
}

type RemoteCommandResultLike =
  | { ok: true; value: CommandExecutionLike | undefined }
  | { ok: false; error?: { message?: string } }

interface RemoteCommandsLike {
  execute(sessionId: string, line: string, attachments: readonly unknown[]): Promise<RemoteCommandResultLike>
}

/** 最小 sessions 服务（`fork` 为「分叉会话」所需；导航一律经 `uiWorkspace`）。 */
interface SessionsServiceLite {
  list: SessionListObservable
  binding(id: string): SessionBindingLite | undefined
  fork(opts: { sessionId: string; increaseTitle?: boolean }): Promise<string>
}

/** 最小 workspaces 服务（只读；分叉动作反查归属，零注册 / 零 startSession）。 */
interface WorkspacesServiceLite {
  list: { getSnapshot(): { items: readonly unknown[] } }
}

/** 官方导航服务的最小面（inject 的必需服务，rc.2 起是唯一导航入口）。 */
interface UiWorkspaceLite {
  openWorkspace(workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void>
  /** 打开（选中）指定会话：`ISessions` 侧已无对应方法。 */
  openSession(target: string): void
}

/** workspaces lite 面：比 legacy 多 `sessionIds` / `archivedSessionIds`；只在此处适配，不改共享形状。 */
interface ForkActionsWorkspacesLite {
  list: {
    getSnapshot(): {
      items: Array<{ workspaceId: string; path: string; sessionIds?: string[] }>
      archivedSessionIds?: string[]
    }
  }
}

/** 本插件依赖的客户端 cordis 上下文；导出以供测试复用同一具名面。 */
export interface WorktreeClientContext {
  effect(callback: () => unknown, label?: string): void
  locale: LocaleService
  slots: SlotsService
  sessions: SessionsServiceLite
  workspaces: WorkspacesServiceLite
  /** 官方导航服务（必需）：打开工作区或会话的唯一入口。 */
  uiWorkspace: UiWorkspaceLite
  /** settings scope 取值入口（官方配置卡；宿主未裁剪 ui-settings 时存在）。 */
  configForms?: ConfigFormsLike
  provide(name: string, value: unknown): () => void
  /** 跨插件服务惰性解析（cordis `get`；对端缺席返回 undefined，不抛）。 */
  get(name: string): unknown
}

/** 客户端半区依赖的宿主服务名清单；`uiWorkspace` 是必需服务（rc.2 唯一导航入口，无降级路线）。 */
export const inject = ['slots', 'locale', 'sessions', 'workspaces', 'configForms', 'uiWorkspace']

/** 客户端半区入口：注册字典、面板与设置卡，副作用经 ctx.effect 回收。 */
export function apply(ctx: WorktreeClientContext): void {
  // 字典注册：`registerPluginLocale` 把 shared 通用层垫在本包字典底下，故本包不持 chrome 键。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, `${NS}: dictionaries`)

  // 跨插件服务出口 `worktreeSessionLookup`；位置硬约束：必须插在 dictionaries effect 之后（字典恒为索引 0）。
  ctx.effect(
    () => ctx.provide(WORKTREE_SESSION_LOOKUP_SERVICE, createWorktreeSessionLookup()),
    `${NS}: worktreeSessionLookup service`,
  )

  // 设置卡注册进 `plugins.bundle.config` 槽（槽 key = 包名，取数 NS = profile 条目 id）；缺 `configForms` 时仍无条件落一条、走默认值回退。
  ctx.effect(() => registerSettingsCard(ctx), `${NS}: settings card`)

  // 门控读面顶层取一次：`configForms.get(NS)` 的 scope 供四段门控 effect 复用（不引入 return 早退）。
  const configForms = ctx.configForms
  const scope = configForms?.get(NS)

  const t = (key: string): string => ctx.locale.bind(NS)(key)

  // 可选读取上下文菜单服务（不写进 inject；服务缺席或残缺时只跳过菜单贡献，其它注册照常）。
  const rawContextMenus: unknown = ctx.get?.('contextMenus')
  const contextMenus: ContextMenusLike | undefined =
    typeof rawContextMenus === 'object' &&
    rawContextMenus !== null &&
    typeof (rawContextMenus as { register?: unknown }).register === 'function' &&
    typeof (rawContextMenus as { notify?: unknown }).notify === 'function'
      ? (rawContextMenus as ContextMenusLike)
      : undefined

  const store = createWorktreeStore()

  // hero 面板的会话读取与动作一律按传入 sessionId 取行与绑定，不按快照「当前会话」反查。
  const rowOf = (sessionId: string): SessionSnapshotRow | undefined => ctx.sessions.list.getSnapshot().byId[sessionId]

  /** 该会话的 cwd（对外会话面有意省略它，只能从列表摘要取）。 */
  const cwdOf = (sessionId: string): string | undefined => {
    const cwd = rowOf(sessionId)?.cwd
    return typeof cwd === 'string' && cwd !== '' ? cwd : undefined
  }

  /** 该会话是否为空白会话（hero 新建页语义）。 */
  const blankOf = (sessionId: string): boolean => rowOf(sessionId)?.blank === true

  const currentSessionId = (): string | undefined => currentSessionIdOf(ctx.sessions.list.getSnapshot())

  /** 徽章读面：当前会话的 cwd 仍由 `cwdOf` 按该 id 取行。 */
  const currentCwd = (): string | undefined => {
    const id = currentSessionId()
    return id === undefined ? undefined : cwdOf(id)
  }

  /** 打开会话：rc.2 的唯一导航入口是 `uiWorkspace.openSession`（必需服务注入面，无回落）。 */
  const openSession = (id: string): void => {
    ctx.uiWorkspace.openSession(id)
  }

  /** 武装与解除的命令行都发往传入会话的绑定会话面；无绑定即「没有可注入的对话」。 */
  const runWorktreeCommand = async (sessionId: string, line: string): Promise<void> => {
    const session = ctx.sessions.binding(sessionId)?.session
    if (session === undefined) throw new Error(t(KEY.armNoSession))
    // 未列入 inject 的服务只能走 ctx.get；直接读 ctx.remote 或它的命名空间属性会触发宿主守卫。
    const remoteCommands = ctx.get?.('remote:commands') as RemoteCommandsLike | undefined
    if (remoteCommands !== undefined) {
      const result = await remoteCommands.execute(sessionId, line, [])
      if (!result.ok) throw new Error(t(KEY.armCommandFailed))
      const outcome = result.value?.result
      if (outcome === undefined) throw new Error(t(KEY.armCommandFailed))
      if (outcome.kind !== 'success') throw new Error(outcome.text || t(KEY.armCommandFailed))
      return
    }
    const result = await session.command(line)
    if (!result.ok || result.value.matched !== true) throw new Error(t(KEY.armCommandFailed))
  }

  /** 新建模式武装：name 恒为确定名，baseCommit 可选；成功后把三态写进该会话分片。 */
  const armWorktreeModeFor = async (sessionId: string, name: string, baseCommit?: string): Promise<void> => {
    const base = baseCommit !== undefined && baseCommit !== '' ? ` --base ${baseCommit}` : ''
    await runWorktreeCommand(sessionId, `/worktree mode-on ${name}${base}`)
    store.declare(sessionId, name)
  }

  /** 复用武装：下一条真实用户消息由 host 注入「在已存在 checkout 路径内工作」；path 原样（含空格）。 */
  const armReuseModeFor = async (sessionId: string, path: string, name: string): Promise<void> => {
    await runWorktreeCommand(sessionId, `/worktree mode-on reuse ${name} ${path}`)
    store.declare(sessionId, name)
  }

  /** 解除该会话的 worktree 武装并清空其分片。 */
  const disarmWorktreeModeFor = async (sessionId: string): Promise<void> => {
    await runWorktreeCommand(sessionId, '/worktree mode-off')
    store.clear(sessionId)
  }

  const worktreeFetchInFlight = new Map<string, Promise<WorktreeListItem[]>>()

  /** 拉取并缓存该会话的 worktree 列表；无 cwd → 静默 `[]`（不抛、不写 listError）；in-flight 按会话去重。 */
  const refreshWorktreesFor = (sessionId: string): Promise<WorktreeListItem[]> => {
    const cwd = cwdOf(sessionId)
    if (cwd === undefined) return Promise.resolve([])
    const inFlight = worktreeFetchInFlight.get(sessionId)
    if (inFlight !== undefined) return inFlight
    const pending = (async (): Promise<WorktreeListItem[]> => {
      try {
        const list = await fetchWorktrees(cwd, t)
        store.setList({ worktreeList: list, listError: null })
        return list
      } catch (err) {
        store.setList({ worktreeList: [], listError: err instanceof Error ? err.message : String(err) })
        return []
      } finally {
        worktreeFetchInFlight.delete(sessionId)
      }
    })()
    worktreeFetchInFlight.set(sessionId, pending)
    return pending
  }

  const branchFetchInFlight = new Map<string, Promise<WorktreeBranch[]>>()

  /** 拉取并缓存该会话的分支列表；无 cwd → 静默 `[]`；in-flight 按会话去重不重发。 */
  const refreshBranchesFor = (sessionId: string): Promise<WorktreeBranch[]> => {
    const cwd = cwdOf(sessionId)
    if (cwd === undefined) return Promise.resolve([])
    const inFlight = branchFetchInFlight.get(sessionId)
    if (inFlight !== undefined) return inFlight
    const pending = (async (): Promise<WorktreeBranch[]> => {
      try {
        const list = await fetchBranches(cwd, t)
        store.setBranches({ branches: list, branchesError: null })
        return list
      } catch (err) {
        store.setBranches({ branches: [], branchesError: err instanceof Error ? err.message : String(err) })
        return []
      } finally {
        branchFetchInFlight.delete(sessionId)
      }
    })()
    branchFetchInFlight.set(sessionId, pending)
    return pending
  }

  /** hero 槽注入面：按槽传入的 sessionId 与 t 合成面板 props，读、动、刷新都绑定该会话。 */
  const panelPropsOf = (sessionId: string, panelT: (key: string) => string): WorktreePanelProps => ({
    currentCwd: () => cwdOf(sessionId),
    currentBlank: () => blankOf(sessionId),
    armWorktreeMode: (name, baseCommit) => armWorktreeModeFor(sessionId, name, baseCommit),
    armReuseMode: (path, name) => armReuseModeFor(sessionId, path, name),
    disarmWorktreeMode: () => disarmWorktreeModeFor(sessionId),
    refreshWorktrees: () => refreshWorktreesFor(sessionId),
    refreshBranches: () => refreshBranchesFor(sessionId),
    store,
    sessionIdOf: () => sessionId,
    t: panelT,
  })

  // 徽章槽注册：受 `showSessionBadge` 门控，开关值翻转才摘挂。
  ctx.effect(() => {
    let dispose: (() => void) | undefined
    /** 门控去抖：摘挂只在开关值真正翻转时发生——否则每次配置保存都会白重挂徽章槽并重打一次 `/worktrees`（cwd 非 git 时必然 400）。 */
    let mountedValue: boolean | undefined
    const mount = (): void => {
      const enabled = readWorktreeSwitches(scope).showSessionBadge
      if (enabled === mountedValue) return
      mountedValue = enabled
      dispose?.()
      dispose = undefined
      if (!enabled) return
      dispose = ctx.slots.inject(CONVERSATION_SESSION_HEADER_ACTIONS_SLOT, () =>
        ctx.slots.register(
          {
            name: CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
            id: 'worktree-badge',
            // 负序号：静态会话上下文优先于交互操作。
            order: -30,
            locale: NS,
          },
          () =>
            h(WorktreeBadge, {
              store,
              sessionIdOf: currentSessionId,
              currentCwd,
              t,
              sessionList: ctx.sessions.list,
            }),
        ),
      )
    }
    mount()
    const stop = scope?.subscribe?.(mount)
    return (): void => {
      stop?.()
      dispose?.()
    }
  }, 'dsh-git-worktree: session badge slot')

  // 管理弹窗打开态：工作区贡献动作只写状态源，浮层条目按快照条件渲染（无 body root、不派发 Escape）。
  const managerModalState = createManagerModalState()
  const openManagerFor = (workspace: { path: string }): void => {
    managerModalState.open(workspace.path)
  }

  /** 惰性解析他包「自建打开菜单」组件：每次渲染现取，禁止在 apply 顶层缓存；对端缺席 → fail-open 不报错。 */
  const resolveOpenInAppMenu = (): OpenInAppMenuLike | undefined => {
    const face = ctx.get?.('openInEditorMenu') as { OpenInAppMenu?: unknown } | undefined
    const component = face?.OpenInAppMenu
    return typeof component === 'function' ? (component as OpenInAppMenuLike) : undefined
  }

  // 管理弹窗浮层：注册进 `shell.overlay`，无开关门控（条目自身条件渲染），disposer 交 ctx.effect 回收。
  ctx.effect(
    () =>
      ctx.slots.inject(SHELL_OVERLAY_SLOT, () =>
        ctx.slots.register(
          {
            name: SHELL_OVERLAY_SLOT,
            id: 'worktree-manager-modal',
            order: 100,
            locale: NS,
            inject: () => ({ state: managerModalState, resolveOpenInAppMenu }),
          },
          ManagerModalHolder,
        ),
      ),
    'dsh-git-worktree: manager modal overlay',
  )

  if (contextMenus !== undefined) {
    // 图标槽注册与开关无关，随插件 ctx.effect 生命周期回收。
    ctx.effect(
      () => registerContextMenuIcons(ctx.slots as unknown as ContextMenuSlotsLike),
      'dsh-git-worktree: context menu icons',
    )

    // 工作区贡献：开关变化先注销旧贡献再按新状态注册；清理时停止订阅并幂等注销。
    ctx.effect(() => {
      let disposeContribution: (() => void) | undefined
      const mountContribution = (): void => {
        disposeContribution?.()
        disposeContribution = undefined
        if (!readWorktreeSwitches(scope).showWorkspaceMenuRow) return
        disposeContribution = registerWorkspaceMenuContribution({
          contextMenus,
          t,
          onManage: (workspace) => openManagerFor(workspace),
        })
      }
      mountContribution()
      const stop = scope?.subscribe?.(mountContribution)
      return (): void => {
        stop?.()
        disposeContribution?.()
        disposeContribution = undefined
      }
    }, 'dsh-git-worktree: workspace menu contribution')

    // 会话头分叉贡献：开关变化先注销旧贡献再按新状态注册；清理时停止订阅并幂等注销。
    ctx.effect(() => {
      let disposeContribution: (() => void) | undefined
      const mountContribution = (): void => {
        disposeContribution?.()
        disposeContribution = undefined
        if (!readWorktreeSwitches(scope).showForkEntries) return
        disposeContribution = registerForkEntryContribution({
          contextMenus,
          t,
          sessions: ctx.sessions,
          openSession,
          workspaces: ctx.workspaces as unknown as ForkActionsWorkspacesLite,
          uiWorkspace: ctx.uiWorkspace,
          store,
          inheritWorktree: () => readWorktreeSwitches(scope).forkInherit,
        })
      }
      mountContribution()
      const stop = scope?.subscribe?.(mountContribution)
      return (): void => {
        stop?.()
        disposeContribution?.()
        disposeContribution = undefined
      }
    }, 'dsh-git-worktree: fork entry contribution')
  }

  // hero 武装入口：注册 `conversation.hero.options` 条目，受 `showArmingPanel` 门控；开关变化先释放旧注册再按新值挂载。
  ctx.effect(() => {
    let dispose: (() => void) | undefined
    const mount = (): void => {
      dispose?.()
      dispose = undefined
      if (!readWorktreeSwitches(scope).showArmingPanel) return
      dispose = ctx.slots.inject(CONVERSATION_HERO_OPTIONS_SLOT, () =>
        ctx.slots.register(
          {
            name: CONVERSATION_HERO_OPTIONS_SLOT,
            id: 'worktree-arming-panel',
            order: 100,
            locale: NS,
            // 槽按会话渲染：props 由注入面按该条目的 sessionId 现算，面板不自判当前会话。
            inject: () => ({ panelPropsOf }),
          },
          HeroArmingSlot,
        ),
      )
    }
    mount()
    const stop = scope?.subscribe?.(mount)
    return (): void => {
      stop?.()
      dispose?.()
      dispose = undefined
    }
  }, 'dsh-git-worktree: hero arming slot')
}
