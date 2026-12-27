/**
 * dsh-open-in-editor — Linux 桌面启动项（`.desktop`）：纯解析 + XDG 数据目录查找 + 一轮探测内的索引。
 *
 * @module dsh-open-in-editor/host/behaviors/desktop-entries
 */
import { textOf } from '../../shared/text.ts'
import { LINUX_XDG_DATA_DIRS, LINUX_XDG_HOME_SUBDIR } from './platform.ts'

/** `[Desktop Entry]` 组名（归一为小写比较；桌面规范的组名固定为此，其它组一律忽略）。 */
const DESKTOP_ENTRY_GROUP = 'desktop entry'

const APPLICATIONS_SUBDIR = 'applications'
const DATA_DIR_SEPARATOR = ':'

/** 可被反斜杠转义的字符（桌面规范只列这四个；其余反斜杠按字面保留）。 */
const ESCAPABLE_CHARS: ReadonlySet<string> = new Set(['"', '`', '$', '\\'])

/** 字段码：`%%` 是字面百分号，其余单字母码（`%f`/`%F`/`%u`/`%U` 等）一律剥除。 */
const FIELD_CODE = /%([A-Za-z%])/g

const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/
const GROUP_HEADER = /^\[(?<name>[^\]]*)\]$/

const TRAILING_SEPARATOR = /\/+$/

/** 一个 `.desktop` 条目的三个可用字段：不可解析时各自为 `null`（后置条件）。 */
export interface DesktopEntry {
  readonly exec: string | null
  readonly tryExec: string | null
  /** `Icon` 原值：图标名或绝对路径，由图标层继续解析；无则 `null`。 */
  readonly icon: string | null
}

/** 索引所需的最小注入面：目录列表、存在判定、文本读取（不直连 fs）。 */
export interface DesktopEntriesInternals {
  /** XDG 数据目录（{@link xdgDataDirectories} 的输出；启动项在其 `applications/` 下）。 */
  readonly dirs: readonly string[]
  /** 路径存在判定（注入 `EditorInternals.exists`）；不读内容。 */
  readonly exists: (path: string) => boolean
  /** 读文件（注入 `EditorInternals.readFile`）；失败即 reject。 */
  readonly readFile: (path: string) => Promise<string>
}

/** 一轮探测 pass 的 desktop 索引：按 desktopId 记忆化，重复消费零 IO。 */
export interface DesktopIndex {
  /** 该 desktopId 命中的 `.desktop` 路径；未命中为 `null`。 */
  pathOf(desktopId: string): Promise<string | null>
  /** 该 desktopId 的解析结果；未命中或读取失败为 `null`（读取失败不抛错）。 */
  entryOf(desktopId: string): Promise<DesktopEntry | null>
}

function executableTokenOf(value: string): string | null {
  const tokens = tokenize(value)
    .map(stripFieldCodes)
    .filter((token) => token !== '')
  let index = 0
  if (index < tokens.length && baseNameOf(tokens[index] ?? '') === 'env') {
    index += 1
    while (index < tokens.length && ENV_ASSIGNMENT.test(tokens[index] ?? '')) index += 1
  }
  return tokens[index] ?? null
}
function baseNameOf(token: string): string {
  return token.slice(token.lastIndexOf('/') + 1)
}
function stripFieldCodes(token: string): string {
  return token.replace(FIELD_CODE, (_match, code: string) => (code === '%' ? '%' : ''))
}

function tokenize(value: string): readonly string[] {
  const tokens: string[] = []
  let current = ''
  let started = false
  let quoted = false
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index] ?? ''
    if (char === '\\' && ESCAPABLE_CHARS.has(value[index + 1] ?? '')) {
      current += value[index + 1] ?? ''
      index += 1
      started = true
      continue
    }
    if (char === '"') {
      quoted = !quoted
      started = true
      continue
    }
    if (!quoted && /\s/.test(char)) {
      if (started || current !== '') tokens.push(current)
      current = ''
      started = false
      continue
    }
    current += char
  }
  if (started || current !== '') tokens.push(current)
  return tokens
}
function executableFieldOf(value: string | undefined): string | null {
  const text = textOf(value)
  return text === null ? null : executableTokenOf(text)
}

/** 解析 `.desktop` 文本（纯函数、零 IO）。 */
export function parseDesktopEntry(text: string): DesktopEntry {
  const values = desktopEntryValuesOf(text)
  return {
    exec: executableFieldOf(values.get('exec')),
    tryExec: executableFieldOf(values.get('tryexec')),
    icon: textOf(values.get('icon')),
  }
}

function desktopEntryValuesOf(text: string): ReadonlyMap<string, string> {
  const values = new Map<string, string>()
  let insideEntryGroup = false
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '' || line.startsWith('#')) continue
    const header = GROUP_HEADER.exec(line)
    if (header !== null) {
      insideEntryGroup = (header.groups?.name ?? '').trim().toLowerCase() === DESKTOP_ENTRY_GROUP
      continue
    }
    if (!insideEntryGroup) continue
    const separator = line.indexOf('=')
    if (separator <= 0) continue
    const key = line.slice(0, separator).trim().toLowerCase()
    if (key === '') continue
    values.set(key, line.slice(separator + 1).trim())
  }
  return values
}

/** 启动命令：`TryExec` 优先，否则 `Exec`；两者皆无回 `null`（取值口径）。 */
export function executableOf(entry: DesktopEntry): string | null {
  return entry.tryExec ?? entry.exec
}

function isAbsolutePath(value: string): boolean {
  return value.startsWith('/')
}

function appendDirectory(dirs: string[], value: string | undefined): void {
  const trimmed = value?.trim() ?? ''
  if (trimmed === '' || !isAbsolutePath(trimmed)) return
  dirs.push(trimmed)
}

/** XDG 数据目录列表：`XDG_DATA_HOME` → `XDG_DATA_DIRS`（缺省 `/usr/local/share`、`/usr/share`）。 */
export function xdgDataDirectories(env: Readonly<Record<string, string | undefined>>): readonly string[] {
  const dirs: string[] = []
  const home = env.HOME?.trim() ?? ''
  const customHome = env.XDG_DATA_HOME?.trim() ?? ''
  if (customHome !== '' && isAbsolutePath(customHome)) dirs.push(customHome)
  else if (isAbsolutePath(home)) dirs.push(`${home.replace(TRAILING_SEPARATOR, '')}/${LINUX_XDG_HOME_SUBDIR}`)

  const configured = env.XDG_DATA_DIRS?.trim() ?? ''
  const fromEnv: string[] = []
  if (configured !== '') {
    for (const entry of configured.split(DATA_DIR_SEPARATOR)) appendDirectory(fromEnv, entry)
  }
  for (const dir of fromEnv.length > 0 ? fromEnv : LINUX_XDG_DATA_DIRS) dirs.push(dir)
  return dirs
}

/** 按目录优先级找 `.desktop` 文件：首个命中即赢，不读内容（读与解析留给索引层）。 */
export async function findDesktopEntry(
  desktopId: string,
  dirs: readonly string[],
  exists: (path: string) => boolean,
): Promise<string | null> {
  for (const dir of dirs) {
    const candidate = `${dir.replace(TRAILING_SEPARATOR, '')}/${APPLICATIONS_SUBDIR}/${desktopId}`
    if (exists(candidate)) return candidate
  }
  return null
}

interface LocatedDesktopEntry {
  readonly path: string | null
  readonly entry: DesktopEntry | null
}

async function locateOnce(internals: DesktopEntriesInternals, desktopId: string): Promise<LocatedDesktopEntry> {
  const path = await findDesktopEntry(desktopId, internals.dirs, internals.exists)
  if (path === null) return { path: null, entry: null }
  try {
    return { path, entry: parseDesktopEntry(await internals.readFile(path)) }
  } catch {
    return { path, entry: null }
  }
}

/**
 * 每个 desktopId 的「目录探测 + 读取 + 解析」以 id 为键记忆化（失败结果同样记住、一次 pass 内不重试），
 * 因此同一次探测内重复消费同一 id 不重复付 IO；定位层只消费本索引，不另建缓存。
 */
export function createDesktopIndex(internals: DesktopEntriesInternals): DesktopIndex {
  const located = new Map<string, Promise<LocatedDesktopEntry>>()
  const locate = (desktopId: string): Promise<LocatedDesktopEntry> => {
    const cached = located.get(desktopId)
    if (cached !== undefined) return cached
    const pending = locateOnce(internals, desktopId)
    located.set(desktopId, pending)
    return pending
  }
  return {
    async pathOf(desktopId: string): Promise<string | null> {
      return (await locate(desktopId)).path
    },
    async entryOf(desktopId: string): Promise<DesktopEntry | null> {
      return (await locate(desktopId)).entry
    },
  }
}
