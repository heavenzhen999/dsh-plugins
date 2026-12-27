/**
 * dsh-open-in-editor — Windows 注册表视图：`reg.exe query` dump 的纯解析 + 一次 pass 的三条根读取。
 *
 * @module dsh-open-in-editor/host/behaviors/windows-registry
 */
import { textOf } from '../../shared/text.ts'
import { isWindowsPlatform } from './platform.ts'

const REG_QUERY_COMMAND = 'reg.exe'

const REG_QUERY_RECURSIVE = '/s'

/** 本机（系统级）App Paths 根：`code.exe` 等命令行名字映射到 exe 全路径。 */
const APP_PATHS_ROOT_MACHINE = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths'

/** 用户（用户级）App Paths 根：有序回退中先于本机根试探。 */
const APP_PATHS_ROOT_USER = 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths'

/** 卸载记录根：`DisplayName` / `InstallLocation` / `DisplayIcon` 的安装痕迹来源。 */
const UNINSTALL_ROOT = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall'

/** 归一后的默认值标签：`reg.exe` 在非英文 locale 下输出本地化标签，解析一律归到这个名字。 */
const DEFAULT_VALUE_LABEL = '(Default)'

/** 只收这两类值（其余 `REG_DWORD` / `REG_MULTI_SZ` 等对本用途无意义）。 */
const STRING_VALUE_TYPES: ReadonlySet<string> = new Set(['REG_SZ', 'REG_EXPAND_SZ'])

/** 键行：行首即注册表根名（reg.exe 输出不缩进），路径按反斜杠分段。 */
const KEY_LINE = /^(?:HKEY_[A-Z_]+|HKLM|HKCU|HKCR|HKU|HKCC)\\/i

/** 值行：`<值名>[2+ 空白]<REG_ 类型>[2+ 空白]<数据>`；值名可含单空格（如 `Display Name`）。 */
const VALUE_LINE = /^(?<name>.+?)[ \t]{2,}(?<type>REG_[A-Z_]+)(?:[ \t]{2,}(?<data>.*))?$/

/** 括号包裹的标签：本地化默认值标签的唯一判据（不依赖任何语言的文案）。 */
const PARENTHESIZED_LABEL = /^\(.*\)$/

/** 卸载记录的 `DisplayIcon` 可选索引后缀：`...\studio64.exe,0` → 去掉 `,0`。 */
const ICON_INDEX_SUFFIX = /,\s*-?\d+$/

/** 值的引号包裹（安装器常把含空格的路径写成 `"C:\Program Files\..."`）。 */
const QUOTED_VALUE = /^"(.*)"$/

/** 路径末尾的目录分隔符：拼「安装目录 + 相对启动器」前去掉，避免双反斜杠。 */
const TRAILING_SEPARATOR = /[\\/]+$/

/** 空 dump：子进程失败或平台不符时两个视图共用同一张只读空表。 */
const EMPTY_DUMP: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map()

/** 注册表读取所需的最小注入面。 */
export interface RegistryInternals {
  /** 跑带输出的子进程（`reg.exe query <root> /s` → stdout 全文）；失败即 reject。 */
  readonly run: (command: string, args: readonly string[]) => Promise<string>
  /** 平台：非 `win32` 时不跑子进程，两视图皆空。 */
  readonly platform: NodeJS.Platform
}

/** 一条卸载记录：安装痕迹的三种可用字段，缺失即 `null`。 */
export interface InstallRecord {
  /** `DisplayName` 原文（可能因代码页乱码，消费方只做前缀匹配）。 */
  readonly displayName: string
  /** `InstallLocation`：安装目录（已去引号与尾分隔符），供拼相对启动器。 */
  readonly installLocation: string | null
  /** `DisplayIcon`：图标可执行文件（已剥 `,<index>` 索引后缀）。 */
  readonly displayIcon: string | null
}

/** 一次 pass 的注册表视图：两个视图惰性共享三条根的查询结果。 */
export interface WindowsRegistryView {
  /** 两条 App Paths 根的有序视图（**用户级在前、系统级在后**）：每项是 `Map<小写 exe, 路径>`，同一条目两条根各自保留、互不覆盖。 */
  appPathViews(): Promise<readonly ReadonlyMap<string, string>[]>
  /** `Map<小写 displayName, 记录>`：键可作前缀匹配的基准。 */
  installRecords(): Promise<ReadonlyMap<string, InstallRecord>>
}

/** 默认值标签归一：括号包裹即视为默认值（本地化文案不参与判定）。 */
function normalizeValueLabel(name: string): string {
  return PARENTHESIZED_LABEL.test(name) ? DEFAULT_VALUE_LABEL : name
}

/** 解析 `reg.exe query <root> /s` 的 stdout。 */
export function parseRegistryDump(dump: string): ReadonlyMap<string, ReadonlyMap<string, string>> {
  const keys = new Map<string, Map<string, string>>()
  let current: Map<string, string> | undefined
  for (const rawLine of dump.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '') continue
    if (KEY_LINE.test(line)) {
      current = keys.get(line) ?? new Map<string, string>()
      keys.set(line, current)
      continue
    }
    const values = VALUE_LINE.exec(line)
    if (values === null || current === undefined) continue
    const type = values.groups?.type ?? ''
    if (!STRING_VALUE_TYPES.has(type)) continue
    const name = normalizeValueLabel(values.groups?.name ?? '')
    if (name === '') continue
    current.set(name, values.groups?.data ?? '')
  }
  return keys
}

/** 取某键下的直接子键（`root\子键`，不再含反斜杠）；大小写不敏感（注册表语义）。 */
function childKeysOf(
  dump: ReadonlyMap<string, ReadonlyMap<string, string>>,
  root: string,
): readonly { readonly name: string; readonly values: ReadonlyMap<string, string> }[] {
  const prefix = `${root.toLowerCase()}\\`
  const children: { readonly name: string; readonly values: ReadonlyMap<string, string> }[] = []
  for (const [keyPath, values] of dump) {
    const lower = keyPath.toLowerCase()
    if (!lower.startsWith(prefix)) continue
    const name = keyPath.slice(prefix.length)
    if (name === '' || name.includes('\\')) continue
    children.push({ name, values })
  }
  return children
}

/** 值名大小写不敏感地取值（注册表值名本身不区分大小写）。 */
function valueOf(values: ReadonlyMap<string, string>, name: string): string | undefined {
  const direct = values.get(name)
  if (direct !== undefined) return direct
  const wanted = name.toLowerCase()
  for (const [key, value] of values) {
    if (key.toLowerCase() === wanted) return value
  }
  return undefined
}

function directoryOf(value: string | undefined): string | null {
  const unquoted = unquote(textOf(value))
  if (unquoted === null) return null
  const withoutSeparator = unquoted.replace(TRAILING_SEPARATOR, '')
  return withoutSeparator === '' ? null : withoutSeparator
}

function iconOf(value: string | undefined): string | null {
  const text = textOf(value)
  if (text === null) return null
  return unquote(text.replace(ICON_INDEX_SUFFIX, '').trim())
}

function unquote(value: string | null): string | null {
  if (value === null) return null
  const unwrapped = QUOTED_VALUE.exec(value)
  const result = (unwrapped?.[1] ?? value).trim()
  return result === '' ? null : result
}

function appPathsOf(
  dump: ReadonlyMap<string, ReadonlyMap<string, string>>,
  root: string,
): readonly (readonly [string, string])[] {
  const entries: (readonly [string, string])[] = []
  for (const child of childKeysOf(dump, root)) {
    const target = textOf(valueOf(child.values, DEFAULT_VALUE_LABEL))
    if (target === null) continue
    entries.push([child.name.toLowerCase(), target])
  }
  return entries
}

function installRecordsOf(
  dump: ReadonlyMap<string, ReadonlyMap<string, string>>,
  root: string,
): readonly (readonly [string, InstallRecord])[] {
  const entries: (readonly [string, InstallRecord])[] = []
  for (const child of childKeysOf(dump, root)) {
    const displayName = textOf(valueOf(child.values, 'DisplayName'))
    if (displayName === null) continue
    entries.push([
      displayName.toLowerCase(),
      {
        displayName,
        installLocation: directoryOf(valueOf(child.values, 'InstallLocation')),
        displayIcon: iconOf(valueOf(child.values, 'DisplayIcon')),
      },
    ])
  }
  return entries
}

/** 查询一条根并解析；任何失败（非零退出 / spawn 失败 / 超时）都归一为空表，不抛错。 */
async function queryDump(
  internals: RegistryInternals,
  root: string,
): Promise<ReadonlyMap<string, ReadonlyMap<string, string>>> {
  try {
    return parseRegistryDump(await internals.run(REG_QUERY_COMMAND, ['query', root, REG_QUERY_RECURSIVE]))
  } catch {
    return EMPTY_DUMP
  }
}

async function loadAppPathViews(
  dumpOf: (root: string) => Promise<ReadonlyMap<string, ReadonlyMap<string, string>>>,
): Promise<readonly ReadonlyMap<string, string>[]> {
  const [machine, user] = await Promise.all([dumpOf(APP_PATHS_ROOT_MACHINE), dumpOf(APP_PATHS_ROOT_USER)])
  return [new Map(appPathsOf(user, APP_PATHS_ROOT_USER)), new Map(appPathsOf(machine, APP_PATHS_ROOT_MACHINE))]
}

async function loadInstallRecords(
  dumpOf: (root: string) => Promise<ReadonlyMap<string, ReadonlyMap<string, string>>>,
): Promise<ReadonlyMap<string, InstallRecord>> {
  const dump = await dumpOf(UNINSTALL_ROOT)
  return new Map(installRecordsOf(dump, UNINSTALL_ROOT))
}

/** 因此同一次视图内**每条根只查询一次**，重复调用不重复付子进程；失败结果同样被记住（一次 pass 内不重试）。 */
export function createRegistryView(internals: RegistryInternals): WindowsRegistryView {
  const dumps = new Map<string, Promise<ReadonlyMap<string, ReadonlyMap<string, string>>>>()
  const dumpOf = (root: string): Promise<ReadonlyMap<string, ReadonlyMap<string, string>>> => {
    const cached = dumps.get(root)
    if (cached !== undefined) return cached
    const pending = isWindowsPlatform(internals.platform) ? queryDump(internals, root) : Promise.resolve(EMPTY_DUMP)
    dumps.set(root, pending)
    return pending
  }
  let appPathViewsOnce: Promise<readonly ReadonlyMap<string, string>[]> | undefined
  let installRecordsOnce: Promise<ReadonlyMap<string, InstallRecord>> | undefined
  return {
    appPathViews(): Promise<readonly ReadonlyMap<string, string>[]> {
      appPathViewsOnce ??= loadAppPathViews(dumpOf)
      return appPathViewsOnce
    },
    installRecords(): Promise<ReadonlyMap<string, InstallRecord>> {
      installRecordsOnce ??= loadInstallRecords(dumpOf)
      return installRecordsOnce
    },
  }
}
