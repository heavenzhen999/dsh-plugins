/**
 * dsh-prompt-hub — 词库编排服务（`list` / `create` / `update` / `remove` 的唯一落点）。
 *
 * @module dsh-prompt-hub/host/behaviors/prompt-service
 */

import { normalizeEntry, type PromptDraft, type PromptEntry, type PromptFieldError } from '../../shared/prompt-entry.ts'
import { StoreWriteError, type PromptStore, type StoreWriteOperation } from './store.ts'

/** 更新用的字段补丁：形状与 `PromptDraft` 相同，语义是**合并**—— 字段缺省（`undefined`）表示「不改」，显式空串表示「清空该字段」（清空标题合法，见模块头）。 */
export type PromptPatch = PromptDraft

/** 服务层错误。 */
export type PromptError =
  | { readonly code: 'invalid-entry'; readonly details: readonly PromptFieldError[] }
  | { readonly code: 'not-found' }
  | {
      readonly code: 'store-write-failed'
      readonly path: string
      readonly operation: StoreWriteOperation
    }

/** 新增结果。 */
export type CreateResult =
  | { readonly ok: true; readonly entry: PromptEntry }
  | { readonly ok: false; readonly error: PromptError }

/** 更新结果。 */
export type UpdateResult =
  | { readonly ok: true; readonly entry: PromptEntry }
  | { readonly ok: false; readonly error: PromptError }

/** 删除结果：回被移除的条目供路由回执，但不提供任何恢复入口。 */
export type RemoveResult =
  | { readonly ok: true; readonly removed: PromptEntry }
  | { readonly ok: false; readonly error: PromptError }

/** 编排面。 */
export interface PromptService {
  list(): Promise<readonly PromptEntry[]>
  create(input: PromptDraft): Promise<CreateResult>
  update(id: string, patch: PromptPatch): Promise<UpdateResult>
  remove(id: string): Promise<RemoveResult>
}

/** 装配选项：`store` 必填；时钟与 `id` 生成器可注入，缺省走真实时钟与 `randomUUID`。 */
export interface PromptServiceOptions {
  /** 存储面（2.2 的 `createPromptStore`；装配期单例化）。 */
  readonly store: PromptStore
  /** 时钟注入（缺省 `new Date`）；用例借此断言顺序，而不是赌毫秒不同。 */
  readonly now?: () => Date
  readonly generateId?: () => string
}

/** `updatedAt` 降序比较；无法解析的时间戳退化为字符串比较（不抛错、不当作 0）。 */
function compareUpdatedAtDesc(left: PromptEntry, right: PromptEntry): number {
  const leftMs = Date.parse(left.updatedAt)
  const rightMs = Date.parse(right.updatedAt)
  if (Number.isNaN(leftMs) || Number.isNaN(rightMs)) {
    return right.updatedAt.localeCompare(left.updatedAt)
  }
  return rightMs - leftMs
}

/** 按 `updatedAt` 降序的副本（不改入参；稳定排序）。 */
function sortByUpdatedAtDesc(entries: readonly PromptEntry[]): PromptEntry[] {
  return [...entries].sort(compareUpdatedAtDesc)
}

/** 既有条目里最大的 `updatedAt`（毫秒）；空集合回 `undefined`。 */
function latestUpdatedAtMs(entries: readonly PromptEntry[]): number | undefined {
  let latest: number | undefined
  for (const entry of entries) {
    const ms = Date.parse(entry.updatedAt)
    if (Number.isNaN(ms)) continue
    if (latest === undefined || ms > latest) latest = ms
  }
  return latest
}

/** 生成新的 `updatedAt`：`max(本次时钟, 既有最大 updatedAt)`，保证单调不减；时钟与既有时间都不可用时回退 `Date.now`，绝不产出 `Invalid Date` 的 ISO 串。 */
function nextUpdatedAt(entries: readonly PromptEntry[], now: () => Date): string {
  const candidate = now().getTime()
  const latest = latestUpdatedAtMs(entries)
  const chosen = [candidate, latest].filter((value): value is number => value !== undefined && !Number.isNaN(value))
  const ms = chosen.length > 0 ? Math.max(...chosen) : Date.now()
  return new Date(ms).toISOString()
}

/** 把字段级错误翻成服务层错误（校验只经 2.1，本模块不自己判空 / 判限）。 */
function invalidEntry(details: readonly PromptFieldError[]): { ok: false; error: PromptError } {
  return { ok: false, error: { code: 'invalid-entry', details } }
}

/** `StoreWriteError` → `store-write-failed`；其它异常原样上抛（编程错误不该被伪装成写失败）。 */
function writeFailed(cause: unknown): { ok: false; error: PromptError } | undefined {
  if (!(cause instanceof StoreWriteError)) return undefined
  return {
    ok: false,
    error: { code: 'store-write-failed', path: cause.path, operation: cause.operation },
  }
}

/** 造一个词库编排服务；装配期单例化后注入路由。 */
export function createPromptService(options: PromptServiceOptions): PromptService {
  const { store } = options
  const now = options.now ?? (() => new Date())
  const generateId = options.generateId ?? (() => crypto.randomUUID())

  let queue: Promise<unknown> = Promise.resolve()

  /** 把一个写任务排到链尾；任务自身抛错只影响它自己的返回值。 */
  function serialize<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task)
    queue = run.catch(() => {})
    return run
  }

  async function list(): Promise<readonly PromptEntry[]> {
    const snapshot = await store.load()
    return sortByUpdatedAtDesc(snapshot.entries)
  }

  function create(input: PromptDraft): Promise<CreateResult> {
    return serialize<CreateResult>(async () => {
      // 先校验再读盘：非法草稿连读都不必做，更不会留下写入痕迹。
      const normalized = normalizeEntry(input)
      if (normalized.errors.length > 0) return invalidEntry(normalized.errors)

      const snapshot = await store.load()
      const entries = [...snapshot.entries]
      const timestamp = nextUpdatedAt(entries, now)
      const entry: PromptEntry = {
        id: generateId(),
        title: normalized.title,
        body: normalized.body,
        tags: normalized.tags,
        ...(normalized.source === undefined ? {} : { source: normalized.source }),
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      try {
        // 首位插入 + 统一排序：`updatedAt` 已保证不小于既有最大值，故 `entry` 必在首位。
        await store.save(sortByUpdatedAtDesc([entry, ...entries]))
      } catch (cause) {
        const failure = writeFailed(cause)
        if (failure !== undefined) return failure
        throw cause
      }

      return { ok: true, entry }
    })
  }

  function update(id: string, patch: PromptPatch): Promise<UpdateResult> {
    return serialize<UpdateResult>(async () => {
      const snapshot = await store.load()
      const index = snapshot.entries.findIndex((entry) => entry.id === id)
      if (index < 0) return { ok: false, error: { code: 'not-found' } }

      const existing = snapshot.entries[index]
      // 合并而非替换：缺省字段保留原值，显式空串照原样送进归一函数（清空标题合法，见模块头）。
      const source = patch.source ?? existing.source
      const merged: PromptDraft = {
        title: patch.title ?? existing.title,
        body: patch.body ?? existing.body,
        tags: patch.tags ?? existing.tags,
        ...(source === undefined ? {} : { source }),
      }

      const normalized = normalizeEntry(merged)
      if (normalized.errors.length > 0) return invalidEntry(normalized.errors)

      const entries = [...snapshot.entries]
      const entry: PromptEntry = {
        id: existing.id,
        title: normalized.title,
        body: normalized.body,
        tags: normalized.tags,
        ...(normalized.source === undefined ? {} : { source: normalized.source }),
        createdAt: existing.createdAt,
        updatedAt: nextUpdatedAt(entries, now),
      }
      entries[index] = entry

      try {
        await store.save(sortByUpdatedAtDesc(entries))
      } catch (cause) {
        const failure = writeFailed(cause)
        if (failure !== undefined) return failure
        throw cause
      }

      return { ok: true, entry }
    })
  }

  function remove(id: string): Promise<RemoveResult> {
    return serialize<RemoveResult>(async () => {
      const snapshot = await store.load()
      const index = snapshot.entries.findIndex((entry) => entry.id === id)
      // 找不到即 `not-found`：删除不可恢复，第二次删同一个 id 只能是「不存在」。
      if (index < 0) return { ok: false, error: { code: 'not-found' } }

      const removed = snapshot.entries[index]
      const remaining = snapshot.entries.filter((entry) => entry.id !== id)

      try {
        // 整份文档只写剩下的条目：没有回收站字段，删掉的条目在磁盘上不留任何痕迹。
        await store.save(remaining)
      } catch (cause) {
        const failure = writeFailed(cause)
        if (failure !== undefined) return failure
        throw cause
      }

      return { ok: true, removed }
    })
  }

  return { list, create, update, remove }
}
