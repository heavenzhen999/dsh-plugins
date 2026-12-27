/**
 * `/worktree` 人类命令面（9 个子命令含别名）；finish / bring-back / remove / prune 仅人类可触发，模型工具面永不暴露。
 *
 * @module dsh-git-worktree/host/commands/worktree
 */
import type { Context } from '@deepseek-ai/cordis'
import type { WorktreeEntry, WorktreeManager } from '../behaviors/manager.ts'
import { registerWorkspaceHooks, type WorkspaceHooks } from '../behaviors/workspace.ts'

/** 武装载荷（armed Map 的值）：首条用户消息按 kind 分派注入文案。 */
export type ArmedPayload =
  | { kind: 'create'; name: string; baseCommit?: string }
  | { kind: 'reuse'; name: string; path: string }

/** 命令参数解析出的动作分支。 */
export type Parsed =
  | { kind: 'list' }
  | { kind: 'status'; name?: string }
  | { kind: 'modeOn'; payload: ArmedPayload }
  | { kind: 'modeOff' }
  | { kind: 'create'; name: string; baseCommit?: string; includeUncommitted: boolean }
  | { kind: 'finish'; name: string; message: string }
  | { kind: 'bringBack'; name: string; message?: string }
  | { kind: 'remove'; name: string; force: boolean }
  | { kind: 'prune' }
  | { kind: 'usage' }
  | { kind: 'unknown'; verb: string }

/** handler 可见的 invocation 最小面（核心类型包未安装 → 结构面窄化一次）。 */
export interface CommandInvocationLike {
  rawInput: string
  agent?: {
    session?: {
      id?: string
      cwd?: string
      header?: { cwd?: string }
    }
  }
}

interface CommandResultLike {
  kind: 'success' | 'error'
  text: string
}

/** 一条命令的注册定义面（`CommandsServiceLike.register` 的入参）；导出是给测试复用同一具名面。 */
export interface WorktreeCommandDefinition {
  name: string
  description: string
  input: { hint: string }
  handler: (invocation: CommandInvocationLike) => Promise<CommandResultLike>
}

/** 宿主 commands 服务的最小面（核心类型包未安装 → 结构面窄化一次）。 */
export interface CommandsServiceLike {
  register(definition: WorktreeCommandDefinition): () => void
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    commands: CommandsServiceLike
  }
}

/** `/worktree status` 行面：`manager.status` 在记录上补了 live 探测字段，此处按行面窄化。 */
interface WorktreeStatusView extends WorktreeEntry {
  head: string | null
  dirty: boolean
}

const USAGE =
  'Usage: /worktree mode-on [<name>] [--base <branch>] | mode-on reuse <name> <path> | mode-off | create <name> [<base>] [--carry] | list | status [<name>] | finish <name> <message> | bring-back <name> [<message>] | remove <name> [--force] | prune'

/** host 侧 auto 名：`/worktree mode-on` 无名时由 host 掷名，与 client 侧 `autoWorktreeName` 同款。 */
export function hostAutoWorktreeName(): string {
  const rand = Math.random().toString(16).slice(2, 10)
  return `worktree/auto-${rand}`
}

function formatEntry(entry: {
  name: string
  state: string
  branch: string | null
  head?: string | null
  dirty?: boolean
  path: string
}): string {
  const head = entry.head ? entry.head.slice(0, 7) : '\u2014'
  const dirty = entry.dirty ? ' dirty' : ''
  return `${entry.name.padEnd(24)} ${entry.state.padEnd(12)} ${entry.branch ?? '\u2014'} @ ${head}${dirty} ${entry.path}`
}

/** 解析 `/worktree mode-on` 之后的余部为武装载荷；依赖注入式纯函数，可单测。 */
export function parseModeOn(afterCmd: string): { ok: true; payload: ArmedPayload } | { ok: false } {
  const reuseHead = /^reuse(?:\s|$)/u.test(afterCmd)
  if (reuseHead) {
    const nameBody = afterCmd.slice('reuse'.length).trimStart()
    const name = nameBody.split(/\s+/u, 1)[0] ?? ''
    if (name === '') return { ok: false }
    const path = nameBody.slice(name.length).trim()
    if (path === '') return { ok: false }
    if (path.split(/\s+/u).filter(Boolean).includes('--base')) return { ok: false }
    return { ok: true, payload: { kind: 'reuse', name, path } }
  }
  // create 形式：首个 token 为可选分支名，支持可选 --base <branch>；parse 内归一，ArmedPayload create.name 恒 string。
  const tokens = afterCmd.trim().split(/\s+/u).filter(Boolean)
  if (tokens.length === 0) {
    return { ok: true, payload: { kind: 'create', name: hostAutoWorktreeName() } }
  }
  const first = tokens[0]!
  let name: string | null = null
  let rest = tokens
  if (!first.startsWith('-')) {
    name = first
    rest = tokens.slice(1)
  }
  const baseIndex = rest.indexOf('--base')
  if (baseIndex !== -1) {
    const value = rest[baseIndex + 1]
    if (value === undefined || value.startsWith('-')) return { ok: false } // 缺值 → usage
    const base = { name: name ?? hostAutoWorktreeName(), baseCommit: value }
    return { ok: true, payload: { kind: 'create', ...base } }
  }
  return { ok: true, payload: { kind: 'create', name: name ?? hostAutoWorktreeName() } }
}

/** 将 `/worktree <args>` 原始输入解析为结构化命令描述符。 */
export function parse(rawInput: string): Parsed {
  const body = rawInput.trim()
  const tokens = body.split(/\s+/u).filter(Boolean)
  if (tokens.length === 0) return { kind: 'list' }

  const [verb, ...rest] = tokens

  switch (verb) {
    case 'list':
    case 'ls':
      return { kind: 'list' }

    case 'status':
    case 'info':
      return { kind: 'status', name: rest[0] }

    case 'mode-on': {
      // 从原始行剥离 `mode-on` 前缀取余部：verbatim path 需要逐字节余部，禁止 split 全行后取 path（空格路径会被截断）。
      const afterCmd = body.slice(verb.length).trimStart()
      const parsedOn = parseModeOn(afterCmd)
      if (!parsedOn.ok) return { kind: 'usage' }
      return { kind: 'modeOn', payload: parsedOn.payload }
    }

    case 'mode-off':
      return { kind: 'modeOff' }

    case 'create': {
      const name = rest[0]
      if (!name) return { kind: 'usage' }
      const carry = rest.includes('--carry') || rest.includes('-c')
      const positional = rest.filter((t) => !t.startsWith('-'))
      const baseCommit = positional[1]
      return { kind: 'create', name, baseCommit, includeUncommitted: carry }
    }

    case 'finish': {
      const name = rest[0]
      const message = rest.slice(1).join(' ')
      if (!name || !message) return { kind: 'usage' }
      return { kind: 'finish', name, message }
    }

    case 'bring-back':
    case 'bringback':
    case 'move-to-local': {
      const name = rest[0]
      const message = rest.slice(1).join(' ')
      if (!name) return { kind: 'usage' }
      return { kind: 'bringBack', name, message: message || undefined }
    }

    case 'remove':
    case 'delete': {
      const name = rest[0]
      if (!name) return { kind: 'usage' }
      return { kind: 'remove', name, force: rest.includes('--force') || rest.includes('-f') }
    }

    case 'prune':
      return { kind: 'prune' }

    default:
      return { kind: 'unknown', verb }
  }
}

interface ModeActions {
  arm(sessionId: string, payload: ArmedPayload): void
  disarm(sessionId: string): void
}

/** 在宿主 context 上注册 `/worktree` 命令；传入 `hooks` 时与 makeRoutes 复用同一实例，缺省保持内部自建。 */
export function registerWorktreeCommand(
  ctx: Context,
  manager: WorktreeManager,
  modeActions: ModeActions = { arm() {}, disarm() {} },
  hooks?: WorkspaceHooks,
): void {
  const workspaceHooks = hooks ?? registerWorkspaceHooks(ctx)

  const commands = ctx.commands
  commands.register({
    name: 'worktree',
    description: 'manage task-scoped git worktrees: mode-on/mode-off/create/list/status/finish/bring-back/remove/prune',
    input: { hint: USAGE.replace(/^Usage: /, '') },
    handler: async (invocation: CommandInvocationLike) => {
      const parsed = parse(invocation.rawInput)
      const agent = invocation.agent
      // 会话 cwd：`header.cwd` 优先、回落 `session.cwd`；上游字段可选而 manager 入参要求 `string`，此处窄化一次。
      const cwd = (agent?.session?.header?.cwd ?? agent?.session?.cwd) as string
      const currentDir = cwd
      const sessionId: string | null = agent?.session?.id ?? null

      try {
        switch (parsed.kind) {
          case 'usage':
          case 'unknown':
            return { kind: 'error' as const, text: USAGE }

          case 'modeOn': {
            if (sessionId === null) return { kind: 'error' as const, text: 'mode requires an active session' }
            let payload = parsed.payload
            if (payload.kind === 'create') {
              // 无名 mode-on → host 掷 auto 名；此处防御性兜底空串，双重归一无害。
              const name = (payload.name ?? '').trim() === '' ? hostAutoWorktreeName() : payload.name.trim()
              payload = { kind: 'create', name, baseCommit: payload.baseCommit }
            }
            if (payload.kind === 'reuse') {
              // reuse 绑定落盘：同一 checkout 追加 createdBy=当前会话的记录（幂等）；主 checkout / 非受管 path 拒绝即不 arm。
              await manager.bindExisting({
                name: payload.name,
                path: payload.path,
                cwd,
                createdBy: sessionId,
              })
              modeActions.arm(sessionId, payload)
              return {
                kind: 'success' as const,
                text: `Worktree 模式已启用（复用：${payload.name} @ ${payload.path}）`,
              }
            }
            modeActions.arm(sessionId, payload)
            const base = payload.baseCommit !== undefined ? `（基于 ${payload.baseCommit}）` : ''
            return {
              kind: 'success' as const,
              text: `Worktree 模式已启用（分支：${payload.name}${base}）`,
            }
          }

          case 'modeOff': {
            if (sessionId === null) return { kind: 'error' as const, text: 'mode requires an active session' }
            modeActions.disarm(sessionId)
            return { kind: 'success' as const, text: 'Worktree 模式已关闭' }
          }

          case 'list': {
            const result = await manager.list(cwd)
            if (result.worktrees.length === 0) {
              return {
                kind: 'success' as const,
                text: 'No managed task worktrees in this repository. Create one with /worktree create <name>.',
              }
            }
            return {
              kind: 'success' as const,
              text: [
                `Task worktrees of ${result.repoRoot} (${result.dir}):`,
                ...result.worktrees.map(formatEntry),
              ].join('\n'),
            }
          }

          case 'status': {
            const result = await manager.status({ name: parsed.name, cwd })
            if (!result.worktree) {
              return { kind: 'success' as const, text: 'This session is not inside a managed task worktree.' }
            }
            const w = result.worktree as WorktreeStatusView
            return {
              kind: 'success' as const,
              text: [
                `worktree: ${w.name}`,
                ` path: ${w.path}`,
                ` branch: ${w.branch}`,
                ` state: ${w.state}${w.permanent ? ' (permanent)' : ''}`,
                ` base: ${w.baseCommit.slice(0, 7)}`,
                ` head: ${w.head ? w.head.slice(0, 7) : 'missing checkout'}`,
                ` dirty: ${w.dirty}`,
              ].join('\n'),
            }
          }

          case 'create': {
            const result = await manager.create({
              name: parsed.name,
              baseCommit: parsed.baseCommit,
              includeUncommitted: parsed.includeUncommitted,
              cwd,
              createdBy: sessionId,
            })
            return {
              kind: 'success' as const,
              text: [
                `Created task worktree "${result.worktree.name}".`,
                ` path: ${result.worktree.path}`,
                ` branch: ${result.worktree.branch}`,
                ` base: ${result.worktree.baseCommit.slice(0, 7)}`,
                'No workspace is registered for this checkout; continue working in this conversation, or open the path as a workspace when you need session isolation.',
              ].join('\n'),
            }
          }

          case 'finish': {
            const result = await manager.finish({
              name: parsed.name,
              message: parsed.message,
              cwd,
              sourceSessionId: sessionId,
            })
            return {
              kind: 'success' as const,
              text: result.committed
                ? `Committed worktree "${result.name}" on ${result.branch} as ${(result.commitOid ?? '').slice(0, 7)}.`
                : `Worktree "${result.name}" was already clean on ${result.branch} at ${(result.commitOid ?? '').slice(0, 7)}.`,
            }
          }

          case 'bringBack': {
            const result = await manager.bringBack({ name: parsed.name, cwd, message: parsed.message })
            return {
              kind: 'success' as const,
              text: `Brought back worktree "${result.name}" (${result.branch}) to main workspace; main HEAD is now ${result.mainHead.slice(0, 7)}. The worktree checkout is kept on disk.`,
            }
          }

          case 'remove': {
            const result = await manager.remove({
              name: parsed.name,
              cwd,
              currentDir,
              force: parsed.force,
              sessionId,
            })
            await workspaceHooks.archiveSessionsUnder(result.path).catch(() => {})
            await workspaceHooks.unregister(result.path)
            return { kind: 'success' as const, text: `Removed worktree "${result.name}" (${result.branch}).` }
          }

          case 'prune': {
            const result = await manager.prune({ cwd })
            const removedEntries = result.removedEntries ?? []
            // 顺序：先逐条归档（best-effort），再逐条 unregister。
            for (const entry of removedEntries) {
              await workspaceHooks.archiveSessionsUnder(entry.path).catch(() => {})
            }
            for (const prunedName of result.pruned) {
              const entry = removedEntries.find((candidate) => candidate.name === prunedName)
              if (entry !== undefined) await workspaceHooks.unregister(entry.path).catch(() => {})
            }
            return {
              kind: 'success' as const,
              text:
                result.pruned.length > 0
                  ? `Pruned ${result.pruned.length} stale record(s): ${result.pruned.join(', ')}.`
                  : 'No stale worktree records to prune.',
            }
          }

          default:
            return { kind: 'error' as const, text: USAGE }
        }
      } catch (error: unknown) {
        return {
          kind: 'error' as const,
          text: error instanceof Error ? error.message : String(error),
        }
      }
    },
  })
}
