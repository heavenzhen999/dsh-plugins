/**
 * 桥客户端：以注入的 `spawn` / 进程对象为界的 `@figwright/mcp` 最小 MCP 客户端，只实现 `initialize` 与 `tools/call`。
 *
 * @module dsh-figma-mcp/host/behaviors/bridge-client
 */
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { CALL_TIMEOUT_MS, HANDSHAKE_TIMEOUT_MS } from './timeouts.ts'
import { BRIDGE_ENTRY_RELATIVE, BRIDGE_PACKAGE } from '../../shared/bridge.ts'

/** 子进程的最小缝：stdin 写入 + stdout/stderr/exit/error/kill 事件。 */
export interface BridgeChildLike {
  /** 发帧入口：客户端写出的每一帧（一行 NDJSON）经此写入。 */
  readonly stdin: { write(chunk: string): unknown }
  readonly stdout: { on(event: 'data', listener: (chunk: Buffer | string) => void): unknown }
  readonly stderr: { on(event: 'data', listener: (chunk: Buffer | string) => void): unknown }
  on(event: 'exit', listener: (code: number | null, signal: string | null) => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
  kill(signal?: string): boolean
}

/** 桥客户端的注入面：进程启动通道与桥入口路径解析。 */
export interface BridgeClientDeps {
  readonly spawn: (command: string, args: readonly string[], env: Record<string, string>) => BridgeChildLike
  /** 解析桥入口绝对路径；不可用返回 null（不猜路径）。 */
  readonly resolveEntry: () => string | null
  readonly callTimeoutMs?: number
  readonly handshakeTimeoutMs?: number
}

/** 一次 tools/call 的结果（三态判别联合，供 `tool-registry.ts` 的 execute 直接消费）。 */
export type BridgeCallOutcome =
  | { readonly ok: true; readonly content: readonly BridgeContentBlock[] }
  | { readonly ok: false; readonly isError: true; readonly text: string }
  | { readonly ok: false; readonly error: { readonly code: BridgeCallErrorCode; readonly message: string } }

/** 桥回传的内容块形态，字段随块类型收窄。 */
export type BridgeContentBlock =
  | {
      readonly type: 'text'
      readonly text: string
    }
  | {
      readonly type: 'image'
      readonly data: string
      readonly mimeType: string
    }

/** 上游工具调用通道：握手、发帧、id 配对、超时与退出检测合在一处。 */
export interface BridgeClient {
  /** 一次上游工具调用（内部保证：握手完成 → 发帧 → id 配对 → 超时 → 退出检测）。 */
  call(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome>
  exitCode(): number | null
  /** 关子进程并清空内部状态（幂等）。 */
  dispose(): Promise<void>
}

/** 本文件的错误码取值：桥档闭集的真子集，完整闭集见 `shared/protocol.ts`（不 import 以免两侧循环依赖）。 */
export type BridgeCallErrorCode = 'bridge-down' | 'upstream-error'

const BRIDGE_PROTOCOL_VERSION = '2025-06-18'
const MAX_LINE_BYTES = 10 * 1024 * 1024
const STDERR_TAIL_LINES = 8

/**
 * 握手 clientInfo：MCP 2025-06-18 的 initialize 要求 name / version 为非空字符串；
 * version 仅作客户端标识、不参与兼容判定，固定写 0.0.0（不跟随包版本）。
 */
const CLIENT_INFO = { name: 'dsh-figma-mcp', version: '0.0.0' }

/** 凭证类与代理类环境变量名不进子进程（只保留运行必需项）。 */
const SENSITIVE_ENV_PATTERN = /KEY|TOKEN|SECRET|PASSWORD|PROXY/i

type JsonRpcFrame = Record<string, unknown>

interface BridgeFailure {
  readonly ok: false
  readonly error: { readonly code: BridgeCallErrorCode; readonly message: string }
}

function scrubEnv(parent: NodeJS.ProcessEnv): Record<string, string> {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(parent)) {
    if (value === undefined) continue
    if (SENSITIVE_ENV_PATTERN.test(key)) continue
    env[key] = value
  }
  return env
}

/** JSON-RPC error 对象 → 文案（保留原始 code，不吞掉上游信息）。 */
function rpcErrorText(error: unknown): string {
  if (typeof error !== 'object' || error === null) return String(error)
  const record = error as { code?: unknown; message?: unknown }
  const text = typeof record.message === 'string' ? record.message : JSON.stringify(error)
  return typeof record.code === 'number' ? `${text} (${record.code})` : text
}

/** 上游 content 数组 → 本包闭集（只认 text / image 两类，image 块逐字不截断）。 */
function toContentBlocks(content: unknown): BridgeContentBlock[] {
  if (!Array.isArray(content)) return []
  const blocks: BridgeContentBlock[] = []
  for (const item of content) {
    if (typeof item !== 'object' || item === null) continue
    const record = item as { type?: unknown; text?: unknown; data?: unknown; mimeType?: unknown }
    if (record.type === 'text' && typeof record.text === 'string') {
      blocks.push({ type: 'text', text: record.text })
    } else if (record.type === 'image' && typeof record.data === 'string' && typeof record.mimeType === 'string') {
      blocks.push({ type: 'image', data: record.data, mimeType: record.mimeType })
    }
  }
  return blocks
}

/** `result` → 三态结果（`isError: true` 是工具级失败，不是 JSON-RPC error）。 */
function resultOutcome(result: unknown): BridgeCallOutcome {
  const record = (typeof result === 'object' && result !== null ? result : {}) as {
    content?: unknown
    isError?: unknown
  }
  const blocks = toContentBlocks(record.content)
  if (record.isError === true) {
    const text = blocks
      .filter((block): block is Extract<BridgeContentBlock, { type: 'text' }> => block.type === 'text')
      .map((block) => block.text)
      .join('')
    return { ok: false, isError: true, text }
  }
  return { ok: true, content: blocks }
}

function killQuietly(proc: BridgeChildLike): void {
  try {
    proc.kill('SIGTERM')
  } catch {
    // 进程可能已退出：忽略
  }
}

/** 按注入面装配桥客户端，握手与调用超时取注入值或模块默认值。 */
export function createBridgeClient(deps: BridgeClientDeps): BridgeClient {
  const callTimeoutMs = deps.callTimeoutMs ?? CALL_TIMEOUT_MS
  const handshakeTimeoutMs = deps.handshakeTimeoutMs ?? HANDSHAKE_TIMEOUT_MS

  type State = 'idle' | 'starting' | 'ready' | 'exited'

  let state: State = 'idle'
  let child: BridgeChildLike | null = null
  let nextId = 1
  let restartCount = 0
  let disposed = false
  let buffer = ''
  let stderrTail: string[] = []
  let lastExitCode: number | null = null
  let startup: Promise<BridgeFailure | null> | null = null
  let handshake: { readonly id: number; resolve: () => void; reject: (error: Error) => void } | null = null
  const pendingCalls = new Map<number, (outcome: BridgeCallOutcome) => void>()

  /** 归集一行诊断（stderr 尾部队列；stdout 侧的异常行与缓冲溢出也进这里）。 */
  function recordDiagnostic(line: string): void {
    stderrTail.push(line)
    while (stderrTail.length > STDERR_TAIL_LINES) stderrTail.shift()
  }

  /** stderr 尾部队列（错误消息里最多拼这些行）。 */
  function stderrSuffix(): string {
    return stderrTail.length === 0 ? '' : ` (stderr: ${stderrTail.join(' | ')})`
  }

  function failure(code: BridgeCallErrorCode, message: string): BridgeFailure {
    return { ok: false, error: { code, message: `${message}${stderrSuffix()}` } }
  }

  function writeFrame(frame: JsonRpcFrame): void {
    if (child === null) return
    child.stdin.write(`${JSON.stringify(frame)}\n`)
  }

  function settleHandshake(error: Error | null): void {
    const slot = handshake
    if (slot === null) return
    handshake = null
    if (error === null) slot.resolve()
    else slot.reject(error)
  }

  function failPendingCalls(message: string): void {
    for (const resolve of [...pendingCalls.values()]) {
      resolve({ ok: false, error: { code: 'bridge-down', message } })
    }
  }

  function handleStdout(chunk: Buffer | string): void {
    buffer += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
    if (buffer.length > MAX_LINE_BYTES) {
      buffer = ''
      recordDiagnostic(`bridge stdout buffer exceeded ${MAX_LINE_BYTES} bytes; dropped`)
      return
    }
    let index = buffer.indexOf('\n')
    while (index >= 0) {
      let line = buffer.slice(0, index)
      buffer = buffer.slice(index + 1)
      if (line.endsWith('\r')) line = line.slice(0, -1)
      if (line.trim().length > 0) handleLine(line)
      index = buffer.indexOf('\n')
    }
  }

  function handleLine(line: string): void {
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch (error) {
      // 与上游一致：单行非法 JSON 静默跳过，不中断读循环
      if (error instanceof SyntaxError) return
      recordDiagnostic(`bridge stdout line rejected: ${messageOf(error)}`)
      return
    }
    if (typeof parsed !== 'object' || parsed === null) return
    dispatch(parsed as JsonRpcFrame)
  }

  function dispatch(message: JsonRpcFrame): void {
    const hasResult = 'result' in message
    const hasError = 'error' in message
    if (!hasResult && !hasError) return // 通知（含 notifications/*）：丢弃
    const id = message.id
    if (typeof id !== 'number') return

    if (handshake !== null && handshake.id === id) {
      // 严格 id 配对：握手响应优先，不与 tools/call 错配
      if (hasError) settleHandshake(new Error(`initialize rejected: ${rpcErrorText(message.error)}`))
      else settleHandshake(null)
      return
    }

    const resolve = pendingCalls.get(id)
    if (resolve === undefined) return // 未匹配的响应按通知丢弃
    if (hasError) resolve({ ok: false, error: { code: 'upstream-error', message: rpcErrorText(message.error) } })
    else resolve(resultOutcome(message.result))
  }

  function handleStderr(chunk: Buffer | string): void {
    const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8')
    for (const line of text.split('\n')) {
      if (line.trim().length === 0) continue
      recordDiagnostic(line.trimEnd())
    }
  }

  function attach(proc: BridgeChildLike): void {
    proc.stdout.on('data', handleStdout)
    proc.stderr.on('data', handleStderr)
    proc.on('exit', (code: number | null) => {
      if (child !== proc) return // 迟到事件：该实例已不是当前实例
      lastExitCode = code
      child = null
      state = 'exited'
      const suffix = stderrSuffix()
      if (handshake !== null) {
        settleHandshake(new Error(`bridge exited before handshake completed (code ${code ?? 'null'})${suffix}`))
      }
      failPendingCalls(`桥进程在调用期间退出（code ${code ?? 'null'}）${suffix}`)
    })
    proc.on('error', (error: Error) => {
      if (child !== proc) return
      recordDiagnostic(`bridge process error: ${error.message}`)
      child = null
      state = 'exited'
      if (handshake !== null) settleHandshake(error)
      else failPendingCalls(`桥进程错误：${error.message}${stderrSuffix()}`)
    })
  }

  async function performStartup(): Promise<BridgeFailure | null> {
    const entry = deps.resolveEntry()
    if (entry === null) {
      return failure('bridge-down', `${BRIDGE_PACKAGE} 入口未找到（依赖未安装，或包内 ${BRIDGE_ENTRY_RELATIVE} 缺失）`)
    }
    if (state === 'exited') restartCount += 1
    state = 'starting'
    buffer = ''

    let proc: BridgeChildLike
    try {
      // 恒用 process.execPath，禁 npx、禁 shell
      proc = deps.spawn(process.execPath, [entry], scrubEnv(process.env))
    } catch (error) {
      state = 'exited'
      return failure('upstream-error', `桥进程启动失败：${messageOf(error)}`)
    }
    child = proc
    attach(proc)

    const id = nextId++
    const settled = new Promise<Error | null>((resolve) => {
      const timer = setTimeout(() => {
        settleHandshake(new Error(`bridge handshake timeout after ${handshakeTimeoutMs}ms`))
      }, handshakeTimeoutMs)
      handshake = {
        id,
        resolve: () => {
          clearTimeout(timer)
          resolve(null)
        },
        reject: (error: Error) => {
          clearTimeout(timer)
          resolve(error)
        },
      }
    })
    writeFrame({
      jsonrpc: '2.0',
      id,
      method: 'initialize',
      params: { protocolVersion: BRIDGE_PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO },
    })

    const handshakeError = await settled
    if (handshakeError === null && state !== 'starting') {
      // 握手响应到达、但本次恢复前进程已退出（或被 dispose）：不置 ready
      return failure('bridge-down', '桥进程在握手完成后立即退出')
    }
    if (handshakeError !== null) {
      if (state === 'starting') {
        // 握手失败即记 exited；握手超时时进程可能仍活着，一并关掉
        state = 'exited'
        child = null
        killQuietly(proc)
      }
      return failure('upstream-error', `桥握手失败：${handshakeError.message}`)
    }

    // notifications/initialized 实测可省，但照发（一行成本，不依赖未定义行为）
    writeFrame({ jsonrpc: '2.0', method: 'notifications/initialized' })
    state = 'ready'
    restartCount = 0
    return null
  }

  /** 复用同一次启动（并发 call 不重复 spawn）；已用尽自动重启则短路。 */
  function ensureStarted(): Promise<BridgeFailure | null> {
    if (state === 'ready') return Promise.resolve(null)
    if (startup !== null) return startup
    if (state === 'exited' && restartCount >= 1) {
      return Promise.resolve(failure('bridge-down', '桥进程已退出，本代自动重启次数已用尽'))
    }
    const started = performStartup()
    startup = started
    const clear = (): void => {
      if (startup === started) startup = null
    }
    void started.then(clear, clear)
    return started
  }

  function sendCall(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome> {
    const id = nextId++
    return new Promise<BridgeCallOutcome>((resolve) => {
      const timer = setTimeout(() => {
        pendingCalls.delete(id)
        resolve(failure('upstream-error', `bridge call timeout after ${callTimeoutMs}ms`))
      }, callTimeoutMs)
      pendingCalls.set(id, (outcome) => {
        clearTimeout(timer)
        pendingCalls.delete(id)
        resolve(outcome)
      })
      writeFrame({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: tool, arguments: args } })
    })
  }

  async function call(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome> {
    const startupFailure = await ensureStarted()
    if (startupFailure !== null) return startupFailure
    if (state !== 'ready') return failure('bridge-down', '桥进程未就绪')
    return sendCall(tool, args)
  }

  async function dispose(): Promise<void> {
    if (disposed) return
    disposed = true
    const active = child
    child = null
    state = 'idle'
    restartCount = 0
    lastExitCode = null
    buffer = ''
    stderrTail = []
    startup = null
    if (handshake !== null) settleHandshake(new Error('bridge disposed'))
    failPendingCalls('bridge disposed')
    if (active !== null) killQuietly(active)
  }

  return {
    call,
    exitCode: () => lastExitCode,
    dispose,
  }
}
