/**
 * 注册器的写路径契约：管理器一律以桩替换（同名条目已存在即同步抛错、成功记进表里、disposer 删条目），不 spawn 进程；注册参数用 `toEqual` 与 `Object.keys` 双钉恰好五键（多一个派生展示字段即红）。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/registration
 */
import type { Context } from '@deepseek-ai/cordis'
import type { McpServerRegistration } from '@deepseek-ai/dsh-mcp-manager'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { mountServer } from '../../../src/host/behaviors/registration.ts'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { ParsedServer } from '../../../src/shared/server.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

const CLI = '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs'

const DATA_DIR = '/Users/tester/Library/Application Support/Open Design'

const ENDPOINT = '/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock'

type RegisterCall = (name: string, entry: McpServerRegistration) => () => void

type StubManager = {
  entries: Map<string, McpServerRegistration>
  disposers: Map<string, Mock<() => void>>
  register: Mock<RegisterCall>
}

function makeServer(overrides: Partial<ParsedServer> = {}): ParsedServer {
  return {
    name: SERVER_NAME,
    command: COMMAND,
    args: [CLI, 'mcp'],
    env: { ELECTRON_RUN_AS_NODE: '1', OD_DATA_DIR: DATA_DIR, OD_SIDECAR_CLIENT_ENDPOINT: ENDPOINT },
    cwd: '/tmp/od-work',
    scriptPath: CLI,
    dataDir: DATA_DIR,
    ...overrides,
  }
}

function makeManager(): StubManager {
  const entries = new Map<string, McpServerRegistration>()
  const disposers = new Map<string, Mock<() => void>>()
  const register = vi.fn<RegisterCall>((name, entry) => {
    if (entries.has(name)) throw new Error(`mcp-manager: server "${name}" is already configured or registered`)
    entries.set(name, entry)
    const dispose = vi.fn<() => void>(() => {
      entries.delete(name)
      disposers.delete(name)
    })
    disposers.set(name, dispose)
    return dispose
  })
  return { entries, disposers, register }
}

function makeCtx(manager: StubManager = makeManager()): {
  ctx: Context
  manager: StubManager
  info: Mock<(line: string) => void>
  warn: Mock<(line: string) => void>
} {
  const info = vi.fn<(line: string) => void>()
  const warn = vi.fn<(line: string) => void>()
  const get = vi.fn((name: string) => (name === 'mcpManager' ? manager : undefined))
  return { ctx: { get, logger: { info, warn } } as unknown as Context, manager, info, warn }
}

function makeCtxWithoutManager(): {
  ctx: Context
  info: Mock<(line: string) => void>
  warn: Mock<(line: string) => void>
} {
  const info = vi.fn<(line: string) => void>()
  const warn = vi.fn<(line: string) => void>()
  const get = vi.fn(() => undefined)
  return { ctx: { get, logger: { info, warn } } as unknown as Context, info, warn }
}

const mounted: Array<() => void> = []

function mount(ctx: Context, server: ParsedServer) {
  const result = mountServer(ctx, server)
  if (result.ok) mounted.push(result.dispose)
  return result
}

function loggedLines(info: Mock<(line: string) => void>, warn: Mock<(line: string) => void>): string[] {
  return [...info.mock.calls, ...warn.mock.calls].map(([line]) => String(line))
}

afterEach(() => {
  for (const dispose of mounted.splice(0)) dispose()
})

describe('mountServer 注册参数', () => {
  it('注册参数恰好是五个注册键：transport / command / args / env / cwd', () => {
    const { ctx, manager } = makeCtx()

    const result = mount(ctx, makeServer())

    expect(result.ok).toBe(true)
    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(manager.register.mock.calls[0]![0]).toBe(SERVER_NAME)

    const entry = manager.register.mock.calls[0]![1]
    expect(entry).toEqual({
      transport: 'stdio',
      command: COMMAND,
      args: [CLI, 'mcp'],
      env: makeServer().env,
      cwd: '/tmp/od-work',
    })
    expect(Object.keys(entry).sort()).toEqual(['args', 'command', 'cwd', 'env', 'transport'])
  })

  it('条目缺 cwd 时传空串（管理器 schema 的默认值），仍是五个键', () => {
    const { ctx, manager } = makeCtx()
    const server = makeServer()
    delete (server as { cwd?: string }).cwd

    mount(ctx, server)

    const entry = manager.register.mock.calls[0]![1]
    expect(entry.cwd).toBe('')
    expect(Object.keys(entry).sort()).toEqual(['args', 'command', 'cwd', 'env', 'transport'])
  })

  it('成功时回一个可调用的 disposer，调用后管理器里的条目消失', () => {
    const { ctx, manager } = makeCtx()

    const result = mount(ctx, makeServer())

    expect(result).toEqual({ ok: true, dispose: expect.any(Function) })
    expect(manager.entries.has(SERVER_NAME)).toBe(true)
    if (!result.ok) return
    result.dispose()
    expect(manager.entries.has(SERVER_NAME)).toBe(false)
  })
})

describe('mountServer 失败透出', () => {
  it('同名冲突：管理器抛出的文本原样进 message，且既有条目不被改动', () => {
    const { ctx, manager } = makeCtx()
    const foreign: McpServerRegistration = { transport: 'streamable-http', url: 'http://127.0.0.1:1/mcp' }
    manager.entries.set(SERVER_NAME, foreign)

    const result = mount(ctx, makeServer())

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toBe(`mcp-manager: server "${SERVER_NAME}" is already configured or registered`)
    expect(manager.entries.get(SERVER_NAME)).toBe(foreign)
  })

  // degrade: open-design-mcp-mcp-manager
  it('管理器缺席：回可读文案、不抛错、不误报成功', () => {
    const { ctx, info, warn } = makeCtxWithoutManager()

    const result = mount(ctx, makeServer())

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toContain('mcp-manager')
    expect(result.message).not.toBe('')
    expect(loggedLines(info, warn).length).toBe(1)
  })
})

describe('mountServer 生命周期', () => {
  it('连续两次 mount：旧 disposer 恰好调用一次，管理器里该 name 仍只一条', () => {
    const { ctx, manager } = makeCtx()

    const first = mount(ctx, makeServer())
    expect(first.ok).toBe(true)
    const firstRawDispose = manager.disposers.get(SERVER_NAME)!

    const second = mount(ctx, makeServer({ command: '/opt/od/bin/od', args: ['mcp'] }))

    expect(second.ok).toBe(true)
    expect(firstRawDispose).toHaveBeenCalledTimes(1)
    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe('/opt/od/bin/od')
    expect(manager.register).toHaveBeenCalledTimes(2)
  })

  it('dispose 幂等：调两次不抛错，管理器侧的注销副作用只发生一次', () => {
    const { ctx, manager } = makeCtx()

    const result = mount(ctx, makeServer())
    if (!result.ok) throw new Error('mount failed')
    const raw = manager.disposers.get(SERVER_NAME)!

    expect(() => {
      result.dispose()
      result.dispose()
    }).not.toThrow()
    // 桩的 dispose 只是 `delete`，天然幂等——只有管理器侧的调用计数能钉住幂等守卫本身
    expect(raw).toHaveBeenCalledTimes(1)
    expect(manager.disposers.size).toBe(0)
    expect(manager.entries.size).toBe(0)
  })

  it('旧 disposer 抛错时仍返回 ok:true，错误进那唯一一条日志', () => {
    const { ctx, manager, info, warn } = makeCtx()

    const first = mount(ctx, makeServer())
    expect(first.ok).toBe(true)
    manager.disposers.get(SERVER_NAME)!.mockImplementationOnce(() => {
      manager.entries.delete(SERVER_NAME)
      manager.disposers.delete(SERVER_NAME)
      throw new Error('dispose boom')
    })
    const loggedBefore = loggedLines(info, warn).length

    const second = mount(ctx, makeServer({ command: '/opt/od/bin/od' }))

    expect(second.ok).toBe(true)
    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe('/opt/od/bin/od')
    const lines = loggedLines(info, warn).slice(loggedBefore)
    expect(lines.length).toBe(1)
    expect(lines[0]).toContain('dispose boom')
  })

  it('第二次 mount 在旧注册已注销后不再重复注销', () => {
    const { ctx, manager } = makeCtx()

    const first = mount(ctx, makeServer())
    if (!first.ok) throw new Error('mount failed')
    first.dispose()
    const firstRawCalls = manager.register.mock.calls.length

    mount(ctx, makeServer())

    expect(manager.register.mock.calls.length).toBe(firstRawCalls + 1)
    expect(manager.entries.size).toBe(1)
  })
})

describe('mountServer 日志', () => {
  it('一次成功的 mount 恰一条日志，且不含任何 env 取值', () => {
    const { ctx, info, warn } = makeCtx()

    mount(ctx, makeServer())

    const lines = loggedLines(info, warn)
    expect(lines.length).toBe(1)
    expect(lines[0]).toContain('open-design')
    for (const line of lines) {
      expect(line).not.toContain(DATA_DIR)
      expect(line).not.toContain(ENDPOINT)
    }
  })

  it('一次失败的 mount 恰一条日志，且不含任何 env 取值', () => {
    const { ctx, manager, info, warn } = makeCtx()
    manager.entries.set(SERVER_NAME, { transport: 'streamable-http', url: 'http://127.0.0.1:1/mcp' })

    mount(ctx, makeServer())

    const lines = loggedLines(info, warn)
    expect(lines.length).toBe(1)
    for (const line of lines) {
      expect(line).not.toContain(DATA_DIR)
      expect(line).not.toContain(ENDPOINT)
    }
  })
})
