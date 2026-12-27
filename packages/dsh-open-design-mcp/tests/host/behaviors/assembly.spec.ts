/**
 * 装配入口的集成契约：用 `readStatus(readers)` 观察 `assemblePlugin` 折叠出的状态，证明「路由不另读配置」那条缝是通的；配置桩的两个字段是可变引用，实现若缓存快照，volatile 重放与摊平两条断言会立刻红。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/assembly
 */
import type { Context } from '@deepseek-ai/cordis'
import type { McpServerRegistration } from '@deepseek-ai/dsh-mcp-manager'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { assemblePlugin } from '../../../src/host/behaviors/assembly.ts'
import { readStatus } from '../../../src/host/behaviors/status.ts'
import { apply } from '../../../src/host/index.ts'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { StatusReaders } from '../../../src/shared/server.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

const CLI = '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs'

const DATA_DIR = '/Users/tester/Library/Application Support/Open Design'

const CONFLICT = `mcp-manager: server "${SERVER_NAME}" is already configured or registered`

function configText(command: string = COMMAND): string {
  return JSON.stringify({
    servers: {
      [SERVER_NAME]: { command, args: [CLI, 'mcp'], env: { OD_DATA_DIR: DATA_DIR } },
    },
  })
}

type StubConfig = {
  enabled: { get(): boolean }
  rawConfig: { get(): string }
}

function makeConfig(initial: { enabled: boolean; rawConfig: string }): {
  config: StubConfig
  write(next: Partial<{ enabled: boolean; rawConfig: string }>): void
} {
  const values = { ...initial }
  return {
    config: {
      enabled: { get: () => values.enabled },
      rawConfig: { get: () => values.rawConfig },
    },
    write: (next) => {
      Object.assign(values, next)
    },
  }
}

type StubStatus = { state: string; toolCount?: number; lastError?: string }

type StubEntry = { name: string; configured: boolean; status: StubStatus }

type StubManager = {
  entries: Map<string, McpServerRegistration>
  disposers: Map<string, Mock<() => void>>
  statuses: Map<string, StubStatus>
  register: Mock<(name: string, entry: McpServerRegistration) => () => void>
  list: Mock<() => StubEntry[]>
}

function makeManager(options: { rejectWith?: string } = {}): StubManager {
  const entries = new Map<string, McpServerRegistration>()
  const disposers = new Map<string, Mock<() => void>>()
  const statuses = new Map<string, StubStatus>()

  const register = vi.fn((name: string, entry: McpServerRegistration) => {
    if (options.rejectWith !== undefined) throw new Error(options.rejectWith)
    if (entries.has(name)) throw new Error(CONFLICT)
    entries.set(name, entry)
    const dispose = vi.fn<() => void>(() => {
      entries.delete(name)
      disposers.delete(name)
    })
    disposers.set(name, dispose)
    return dispose
  })

  const list = vi.fn(() =>
    [...entries.keys()].map((name) => ({
      name,
      configured: true,
      status: statuses.get(name) ?? { state: 'connecting' },
    })),
  )

  return { entries, disposers, statuses, register, list }
}

type Harness = {
  ctx: Context
  setManager(next: StubManager | null): void
  emitVolatile(): void
  unmount(): void
}

function makeCtx(manager: StubManager | null = makeManager()): Harness {
  let current = manager
  const disposers: Array<() => void> = []
  let listeners: Array<() => void> = []

  const get = vi.fn((name: string) => (name === 'mcpManager' ? (current ?? undefined) : undefined))
  const effect = vi.fn((setup: () => (() => void) | void) => {
    const dispose = setup()
    if (typeof dispose === 'function') disposers.push(dispose)
    return dispose
  })
  const on = vi.fn((event: string, listener: () => void) => {
    if (event === 'loader/volatile-update') listeners.push(listener)
  })

  const ctx = { get, effect, on, logger: { info: vi.fn(), warn: vi.fn() } } as unknown as Context

  return {
    ctx,
    setManager: (next) => {
      current = next
    },
    emitVolatile: () => {
      for (const listener of listeners) listener()
    },
    unmount: () => {
      listeners = []
      for (const dispose of disposers.splice(0).reverse()) dispose()
    },
  }
}

const harnesses: Harness[] = []

function assemble(
  manager: StubManager | null,
  initial: { enabled: boolean; rawConfig: string },
): {
  readers: StatusReaders
  harness: Harness
  write: ReturnType<typeof makeConfig>['write']
} {
  const harness = makeCtx(manager)
  harnesses.push(harness)
  const { config, write } = makeConfig(initial)
  return { readers: assemblePlugin(harness.ctx, config), harness, write }
}

afterEach(() => {
  for (const harness of harnesses.splice(0).reverse()) harness.unmount()
})

describe('① 启用开关（未启用不注册；原文仍参与解析）', () => {
  it('未启用时不调用管理器注册，管理器里没有条目', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: false, rawConfig: configText() })

    expect(manager.register).not.toHaveBeenCalled()
    expect(manager.entries.size).toBe(0)
    expect(readers.getMountError()).toBeNull()
  })

  it('未启用时已存原文仍被解析（parsed 非空，供设置页预览）', () => {
    const { readers } = assemble(makeManager(), { enabled: false, rawConfig: configText() })

    const resolved = readers.getResolved()
    expect(resolved.enabled).toBe(false)
    expect(resolved.parsed?.ok).toBe(true)
    expect(readStatus(readers)).toMatchObject({ enabled: false, hasConfig: true, state: { kind: 'idle' } })
  })

  it('启用但原文为空：不注册，状态落 idle 且 hasConfig=false', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: '' })

    expect(manager.register).not.toHaveBeenCalled()
    const status = readStatus(readers)
    expect(status).toEqual({ enabled: true, hasConfig: false, state: { kind: 'idle' } })
  })

  it('启用且解析成功：注册恰好一次，状态随管理器视图前进', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })

    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(manager.register.mock.calls[0]?.[0]).toBe(SERVER_NAME)
    expect(manager.entries.size).toBe(1)
    expect(readStatus(readers).state).toEqual({ kind: 'connecting' })

    manager.statuses.set(SERVER_NAME, { state: 'connected', toolCount: 7 })
    expect(readStatus(readers).state).toEqual({ kind: 'connected', toolCount: 7 })
  })
})

describe('② 解析失败（不注册、不阻断装配）', () => {
  it('解析失败不注册，状态为 unparsed 并带失败分类', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: '{"servers":{"other":{}}}' })

    expect(manager.register).not.toHaveBeenCalled()
    expect(readStatus(readers)).toMatchObject({
      enabled: true,
      hasConfig: true,
      state: { kind: 'unparsed', failure: { kind: 'missing-entry', expected: SERVER_NAME } },
    })
  })

  it('非法 JSON 同样只转状态，不抛错', () => {
    const { readers } = assemble(makeManager(), { enabled: true, rawConfig: '{ 坏掉了' })

    expect(() => readStatus(readers)).not.toThrow()
    expect(readStatus(readers).state).toMatchObject({ kind: 'unparsed', failure: { kind: 'invalid-json' } })
  })
})

describe('③ 重启后按保存配置重放注册', () => {
  it('新会话（新管理器）装配即按已存配置注册，无需重新粘贴', () => {
    const first = makeManager()
    const firstRun = assemble(first, { enabled: true, rawConfig: configText() })
    expect(first.entries.size).toBe(1)
    firstRun.harness.unmount()
    expect(first.entries.size).toBe(0)

    const second = makeManager()
    const { readers } = assemble(second, { enabled: true, rawConfig: configText() })

    expect(second.register).toHaveBeenCalledTimes(1)
    expect(second.entries.get(SERVER_NAME)?.command).toBe(COMMAND)
    expect(readStatus(readers)).toMatchObject({ enabled: true, hasConfig: true, command: COMMAND })
  })
})

describe('④ volatile 写入（apply 不重跑，按新值重注册）', () => {
  it('改原文后由 loader/volatile-update 驱动重注册：命令换新值、同名仍只一条', () => {
    const manager = makeManager()
    const { readers, harness, write } = assemble(manager, { enabled: true, rawConfig: configText('/opt/od/bin/old') })
    expect(manager.entries.get(SERVER_NAME)?.command).toBe('/opt/od/bin/old')
    const firstDispose = manager.disposers.get(SERVER_NAME)

    write({ rawConfig: configText('/opt/od/bin/new') })
    harness.emitVolatile()

    expect(manager.register).toHaveBeenCalledTimes(2)
    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe('/opt/od/bin/new')
    expect(firstDispose).toHaveBeenCalledTimes(1)
    expect(readers.getResolved().parsed).toMatchObject({ ok: true, server: { command: '/opt/od/bin/new' } })
  })

  it('启用由假变真（只改开关）即注册：判据是挂在 volatile 事件上，而非 apply 时的初值', () => {
    const manager = makeManager()
    const { readers, harness, write } = assemble(manager, { enabled: false, rawConfig: configText() })
    expect(manager.register).not.toHaveBeenCalled()
    expect(manager.entries.size).toBe(0)

    write({ enabled: true })
    harness.emitVolatile()

    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe(COMMAND)
    expect(readers.getMountError()).toBeNull()
    expect(readStatus(readers).state).toEqual({ kind: 'connecting' })
  })

  it('首次保存（enabled 与 rawConfig 同一次一起写）→ 管理器恰好一条且用新值', () => {
    const manager = makeManager()
    const { readers, harness, write } = assemble(manager, { enabled: false, rawConfig: '' })
    expect(manager.register).not.toHaveBeenCalled()

    write({ enabled: true, rawConfig: configText('/opt/od/bin/first-save') })
    harness.emitVolatile()

    expect(manager.register).toHaveBeenCalledTimes(1)
    expect(manager.entries.size).toBe(1)
    expect(manager.entries.get(SERVER_NAME)?.command).toBe('/opt/od/bin/first-save')
    expect(readers.getMountError()).toBeNull()
    expect(readStatus(readers)).toMatchObject({
      enabled: true,
      hasConfig: true,
      command: '/opt/od/bin/first-save',
    })
  })

  it('写入停用后重跑即注销，管理器里不留条目', () => {
    const manager = makeManager()
    const { harness, write } = assemble(manager, { enabled: true, rawConfig: configText() })
    expect(manager.entries.size).toBe(1)

    write({ enabled: false })
    harness.emitVolatile()

    expect(manager.entries.size).toBe(0)
    expect(manager.register).toHaveBeenCalledTimes(1)
  })
})

describe('⑤ 挂载失败转为 getMountError()', () => {
  it('管理器拒绝注册时原因进 getMountError()，状态 failed', () => {
    const manager = makeManager({ rejectWith: CONFLICT })
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })

    expect(readers.getMountError()).toBe(CONFLICT)
    expect(readStatus(readers).state).toEqual({ kind: 'failed', reason: CONFLICT })
  })

  it('换成可用管理器后重跑即清空 getMountError()', () => {
    const failing = makeManager({ rejectWith: CONFLICT })
    const { readers, harness } = assemble(failing, { enabled: true, rawConfig: configText() })
    expect(readers.getMountError()).toBe(CONFLICT)

    const healthy = makeManager()
    harness.setManager(healthy)
    harness.emitVolatile()

    expect(readers.getMountError()).toBeNull()
    expect(healthy.entries.size).toBe(1)
    expect(readStatus(readers).state).toEqual({ kind: 'connecting' })
  })

  it('管理器缺席（宿主未装 mcp-manager）时同样给可读原因，不抛错', () => {
    const { readers } = assemble(null, { enabled: true, rawConfig: configText() })

    expect(readers.getMountError()).toContain('mcp-manager')
    expect(readStatus(readers).state).toMatchObject({ kind: 'failed' })
  })
})

describe('⑥ getViews()：管理器视图扁平化', () => {
  it('lastError 被映射进 reason', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.statuses.set(SERVER_NAME, { state: 'failed', lastError: 'spawn /opt/od/bin: ENOENT' })

    expect(readers.getViews()).toEqual([{ name: SERVER_NAME, state: 'failed', reason: 'spawn /opt/od/bin: ENOENT' }])
  })

  it('缺 lastError 时 reason 为 undefined（键不出现，非空串）', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.statuses.set(SERVER_NAME, { state: 'connecting' })

    const [view] = readers.getViews()
    expect(view).toEqual({ name: SERVER_NAME, state: 'connecting' })
    expect(view && 'reason' in view).toBe(false)
  })

  it('connected 支带出 toolCount', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.statuses.set(SERVER_NAME, { state: 'connected', toolCount: 12 })

    expect(readers.getViews()).toEqual([{ name: SERVER_NAME, state: 'connected', toolCount: 12 }])
  })

  it('只取本插件的条目；别的服务器条目不进视图', () => {
    const manager = makeManager()
    const { readers } = assemble(manager, { enabled: true, rawConfig: configText() })
    manager.entries.set('figma', { transport: 'stdio', command: 'x', args: [], env: {}, cwd: '' })

    expect(readers.getViews().map((view) => view.name)).toEqual([SERVER_NAME])
  })

  it('管理器缺席时回空数组（状态折叠走挂载错误分支，不在这里报错）', () => {
    const { readers } = assemble(null, { enabled: true, rawConfig: configText() })

    expect(readers.getViews()).toEqual([])
  })
})

describe('apply 装配（loader 的唯一入口）', () => {
  it('apply 与 assemblePlugin 行为一致：启用且解析成功即注册', () => {
    const manager = makeManager()
    const harness = makeCtx(manager)
    harnesses.push(harness)
    const { config } = makeConfig({ enabled: true, rawConfig: configText() })

    apply(harness.ctx, config)

    expect(manager.entries.get(SERVER_NAME)?.command).toBe(COMMAND)
  })

  it('apply 未给配置时按 schema 默认值（未启用）不注册', () => {
    const manager = makeManager()
    const harness = makeCtx(manager)
    harnesses.push(harness)

    apply(harness.ctx)

    expect(manager.register).not.toHaveBeenCalled()
  })
})
