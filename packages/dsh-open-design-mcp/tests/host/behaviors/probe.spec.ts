/**
 * 连接测试的包装契约：上游探测一律以注桩替换（不 spawn 真实子进程、不握手、不碰真实管理器与配置）；断言点是阶段原样透出、超时由 `durationMs >= timeoutMs` 判定而不并入阶段、预算与 1 s 清理宽限之和、一次探测恰一条日志且不含任何 `env` 取值。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/probe
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Config as McpClientConfig, McpProbeOptions, McpProbeResult } from '@deepseek-ai/dsh-mcp-client'
import { describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { DEFAULT_PROBE_TIMEOUT_MS, runProbe } from '../../../src/host/behaviors/probe.ts'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { ParsedServer } from '../../../src/shared/server.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

const CLI = '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs'

const ENDPOINT = '/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock'

const DATA_DIR = '/Users/tester/Library/Application Support/Open Design'

const TOOL_NAMES = ['pick_color', 'export_figma']

function makeServer(overrides: Partial<ParsedServer> = {}): ParsedServer {
  return {
    name: SERVER_NAME,
    command: COMMAND,
    args: [CLI, 'mcp'],
    env: { ELECTRON_RUN_AS_NODE: '1', OD_DATA_DIR: DATA_DIR, OD_SIDECAR_CLIENT_ENDPOINT: ENDPOINT },
    ...overrides,
  }
}

function makeCtx(host?: { probe: Mock }): {
  ctx: Context
  manager: Record<'register' | 'list' | 'dispose', Mock>
  get: Mock
} {
  const manager = { register: vi.fn(), list: vi.fn(), dispose: vi.fn() }
  const get = vi.fn((key: string) => {
    if (key === 'mcpManager') return manager
    if (key === 'mcpClientHost') return host
    return undefined
  })
  return { ctx: { mcpManager: manager, mcpClientHost: host, get } as unknown as Context, manager, get }
}

function stubProbe(result: McpProbeResult) {
  return vi.fn<(ctx: Context, config: McpClientConfig, options: McpProbeOptions) => Promise<McpProbeResult>>(
    async () => result,
  )
}

function makeLog(): { lines: string[]; log: (line: string) => void } {
  const lines: string[] = []
  return { lines, log: (line) => void lines.push(line) }
}

const SUCCESS: McpProbeResult = {
  ok: true,
  toolNames: TOOL_NAMES,
  truncated: false,
  durationMs: 321,
  closeConfirmed: true,
}

const TIMEOUT: McpProbeResult = {
  ok: false,
  stage: 'connect',
  message: 'timeout',
  durationMs: 15000,
  closeConfirmed: true,
}

const EXIT_NONZERO: McpProbeResult = {
  ok: false,
  stage: 'connect',
  message: 'spawn Open Design: child process exited with code 1',
  durationMs: 42,
  closeConfirmed: false,
}

const LIST_FAILED: McpProbeResult = {
  ok: false,
  stage: 'list',
  message: 'tools/list failed: request timed out',
  durationMs: 120,
  closeConfirmed: true,
}

describe('runProbe 成功路径', () => {
  it('返回工具数与工具名、所用端点与耗时，并按默认 15000 ms 预算调用上游', async () => {
    const { ctx } = makeCtx()
    const probe = stubProbe(SUCCESS)

    const outcome = await runProbe(ctx, makeServer(), undefined, { probeServer: probe })

    expect(DEFAULT_PROBE_TIMEOUT_MS).toBe(15000)
    expect(outcome).toEqual({
      ok: true,
      toolCount: TOOL_NAMES.length,
      toolNames: TOOL_NAMES,
      endpoint: ENDPOINT,
      durationMs: 321,
    })

    const [callCtx, config, options] = probe.mock.calls[0]
    expect(callCtx).toBe(ctx)
    expect(config).toMatchObject({
      transport: 'stdio',
      serverName: SERVER_NAME,
      command: COMMAND,
      args: [CLI, 'mcp'],
      env: makeServer().env,
      cwd: '',
      expandTemplates: true,
      failOnStartupError: false,
    })
    expect(options.timeoutMs).toBe(DEFAULT_PROBE_TIMEOUT_MS)
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it('endpoint 缺省时回落到命令路径（4.4 的「连的是哪一份实例」）', async () => {
    const { ctx } = makeCtx()
    const server = makeServer({ env: { OD_DATA_DIR: DATA_DIR } })

    const outcome = await runProbe(ctx, server, DEFAULT_PROBE_TIMEOUT_MS, { probeServer: stubProbe(SUCCESS) })

    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.endpoint).toBe(COMMAND)
  })

  it('server 带 cwd 时原样传给上游', async () => {
    const { ctx } = makeCtx()
    const probe = stubProbe(SUCCESS)

    await runProbe(ctx, makeServer({ cwd: '/tmp/od-work' }), DEFAULT_PROBE_TIMEOUT_MS, { probeServer: probe })

    const config = probe.mock.calls[0][1]
    expect(config.transport).toBe('stdio')
    if (config.transport !== 'stdio') return
    expect(config.cwd).toBe('/tmp/od-work')
  })
})

describe('runProbe 失败映射', () => {
  it('超时：由 durationMs >= timeoutMs 判定，不并入 stage', async () => {
    const { ctx } = makeCtx()

    const outcome = await runProbe(ctx, makeServer(), undefined, { probeServer: stubProbe(TIMEOUT) })

    expect(outcome).toEqual({ ok: false, stage: 'connect', timedOut: true, message: 'timeout' })
  })

  it('进程非零退出：stage 为 connect、timedOut 为假、message 透出上游文本', async () => {
    const { ctx } = makeCtx()

    const outcome = await runProbe(ctx, makeServer(), undefined, { probeServer: stubProbe(EXIT_NONZERO) })

    expect(outcome).toEqual({
      ok: false,
      stage: 'connect',
      timedOut: false,
      message: 'spawn Open Design: child process exited with code 1',
    })
  })

  it('stage 为 list 时原样映射（两个合法取值都覆盖）', async () => {
    const { ctx } = makeCtx()

    const outcome = await runProbe(ctx, makeServer(), undefined, { probeServer: stubProbe(LIST_FAILED) })

    expect(outcome).toEqual({
      ok: false,
      stage: 'list',
      timedOut: false,
      message: 'tools/list failed: request timed out',
    })
  })

  it('上游抛错：映射到 connect，message 取「错误 + cause 链」文本', async () => {
    const { ctx } = makeCtx()
    const probe = vi.fn<(ctx: Context, config: McpClientConfig, options: McpProbeOptions) => Promise<McpProbeResult>>(
      async () => {
        throw new Error('probe blew up', { cause: new Error('ENOENT: no such file or directory') })
      },
    )

    const outcome = await runProbe(ctx, makeServer(), undefined, { probeServer: probe })

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.stage).toBe('connect')
    expect(outcome.timedOut).toBe(false)
    expect(outcome.message).toContain('probe blew up')
    expect(outcome.message).toContain('ENOENT: no such file or directory')
  })
})

describe('runProbe 超时清理与隔离', () => {
  it('超时后临时进程在 1 s 内消失：先 abort，且清理标记落定才返回', async () => {
    const { ctx } = makeCtx()
    const startedAt = Date.now()
    const cleanupMarks: number[] = []
    const hanging = vi.fn<(ctx: Context, config: McpClientConfig, options: McpProbeOptions) => Promise<McpProbeResult>>(
      (_ctx, _config, options) =>
        new Promise<McpProbeResult>((resolve) => {
          options.signal?.addEventListener('abort', () => {
            cleanupMarks.push(Date.now())
            resolve({
              ok: false,
              stage: 'connect',
              message: 'probe aborted',
              durationMs: Date.now() - startedAt,
              closeConfirmed: true,
            })
          })
        }),
    )

    const outcome = await runProbe(ctx, makeServer(), 20, { probeServer: hanging })
    const resolvedAt = Date.now()

    expect(cleanupMarks).toHaveLength(1)
    expect(cleanupMarks[0]).toBeLessThanOrEqual(resolvedAt)
    expect(resolvedAt - startedAt).toBeLessThan(1000)
    expect(outcome).toMatchObject({ ok: false, stage: 'connect', timedOut: true })
  })

  it('探测不触碰已注册连接：ctx 上的管理器与取值入口在探测期间零调用', async () => {
    const { ctx, manager, get } = makeCtx()

    await runProbe(ctx, makeServer(), undefined, { probeServer: stubProbe(SUCCESS) })

    expect(manager.register).not.toHaveBeenCalled()
    expect(manager.list).not.toHaveBeenCalled()
    expect(manager.dispose).not.toHaveBeenCalled()
    expect(get).not.toHaveBeenCalled()
  })
})

describe('runProbe 日志纪律', () => {
  it('一次探测只记一条，且日志里不出现 env 的值（键名可以）', async () => {
    const { ctx } = makeCtx()
    const { lines, log } = makeLog()
    const server = makeServer({ env: { ...makeServer().env, OD_SESSION_TOKEN: 'do-not-log-this-value' } })

    await runProbe(ctx, server, undefined, { probeServer: stubProbe(SUCCESS), log })
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('toolCount=2')

    await runProbe(ctx, server, undefined, { probeServer: stubProbe(TIMEOUT), log })
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('stage=connect')

    // 「1」这类单字符取值在日志里天然会出现（耗时），故只对可辨识的取值断言
    const envValues = Object.values(server.env).filter((value) => value.length > 3)
    expect(envValues).toHaveLength(3)
    for (const line of lines) {
      for (const value of envValues) expect(line).not.toContain(value)
    }
  })
})

describe('runProbe 端点取值边界', () => {
  it('endpoint 是空串时回落到命令路径（空值不算已给出端点）', async () => {
    const { ctx } = makeCtx()
    const server = makeServer({ env: { OD_DATA_DIR: DATA_DIR, OD_SIDECAR_CLIENT_ENDPOINT: '' } })

    const outcome = await runProbe(ctx, server, DEFAULT_PROBE_TIMEOUT_MS, { probeServer: stubProbe(SUCCESS) })

    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.endpoint).toBe(COMMAND)
  })
})

describe('runProbe 默认探测路径（宿主 mcpClientHost）', () => {
  // degrade: open-design-mcp-mcp-client-host
  it('服务缺席：抛错被转成 connect 阶段的结构化失败，不外抛', async () => {
    const { ctx } = makeCtx()

    const outcome = await runProbe(ctx, makeServer())

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.stage).toBe('connect')
    expect(outcome.timedOut).toBe(false)
    expect(outcome.message).toContain('mcpClientHost')
  })

  it('服务可用：以补齐新必填字段的配置调用宿主 probe，并按既有分级映射结果', async () => {
    const probe = vi.fn<(config: McpClientConfig, options: McpProbeOptions) => Promise<McpProbeResult>>(
      async () => SUCCESS,
    )
    const { ctx } = makeCtx({ probe })

    const outcome = await runProbe(ctx, makeServer())

    expect(outcome).toEqual({
      ok: true,
      toolCount: TOOL_NAMES.length,
      toolNames: TOOL_NAMES,
      endpoint: ENDPOINT,
      durationMs: 321,
    })
    expect(probe).toHaveBeenCalledTimes(1)
    const [config, options] = probe.mock.calls[0]
    expect(config).toMatchObject({
      transport: 'stdio',
      serverName: SERVER_NAME,
      command: COMMAND,
      args: [CLI, 'mcp'],
      env: makeServer().env,
      cwd: '',
      toolLoading: 'eager',
      catalogDescriptionMaxLength: 160,
    })
    expect(options.timeoutMs).toBe(DEFAULT_PROBE_TIMEOUT_MS)
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })
})
