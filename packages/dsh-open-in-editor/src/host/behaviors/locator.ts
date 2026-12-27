/**
 * dsh-open-in-editor — 定位器执行（host 侧，平台无关）。
 *
 * @module dsh-open-in-editor/host/behaviors/locator
 */
import {
  editorSpecOf,
  type EditorSpec,
  type IconSource,
  type LaunchSpec,
  type Locator,
} from '../../shared/editor-catalog.ts'
import { createDesktopIndex, type DesktopIndex, xdgDataDirectories } from './desktop-entries.ts'
import { isMacPlatform, supportedPlatformOf } from './platform.ts'
import { createRegistryView, type WindowsRegistryView } from './windows-registry.ts'

/** macOS 应用包后缀：`xcode` 的开发者目录只有指向 `.app` 才算装了 Xcode。 */
const APP_BUNDLE_SUFFIX = '.app'

/** 默认应用根（系统级先于用户级）。 */
const SYSTEM_APPLICATIONS = '/Applications'

const USER_APPLICATIONS_SEGMENT = 'Applications'

/** darwin 上的启动命令：由系统按应用包解析包内主程序。 */
const OPEN_COMMAND = 'open'

const OPEN_APP_FLAG = '-a'

const PATH_SEPARATOR = '/'

/** 去尾部目录分隔符（剪掉它只影响拼接与 `.app` 后缀判定）。 */
const TRAILING_SEPARATORS = /\/+$/

/** 开发者目录查询说明项：查不到时没有可检的路径，说明查的是哪条命令。 */
const DEVELOPER_QUERY_LABEL = 'xcode-select -p'

/** 一层双引号包裹的路径（App Paths 的默认值可能带引号）。 */
const QUOTED_PATH = /^"(.*)"$/

/** 数字段判定：`scan` 的名字切成交替的「文本段 / 数字段」，只有数字段参与数值比较。 */
const NUMERIC_SEGMENT = /^\d+$/

/** 切分目录名为交替的文本段 / 数字段（`IntelliJ IDEA 2024.2` → 「IntelliJ IDEA 」/「2024」/「.」/「2」）。 */
const NAME_SEGMENTS = /\d+|\D+/g

/** 数字段的前导零：比较数值时忽略（`07` 与 `7` 同版）。 */
const LEADING_ZEROS = /^0+/

/** 定位成功的编辑器（host 内部形状，不上线）。 */
export interface ResolvedEditor {
  readonly id: string
  readonly name: string
  /** 展示用的启动目标（macOS 为 bundle 路径；其余为可执行路径）。 */
  readonly resolved: string
  readonly launch: LaunchSpec
  readonly icon: IconSource | null
}

/** 解析结果：失败时携带本次链上按链序已试过的目标，供 command-not-found 的 detail.tried。 */
export type LocateResult =
  | { readonly ok: true; readonly editor: ResolvedEditor }
  | { readonly ok: false; readonly tried: readonly string[] }

/** 编辑器定位器的对外面：按 id 解析可执行文件。 */
export interface EditorLocator {
  /** 名册外 id / 本平台未声明 → ok:false 且 tried 为空。 */
  resolve(editorId: string): Promise<LocateResult>
}

/** 定位器注入面（宿主系统能力的唯一入口；本模块不直接 import `node:fs` / `node:child_process`）。 */
export interface EditorLocatorInternals {
  readonly platform: NodeJS.Platform
  /** 用户主目录（`~/Applications` 与 XDG 回落的基准）。 */
  readonly home: () => string
  /** 路径存在判定：应用根、`file` 候选、启动器与启动项都只查存在性（不试执行）。 */
  readonly exists: (path: string) => boolean
  /** 命令名解析为绝对路径（PATH 查找）；查不到回 `null`，失败即抛。 */
  readonly resolveExecutable: (command: string) => Promise<string | null>
  /** 读文件（`.desktop` 文本）；失败即抛。 */
  readonly readFile: (path: string) => Promise<string>
  /** 跑带输出的子进程（`reg.exe query`）；失败即抛。 */
  readonly run: (command: string, args: readonly string[]) => Promise<string>
  /** 列目录（`scan` 定位器）；目录不存在 / 无权限即抛。 */
  readonly readDir: (path: string) => Promise<readonly string[]>
  /** 系统开发者目录（`xcode-select -p`）；查不到回 `null`。 */
  readonly developerDirectory: () => string | null
  /** 环境变量（XDG 目录由此推导）。 */
  readonly env: Readonly<Record<string, string | undefined>>
}

/** 一次命中的来源：图标来源与启动形态都按它分派。 */
type Hit =
  | { readonly kind: 'bundle'; readonly path: string }
  | { readonly kind: 'executable'; readonly path: string }
  | { readonly kind: 'desktop'; readonly path: string; readonly desktopId: string }
function unquote(value: string): string {
  const unwrapped = QUOTED_PATH.exec(value)
  return (unwrapped?.[1] ?? value).trim()
}

function joinPath(base: string, name: string): string {
  return `${base.replace(TRAILING_SEPARATORS, '')}${PATH_SEPARATOR}${name}`
}

/** 单段降序比较：数字段按数值、文本段按 code unit 比较；`left` 更新时返回负值。 */
function compareSegmentNewestFirst(left: string, right: string): number {
  if (NUMERIC_SEGMENT.test(left) && NUMERIC_SEGMENT.test(right)) {
    const a = left.replace(LEADING_ZEROS, '')
    const b = right.replace(LEADING_ZEROS, '')
    if (a.length !== b.length) return b.length - a.length
    return a < b ? 1 : a > b ? -1 : 0
  }
  return left < right ? 1 : left > right ? -1 : 0
}

/** 目录名的新旧比较（`Array.prototype.sort` 的降序口径：`left` 比 `right` 新时返回负值）。 */
function compareNewestFirst(left: string, right: string): number {
  const leftSegments = left.match(NAME_SEGMENTS) ?? []
  const rightSegments = right.match(NAME_SEGMENTS) ?? []
  const leftVersioned = leftSegments.some((segment) => NUMERIC_SEGMENT.test(segment))
  const rightVersioned = rightSegments.some((segment) => NUMERIC_SEGMENT.test(segment))
  if (leftVersioned !== rightVersioned) return leftVersioned ? -1 : 1
  const shared = Math.min(leftSegments.length, rightSegments.length)
  for (let index = 0; index < shared; index += 1) {
    const order = compareSegmentNewestFirst(leftSegments[index] ?? '', rightSegments[index] ?? '')
    if (order !== 0) return order
  }
  return rightSegments.length - leftSegments.length
}

/** 本平台的定位器链；非三平台（或名册未声明本平台）为 `undefined`。 */
function chainOf(spec: EditorSpec, platform: NodeJS.Platform): readonly Locator[] | undefined {
  const supported = supportedPlatformOf(platform)
  return supported === undefined ? undefined : spec[supported]
}

/** `app` 定位器的候选路径：根顺序 × `fsNames` 顺序（系统级根先于用户级根）。 */
function appCandidates(locator: Extract<Locator, { kind: 'app' }>, home: () => string): readonly string[] {
  const roots = locator.roots ?? [SYSTEM_APPLICATIONS, joinPath(home(), USER_APPLICATIONS_SEGMENT)]
  const candidates: string[] = []
  for (const root of roots) {
    for (const name of locator.fsNames) candidates.push(joinPath(root, name))
  }
  return candidates
}

/** 某条定位器的静态标识：定位器在产生第一个候选之前抛错时，`tried` 用它在说明「试过哪条」。 */
function labelOf(locator: Locator): string {
  switch (locator.kind) {
    case 'app':
      return locator.fsNames[0] ?? locator.kind
    case 'xcode':
      return DEVELOPER_QUERY_LABEL
    case 'cli':
      return locator.name
    case 'file':
      return locator.candidates[0] ?? locator.kind
    case 'scan':
      return locator.root
    case 'app-paths':
      return locator.exe
    case 'install-record':
      return locator.displayNamePrefix
    case 'desktop':
      return locator.desktopId
    case 'fixed':
      return locator.bundlePath
  }
}

/** 命令解析归一：空串与 `null` 都是「未解析」，抛错由调用方逐条 catch。 */
async function resolveCommand(internals: EditorLocatorInternals, command: string): Promise<string | null> {
  const resolved = await internals.resolveExecutable(command)
  return resolved === null || resolved === '' ? null : resolved
}

/** 图标来源判据：按命中路径判定，不按定位器 kind。 */
function iconOf(hit: Hit): IconSource {
  if (hit.kind === 'desktop') return { kind: 'desktop', desktopId: hit.desktopId }
  if (hit.path.endsWith(APP_BUNDLE_SUFFIX)) return { kind: 'app-bundle', path: hit.path }
  return { kind: 'executable', path: hit.path }
}

/** 启动形态：darwin 上命中应用包恒为「系统按应用包打开」，其余一律 argv（命令 + 名册参数）。 */
function launchOf(spec: EditorSpec, hit: Hit, platform: NodeJS.Platform): LaunchSpec {
  if (isMacPlatform(platform) && hit.kind === 'bundle') {
    return { command: OPEN_COMMAND, args: [OPEN_APP_FLAG, hit.path, ...spec.args] }
  }
  return { command: hit.path, args: spec.args }
}

/** 建一个定位器（一个实例 = 一轮探测 pass）。 */
export function createEditorLocator(internals: EditorLocatorInternals): EditorLocator {
  let registryView: WindowsRegistryView | undefined
  let desktopIndex: DesktopIndex | undefined
  const registry = (): WindowsRegistryView =>
    (registryView ??= createRegistryView({ run: internals.run, platform: internals.platform }))
  const desktops = (): DesktopIndex =>
    (desktopIndex ??= createDesktopIndex({
      dirs: xdgDataDirectories(internals.env),
      exists: internals.exists,
      readFile: internals.readFile,
    }))

  /** 试一条定位器：命中回 `Hit`，落空回 `null`；每试一个候选都先写进 `tried`（按链序、含失败项）。 */
  const attempt = async (locator: Locator, tried: string[]): Promise<Hit | null> => {
    switch (locator.kind) {
      case 'app': {
        for (const candidate of appCandidates(locator, internals.home)) {
          tried.push(candidate)
          if (internals.exists(candidate)) return { kind: 'bundle', path: candidate }
        }
        return null
      }
      case 'xcode': {
        const directory = internals.developerDirectory()?.replace(TRAILING_SEPARATORS, '') ?? null
        if (directory === null) {
          tried.push(DEVELOPER_QUERY_LABEL)
          return null
        }
        tried.push(directory)
        // 命令行工具目录不是应用包：不出 Xcode 行。
        if (!directory.endsWith(APP_BUNDLE_SUFFIX)) return null
        return internals.exists(directory) ? { kind: 'bundle', path: directory } : null
      }
      case 'cli': {
        tried.push(locator.name)
        const resolved = await resolveCommand(internals, locator.name)
        return resolved === null ? null : { kind: 'executable', path: resolved }
      }
      case 'file': {
        for (const candidate of locator.candidates) {
          tried.push(candidate)
          if (internals.exists(candidate)) return { kind: 'executable', path: candidate }
        }
        return null
      }
      case 'scan': {
        const mark = tried.length
        let names: readonly string[]
        try {
          names = await internals.readDir(locator.root)
        } catch {
          // 目录不存在 / 无权限：本条落空，别的发现途径照常。
          tried.push(locator.root)
          return null
        }
        // 版本化目录按数值感知降序：最新版本先试，半装则自然落到次新版本。
        const matched = names.filter((name) => name.startsWith(locator.namePrefix)).sort(compareNewestFirst)
        for (const name of matched) {
          const candidate = joinPath(joinPath(locator.root, name), locator.relativeLauncher)
          tried.push(candidate)
          if (internals.exists(candidate)) return { kind: 'executable', path: candidate }
        }
        // 目录里没有匹配项：tried 记下「查过哪个根」，否则本条的失败信息为空。
        if (tried.length === mark) tried.push(locator.root)
        return null
      }
      case 'app-paths': {
        tried.push(locator.exe)
        // 有序回退：用户级（HKCU）在前、系统级（HKLM）在后，逐条试探存在性、首个命中即赢。用户级条目陈旧时落到系统级同一 exe，而不是整环判空。
        for (const paths of await registry().appPathViews()) {
          const target = paths.get(locator.exe.toLowerCase())
          if (target === undefined) continue
          const path = unquote(target)
          tried.push(path)
          // 注册表可能残留已卸载的路径：不存在即试下一条根。
          if (internals.exists(path)) return { kind: 'executable', path }
        }
        return null
      }
      case 'install-record': {
        tried.push(locator.displayNamePrefix)
        const records = await registry().installRecords()
        // 2.1 的键是小写完整 displayName：前缀匹配在本层做（不在解析层加过滤）。
        const prefix = locator.displayNamePrefix.toLowerCase()
        for (const [key, record] of records) {
          if (!key.startsWith(prefix)) continue
          if (record.installLocation === null) {
            tried.push(record.displayName)
            continue
          }
          const candidate =
            locator.relativeLauncher === undefined
              ? record.installLocation
              : joinPath(record.installLocation, locator.relativeLauncher)
          tried.push(candidate)
          if (internals.exists(candidate)) return { kind: 'executable', path: candidate }
        }
        return null
      }
      case 'desktop': {
        tried.push(locator.desktopId)
        const entry = await desktops().entryOf(locator.desktopId)
        if (entry === null) return null
        // TryExec 的存在性校验归本层（2.2 的解析不带校验）：不存在则继续按 Exec 取命令。
        if (entry.tryExec !== null) {
          tried.push(entry.tryExec)
          if (internals.exists(entry.tryExec)) {
            return { kind: 'desktop', path: entry.tryExec, desktopId: locator.desktopId }
          }
        }
        if (entry.exec === null) return null
        tried.push(entry.exec)
        if (entry.exec.startsWith(PATH_SEPARATOR)) {
          return internals.exists(entry.exec)
            ? { kind: 'desktop', path: entry.exec, desktopId: locator.desktopId }
            : null
        }
        const resolved = await resolveCommand(internals, entry.exec)
        return resolved === null ? null : { kind: 'desktop', path: resolved, desktopId: locator.desktopId }
      }
      case 'fixed':
        return { kind: 'bundle', path: locator.bundlePath }
    }
  }

  const resolve = async (editorId: string): Promise<LocateResult> => {
    const spec = editorSpecOf(editorId)
    if (spec === undefined) return { ok: false, tried: [] }
    const chain = chainOf(spec, internals.platform)
    // 本平台未声明（或声明为空链）→ 未装，且没有可试目标。
    if (chain === undefined || chain.length === 0) return { ok: false, tried: [] }

    const tried: string[] = []
    for (const locator of chain) {
      const mark = tried.length
      let hit: Hit | null
      try {
        hit = await attempt(locator, tried)
      } catch {
        // 本条抛错：保留已记下的尝试；一个都没记下时用该条的标识兜底，保证失败信息非空。
        if (tried.length === mark) tried.push(labelOf(locator))
        continue
      }
      if (hit !== null) {
        return {
          ok: true,
          editor: {
            // host 不持文案：显示名恒等于名册 id（与 EditorRuntime 同口径）。
            id: spec.id,
            name: spec.id,
            resolved: hit.path,
            launch: launchOf(spec, hit, internals.platform),
            icon: iconOf(hit),
          },
        }
      }
    }
    return { ok: false, tried }
  }

  return { resolve }
}
