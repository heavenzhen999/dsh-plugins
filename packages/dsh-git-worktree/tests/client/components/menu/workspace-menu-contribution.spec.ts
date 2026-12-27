// @vitest-environment jsdom
/**
 * 工作区菜单贡献：注册、resolve 动作、管理回调参数、注销与取消路径。
 */
import { describe, expect, it, vi } from 'vitest'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuObservableSnapshot,
  ContextMenuTargetKind,
  ContextMenusLike,
  WorkspaceMenuTarget,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, zh } from '../../../../src/client/i18n/index.ts'
import { WORKSPACE_MANAGE_MENU_ICON_KEY } from '../../../../src/client/components/menu/context-menu-register.ts'
import {
  registerWorkspaceMenuContribution,
  WORKSPACE_MENU_CONTRIBUTION_ID,
  WORKSPACE_MENU_CONTRIBUTION_ORDER,
  type WorkspaceManageRequest,
  type WorkspaceMenuContributionDeps,
  type WorkspaceMenuTranslate,
} from '../../../../src/client/components/menu/workspace-menu-contribution.ts'

const target: WorkspaceMenuTarget = {
  workspaceId: 'workspace-1',
  path: '/Users/dev/workspace',
  displayTitle: 'workspace',
}

const zhText = zh as Record<string, string>
const enText = en as Record<string, string>

function translate(lang: 'zh' | 'en'): WorkspaceMenuTranslate {
  const dict = lang === 'zh' ? zhText : enText
  return (key) => dict[key] ?? key
}

interface Harness {
  readonly contextMenus: ContextMenusLike
  readonly contributions: Map<string, ContextMenuContribution<'workspace'>>
  readonly disposeCount: () => number
  readonly resolve: (
    resolveTarget: WorkspaceMenuTarget,
    signal?: AbortSignal,
  ) => readonly ContextMenuAction[] | Promise<readonly ContextMenuAction[]> | undefined
}

function makeContextMenus(): Harness {
  const contributions = new Map<string, ContextMenuContribution<'workspace'>>()
  let disposeCount = 0
  const contextMenus: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(contribution: ContextMenuContribution<K>): () => void {
      const workspaceContribution = contribution as ContextMenuContribution<'workspace'>
      contributions.set(workspaceContribution.id, workspaceContribution)
      return () => {
        if (!contributions.delete(workspaceContribution.id)) return
        disposeCount += 1
      }
    },
    notify(): void {},
  }
  return {
    contextMenus,
    contributions,
    disposeCount: () => disposeCount,
    resolve: (resolveTarget, signal = new AbortController().signal) =>
      contributions.get(WORKSPACE_MENU_CONTRIBUTION_ID)?.resolve(resolveTarget, signal),
  }
}

interface Registered {
  readonly harness: Harness
  readonly dispose: () => void
  readonly calls: WorkspaceManageRequest[]
  readonly onManage: (workspace: WorkspaceManageRequest) => void
  readonly contribution: ContextMenuContribution<'workspace'>
}

function registerContribution(overrides: Partial<WorkspaceMenuContributionDeps> = {}): Registered {
  const harness = makeContextMenus()
  const calls: WorkspaceManageRequest[] = []
  const onManage = (workspace: WorkspaceManageRequest): void => {
    calls.push(workspace)
  }
  const dispose = registerWorkspaceMenuContribution({
    contextMenus: harness.contextMenus,
    t: translate('zh'),
    onManage,
    ...overrides,
  })
  const contribution = harness.contributions.get(WORKSPACE_MENU_CONTRIBUTION_ID)
  if (contribution === undefined) throw new Error('工作区菜单贡献未注册')
  return { harness, dispose, calls, onManage, contribution }
}

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

async function resolveActions(
  contribution: ContextMenuContribution<'workspace'>,
  signal: AbortSignal = new AbortController().signal,
): Promise<readonly ContextMenuAction[]> {
  return contribution.resolve(target, signal)
}

describe('工作区菜单贡献 · 注册与注销', () => {
  it('注册 id 固定、目标为 workspace、order 位于宿主 rename/delete 之后', () => {
    const { contribution } = registerContribution()
    expect(contribution.id).toBe(WORKSPACE_MENU_CONTRIBUTION_ID)
    expect(contribution.id).toBe('dsh-git-worktree.workspace-manage')
    expect(contribution.target).toBe('workspace')
    expect(contribution.order).toBe(WORKSPACE_MENU_CONTRIBUTION_ORDER)
    expect(contribution.order).toBe(500)
    expect(contribution.order).toBeGreaterThan(300)
    expect(contribution.order).toBeGreaterThan(100)
  })

  it('注销后贡献不再可解析，重复注销幂等只调用一次宿主 disposer', () => {
    const { harness, dispose } = registerContribution()
    expect(harness.resolve(target)).toBeDefined()
    dispose()
    expect(harness.resolve(target)).toBeUndefined()
    dispose()
    expect(harness.disposeCount()).toBe(1)
  })

  it('注销后 resolve 不再产出动作', async () => {
    const { contribution, dispose } = registerContribution()
    dispose()
    await expect(resolveActions(contribution)).resolves.toEqual([])
  })
})

describe('工作区菜单贡献 · resolve 动作', () => {
  it('resolve 返回单个「Worktree 管理」动作，带文件夹图标 key', async () => {
    const { contribution } = registerContribution()
    const actions = await resolveActions(contribution)
    expect(actions).toHaveLength(1)
    const manage = actionById(actions, 'manage')
    expect(manage.label).toBe('Worktree 管理')
    expect(manage.icon?.key).toBe(WORKSPACE_MANAGE_MENU_ICON_KEY)
    expect(manage.icon?.key).toBe('dsh-git-worktree.workspace-manage')
  })

  it('英文词典下文案为 Worktree Manager', async () => {
    const { contribution } = registerContribution({ t: translate('en') })
    const actions = await resolveActions(contribution)
    expect(actionById(actions, 'manage').label).toBe('Worktree Manager')
  })

  it('observe 在提供 locale 源时返回该源，未提供时返回空数组', () => {
    const localeSource: ContextMenuObservableSnapshot<string> = {
      getSnapshot: () => 'zh',
      subscribe: () => () => {},
    }
    const withSource = registerContribution({ localeSource })
    expect(withSource.contribution.observe?.(target)).toEqual([localeSource])
    const withoutSource = registerContribution()
    expect(withoutSource.contribution.observe?.(target)).toEqual([])
  })

  it('已取消的信号不产出动作：resolve 以 AbortError 拒绝', async () => {
    const { contribution } = registerContribution()
    const controller = new AbortController()
    controller.abort()
    const outcome = await resolveActions(contribution, controller.signal).catch((cause: unknown) => cause)
    expect(outcome).toMatchObject({ name: 'AbortError' })
  })
})

describe('工作区菜单贡献 · 管理动作执行', () => {
  it('run 以捕获的 workspaceId、path、displayTitle 调 onManage，且不派发 Escape 键盘事件', async () => {
    const { calls, contribution } = registerContribution()
    const keydown = vi.fn()
    document.addEventListener('keydown', keydown)
    try {
      const actions = await resolveActions(contribution)
      await actionById(actions, 'manage').run?.()
    } finally {
      document.removeEventListener('keydown', keydown)
    }
    expect(calls).toEqual([{ workspaceId: 'workspace-1', path: '/Users/dev/workspace', title: 'workspace' }])
    expect(keydown).not.toHaveBeenCalled()
  })

  it('onManage 抛出异常时 run 以拒绝结束，交给宿主反馈', async () => {
    const { contribution } = registerContribution({
      onManage: () => {
        throw new Error('manage failed')
      },
    })
    const actions = await resolveActions(contribution)
    await expect(actionById(actions, 'manage').run?.()).rejects.toThrow('manage failed')
  })

  it('动作运行不影响其它插件贡献', async () => {
    const { harness, calls, contribution } = registerContribution()
    const other: ContextMenuContribution<'workspace'> = {
      id: 'other-plugin.workspace',
      target: 'workspace',
      order: 600,
      resolve: () => [{ id: 'other', label: 'Other' }],
    }
    const disposeOther = harness.contextMenus.register(other)
    const actions = await resolveActions(contribution)
    await actionById(actions, 'manage').run?.()
    expect(calls).toHaveLength(1)
    expect(harness.contributions.has('other-plugin.workspace')).toBe(true)
    const otherActions = await harness.contributions
      .get('other-plugin.workspace')
      ?.resolve(target, new AbortController().signal)
    expect(otherActions?.map((action) => action.id)).toEqual(['other'])
    disposeOther()
    expect(harness.contributions.has('other-plugin.workspace')).toBe(false)
  })

  it('注销后旧动作不再执行；宿主选择前中止准备信号时动作仍执行', async () => {
    const first = registerContribution()
    const firstActions = await resolveActions(first.contribution)
    first.dispose()
    await actionById(firstActions, 'manage').run?.()
    expect(first.calls).toEqual([])

    const second = registerContribution()
    const controller = new AbortController()
    const secondActions = await resolveActions(second.contribution, controller.signal)
    controller.abort()
    await actionById(secondActions, 'manage').run?.()
    expect(second.calls).toEqual([{ workspaceId: target.workspaceId, path: target.path, title: target.displayTitle }])
  })
})
