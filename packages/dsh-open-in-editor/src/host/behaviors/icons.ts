/**
 * dsh-open-in-editor — 按定位结果给出的 {@link IconSource} 取应用自身图标，产出字节与媒体类型。
 *
 * @module dsh-open-in-editor/host/behaviors/icons
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { findDesktopEntry, parseDesktopEntry, xdgDataDirectories } from './desktop-entries.ts'
import type { EditorRuntime } from './editors.ts'
import { PLATFORM, supportedPlatformOf } from './platform.ts'

/** 应用包图标目录与后缀（`CFBundleIconFile` 的值可能省略后缀）。 */
const RESOURCES_DIR = 'Contents/Resources'
const INFO_PLIST = 'Contents/Info.plist'
const ICON_SUFFIX = '.icns'

/** 目标像素边长（`sips -Z` 是等比缩放的长边上限）。 */
const ICON_SIZE_PX = 128

/** linux 图标主题：XDG 图标目录 → `icons/<theme>/<size>/apps/<name>.<ext>`。 */
const ICON_THEME = 'hicolor'
const ICONS_SUBDIR = 'icons'
const APPS_SUBDIR = 'apps'
/** 图标档位偏好：与 128px 目标最接近的档位优先，`scalable` 放最后接住只发矢量图的应用。 */
const ICON_SIZES = ['128x128', '256x256', '64x64', '48x48', '32x32', '512x512', 'scalable'] as const
/** 同一档位内位图优先于矢量图（位图无需渲染即用）。 */
const ICON_EXTENSIONS = ['png', 'svg'] as const

/** 子进程超时（毫秒）：损坏的 `.icns` 或卡住的 PowerShell 都按不可得处理，不重试。 */
const COMMAND_TIMEOUT_MS = 5000

/** stdout 上限：`plutil` 的 JSON 很小，超限说明不是预期的 plist。 */
const COMMAND_OUTPUT_LIMIT = 1024 * 1024

/** 临时目录前缀：只放本次提取的中间 PNG，提取结束即删。 */
const TEMP_PREFIX = 'dsh-open-in-editor-icon-'

/** PNG 魔数：转换「成功」却吐了错误文本时靠它兜住。 */
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** SVG 可能的起始记号（XML 声明 / 注释 / DOCTYPE / 根元素本身）。 */
const SVG_PREAMBLES = ['<?xml', '<!--', '<!doctype', '<svg'] as const

/** 尾部目录分隔符：拼子路径前去掉，避免双斜杠。 */
const TRAILING_SEPARATOR = /\/+$/

/** 图标载荷：字节非空，且媒体类型与实际字节一致。 */
export interface IconPayload {
  readonly bytes: Buffer
  readonly contentType: 'image/png' | 'image/svg+xml'
}

/** 图标取用契约。 */
export interface IconStore {
  /** 不可得返回 null（未装、无图标、提取失败、平台不支持）。 */
  load(editorId: string): Promise<IconPayload | null>
}

/** 命令执行器：回 stdout；非零退出、spawn 失败、超时、超输出上限一律抛。 */
type RunCommand = (command: string, args: readonly string[]) => Promise<string>

/** 文件系统可注入面（缺省走 `node:fs`）：临时目录建删、图标字节读回、启动项读取与候选存在判定。 */
export interface IconFs {
  mkdtemp(prefix: string): Promise<string>
  readFile(path: string): Promise<Buffer>
  /** 列目录条目名（仅名字，不含路径）。 */
  readdir(path: string): Promise<readonly string[]>
  /** 路径存在判定（linux 侧按主题目录挑候选需要它，只判存在、不读内容）。 */
  exists(path: string): boolean
  /** 递归删除目录；不存在视为成功。 */
  remove(path: string): Promise<void>
}

/** 可注入面（测试专用；生产不传，全部走真实实现）。 */
export interface IconInternals {
  /** 平台（缺省 `process.platform`）：决定走哪条取图分支，其余平台一律不可得。 */
  platform?: NodeJS.Platform
  /** 命令执行器（缺省异步 `execFile`）：`plutil` / `sips` / PowerShell。 */
  run?: RunCommand
  /** 文件系统（缺省 `node:fs` / `node:fs/promises` 适配）。 */
  fs?: IconFs
  /** 环境变量（缺省 `process.env`）：linux 的 XDG 数据目录与 `HOME` 来源。 */
  env?: Readonly<Record<string, string | undefined>>
}

/** 缺省命令执行器：异步 + 超时，捕获 stdout。 */
function defaultRun(command: string, args: readonly string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      [...args],
      { encoding: 'utf8', timeout: COMMAND_TIMEOUT_MS, maxBuffer: COMMAND_OUTPUT_LIMIT },
      (error, stdout) => {
        if (error !== null) {
          reject(error)
          return
        }
        resolve(stdout)
      },
    )
  })
}

/** 缺省文件系统适配：临时目录落在系统 tmp 下，PNG 只作为中间产物读回。 */
const defaultFs: IconFs = {
  mkdtemp: (prefix) => mkdtemp(`${tmpdir()}/${prefix}`),
  readFile: (path) => readFile(path),
  readdir: (path) => readdir(path),
  exists: (path) => existsSync(path),
  remove: (path) => rm(path, { recursive: true, force: true }),
}

/** 是否 `.icns` 文件（大小写不敏感：包内命名不保证小写）。 */
function isIcns(name: string): boolean {
  return name.toLowerCase().endsWith(ICON_SUFFIX)
}

/** 声明的图标名可能省略后缀：补齐后再拼资源目录。 */
function withIcnsSuffix(name: string): string {
  return isIcns(name) ? name : `${name}${ICON_SUFFIX}`
}

/** 是否 PNG 字节：只看魔数，不看尺寸（尺寸由 `sips -Z` 保证）。 */
function isPng(bytes: Buffer): boolean {
  return bytes.length >= PNG_SIGNATURE.length && bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
}

/** 是否 SVG 文档：去掉 BOM 与空白后以 SVG 声明开头且含根元素。 */
function isSvg(bytes: Buffer): boolean {
  const text = bytes
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .trimStart()
    .toLowerCase()
  const preamble = SVG_PREAMBLES.some((prefix) => text.startsWith(prefix))
  return preamble && text.includes('<svg') && (text.includes('</svg>') || /<svg[^>]*\/>/s.test(text))
}

/** 按真实字节判定媒体类型；两种都不是即「不可得」。 */
function contentTypeOf(bytes: Buffer): IconPayload['contentType'] | null {
  if (isPng(bytes)) return 'image/png'
  if (isSvg(bytes)) return 'image/svg+xml'
  return null
}

/** 读 `CFBundleIconFile`：plutil 失败（坏 plist、命令缺失、超时）或字段非字符串都视为「未声明」。 */
async function declaredIconNameOf(bundle: string, run: RunCommand): Promise<string | null> {
  let stdout: string
  try {
    stdout = await run('plutil', ['-convert', 'json', '-o', '-', `${bundle}/${INFO_PLIST}`])
  } catch {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(stdout)
    if (typeof parsed !== 'object' || parsed === null) return null
    const value = (parsed as Record<string, unknown>).CFBundleIconFile
    if (typeof value !== 'string') return null
    const name = value.trim()
    return name === '' ? null : name
  } catch {
    return null
  }
}

/** 在 bundle 里定位图标文件：先看声明，再扫资源目录。 */
async function iconFileOf(bundle: string, fs: IconFs, run: RunCommand): Promise<string | null> {
  const resources = `${bundle}/${RESOURCES_DIR}`
  const declared = await declaredIconNameOf(bundle, run)
  if (declared !== null) return `${resources}/${withIcnsSuffix(declared)}`
  const entries = await fs.readdir(resources)
  const icon = entries.filter(isIcns).sort()[0]
  return icon === undefined ? null : `${resources}/${icon}`
}

/** 单次 bundle 提取：建临时目录 → 定位 `.icns` → `sips` 转 128px PNG → 读回字节 → 删临时目录。 */
async function extractFromBundle(bundle: string, fs: IconFs, run: RunCommand): Promise<IconPayload | null> {
  const directory = await fs.mkdtemp(TEMP_PREFIX)
  try {
    const iconFile = await iconFileOf(bundle, fs, run)
    if (iconFile === null) return null
    const output = `${directory}/icon.png`
    try {
      await run('sips', ['-s', 'format', 'png', '-Z', String(ICON_SIZE_PX), iconFile, '--out', output])
    } catch {
      return null
    }
    const png = await fs.readFile(output)
    return isPng(png) ? { bytes: png, contentType: 'image/png' } : null
  } finally {
    try {
      await fs.remove(directory)
    } catch {
      // 清理失败不影响提取结果：宿主 tmp 的残留交给系统回收。
    }
  }
}

/** PowerShell 单引号字面量：字符串内的单引号按 PowerShell 规则双写。 */
function powerShellQuote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

/** 从可执行文件取关联图标的 PowerShell 脚本（`System.Drawing` 属系统程序集）。 */
function powerShellScript(executable: string, output: string): string {
  return [
    'Add-Type -AssemblyName System.Drawing',
    `$icon = [System.Drawing.Icon]::ExtractAssociatedIcon(${powerShellQuote(executable)})`,
    `$icon.ToBitmap().Save(${powerShellQuote(output)}, [System.Drawing.Imaging.ImageFormat]::Png)`,
  ].join('; ')
}

/** 单次可执行文件提取：建临时目录 → PowerShell 抽关联图标存 PNG → 读回字节 → 删临时目录。 */
async function extractFromExecutable(executable: string, fs: IconFs, run: RunCommand): Promise<IconPayload | null> {
  const directory = await fs.mkdtemp(TEMP_PREFIX)
  try {
    const output = `${directory}/icon.png`
    try {
      await run('powershell', ['-NoProfile', '-NonInteractive', '-Command', powerShellScript(executable, output)])
    } catch {
      return null
    }
    const png = await fs.readFile(output)
    return isPng(png) ? { bytes: png, contentType: 'image/png' } : null
  } finally {
    try {
      await fs.remove(directory)
    } catch {
      // 同上：清理失败不影响提取结果。
    }
  }
}

/** 是否为绝对路径（XDG 规范：`Icon=` 只有绝对路径才是直接指向文件）。 */
function isAbsolutePath(value: string): boolean {
  return value.startsWith('/')
}

/** XDG 图标主题根目录：各数据目录下的 `icons/`。 */
function iconThemeDirectories(env: Readonly<Record<string, string | undefined>>): readonly string[] {
  return xdgDataDirectories(env).map((dir) => `${dir.replace(TRAILING_SEPARATOR, '')}/${ICONS_SUBDIR}`)
}

/** 绝对路径即文件本身；否则按「主题 → 档位 → 扩展名」在 XDG 图标目录里找首个命中项，全部落空回 `null`。 */
async function iconFilePathOf(
  icon: string,
  fs: IconFs,
  env: Readonly<Record<string, string | undefined>>,
): Promise<string | null> {
  if (isAbsolutePath(icon)) return fs.exists(icon) ? icon : null
  for (const root of iconThemeDirectories(env)) {
    for (const size of ICON_SIZES) {
      for (const extension of ICON_EXTENSIONS) {
        const candidate = `${root}/${ICON_THEME}/${size}/${APPS_SUBDIR}/${icon}.${extension}`
        if (fs.exists(candidate)) return candidate
      }
    }
  }
  return null
}

/** 单次桌面启动项取图：XDG 目录找 `.desktop` → 解析 `Icon=` → 定位图标文件 → 读回字节。 */
async function extractFromDesktop(
  desktopId: string,
  fs: IconFs,
  env: Readonly<Record<string, string | undefined>>,
): Promise<IconPayload | null> {
  const dirs = xdgDataDirectories(env)
  const path = await findDesktopEntry(desktopId, dirs, fs.exists)
  if (path === null) return null
  let icon: string | null
  try {
    icon = parseDesktopEntry((await fs.readFile(path)).toString('utf8')).icon
  } catch {
    return null
  }
  if (icon === null) return null
  const file = await iconFilePathOf(icon.trim(), fs, env)
  if (file === null) return null
  const bytes = await fs.readFile(file)
  const contentType = contentTypeOf(bytes)
  return contentType === null ? null : { bytes, contentType }
}

/** 构造图标取用服务。 */
export function makeIconStore(runtime: Pick<EditorRuntime, 'iconSourceOf'>, internals: IconInternals = {}): IconStore {
  const platform = internals.platform ?? process.platform
  const run = internals.run ?? defaultRun
  const fs = internals.fs ?? defaultFs
  const env = internals.env ?? process.env
  /** 每 id 一个提取 promise：并发共享，成功与失败（null）都缓存。 */
  const cache = new Map<string, Promise<IconPayload | null>>()
  const extract = async (editorId: string): Promise<IconPayload | null> => {
    // 平台不支持：连定位都不做（不回文件系统，也不惊动探测）。
    if (supportedPlatformOf(platform) === undefined) return null
    try {
      const source = await runtime.iconSourceOf(editorId)
      if (source === null) return null
      switch (platform) {
        case PLATFORM.darwin:
          return source.kind === 'app-bundle' ? await extractFromBundle(source.path, fs, run) : null
        case PLATFORM.win32:
          return source.kind === 'executable' ? await extractFromExecutable(source.path, fs, run) : null
        default:
          return source.kind === 'desktop' ? await extractFromDesktop(source.desktopId, fs, env) : null
      }
    } catch {
      // 定位 / 读盘 / 临时目录 / 子进程的意外失败都按「不可得」，不把图标缺失败成请求错误。
      return null
    }
  }
  const load = (editorId: string): Promise<IconPayload | null> => {
    const cached = cache.get(editorId)
    if (cached !== undefined) return cached
    // extract 自身恒 resolve：缓存里不会留下永久 rejected 的 promise。
    const pending = extract(editorId)
    cache.set(editorId, pending)
    return pending
  }
  return { load }
}
