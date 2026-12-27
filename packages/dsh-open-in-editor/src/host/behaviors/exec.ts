/**
 * dsh-open-in-editor — host 启动层（擦洗 env + detached 启动 + 观察窗）。
 *
 * @module dsh-open-in-editor/host/behaviors/exec
 */
// 单向依赖：只有 command.ts import 本文件；本文件不得 import shared/protocol，启动层不依赖协议面。
import { spawn, type ChildProcess } from 'node:child_process'
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { scrubbedParentEnv } from '@deepseek-ai/dsh-subprocess'

/** 观察窗：detached 启动后等待此时长；窗内非零退出 → 失败，否则视为成功。 */
export const LAUNCH_WATCH_MS = 1200

/** stderr 摘要上限（字符）。 */
export const STDERR_SNIPPET_MAX = 500

/** 一次分离启动的请求：可执行文件绝对路径与参数。 */
export interface LaunchRequest {
  command: string
  /** 已展开的 argv（不含可执行文件自身）。 */
  args: readonly string[]
  /** 子进程工作目录；缺省继承宿主 cwd。 */
  cwd?: string
  /** 追加/覆盖到擦洗 env 之上的变量。 */
  env?: Record<string, string | undefined>
}

/** 启动失败的两种归因：进程起不来与进程早退。 */
export type LaunchFailure =
  | { kind: 'spawn'; reason: string; code?: string }
  | { kind: 'exit'; exitCode: number | null; stderr: string }

/** 启动的终局：成功，或带归因的失败。 */
export type LaunchOutcome = { ok: true } | { ok: false; failure: LaunchFailure }

/** 可注入面（测试专用；生产不传）。 */
export interface ExecInternals {
  spawn?: typeof spawn
  scrubbedEnv?: () => Record<string, string | undefined>
  watchMs?: number
}

/** ENOENT 判定（对齐核心 isMissingExecutable 的语义：解析 stale → 单条重探）。 */
export function isMissingExecutable(failure: LaunchFailure): boolean {
  return failure.kind === 'spawn' && failure.code === 'ENOENT'
}

/** 分离启动进程并观察早退，返回启动终局。 */
export function launchDetached(request: LaunchRequest, internals: ExecInternals = {}): Promise<LaunchOutcome> {
  const spawnFn = internals.spawn ?? spawn
  const watchMs = internals.watchMs ?? LAUNCH_WATCH_MS
  // 值类型放宽为 string | undefined：注入的 scrubbedEnv 可能带 undefined 键（见下方过滤）。
  const env: Record<string, string | undefined> = { ...(internals.scrubbedEnv ?? scrubbedParentEnv)() }
  for (const [key, value] of Object.entries(request.env ?? {})) {
    if (value !== undefined) env[key] = value
  }
  return new Promise<LaunchOutcome>((resolve) => {
    let child: ChildProcess | undefined
    let settled = false
    let stderr = ''
    let timer: ReturnType<typeof setTimeout> | undefined
    const finish = (outcome: LaunchOutcome): void => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      child?.stderr?.destroy()
      try {
        child?.unref()
      } catch {
        /** 已退出，忽略 */
      }
      resolve(outcome)
    }
    try {
      child = spawnFn(request.command, [...request.args], {
        detached: true,
        // stdout 丢弃、stderr 收流做摘要——stderr 必须在 settle 时销毁并 unref，否则拖住宿主事件循环。
        stdio: ['ignore', 'ignore', 'pipe'],
        windowsHide: true,
        env,
        ...(request.cwd !== undefined ? { cwd: request.cwd } : {}),
      })
    } catch (error) {
      resolve({ ok: false, failure: { kind: 'spawn', reason: messageOf(error) } })
      return
    }
    child.stderr?.on('data', (chunk: Buffer | string) => {
      if (stderr.length >= STDERR_SNIPPET_MAX) return
      stderr += String(chunk).slice(0, STDERR_SNIPPET_MAX - stderr.length)
    })
    child.on('error', (error: NodeJS.ErrnoException) => {
      finish({
        ok: false,
        failure: { kind: 'spawn', reason: messageOf(error), ...(error.code !== undefined ? { code: error.code } : {}) },
      })
    })
    child.on('exit', (code: number | null) => {
      if (code === 0) {
        finish({ ok: true })
        return
      }
      finish({ ok: false, failure: { kind: 'exit', exitCode: code, stderr } })
    })
    timer = setTimeout(() => {
      finish({ ok: true })
    }, watchMs)
    // 观察窗定时器不得阻止宿主进程退出。
    ;(timer as unknown as { unref?: () => void }).unref?.()
  })
}
