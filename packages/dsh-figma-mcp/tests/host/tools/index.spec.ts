/**
 * host 组合根（`packages/dsh-figma-mcp/src/host/index.ts`）装配面测试：只替身化 `createBridgeClient` 与桥入口解析，零真实子进程、零桥包依赖；断言范围 = 装配面。
 *
 * @module dsh-figma-mcp/tests/host/tools/index
 */
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { apply, inject } from '../../../src/host/index.ts'
import { BRIDGE_PACKAGE } from '../../../src/shared/bridge.ts'
import { FIGMA_MCP_ROUTES } from '../../../src/shared/protocol.ts'
import { FACADE_TOOL_NAMES } from '../../../src/host/tools/tool-map.ts'

const hoisted = vi.hoisted(() => ({
  entry: `${process.cwd()}/package.json`,
  clients: [] as { resolveEntry: () => string | null }[],
  calls: [] as string[],
  disposed: [] as number[],
}))

// 只覆盖桥包的入口解析：其余 `createRequire` 语义保持真实（dsh-tools 真包内部也用它读自身 package.json）。
vi.mock('node:module', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:module')>()
  return {
    ...actual,
    createRequire: (from: string) => {
      const real = actual.createRequire(from)
      const patched = ((id: string) => real(id)) as unknown as NodeRequire
      const resolveBridgeEntry = (id: string): string =>
        id === BRIDGE_PACKAGE || id.startsWith(`${BRIDGE_PACKAGE}/`) ? hoisted.entry : real.resolve(id)
      patched.resolve = resolveBridgeEntry as unknown as NodeRequire['resolve']
      return patched
    },
  }
})

vi.mock('../../../src/host/behaviors/bridge-client.ts', () => ({
  createBridgeClient: (deps: { resolveEntry: () => string | null }) => {
    hoisted.clients.push(deps)
    return {
      async call(tool: string) {
        hoisted.calls.push(tool)
        return { ok: true, content: [{ type: 'text', text: '{"ok":true,"plugin":{}}' }] }
      },
      exitCode: () => null,
      async dispose() {
        hoisted.disposed.push(1)
      },
    }
  },
}))

interface RegisteredRoute {
  readonly kind: string
  readonly path: string
  readonly handler: (req: IncomingMessage, res: ServerResponse) => unknown
}

interface ToolDefinitionLike {
  readonly name: string
  readonly execute: (
    args: Record<string, unknown>,
    exec: { readonly signal: AbortSignal },
  ) => Promise<{ readonly text: string; readonly truncated: boolean }>
}

function harness(options: { readonly skills?: boolean } = {}) {
  const disposers: (() => void)[] = []
  const listeners = new Map<string, (() => void)[]>()
  const tools = new Map<string, unknown>()
  const definitions: ToolDefinitionLike[] = []
  const toolsDisposed: string[] = []
  const registered: RegisteredRoute[] = []
  const unregistered: string[] = []
  const events: string[] = []
  const providers: unknown[] = []

  const ctx = {
    webServer: {
      register: (route: RegisteredRoute) => {
        registered.push(route)
        return () => {
          unregistered.push(route.path)
        }
      },
    },
    tools: {
      get: (toolName: string) => tools.get(toolName),
      register: (definition: unknown) => {
        const named = definition as ToolDefinitionLike
        definitions.push(named)
        tools.set(named.name, definition)
        return () => {
          toolsDisposed.push(named.name)
          tools.delete(named.name)
        }
      },
    },
    effect: (setup: () => unknown) => {
      const disposer = setup()
      if (typeof disposer === 'function') disposers.push(disposer as () => void)
    },
    on: (event: string, listener: () => void) => {
      events.push(event)
      listeners.set(event, [...(listeners.get(event) ?? []), listener])
      return () => {
        listeners.set(
          event,
          (listeners.get(event) ?? []).filter((each) => each !== listener),
        )
      }
    },
    inject: (deps: readonly string[], callback: (scope: unknown) => void) => {
      if (options.skills !== true) return
      if (!deps.includes('skills')) return
      callback({
        registerProvider: (create: () => unknown) => {
          providers.push(create())
          return () => {
            providers.length = 0
          }
        },
        effect: (setup: () => unknown) => {
          setup()
        },
      })
    },
  }

  return {
    ctx: ctx as unknown as Context,
    disposers,
    definitions,
    toolsDisposed,
    registered,
    unregistered,
    events,
    providers,
    liveTools: (): string[] => [...tools.keys()].sort(),
    emit: (event: string): void => {
      for (const listener of [...(listeners.get(event) ?? [])]) listener()
    },
    async invoke(toolName: string, args: Record<string, unknown> = {}) {
      const definition = definitions.find((candidate) => candidate.name === toolName)
      if (definition === undefined) throw new Error(`missing tool definition: ${toolName}`)
      return definition.execute(args, { signal: new AbortController().signal })
    },
  }
}

async function settle(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

const fiveSorted = [...FACADE_TOOL_NAMES].sort()

function box<T>(initial: T): { ref: { get(): T }; set(next: T): void } {
  let value = initial
  return {
    ref: { get: () => value },
    set: (next: T) => {
      value = next
    },
  }
}

async function statusResponse(
  h: ReturnType<typeof harness>,
): Promise<{ readonly status: number | undefined; readonly body: unknown }> {
  const route = h.registered.find((candidate) => candidate.path === FIGMA_MCP_ROUTES.status)
  if (route === undefined) throw new Error('status route is not registered')
  const req = new IncomingMessage(new Socket())
  req.method = 'GET'
  req.headers = { host: '127.0.0.1:3081' }
  req.push(null)
  const res = new ServerResponse(req)
  const end = vi.spyOn(res, 'end')
  await route.handler(req, res)
  const text = end.mock.calls.at(-1)?.[0]
  return { status: res.statusCode, body: typeof text === 'string' ? JSON.parse(text) : undefined }
}

describe('host 组合根装配面', () => {
  beforeEach(() => {
    hoisted.clients.length = 0
    hoisted.calls.length = 0
    hoisted.disposed.length = 0
  })

  it('inject 声明 webServer + tools', () => {
    expect([...inject]).toEqual(['webServer', 'tools'])
  })

  it('包根原样再导出配置 schema：唯一字段 enabled 缺省为真（volatile 引用）', async () => {
    const hostEntry: Record<string, unknown> = await import('../../../src/host/index.ts')
    const config = hostEntry.Config as (value: unknown) => { enabled: { get(): boolean } }
    expect(typeof config).toBe('function')
    expect(config({}).enabled.get()).toBe(true)
  })

  it('apply 收 ctx 与 config 两个参数；省略 config 时按 schema 默认（enabled=true）装配', async () => {
    expect(apply.length).toBe(2)
    const h = harness()
    expect(() => apply(h.ctx)).not.toThrow()
    await settle()
    expect(h.liveTools()).toEqual(fiveSorted)
  })

  it('加载即注册 5 个工具与审批钩子，未调用工具前不 spawn 桥', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()

    expect(h.liveTools()).toEqual(fiveSorted)
    expect(h.definitions).toHaveLength(5)
    expect(h.events.filter((event) => event === 'tools/pre-execute')).toHaveLength(1)
    expect(hoisted.clients).toHaveLength(0)
    expect(hoisted.calls).toHaveLength(0)
  })

  it('本模块在 effect 内注册恰好 2 条路由（status、test）', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()
    expect(h.registered.map((route) => [route.kind, route.path])).toEqual([
      ['exact', FIGMA_MCP_ROUTES.status],
      ['exact', FIGMA_MCP_ROUTES.test],
    ])
    expect(h.disposers).toHaveLength(1)
  })

  it('figma_status 只读：未挂载时回 unmounted 的 6 字段快照，零 spawn', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()

    const value = await h.invoke('figma_status')
    const snapshot = JSON.parse(value.text) as Record<string, unknown>
    expect(snapshot.state).toBe('unmounted')
    expect(Object.keys(snapshot)).toEqual([
      'state',
      'pluginVersion',
      'fileCount',
      'boundFile',
      'entryPath',
      'lastError',
    ])
    expect(hoisted.clients).toHaveLength(0)
    expect(hoisted.calls).toHaveLength(0)
  })

  it('首个需要桥的工具调用触发懒挂载，且只 spawn 一次', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()
    expect(hoisted.clients).toHaveLength(0)

    const value = await h.invoke('figma_files', { action: 'list' })
    expect(value.text).toBe('{"ok":true,"plugin":{}}')
    expect(hoisted.clients).toHaveLength(1)
    expect(hoisted.clients[0]?.resolveEntry()).toBe(hoisted.entry)
    expect(hoisted.calls.filter((toolName) => toolName === 'ping')).toHaveLength(1)
    await h.invoke('figma_read', { kind: 'outline' })
    expect(hoisted.clients).toHaveLength(1)
  })

  it('并发两个需要桥的调用合并为一次挂载（只 spawn 一次）', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()

    await Promise.all([h.invoke('figma_files', { action: 'list' }), h.invoke('figma_read', { kind: 'outline' })])
    expect(hoisted.clients).toHaveLength(1)
    expect(hoisted.calls.filter((toolName) => toolName === 'ping')).toHaveLength(1)
  })

  it('effect 的 disposer 一次收拢三条清理：路由 + 工具 + 桥', async () => {
    const h = harness()
    apply(h.ctx)
    await settle()
    await h.invoke('figma_files', { action: 'list' })
    expect(hoisted.clients).toHaveLength(1)

    h.disposers[0]?.()
    await settle()
    expect(h.unregistered).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])
    expect(h.toolsDisposed).toHaveLength(5)
    expect(hoisted.disposed).toHaveLength(1)

    h.emit('loader/volatile-update')
    expect(h.definitions).toHaveLength(5)
    expect(h.liveTools()).toEqual([])
  })
})

describe('工具注册的服务端门控（需求 4.5）', () => {
  it('enabled 为真 → 注册 5 个 figma_* 与审批钩子', async () => {
    const h = harness()
    apply(h.ctx, { enabled: box(true).ref })
    await settle()

    expect(h.liveTools()).toEqual(fiveSorted)
    expect(h.definitions).toHaveLength(5)
    expect(h.events.filter((event) => event === 'tools/pre-execute')).toHaveLength(1)
  })

  it('enabled 为假 → 0 个工具，但两条路由仍注册且状态查询可答', async () => {
    const h = harness()
    apply(h.ctx, { enabled: box(false).ref })
    await settle()

    expect(h.liveTools()).toEqual([])
    expect(h.definitions).toHaveLength(0)
    expect(h.registered.map((route) => route.path)).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])

    const { status, body } = await statusResponse(h)
    expect(status).toBe(200)
    expect((body as { state?: string }).state).toBe('unmounted')
  })

  it('真→假切换：dispose 一次、工具归零，路由不重挂', async () => {
    const h = harness()
    const enabled = box(true)
    apply(h.ctx, { enabled: enabled.ref })
    await settle()
    expect(h.toolsDisposed).toHaveLength(0)

    enabled.set(false)
    h.emit('loader/volatile-update')

    expect(h.toolsDisposed).toHaveLength(5)
    expect([...new Set(h.toolsDisposed)]).toHaveLength(5)
    expect(h.liveTools()).toEqual([])
    expect(h.registered.map((route) => route.path)).toEqual([FIGMA_MCP_ROUTES.status, FIGMA_MCP_ROUTES.test])
    expect((await statusResponse(h)).status).toBe(200)
  })

  it('假→真切换：重新注册 5 个工具', async () => {
    const h = harness()
    const enabled = box(false)
    apply(h.ctx, { enabled: enabled.ref })
    await settle()
    expect(h.liveTools()).toEqual([])

    enabled.set(true)
    h.emit('loader/volatile-update')

    expect(h.liveTools()).toEqual(fiveSorted)
    expect(h.definitions).toHaveLength(5)
    expect(h.events.filter((event) => event === 'tools/pre-execute')).toHaveLength(1)
  })

  it('重复触发且门未变：不重复注册、dispose 幂等、不抛错', async () => {
    const h = harness()
    const enabled = box(true)
    apply(h.ctx, { enabled: enabled.ref })
    await settle()
    expect(h.definitions).toHaveLength(5)

    expect(() => {
      h.emit('loader/volatile-update')
      h.emit('loader/volatile-update')
    }).not.toThrow()
    expect(h.definitions).toHaveLength(5)
    expect(h.toolsDisposed).toHaveLength(0)
    expect(h.liveTools()).toEqual(fiveSorted)

    enabled.set(false)
    h.emit('loader/volatile-update')
    expect(h.toolsDisposed).toHaveLength(5)
    expect(() => {
      h.emit('loader/volatile-update')
      h.emit('loader/volatile-update')
    }).not.toThrow()
    expect(h.toolsDisposed).toHaveLength(5)
    expect(h.liveTools()).toEqual([])
  })
})

describe('随包技能接线（装插件即出现技能）', () => {
  beforeEach(() => {
    hoisted.clients.length = 0
    hoisted.calls.length = 0
    hoisted.disposed.length = 0
  })

  it('宿主装配了 skills 服务 → 注册一个 provider，且能列出 figma-draw', async () => {
    const h = harness({ skills: true })
    apply(h.ctx)
    await settle()

    expect(h.providers).toHaveLength(1)
    const provider = h.providers[0] as { name: string; list: () => Promise<readonly { name: string }[]> }
    expect(provider.name).toBe('dsh-figma-mcp')

    const candidates = await provider.list()
    expect(candidates.map((candidate) => candidate.name)).toEqual(['figma-draw'])
    expect(h.definitions.map((definition) => definition.name)).toContain('figma_edit')
  })

  it('宿主没有 skills 服务（无 inject 缝）→ 技能不注册，5 个工具照常装配', async () => {
    const h = harness()
    expect(() => apply(h.ctx)).not.toThrow()
    await settle()

    expect(h.providers).toHaveLength(0)
    expect(h.definitions).toHaveLength(5)
  })

  it('技能注册不再以配置字段为门：加载即注册，且不触发桥挂载', async () => {
    const h = harness({ skills: true })
    apply(h.ctx)
    await settle()

    expect(h.providers).toHaveLength(1)
    expect(h.liveTools()).toEqual(fiveSorted)
    expect(hoisted.clients).toHaveLength(0)
    expect(hoisted.calls).toHaveLength(0)
  })
})
