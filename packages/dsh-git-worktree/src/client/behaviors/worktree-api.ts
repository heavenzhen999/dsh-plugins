/**
 * worktree 列表数据通道（browser 半区）：同源 fetch 到本包路由，错误走统一错误信封。
 *
 * @module dsh-git-worktree/client/behaviors/worktree-api
 */
import {
  GIT_WORKTREE_API,
  type ManageResult,
  type WorktreeActivateRequest,
  type WorktreeActivateResult,
  type WorktreeAdminRemoveKind,
  type WorktreeAdminRemoveRequest,
  type WorktreeBranch,
  type WorktreeError,
  type WorktreeListItem,
} from '../../shared/protocol.ts'
import { worktreeErrorMessage } from '@heavenzhen999/dsh-plugin-shared'
import { fmt } from '../i18n/index.ts'

/** 生成 worktree/auto-<8位短随机>（小写 hex）。 */
export function autoWorktreeName(): string {
  const rand = Math.random().toString(16).slice(2, 10)
  return `worktree/auto-${rand}`
}

/** 拉取 cwd 所在仓库的 git worktree 列表；非 2xx 抛本地化 Error，成功信封缺 worktrees 字段返回空数组。 */
export async function fetchWorktrees(cwd: string, t: (key: string) => string): Promise<WorktreeListItem[]> {
  const response = await fetch(GIT_WORKTREE_API.worktrees, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cwd }),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
    if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
    throw new Error(fmt(t('errorHttp'), { status: response.status }))
  }
  const payload = (await response.json().catch(() => null)) as { result?: { worktrees?: WorktreeListItem[] } } | null
  return payload?.result?.worktrees ?? []
}

/** 拉取 cwd 所在仓库的本地分支列表；非 2xx 抛本地化 Error，成功信封缺 branches 字段返回空数组。 */
export async function fetchBranches(cwd: string, t: (key: string) => string): Promise<WorktreeBranch[]> {
  const response = await fetch(GIT_WORKTREE_API.branches, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cwd }),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
    if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
    throw new Error(fmt(t('errorHttp'), { status: response.status }))
  }
  const payload = (await response.json().catch(() => null)) as { result?: { branches?: WorktreeBranch[] } } | null
  return payload?.result?.branches ?? []
}

/** /manage 请求 in-flight 去重（同 cwd 并发复用同一 promise）。 */
let manageInflight: { cwd: string; promise: Promise<ManageResult> } | null = null

/** `kind:'hint'`（非 git / 子目录）是成功态，调用方不抛；只有非 2xx 才 throw。 */
export function fetchManage(cwd: string, t: (key: string) => string): Promise<ManageResult> {
  if (manageInflight !== null && manageInflight.cwd === cwd) return manageInflight.promise
  const promise = (async (): Promise<ManageResult> => {
    const response = await fetch(GIT_WORKTREE_API.manage, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd }),
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
      if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
      throw new Error(fmt(t('errorHttp'), { status: response.status }))
    }
    const payload = (await response.json().catch(() => null)) as { result?: ManageResult } | null
    if (payload === null || payload.result === undefined) {
      throw new Error(fmt(t('errorHttp'), { status: 200 }))
    }
    return payload.result
  })()
  manageInflight = { cwd, promise }
  promise
    .catch(() => undefined)
    .finally(() => {
      if (manageInflight?.promise === promise) manageInflight = null
    })
  return promise
}

/** 行级删除/清理（/admin/remove 写端点——人类 GUI 面，禁暴露模型工具）；失败 → Error(本地化文案)。 */
export async function adminRemoveWorktree(
  request: WorktreeAdminRemoveRequest,
  t: (key: string) => string,
): Promise<void> {
  const response = await fetch(GIT_WORKTREE_API.adminRemove, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
    if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
    throw new Error(fmt(t('errorHttp'), { status: response.status }))
  }
}

/** 整仓失效清理请求体（`/admin/prune`；stale 行与 footer 共用的通道）。 */
export interface AdminPruneRequest {
  cwd: string
}

/** 整仓失效清理：真 `git worktree prune` + manifest 幽灵清理，幂等；返回被清名单。 */
export async function adminPrune(cwd: string, t: (key: string) => string): Promise<string[]> {
  const response = await fetch(GIT_WORKTREE_API.adminPrune, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cwd } satisfies AdminPruneRequest),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
    if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
    throw new Error(fmt(t('errorHttp'), { status: response.status }))
  }
  const payload = (await response.json().catch(() => null)) as { result?: { pruned?: string[] } } | null
  return payload?.result?.pruned ?? []
}

/** GUI 删除是 path 级清光（managed/ghost 只带 `name`，host 按 path + name 清空）；ack 勾选即强确认 → force 恒 true。 */
export function buildRemoveRequest(
  cwd: string,
  kind: WorktreeAdminRemoveKind,
  row: { name: string; path: string },
): WorktreeAdminRemoveRequest {
  const base: WorktreeAdminRemoveRequest = { cwd, kind, force: true }
  if (kind === 'managed' || kind === 'ghost') return { ...base, name: row.name }
  return { ...base, path: row.path }
}

/** 失败沿用本文件错误消费路径（`!response.ok` → `worktreeErrorMessage`，无 code → `errorHttp` 兜底）。 */
export async function postActivate(
  request: WorktreeActivateRequest,
  t: (key: string) => string,
): Promise<WorktreeActivateResult> {
  const response = await fetch(GIT_WORKTREE_API.activate, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: WorktreeError } | null
    if (body?.error?.code !== undefined) throw new Error(worktreeErrorMessage(body.error, t))
    throw new Error(fmt(t('errorHttp'), { status: response.status }))
  }
  const payload = (await response.json()) as { result?: WorktreeActivateResult }
  return payload.result as WorktreeActivateResult
}
