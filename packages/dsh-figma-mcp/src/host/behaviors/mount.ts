/**
 * 桥客户端的懒挂载、探测与释放：`status()` 只读不 spawn，挂载并发合并，依赖全注入（单测零真实子进程）。
 *
 * @module dsh-figma-mcp/host/behaviors/mount
 */
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import type { BridgeCallOutcome, BridgeClient } from './bridge-client.ts'
import { PROBE_TIMEOUT_MS } from './timeouts.ts'
import type { BridgeState, BridgeStatusSnapshot, ProbeOutcome } from '../../shared/protocol.ts'

/** 挂载依赖（生产在 `packages/dsh-figma-mcp/src/host/index.ts` 注入；测试注入替身）。 */
export interface BridgeMountDeps {
  /** 解析桥入口绝对路径；不可用返回 null（不猜路径）。 */
  readonly resolveEntry: () => string | null
  readonly createClient: (entryPath: string) => BridgeClient
}

/** 上游 `list_files` 的单个文件条目（只声明本包消费的字段）。 */
export interface BridgeFileEntry {
  readonly sessionId?: string
  readonly fileName?: string
  readonly currentPage?: string
  readonly pluginVersion?: string
  readonly routed?: boolean
  readonly bound?: boolean
}

/** 常驻挂载面。 */
export interface BridgeMount {
  ensureMounted(): Promise<void>
  /** 一次探测；先 `ensureMounted`，再复用同一常驻客户端（不造第二个）。 */
  probe(timeoutMs?: number): Promise<ProbeOutcome>
  /** 一次上游调用；内部先懒挂载，挂不上时返回 bridge-down 类结果（不抛）。 */
  call(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome>
  status(): BridgeStatusSnapshot
  /** 当前可达文件列表（首次调用同样触发懒挂载；解析失败即抛，由调用方转成错误码）。 */
  listFiles(): Promise<readonly BridgeFileEntry[]>
  /** 释放常驻客户端并复位（幂等）。 */
  dispose(): Promise<void>
}

/** 入口缺失时的统一文案（状态面与工具错误共用一句）。 */
const ENTRY_MISSING_MESSAGE = '未找到 @figwright/mcp 入口（依赖未安装）'

/** 插件不在连时的统一文案（上游 ping 失败已带原文时优先用原文）。 */
const NO_PLUGIN_MESSAGE = 'no plugin connected（list_files 返回空列表）'

/** ping 判读结果（桥活与插件在连分开记；`pluginConnected: null` = 载荷未给出可判读证据）。 */
interface PingVerdict {
  readonly bridgeAlive: boolean
  readonly pluginConnected: boolean | null
}

/** ping 结果 → 桥活 / 插件在连两件事：figwright 的 `ping` 在无插件时照回 `ok: true`，故是否在连只能取 ping 载荷（`plugin` 非空或 `sessions.connectedCount > 0`）。 */
function pingStateOf(outcome: BridgeCallOutcome): PingVerdict {
  if (outcome.ok) {
    return { bridgeAlive: true, pluginConnected: pluginEvidenceOf(outcome) }
  }
  if ('isError' in outcome && outcome.text.toLowerCase().includes('no plugin connected')) {
    return { bridgeAlive: true, pluginConnected: false }
  }
  return { bridgeAlive: false, pluginConnected: false }
}

/** ping 载荷里的插件在连证据：`plugin` 非空 / `sessions.connectedCount > 0`；判读不出返回 null。 */
function pluginEvidenceOf(outcome: Extract<BridgeCallOutcome, { ok: true }>): boolean | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(textOf(outcome))
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) return null
  const record = parsed as { plugin?: unknown; sessions?: { connectedCount?: unknown } }
  if (record.plugin !== undefined && record.plugin !== null) return true
  const count = record.sessions?.connectedCount
  if (typeof count === 'number') return count > 0
  return null
}

/** 合并两条上游信号判插件是否在连：`list_files` 对每个已连接会话恰返回一条，空数组只可能是没有会话；不可解析时以 ping 载荷为准，判读不出保留 `null`（未知不判黄）。 */
function pluginConnectedOf(files: readonly BridgeFileEntry[] | null, pingPlugin: boolean | null): boolean | null {
  if (files !== null && files.length > 0) return true
  if (pingPlugin !== null) return pingPlugin
  return files !== null ? false : null
}

function textOf(outcome: Extract<BridgeCallOutcome, { ok: true }>): string {
  return outcome.content
    .filter((block): block is { readonly type: 'text'; readonly text: string } => block.type === 'text')
    .map((block) => block.text)
    .join('')
}

/** `list_files` 的 text 块 → 文件数组（非法 JSON / 非数组都抛，绝不静默返回空数组）。 */
function parseFiles(outcome: Extract<BridgeCallOutcome, { ok: true }>): readonly BridgeFileEntry[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(textOf(outcome))
  } catch {
    throw new Error('[upstream-error] list_files 返回非法 JSON')
  }
  const files = (parsed as { files?: unknown } | null)?.files
  if (!Array.isArray(files)) throw new Error('[upstream-error] list_files 返回不含 files 数组')
  return files as readonly BridgeFileEntry[]
}

/** 探测用的宽容解析：解析不出来即 null（探测只回报，不抛）。 */
function filesOrNull(outcome: BridgeCallOutcome): readonly BridgeFileEntry[] | null {
  if (!outcome.ok) return null
  try {
    return parseFiles(outcome)
  } catch {
    return null
  }
}

function describeFailure(outcome: Extract<BridgeCallOutcome, { ok: false }>): string {
  if ('isError' in outcome) return `[plugin-not-connected] ${outcome.text}`
  return `[upstream-error] ${outcome.error.message}`
}

/** 探测失败结果 → 状态与错误码（桥档闭集内取值）。 */
function failureOf(outcome: Extract<BridgeCallOutcome, { ok: false }>): {
  state: BridgeState
  code: 'bridge-down' | 'plugin-not-connected' | 'upstream-error'
  message: string
} {
  if ('isError' in outcome) {
    if (outcome.text.toLowerCase().includes('no plugin connected')) {
      return { state: 'plugin-disconnected', code: 'plugin-not-connected', message: outcome.text }
    }
    return { state: 'plugin-disconnected', code: 'upstream-error', message: outcome.text }
  }
  return outcome.error.code === 'bridge-down'
    ? { state: 'unmounted', code: 'bridge-down', message: outcome.error.message }
    : { state: 'plugin-disconnected', code: 'upstream-error', message: outcome.error.message }
}

/** 创建常驻挂载面。 */
export function createBridgeMount(deps: BridgeMountDeps): BridgeMount {
  let entryPath: string | null = null
  /** 是否尝试过挂载：区分「还没人需要桥」与「试过了但没成」。 */
  let mountAttempted = false
  let client: BridgeClient | null = null
  let bridgeAlive: boolean | null = null
  /** 插件在连结论（`null` = 证据不足，不据此判黄）。 */
  let pluginConnected: boolean | null = null
  let lastFiles: readonly BridgeFileEntry[] = []
  let lastError: string | null = null
  let inflight: Promise<void> | null = null
  /** 代际：`dispose` 自增，使代际不符的在飞挂载不再回写状态面。 */
  let generation = 0

  /** 释放当前客户端；返回释放失败的原因（成功为 null）。 */
  const release = async (): Promise<string | null> => {
    const current = client
    client = null
    if (current === null) return null
    try {
      await current.dispose()
      return null
    } catch (error) {
      return messageOf(error)
    }
  }

  /** 取一次可达文件列表（失败抛错，供挂载 / listFiles / probe 共用）；不改写状态面。 */
  const fetchFiles = async (current: BridgeClient): Promise<readonly BridgeFileEntry[]> => {
    const outcome = await current.call('list_files', {})
    if (!outcome.ok) throw new Error(describeFailure(outcome))
    return parseFiles(outcome)
  }

  const refreshFiles = async (current: BridgeClient): Promise<void> => {
    lastFiles = await fetchFiles(current)
  }

  /** 一次挂载尝试：解析入口 → 造客户端 → ping → 刷文件面；失败只写状态面不抛，代际不符即丢弃刚造的客户端（不留孤儿子进程）。 */
  const mountOnce = async (generationAtStart: number): Promise<void> => {
    const stale = (): boolean => generationAtStart !== generation
    mountAttempted = true
    lastError = null
    entryPath = deps.resolveEntry()
    if (entryPath === null) {
      lastError = ENTRY_MISSING_MESSAGE
      lastFiles = []
      return
    }
    let created: BridgeClient
    try {
      created = deps.createClient(entryPath)
    } catch (error) {
      // 挂载失败不抛：让插件 fiber 保持存活，失败原因只进状态面。
      lastError = messageOf(error)
      return
    }
    if (stale()) {
      try {
        await created.dispose()
      } catch {
        /* 卸载期间造出的客户端：释放失败也不影响结论 */
      }
      return
    }
    client = created
    try {
      const ping = await created.call('ping', {})
      if (stale()) return
      const verdict = pingStateOf(ping)
      bridgeAlive = verdict.bridgeAlive
      pluginConnected = verdict.pluginConnected
      if (!ping.ok) {
        lastError = 'isError' in ping ? ping.text : ping.error.message
        lastFiles = []
        return
      }
      // ping 载荷明确报「无已连接会话」：不再为无插件的桥刷文件面（黄档）。
      if (verdict.pluginConnected === false) {
        lastFiles = []
        return
      }
      // ping 判活后刷新文件快照；插件在连结论由文件面与 ping 载荷合并（空列表不单独判死）。
      let files: readonly BridgeFileEntry[] | null = null
      try {
        files = await fetchFiles(created)
        if (!stale()) lastFiles = files
      } catch (error) {
        if (!stale()) lastError = messageOf(error)
      }
      if (stale()) return
      pluginConnected = pluginConnectedOf(files, verdict.pluginConnected)
    } catch (error) {
      if (!stale()) lastError = messageOf(error)
    }
  }

  const ensureMounted = async (): Promise<void> => {
    if (client !== null) return
    if (inflight === null) {
      const generationAtStart = generation
      inflight = mountOnce(generationAtStart).finally(() => {
        // 只清本代际的闸门：卸载后新起的挂载不被旧请求抹掉。
        if (generationAtStart === generation) inflight = null
      })
    }
    await inflight
  }

  const callTool = async (tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome> => {
    await ensureMounted()
    const current = client
    if (current === null) return { ok: false, error: { code: 'bridge-down', message: '桥未挂载' } }
    const outcome = await current.call(tool, args)
    if (tool === 'ping') {
      const verdict = pingStateOf(outcome)
      bridgeAlive = verdict.bridgeAlive
      pluginConnected = verdict.pluginConnected
    } else if (tool === 'list_files' && outcome.ok) {
      // 状态面刷新失败不改写调用结论（抛错语义只属于 listFiles()）。
      try {
        lastFiles = parseFiles(outcome)
        // 非空文件面是「插件在连」的硬证据；空列表不单独判死（见 pluginConnectedOf）。
        if (lastFiles.length > 0) pluginConnected = true
      } catch {
        /* 保持上一次快照 */
      }
    }
    return outcome
  }

  const stateOf = (): BridgeState => {
    if (client === null) {
      if (!mountAttempted) return 'unmounted'
      return entryPath === null ? 'dependency-missing' : 'unmounted'
    }
    if (bridgeAlive !== true) return 'unmounted'
    return pluginConnected === false ? 'plugin-disconnected' : 'ready'
  }

  const probeRun = async (started: number, timeoutMs: number, timedOut: () => boolean): Promise<ProbeOutcome> => {
    const elapsed = (): number => Date.now() - started
    await ensureMounted()
    const current = client
    if (current === null) {
      return {
        ok: false,
        elapsedMs: elapsed(),
        state: stateOf(),
        pluginVersion: null,
        fileCount: 0,
        currentPage: null,
        error: { code: 'bridge-down', message: lastError ?? ENTRY_MISSING_MESSAGE },
      }
    }

    const ping = await current.call('ping', {})
    const verdict = pingStateOf(ping)
    bridgeAlive = verdict.bridgeAlive
    pluginConnected = verdict.pluginConnected
    if (!ping.ok) {
      const failure = failureOf(ping)
      lastError = failure.message
      return {
        ok: false,
        elapsedMs: elapsed(),
        state: failure.state,
        pluginVersion: null,
        fileCount: 0,
        currentPage: null,
        error: { code: failure.code, message: failure.message },
      }
    }

    // ping 载荷明确报「无已连接会话」：直接落黄档，不再追一次 list_files。
    if (verdict.pluginConnected === false) {
      lastFiles = []
      lastError = NO_PLUGIN_MESSAGE
      return {
        ok: false,
        elapsedMs: elapsed(),
        state: 'plugin-disconnected',
        pluginVersion: null,
        fileCount: 0,
        currentPage: null,
        error: { code: 'plugin-not-connected', message: NO_PLUGIN_MESSAGE },
      }
    }

    // ping 通了再补一次 list_files：失败只保留 ping 结论，并把原因写进 error。
    let pluginVersion: string | null = null
    let fileCount = 0
    let currentPage: string | null = null
    let error: ProbeOutcome['error'] = null
    let files: readonly BridgeFileEntry[] | null = null
    try {
      const listed = await current.call('list_files', {})
      files = filesOrNull(listed)
      if (files === null) {
        error = { code: 'upstream-error', message: 'list_files 未返回可解析的 files 数组' }
      } else {
        lastFiles = files
        pluginVersion = files[0]?.pluginVersion ?? null
        fileCount = files.length
        currentPage = files.find((file) => file.routed === true)?.currentPage ?? null
      }
    } catch (thrown: unknown) {
      error = timedOut()
        ? { code: 'bridge-down', message: `探测超时（${timeoutMs}ms）` }
        : { code: 'upstream-error', message: messageOf(thrown) }
    }

    // 文件面与 ping 载荷合并判插件在连：空列表且载荷无会话 = 黄档；载荷报有会话则不误判。
    pluginConnected = pluginConnectedOf(files, verdict.pluginConnected)
    if (pluginConnected === false) {
      lastFiles = []
      lastError = NO_PLUGIN_MESSAGE
      return {
        ok: false,
        elapsedMs: elapsed(),
        state: 'plugin-disconnected',
        pluginVersion: null,
        fileCount: 0,
        currentPage: null,
        error: { code: 'plugin-not-connected', message: NO_PLUGIN_MESSAGE },
      }
    }
    return { ok: true, elapsedMs: elapsed(), state: 'ready', pluginVersion, fileCount, currentPage, error }
  }

  const probe = async (timeoutMs: number = PROBE_TIMEOUT_MS): Promise<ProbeOutcome> => {
    const started = Date.now()
    let timedOut = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const budget = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        timedOut = true
        reject(new Error('probe timed out'))
      }, timeoutMs)
    })
    try {
      // 预算覆盖「挂载 + ping + list_files」整段；复用常驻客户端，不另起临时实例。
      return await Promise.race([probeRun(started, timeoutMs, () => timedOut), budget])
    } catch (thrown: unknown) {
      const state = stateOf()
      return {
        ok: false,
        elapsedMs: Date.now() - started,
        state,
        pluginVersion: null,
        fileCount: 0,
        currentPage: null,
        error: timedOut
          ? { code: 'bridge-down', message: `探测超时（${timeoutMs}ms）` }
          : { code: 'upstream-error', message: messageOf(thrown) },
      }
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  return {
    ensureMounted,
    probe,
    call(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome> {
      return callTool(tool, args)
    },
    status(): BridgeStatusSnapshot {
      return {
        state: stateOf(),
        pluginVersion: lastFiles[0]?.pluginVersion ?? null,
        fileCount: lastFiles.length,
        boundFile: lastFiles.find((file) => file.bound === true)?.fileName ?? null,
        entryPath,
        lastError,
      }
    },
    async listFiles(): Promise<readonly BridgeFileEntry[]> {
      await ensureMounted()
      const current = client
      if (current === null) throw new Error('[bridge-down] 桥未挂载')
      await refreshFiles(current)
      return lastFiles
    },
    async dispose(): Promise<void> {
      generation += 1
      const failure = await release()
      inflight = null
      bridgeAlive = null
      pluginConnected = null
      lastFiles = []
      entryPath = null
      mountAttempted = false
      lastError = failure
    },
  }
}
