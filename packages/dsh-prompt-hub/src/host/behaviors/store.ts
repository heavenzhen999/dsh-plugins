/**
 * dsh-prompt-hub — 词库 JSON 文档的唯一读写点。
 *
 * @module dsh-prompt-hub/host/behaviors/store
 */

import { readFile, rename } from 'node:fs/promises'
import {
  AtomicWriteError,
  DSH_HOME_DIR_NAME,
  DSH_HOME_ENV,
  resolveDshHome,
  writeFileAtomic,
} from '@heavenzhen999/dsh-plugin-shared'
import { join } from 'node:path'
import { normalizeEntry, type PromptEntry, type PromptSource } from '../../shared/prompt-entry.ts'
import { asRecord } from '../../shared/record.ts'

/** harness home 环境变量名（与 harness `@deepseek-ai/dsh-home-paths` 同口径）。 */
export { DSH_HOME_ENV }

/** 默认 harness home 目录名（`~/.dsh`）。 */
export { DSH_HOME_DIR_NAME }

/** 本插件的数据目录名（.dsh，prompt-hub，`）。 */
export const PROMPT_HUB_DIR_NAME = 'prompt-hub'

/** 数据文件名。 */
export const PROMPT_HUB_FILE_NAME = 'prompts.json'

/** 文档级升版位；未知值按损坏处理，不猜测、不迁移。 */
export const PROMPT_HUB_DOCUMENT_VERSION = 1

/** 写失败发生在哪个阶段——路由侧据此只记阶段与错误码，不记用户正文。 */
export type StoreWriteOperation = 'mkdir' | 'write' | 'sync' | 'rename'

/** 解析 harness home 根：实现与常量在共享包（`resolveDshHome`）。 */
export { resolveDshHome }

/** 本插件数据目录绝对路径（目录不存在**不创建**，创建只发生在 `save`）。 */
export function resolvePromptHubDir(env: Record<string, string | undefined> = process.env): string {
  return join(resolveDshHome(env), PROMPT_HUB_DIR_NAME)
}

/** 数据文件绝对路径。 */
export function resolvePromptStorePath(env: Record<string, string | undefined> = process.env): string {
  return join(resolvePromptHubDir(env), PROMPT_HUB_FILE_NAME)
}

/** 读取的三分类结果；`ok` 额外带 `dropped`：个别条目非法被逐条丢弃的条数。 */
export type StoreLoadResult =
  | { readonly kind: 'ok'; readonly entries: readonly PromptEntry[]; readonly dropped?: number }
  | { readonly kind: 'missing'; readonly entries: readonly PromptEntry[]; readonly path: string }
  | { readonly kind: 'corrupt'; readonly entries: readonly PromptEntry[]; readonly path: string }

/** 写入失败的结构化错误（`ENOSPC`）。 */
export class StoreWriteError extends Error {
  /** 固定错误码，与设计 §Error Handling 的 `store-write-failed` 同名。 */
  readonly code = 'store-write-failed' as const
  /** 目标数据文件绝对路径（不是临时文件路径）。 */
  readonly path: string
  readonly operation: StoreWriteOperation

  constructor(
    message: string,
    options: { readonly path: string; readonly operation: StoreWriteOperation; readonly cause?: unknown },
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'StoreWriteError'
    this.path = options.path
    this.operation = options.operation
  }
}

/** 词库存储面。 */
export interface PromptStore {
  /** 解析数据文件绝对路径（目录不存在不创建）。 */
  readonly filePath: string
  /** 读取文档；永不抛错，缺文件与损坏都降级为空列表 + 分类。 */
  load(): Promise<StoreLoadResult>
  /** 原子替换整份文档：临时文件写入 → fsync → rename。失败抛 {@link StoreWriteError}。 */
  save(entries: readonly PromptEntry[]): Promise<void>
}

/** 装配选项：`filePath` 供测试注入，`env` 供路径解析注入（缺省 `process.env`）。 */
export interface PromptStoreOptions {
  /** 显式数据文件路径；给出时不再解析 home。 */
  readonly filePath?: string
  /** 路径解析用的环境变量表；缺省读 `process.env`。 */
  readonly env?: Record<string, string | undefined>
}

/** 读来源标记：`capturedAt` 必须是非空字符串，`role` 可缺省但取值受限。 */
function reviveSource(value: unknown): PromptSource | undefined {
  const record = asRecord(value)
  if (record === undefined) return undefined
  const { role, capturedAt } = record
  if (typeof capturedAt !== 'string' || capturedAt.trim() === '') return undefined
  if (role === undefined) return { capturedAt }
  if (role !== 'user' && role !== 'assistant') return undefined
  return { role, capturedAt }
}

/** 读标签：接受字符串（表单整行）或字符串数组；混入的非字符串项交给归一函数跳过。 */
function reviveTags(value: unknown): string | readonly string[] | undefined {
  if (typeof value === 'string') return value
  if (!Array.isArray(value)) return undefined
  return value.filter((item): item is string => typeof item === 'string')
}

/** 单条条目复活：形状不符 → `undefined`（该条丢弃），否则过一遍 `normalizeEntry` 拿归一值；`id` / `createdAt` / `updatedAt` 原样保留——它们是编排层的稳定标识与时间戳，归一函数不产也不改。 */
function reviveEntry(value: unknown): PromptEntry | undefined {
  const record = asRecord(value)
  if (record === undefined) return undefined

  const { id, createdAt, updatedAt } = record
  if (typeof id !== 'string' || id.trim() === '') return undefined
  if (typeof createdAt !== 'string' || typeof updatedAt !== 'string') return undefined

  const tags = reviveTags(record.tags)
  const source = reviveSource(record.source)
  const normalized = normalizeEntry({
    ...(typeof record.title === 'string' ? { title: record.title } : {}),
    ...(typeof record.body === 'string' ? { body: record.body } : {}),
    ...(tags === undefined ? {} : { tags }),
    ...(source === undefined ? {} : { source }),
  })
  // 归一后的字段级错误（正文为空、标签超限）说明该条已不可持久化：丢弃而不是带病返回。
  if (normalized.errors.length > 0) return undefined

  return {
    id,
    title: normalized.title,
    body: normalized.body,
    tags: normalized.tags,
    ...(normalized.source === undefined ? {} : { source: normalized.source }),
    createdAt,
    updatedAt,
  }
}

/** 解析整份文档文本：结构不符 → `undefined`（调用方判 `corrupt`）。 */
function parseDocument(
  text: string,
): { readonly entries: readonly PromptEntry[]; readonly dropped: number } | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return undefined
  }

  const document = asRecord(raw)
  if (document === undefined) return undefined
  if (document.version !== PROMPT_HUB_DOCUMENT_VERSION) return undefined
  if (!Array.isArray(document.entries)) return undefined

  const entries: PromptEntry[] = []
  let dropped = 0
  for (const item of document.entries) {
    const entry = reviveEntry(item)
    if (entry === undefined) {
      dropped += 1
      continue
    }
    entries.push(entry)
  }
  return { entries, dropped }
}

/** 判断错误是否带指定 errno 码（`NodeJS.ErrnoException` 的结构判定）。 */
function hasErrnoCode(cause: unknown, code: string): boolean {
  const record = asRecord(cause)
  return record !== undefined && record.code === code
}

/** 把底层错误包成结构化写错误；消息里带阶段与路径，不带任何条目正文。 */
function toWriteError(target: string, operation: StoreWriteOperation, cause: unknown): StoreWriteError {
  const detail = cause instanceof Error ? cause.message : String(cause)
  return new StoreWriteError(`词库写入失败（${operation}）：${target}：${detail}`, {
    path: target,
    operation,
    cause,
  })
}

async function preserveCorruptDocument(target: string): Promise<void> {
  let text: string
  try {
    text = await readFile(target, 'utf8')
  } catch {
    return
  }
  if (parseDocument(text) !== undefined) return

  // 时间戳里的 `:` / `.` 在 Windows 文件名中非法，统一换成 `-`。
  const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
  try {
    await rename(target, `${target}.corrupt-${stamp}`)
  } catch (cause) {
    throw toWriteError(target, 'rename', cause)
  }
}

/** 原子写失败阶段：读共享 `AtomicWriteError.stage`（`mkdir` / `write` / `sync` / `rename`）。 */
function writeStageOf(cause: unknown): StoreWriteOperation {
  return cause instanceof AtomicWriteError ? cause.stage : 'write'
}

/** 原子替换：建父目录 → `.tmp-<pid>` 写入 → fsync → rename 全交给共享 `writeFileAtomic`。 */
async function writeDocument(target: string, entries: readonly PromptEntry[]): Promise<void> {
  await preserveCorruptDocument(target)

  // 末尾补换行：让文件在编辑器 / `git diff` 里形态正常，且仍是合法 JSON。
  const serialized = `${JSON.stringify({ version: PROMPT_HUB_DOCUMENT_VERSION, entries }, null, 2)}\n`
  try {
    await writeFileAtomic(target, serialized)
  } catch (cause) {
    throw toWriteError(target, writeStageOf(cause), cause)
  }
}

/** 吞掉一次失败：进程内写队列需要的只是「上一次结束了」这个事实。 */
function ignoreFailure(): void {}

/** 造一个词库存储面；装配期单例化后注入 `PromptService` 与 `Routes`。 */
export function createPromptStore(options: PromptStoreOptions = {}): PromptStore {
  const filePath = options.filePath ?? resolvePromptStorePath(options.env)
  let queue: Promise<void> = Promise.resolve()

  async function load(): Promise<StoreLoadResult> {
    let text: string
    try {
      text = await readFile(filePath, 'utf8')
    } catch (cause) {
      if (hasErrnoCode(cause, 'ENOENT')) return { kind: 'missing', entries: [], path: filePath }
      // 读不动的其它错误（EACCES / EISDIR / ELOOP…）一律按损坏降级：需求 8.4 要求可读态 + 路径。
      // 而不是把用户挡在一个抛错的界面前。
      return { kind: 'corrupt', entries: [], path: filePath }
    }

    const parsed = parseDocument(text)
    if (parsed === undefined) return { kind: 'corrupt', entries: [], path: filePath }
    return { kind: 'ok', entries: parsed.entries, dropped: parsed.dropped }
  }

  function save(entries: readonly PromptEntry[]): Promise<void> {
    const run = queue.then(() => writeDocument(filePath, entries))
    queue = run.catch(ignoreFailure)
    return run
  }

  return { filePath, load, save }
}
