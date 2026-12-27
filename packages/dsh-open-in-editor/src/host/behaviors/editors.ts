/**
 * dsh-open-in-editor — 内置编辑器运行时（host 侧唯一碰进程的面）。
 *
 * @module dsh-open-in-editor/host/behaviors/editors
 */
import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-subprocess' // type-only：ctx.subprocess 的类型增强
import { launchEnvironmentOf, launchedThroughSsh } from '@deepseek-ai/dsh-launch-environment'
import { EDITOR_ORDER, PATH_TOKEN, editorSpecOf, type IconSource } from '../../shared/editor-catalog.ts'
import type { OpenEditorResult, OpenErrorCode, OpenErrorDetail } from '../../shared/protocol.ts'
import { isMissingExecutable, launchDetached, type LaunchOutcome, type LaunchRequest } from './exec.ts'
import { createEditorLocator, type EditorLocator, type ResolvedEditor } from './locator.ts'

export type { ResolvedEditor } from './locator.ts'

/** `xcode-select -p` 的查询超时（毫秒）：查不到即「无开发者目录」，不拖住探测。 */
const DEVELOPER_QUERY_TIMEOUT_MS = 3000

/** `run` 缺省的超时（毫秒）：`reg.exe query /s` 与 PowerShell 提取都可能挂住，超时即失败。 */
const RUN_TIMEOUT_MS = 10_000

/** `run` 缺省的 stdout 上限（字节）：注册表 dump 与图标提取的输出量级都在数百 KB 内。 */
const RUN_OUTPUT_LIMIT = 8 * 1024 * 1024

/** 启动失败：复用既有错误码 + 结构化 detail（与 CommandError 同形，不新增码）。 */
export class EditorLaunchError extends Error {
  readonly code: OpenErrorCode
  readonly detail?: OpenErrorDetail
  constructor(code: OpenErrorCode, detail?: OpenErrorDetail) {
    super(code)
    this.name = 'EditorLaunchError'
    this.code = code
    if (detail !== undefined) this.detail = detail
  }
}

/** 编辑器运行时的对外面：探测、定位与启动。 */
export interface EditorRuntime {
  /** 探测本机已装的内置编辑器，按名册序返回**宿主内部形状**（含启动形态与图标来源）；不可用项不出现。 */
  detect(): Promise<readonly ResolvedEditor[]>
  /** 用内置编辑器打开某工作区目录；成功回载荷，失败抛 EditorLaunchError。 */
  launch(editorId: string, cwd: string): Promise<OpenEditorResult>
  /** 供 IconStore 取图：未装 / 名册外返回 `null`（不抛错）。 */
  iconSourceOf(editorId: string): Promise<IconSource | null>
}

/** 可注入面（测试专用；生产不传，全部走 ctx / 真实实现）。 */
export interface EditorInternals {
  resolveExecutable?: (command: string) => Promise<string | null>
  launch?: (request: LaunchRequest) => Promise<LaunchOutcome>
  launchedThroughSsh?: () => boolean
  /** 平台（缺省 `process.platform`）：决定名册取哪条定位器链。 */
  platform?: NodeJS.Platform
  /** 路径存在判定（缺省 `existsSync`）：定位器的候选命中判据。 */
  exists?: (path: string) => boolean
  /** 系统开发者目录（缺省读 `xcode-select -p`）；查不到回 `null`。 */
  developerDirectory?: () => string | null
  /** 读文件（缺省 `node:fs/promises` 按 UTF-8 读）：`.desktop` 与注册表 dump 的文本来源。 */
  readFile?: (path: string) => Promise<string>
  /** 跑带输出的子进程（缺省异步 `execFile`，回 stdout 全文）：`reg.exe` / PowerShell / `plutil`等系统能力。 */
  run?: (command: string, args: readonly string[]) => Promise<string>
  /** 用户主目录（缺省 `os.homedir()`）：macOS 用户级应用根与 `~` 展开以它为基准。 */
  home?: () => string
  /** 目录列举（缺省 `node:fs/promises` 的 `readdir`，只回子项名字）：定位器的 `scan` 需要它。 */
  readDir?: (path: string) => Promise<readonly string[]>
  /** 环境变量（缺省 `process.env`）：定位器的 XDG 数据目录由它推导。 */
  env?: Readonly<Record<string, string | undefined>>
}

/** 已补齐缺省的注入面：五项系统能力（`readFile` / `run` / `home` / `readDir` / `env`）必有值；其余项仍可选。 */
export type ResolvedInternals = EditorInternals & {
  readonly readFile: (path: string) => Promise<string>
  readonly run: (command: string, args: readonly string[]) => Promise<string>
  readonly home: () => string
  readonly readDir: (path: string) => Promise<readonly string[]>
  readonly env: Readonly<Record<string, string | undefined>>
}

/** argv 模板展开：`{path}` 全部替换为 cwd（名册每项的 args 必含该占位符，由 catalog 单测守）。 */
function expandTemplate(args: readonly string[], cwd: string): string[] {
  return args.map((arg) => arg.replaceAll(PATH_TOKEN, () => cwd))
}

/** 缺省存在判定：`existsSync` 抛错（权限、坏路径）一律按「不存在」。 */
function pathExists(path: string): boolean {
  try {
    return existsSync(path)
  } catch {
    return false
  }
}

function systemDeveloperDirectory(): string | null {
  try {
    const output = execFileSync('xcode-select', ['-p'], { encoding: 'utf8', timeout: DEVELOPER_QUERY_TIMEOUT_MS })
    const directory = output.trim()
    return directory === '' ? null : directory
  } catch {
    return null
  }
}

/** 缺省读文件：UTF-8 读全文；读不到 / 无权限照常抛（不在这里吞，见注入项注释）。 */
async function systemReadFile(path: string): Promise<string> {
  return readFile(path, 'utf8')
}

function systemRun(command: string, args: readonly string[]): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    execFile(
      command,
      [...args],
      { encoding: 'utf8', timeout: RUN_TIMEOUT_MS, maxBuffer: RUN_OUTPUT_LIMIT },
      (error, stdout) => {
        if (error === null) resolve(stdout)
        else reject(error)
      },
    )
  })
}

function systemHome(): string {
  return homedir()
}

async function systemReadDir(path: string): Promise<readonly string[]> {
  return readdir(path)
}

/** 注入面缺省填空：未注入的 `readFile` / `run` / `home` / `readDir` / `env` 填真实系统实现，已注入的原样保留。 */
export function resolveInternals(internals: EditorInternals = {}): ResolvedInternals {
  return {
    ...internals,
    readFile: internals.readFile ?? systemReadFile,
    run: internals.run ?? systemRun,
    home: internals.home ?? systemHome,
    readDir: internals.readDir ?? systemReadDir,
    env: internals.env ?? process.env,
  }
}

/** 默认解析：ctx.subprocess.resolveExecutable 抛错即「未解析 = 未装」（fail-open，必须 catch-all）。 */
async function defaultResolveExecutable(ctx: Context, command: string): Promise<string | null> {
  try {
    const resolved = await ctx.subprocess.resolveExecutable(command)
    return typeof resolved === 'string' && resolved !== '' ? resolved : null
  } catch {
    return null
  }
}

/** 按注入的定位与启动面装配运行时，生产走本机探测与分离启动。 */
export function makeEditorRuntime(ctx: Context, internals: EditorInternals = {}): EditorRuntime {
  const resolved = resolveInternals(internals)
  const launchProcess = internals.launch ?? ((request: LaunchRequest) => launchDetached(request))
  const isSsh = internals.launchedThroughSsh ?? (() => launchedThroughSsh(launchEnvironmentOf(ctx)))
  const resolveExecutable = internals.resolveExecutable ?? ((command: string) => defaultResolveExecutable(ctx, command))
  /** 新建一轮 pass 的定位器（3.1 契约：实例即一轮，注册表 / desktop 索引按 pass 惰性各读一次）。 */
  const newPass = (): EditorLocator =>
    createEditorLocator({
      platform: internals.platform ?? process.platform,
      home: resolved.home,
      exists: internals.exists ?? pathExists,
      resolveExecutable,
      readFile: resolved.readFile,
      run: resolved.run,
      readDir: resolved.readDir,
      developerDirectory: internals.developerDirectory ?? systemDeveloperDirectory,
      env: resolved.env,
    })
  // 名册是模块级常量；探测不缓存，每请求现探（定位器逐条 catch，不 500）。
  const detect = async (): Promise<readonly ResolvedEditor[]> => {
    const pass = newPass()
    const located = await Promise.all(EDITOR_ORDER.map((id) => pass.resolve(id)))
    // 未装（含本平台未声明）的项 resolve 返回 ok:false，天然不出行；顺序随名册。
    return located.flatMap((result) => (result.ok ? [result.editor] : []))
  }
  const launchEditor = async (editorId: string, cwd: string): Promise<OpenEditorResult> => {
    const spec = editorSpecOf(editorId)
    if (spec === undefined) throw new EditorLaunchError('entry-not-found', { name: editorId })
    // SSH 会话不在宿主本地拉起 GUI：先于任何解析——不查注册表、不查应用根、不解析命令。
    if (isSsh()) throw new EditorLaunchError('launch-failed', { reason: 'ssh-session' })
    // 启动用定位结果：启动形态（命令 + 参数模板）与展示目标都取自这一轮 pass 的命中项。
    const located = await newPass().resolve(editorId)
    // 解析全败：detail.tried 为该行链上本次已试的目标（安装源优先，未声明则整个链的候选）。
    if (!located.ok) throw new EditorLaunchError('command-not-found', { tried: [...located.tried] })
    const { command, args } = located.editor.launch
    const outcome = await launchProcess({ command, args: expandTemplate(args, cwd), cwd })
    if (!outcome.ok) {
      if (outcome.failure.kind === 'exit') {
        throw new EditorLaunchError('launch-failed', {
          exitCode: outcome.failure.exitCode,
          stderr: outcome.failure.stderr,
        })
      }
      // spawn ENOENT = 已解析路径陈旧（解析与 spawn 之间被移除）→ 归为解析失败。
      if (isMissingExecutable(outcome.failure)) {
        throw new EditorLaunchError('command-not-found', { tried: [command] })
      }
      throw new EditorLaunchError('spawn-failed', { reason: outcome.failure.reason })
    }
    return { ok: true, editorId: spec.id, resolved: located.editor.resolved, cwd }
  }
  const iconSourceOf = async (editorId: string): Promise<IconSource | null> => {
    // 未装 / 名册外都回 null：定位器对这两种情况给 ok:false，不抛错（IconStore 据此回兜底图形）。
    const located = await newPass().resolve(editorId)
    return located.ok ? located.editor.icon : null
  }
  return { detect, launch: launchEditor, iconSourceOf }
}
