/**
 * 受管 worktree 的 git runner：生产走 `ctx.subprocess` 缝，测试走 `execFile`。
 *
 * @module dsh-git-worktree/host/behaviors/git
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const exec = promisify(execFile)

/** 每次 git 调用从 stdout/stderr 收集的最大字节数。 */
export const GIT_COLLECT_BYTES = 1 << 20

/** 子进程被判定为挂起前的宽限期（毫秒）。 */
export const GIT_GRACE_MS = 30_000

/** 一次 git 子进程的终局读数：退出码、信号名与两路输出。 */
export interface GitResult {
  exitCode: number
  signalName: string | null
  stdout: string
  stderr: string
}

/** git 调用签名：参数、工作目录与取消信号，返回终局读数。 */
export type GitRunner = (
  args: string[],
  cwd: string,
  signal?: AbortSignal,
  opts?: { raw?: boolean },
) => Promise<GitResult>

function isSubprocessLike(value: unknown): boolean {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { spawn?: unknown }).spawn === 'function'
  )
}

/** 基于 `ctx.subprocess` 缝的 runner（harness 管进程树与 sandbox 语义）。 */
export function createSubprocessRunner(ctx: { get?(key: string): unknown }): GitRunner {
  const subprocess = ctx.get ? ctx.get('subprocess') : (ctx as { subprocess?: unknown }).subprocess
  if (!isSubprocessLike(subprocess)) {
    throw new Error('ctx.subprocess service unavailable')
  }
  const collect = (raw: boolean | undefined, text: string | undefined): string => {
    if (raw) return text ?? ''
    return (text ?? '').trim()
  }
  return async (args, cwd, signal, opts): Promise<GitResult> => {
    const handle = (
      subprocess as {
        spawn: (config: {
          argv: string[]
          cwd: string
          stdio: {
            stdin: string
            stdout: { maxBytes: number }
            stderr: { maxBytes: number }
          }
          graceMs: number
          signal?: AbortSignal
        }) => {
          done: Promise<{ exitCode: number; signal?: string }>
          collected: {
            stdout?: { readFrom(offset: number): { text: string } }
            stderr?: { readFrom(offset: number): { text: string } }
          }
        }
      }
    ).spawn({
      argv: ['git', ...args],
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: GIT_COLLECT_BYTES },
        stderr: { maxBytes: GIT_COLLECT_BYTES },
      },
      graceMs: GIT_GRACE_MS,
      signal,
    })
    const outcome = await handle.done
    return {
      exitCode: outcome.exitCode,
      signalName: outcome.signal ?? null,
      stdout: collect(opts?.raw, handle.collected.stdout?.readFrom(0).text),
      stderr: collect(opts?.raw, handle.collected.stderr?.readFrom(0).text),
    }
  }
}

/** 基于 `execFile` 的 runner；`opts.raw` 保留 stdout 不 trim（补丁须留尾部换行，否则最后 hunk 与 EOF 粘连）。 */
export function createProcessRunner(): GitRunner {
  return async (args, cwd, signal, opts): Promise<GitResult> => {
    try {
      const { stdout } = await exec('git', args, {
        cwd,
        encoding: 'utf8',
        windowsHide: true,
        maxBuffer: GIT_COLLECT_BYTES,
        signal,
      })
      return {
        exitCode: 0,
        signalName: null,
        stdout: opts?.raw ? stdout : stdout.trim(),
        stderr: '',
      }
    } catch (error: unknown) {
      const err = error as {
        code?: number
        signal?: string
        killed?: boolean
        stderr?: unknown
        message?: string
      }
      if (err.killed || err.signal) {
        return {
          exitCode: err.code ?? 1,
          signalName: err.signal ?? null,
          stdout: '',
          stderr: '',
        }
      }
      return {
        exitCode: err.code ?? 1,
        signalName: null,
        stdout: '',
        stderr: String(err.stderr ?? err.message ?? error).trim(),
      }
    }
  }
}
