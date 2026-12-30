/**
 * 连接测试：把宿主 `mcpClientHost.probe` 包成一次有界、可观测、不落注册的临时建连。超时判定在包装层（abort 已触发或 `durationMs >= timeoutMs`，上游 `stage` 只有 connect / list），探测不触碰已注册连接，一次探测恰一条日志且不含任何 `env` 取值。
 *
 * @module dsh-open-design-mcp/host/behaviors/probe
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Config as McpClientConfig, McpProbeOptions, McpProbeResult } from '@deepseek-ai/dsh-mcp-client'
import { SERVER_NAME } from '../../shared/server.ts'
import type { ParsedServer, ProbeOutcome } from '../../shared/server.ts'

/** 默认整次探测预算（毫秒）：握手 + 列工具共 15000 ms。 */
export const DEFAULT_PROBE_TIMEOUT_MS = 15_000

/** 清理宽限（毫秒）：abort 后等上游 close 结论的上限，与探测预算一起构成 `timeoutMs + 1 s` 的总上界。 */
const PROBE_CLEANUP_TIMEOUT_MS = 1_000

/** 侧车端点在条目 `env` 里的键名。 */
const ENDPOINT_ENV_KEY = 'OD_SIDECAR_CLIENT_ENDPOINT'

/** 探测函数的最小形状（单测以桩替换，生产取宿主 `mcpClientHost.probe`）。 */
export type ProbeServer = (ctx: Context, config: McpClientConfig, options: McpProbeOptions) => Promise<McpProbeResult>

/** 探测的注入契约：`probeServer` 缺省走宿主服务（单测注入桩、不依赖宿主），`log` 是探测摘要的唯一出口。 */
export type ProbeDeps = {
  probeServer?: ProbeServer
  log?: (line: string) => void
}

/** 默认探测实现：取宿主 `mcpClientHost` 服务并调用其 `probe(config, options)`；服务缺席时抛错，由 `runProbe` 的捕获转成 `connect` 阶段的结构化失败。 */
async function probeViaClientHost(
  ctx: Context,
  config: McpClientConfig,
  options: McpProbeOptions,
): Promise<McpProbeResult> {
  const host = ctx.get('mcpClientHost')
  if (host === undefined) throw new Error('mcpClientHost service is unavailable')
  return host.probe(config, options)
}

/** 对已保存的配置做一次临时建连：握手 → 列工具 → 清理。恒返回判别联合、不抛异常；`ok` 为真时 `toolCount` 与 `toolNames` 一致，无论成败都不改变已注册连接。 */
export async function runProbe(
  ctx: Context,
  server: ParsedServer,
  timeoutMs: number = DEFAULT_PROBE_TIMEOUT_MS,
  deps: ProbeDeps = {},
): Promise<ProbeOutcome> {
  const log = deps.log ?? (() => undefined)
  const startedAt = Date.now()
  const controller = new AbortController()
  // abort 落在预算端点上：挂起的上游据此走 close，不至于把临时进程留到宿主退出
  const abortTimer = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  let outcome: ProbeOutcome
  try {
    const probe = deps.probeServer ?? probeViaClientHost
    const pending = probe(ctx, toProbeConfig(server, timeoutMs), { timeoutMs, signal: controller.signal })
    // 硬上限先到而探测后到：迟到的拒绝必须被吞掉，不能变成未处理拒绝
    pending.catch(() => undefined)
    const settled = await withDeadline(pending, timeoutMs + PROBE_CLEANUP_TIMEOUT_MS)
    outcome =
      settled === undefined
        ? {
            ok: false,
            stage: 'connect',
            timedOut: true,
            message: `probe did not settle within ${timeoutMs}ms (+${PROBE_CLEANUP_TIMEOUT_MS}ms cleanup)`,
          }
        : toOutcome(server, settled, timeoutMs, controller.signal.aborted)
  } catch (error) {
    // 拼装 Config 或上游抛出：没有 stage 可透出，按握手阶段记 connect
    outcome = {
      ok: false,
      stage: 'connect',
      timedOut: controller.signal.aborted || Date.now() - startedAt >= timeoutMs,
      message: describeError(error),
    }
  } finally {
    clearTimeout(abortTimer)
  }

  log(probeLogLine(outcome, Date.now() - startedAt))
  return outcome
}

/** 拼出交给宿主 probe 的 `Config`：不靠上游 schema 补默认值，故显式列出必填项——`cwd` 缺省空串、`toolCallTimeoutMs` 取整次预算、`closeTimeoutMs` 取清理宽限、`expandTemplates` / `failOnStartupError` 与注册口径同值，`toolLoading` / `catalogDescriptionMaxLength` 取上游默认值（`eager` / 160）。 */
function toProbeConfig(server: ParsedServer, timeoutMs: number): McpClientConfig {
  return {
    transport: 'stdio',
    serverName: SERVER_NAME,
    command: server.command,
    args: [...server.args],
    env: { ...server.env },
    cwd: server.cwd ?? '',
    toolCallTimeoutMs: timeoutMs,
    closeTimeoutMs: PROBE_CLEANUP_TIMEOUT_MS,
    expandTemplates: true,
    failOnStartupError: false,
    toolLoading: 'eager',
    catalogDescriptionMaxLength: 160,
  }
}

/** 把上游结果规范化成 `ProbeOutcome`：成功支工具数与工具名取自同一数组，端点缺省回落命令路径；失败支按 abort 已触发或 `durationMs >= timeoutMs` 补包装层判定的 `timedOut`。 */
function toOutcome(server: ParsedServer, result: McpProbeResult, timeoutMs: number, aborted: boolean): ProbeOutcome {
  if (result.ok) {
    return {
      ok: true,
      toolCount: result.toolNames.length,
      toolNames: [...result.toolNames],
      endpoint: resolveEndpoint(server),
      durationMs: result.durationMs,
    }
  }
  return {
    ok: false,
    stage: result.stage,
    timedOut: aborted || result.durationMs >= timeoutMs,
    message: result.message,
  }
}

/** 本次探测「连的是哪一份实例」：侧车端点优先，缺省为命令路径。 */
function resolveEndpoint(server: ParsedServer): string {
  const endpoint = server.env[ENDPOINT_ENV_KEY]
  return endpoint !== undefined && endpoint !== '' ? endpoint : server.command
}

/** 等上游探测落定，或到硬上限时返回 `undefined`（调用方转成超时失败）；上限恒大于预算，故 `undefined` 只出现在 abort 后上游仍不返回的病态路径。 */
async function withDeadline(pending: Promise<McpProbeResult>, ms: number): Promise<McpProbeResult | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      resolve(undefined)
    }, ms)
  })
  try {
    return await Promise.race([pending, limit])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/** 把抛出的值拼成「错误 + cause 链」摘要：每层 `name: message`，` <- ` 连接，循环引用按已访问集合截断；摘要只进 `ProbeOutcome.message`，不进日志。 */
function describeError(error: unknown): string {
  const parts: string[] = []
  const seen = new Set<unknown>()
  let current: unknown = error

  while (current !== undefined && current !== null && !seen.has(current)) {
    seen.add(current)
    if (current instanceof Error) {
      parts.push(current.message === '' ? current.name : `${current.name}: ${current.message}`)
      current = current.cause
    } else {
      parts.push(String(current))
      break
    }
  }

  return parts.length === 0 ? String(error) : parts.join(' <- ')
}

/** 探测摘要：只含结论、阶段、超时标记与耗时——endpoint 与 message 都可能带 env 取值，故不入日志。 */
function probeLogLine(outcome: ProbeOutcome, elapsedMs: number): string {
  if (outcome.ok) return `open-design probe: ok toolCount=${outcome.toolCount} durationMs=${outcome.durationMs}`
  return `open-design probe: failed stage=${outcome.stage} timedOut=${outcome.timedOut} durationMs=${elapsedMs}`
}
