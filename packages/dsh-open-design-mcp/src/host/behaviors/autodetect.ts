/**
 * 自动探测：读安装信息、复算 daemon 端点、`stat` 确认为套接字；五个模板键与端点公式照抄上游生产者与实测值（不自造字段形态），文件系统一律经注入，只读。
 *
 * @module dsh-open-design-mcp/host/behaviors/autodetect
 */
import { createHash } from 'node:crypto'
import { isRecord } from '../../shared/paste.ts'
import { SERVER_NAME } from '../../shared/server.ts'
import type { DetectFailure, DetectOutcome, ParsedServer } from '../../shared/server.ts'

/** `stat` 的三分结论：套接字、存在但非套接字、不存在。 */
export type StatKind = 'socket' | 'file' | 'missing'

/** 探测的注入契约：`homeDir` / `tmpDirs` 是候选位置（顺序即优先级），三个文件系统能力全部注入；`uid` 缺省取 `process.getuid()`，取不到按空串参与摘要（最终落 `endpoint-missing`，不静默给假端点）。 */
export type DetectInput = {
  homeDir: string
  tmpDirs: string[]
  uid?: string
  readJson: (path: string) => Promise<unknown>
  readDir: (path: string) => Promise<string[]>
  statKind: (path: string) => Promise<StatKind>
}

/** 五元 stamp：`source` / `mode` 在当前发行形态下是常量，只有 `app` 会变（本插件用 `daemon`，另外两支保留供单测复算）。 */
export type SidecarStamp = {
  channel: string
  namespace: string
  source: 'packaged'
  mode: 'runtime'
  app: 'daemon' | 'desktop' | 'web'
}

/** 参与 stamp 的字段与**拼装顺序**（上游 `SIDECAR_STAMP_FIELDS` 的原文次序）。 */
const STAMP_FIELDS = ['channel', 'namespace', 'source', 'mode', 'app'] as const

/** macOS 应用数据根的路径段：`~/Library/Application Support/Open Design`。 */
const DATA_ROOT = ['Library', 'Application Support', 'Open Design'] as const

/** 应用包内可执行文件的相对路径段（packaged 时的 `command`）。 */
const BUNDLE_EXECUTABLE = ['Contents', 'MacOS', 'Open Design'] as const

/** 应用包内 daemon CLI 的相对路径段（sidecar 模式的 `args[0]`）。 */
const BUNDLE_CLI = ['Contents', 'Resources', 'app', 'prebundled', 'daemon', 'daemon-cli.mjs'] as const

/** 拼绝对路径（POSIX 分隔符）：首段保留前导斜杠，其余段头尾斜杠吃掉（`$TMPDIR` 带尾斜杠、`launchPath` 不带）。 */
function joinPath(base: string, ...segments: string[]): string {
  const head = base.replace(/\/+$/g, '')
  const tail = segments.map((segment) => segment.replace(/^\/+|\/+$/g, '')).filter((segment) => segment !== '')
  return [head, ...tail].join('/')
}

/** 把 stamp 拼成逐行 `key=value`（行序即 `STAMP_FIELDS`，末尾不加换行）——这一段逐字参与 sha256。 */
export function sidecarStampKey(stamp: SidecarStamp): string {
  return STAMP_FIELDS.map((field) => `${field}=${stamp[field]}`).join('\n')
}

/** 复算端点文件的摘要：sha256(uid + "\n" + stampKey) 的前 32 位十六进制。 */
export function sidecarDigest(uid: string, stamp: SidecarStamp): string {
  return createHash('sha256')
    .update(`${uid}\n${sidecarStampKey(stamp)}`)
    .digest('hex')
    .slice(0, 32)
}

type InstallInfo = { channel: string; namespace: string; launchPath: string }

/** 安装信息的查找结果：成功支带路径（供 `notes` 留痕），失败支直接就是 `DetectFailure`。 */
type InstallLookup = { ok: true; path: string; install: InstallInfo } | { ok: false; failure: DetectFailure }

/** 字段解析结果：不合法时给出可读原因（含字段名），供 `unreadable-install` 的 detail 使用。 */
type InstallParse = { ok: true; install: InstallInfo } | { ok: false; reason: string }
/** 读失败的 error 是否为「文件不存在」——只有这一类才算没找到安装信息，其余算读不了。 */
function isMissingError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code
  return code === 'ENOENT' || code === 'ENOTDIR'
}
function describeError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

/** 目录项排序：确定性优先（多个 channel / namespace 时按字典序取第一个可用者）。 */
function sortedNames(names: string[]): string[] {
  return [...names].sort()
}
type FieldCheck = { ok: true; value: string } | { ok: false; reason: string }
function requireString(record: Record<string, unknown>, field: string): FieldCheck {
  const value = record[field]
  if (value === undefined) return { ok: false, reason: `缺少字段 ${field}` }
  if (typeof value !== 'string' || value === '') return { ok: false, reason: `字段 ${field} 应为非空字符串` }
  return { ok: true, value }
}

/** 校验 `install.json` 的必需字段：三字段缺一不可且必须非空；`schemaVersion` / `updatedAt` 不参与判定（用不到，断言只会随上游版本误报）。 */
function parseInstall(raw: unknown): InstallParse {
  if (!isRecord(raw)) return { ok: false, reason: `顶层应为对象，实际为 ${raw === null ? 'null' : typeof raw}` }

  const channel = requireString(raw, 'channel')
  if (!channel.ok) return channel
  const namespace = requireString(raw, 'namespace')
  if (!namespace.ok) return namespace
  const launchPath = requireString(raw, 'launchPath')
  if (!launchPath.ok) return launchPath

  return { ok: true, install: { channel: channel.value, namespace: namespace.value, launchPath: launchPath.value } }
}

/** 按 `launcher/channels/* /namespaces/* /install.json` 找安装信息：全无 → `no-install`，有但读不了或字段不合法 → `unreadable-install`（靠 `ENOENT` / `ENOTDIR` 与解析错分界），多条目按字典序取第一个可用。 */
async function findInstall(input: DetectInput): Promise<InstallLookup> {
  const channelsDir = joinPath(input.homeDir, ...DATA_ROOT, 'launcher', 'channels')

  const listOrEmpty = async (path: string): Promise<string[]> => {
    try {
      return await input.readDir(path)
    } catch {
      return []
    }
  }

  const channels = await listOrEmpty(channelsDir)
  const problems: string[] = []
  let present = false

  for (const channel of sortedNames(channels)) {
    const namespacesDir = joinPath(channelsDir, channel, 'namespaces')
    for (const namespace of sortedNames(await listOrEmpty(namespacesDir))) {
      const path = joinPath(namespacesDir, namespace, 'install.json')
      let raw: unknown
      try {
        raw = await input.readJson(path)
      } catch (error) {
        if (isMissingError(error)) continue
        present = true
        problems.push(`${path} → 无法解析：${describeError(error)}`)
        continue
      }

      present = true
      const parsed = parseInstall(raw)
      if (!parsed.ok) {
        problems.push(`${path} → ${parsed.reason}`)
        continue
      }
      return { ok: true, path, install: parsed.install }
    }
  }

  if (!present) {
    return {
      ok: false,
      failure: {
        kind: 'no-install',
        detail: `未找到安装信息：已查找 ${channelsDir}/<channel>/namespaces/<namespace>/install.json`,
      },
    }
  }
  return { ok: false, failure: { kind: 'unreadable-install', detail: problems.join('；') } }
}
function principalOf(input: DetectInput): string {
  return input.uid ?? String(process.getuid?.() ?? '')
}

/** 候选端点的绝对路径（`tmpDirs` 顺序即优先级），按首次出现去重（带尾斜杠的 `$TMPDIR` 与 `/tmp` 归一后可能撞成同一条）。 */
export function candidatePaths(principal: string, digest: string, tmpDirs: string[]): string[] {
  const candidates: string[] = []
  for (const tmpDir of tmpDirs) {
    const candidate = joinPath(tmpDir, `od-sidecar-${principal}`, `${digest}.sock`)
    if (!candidates.includes(candidate)) candidates.push(candidate)
  }
  return candidates
}
type ProbeResult = { ok: true; endpoint: string; notes: string[] } | { ok: false; failure: DetectFailure }

/** 逐个 `stat` 候选，只采用首个 `socket`，其余按探测结论记进 notes；全都没命中时只要有一个候选在磁盘上存在就判 `endpoint-not-socket`（比 `endpoint-missing` 更具体），两支都列出已尝试的路径。 */
async function probeCandidates(input: DetectInput, candidates: string[]): Promise<ProbeResult> {
  const kinds: { path: string; kind: StatKind }[] = []
  for (const path of candidates) kinds.push({ path, kind: await input.statKind(path) })

  const adopted = kinds.find((candidate) => candidate.kind === 'socket')
  if (adopted === undefined) {
    const exists = kinds.some((candidate) => candidate.kind !== 'missing')
    return {
      ok: false,
      failure: exists ? { kind: 'endpoint-not-socket', candidates } : { kind: 'endpoint-missing', candidates },
    }
  }

  const notes = [`adopted: ${adopted.path}`]
  for (const candidate of kinds) {
    if (candidate.path === adopted.path) continue
    const label = candidate.kind === 'socket' ? 'unused' : candidate.kind === 'file' ? 'not-socket' : 'missing'
    notes.push(`${label}: ${candidate.path}`)
  }
  return { ok: true, endpoint: adopted.path, notes }
}

/** 按五键模板拼出可直接填进编辑区草稿的条目：`scriptPath` 取 `args[0]`、`dataDir` 取 `env.OD_DATA_DIR`（与 `shared/paste.ts` 同口径），不写 `cwd`。 */
function buildServer(input: DetectInput, install: InstallInfo, endpoint: string): ParsedServer {
  const scriptPath = joinPath(install.launchPath, ...BUNDLE_CLI)
  const dataDir = joinPath(input.homeDir, ...DATA_ROOT, 'namespaces', install.namespace, 'data')

  return {
    name: SERVER_NAME,
    command: joinPath(install.launchPath, ...BUNDLE_EXECUTABLE),
    args: [scriptPath, 'mcp'],
    env: { OD_DATA_DIR: dataDir, OD_SIDECAR_CLIENT_ENDPOINT: endpoint, ELECTRON_RUN_AS_NODE: '1' },
    scriptPath,
    dataDir,
  }
}

/** 从安装信息复算连接参数：恒返回判别联合、不抛异常；成功支的 `notes` 记下采用的安装信息与候选、其余候选的探测结论，便于自查「为什么填这一处」。 */
export async function detectServer(input: DetectInput): Promise<DetectOutcome> {
  const lookup = await findInstall(input)
  if (!lookup.ok) return { ok: false, failure: lookup.failure }

  const principal = principalOf(input)
  const digest = sidecarDigest(principal, {
    channel: lookup.install.channel,
    namespace: lookup.install.namespace,
    source: 'packaged',
    mode: 'runtime',
    app: 'daemon',
  })

  const probe = await probeCandidates(input, candidatePaths(principal, digest, input.tmpDirs))
  if (!probe.ok) return { ok: false, failure: probe.failure }

  return {
    ok: true,
    server: buildServer(input, lookup.install, probe.endpoint),
    endpoint: probe.endpoint,
    notes: [`install: ${lookup.path}`, ...probe.notes],
  }
}
