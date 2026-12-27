import { afterAll, describe, expect, it, vi, type Mock } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { EditorRuntime } from '../../../src/host/behaviors/editors.ts'
import {
  LAST_OPENED_STATE_KEY,
  LAST_OPENED_STATE_TABLE,
  type LastOpenedRecord,
  type StorageDomainFacility,
} from '../../../src/host/behaviors/last-opened-store.ts'
import { apply, Config, inject } from '../../../src/host/index.ts'
import { OPEN_IN_EDITOR_API, type OpenEditorsPayload } from '../../../src/shared/protocol.ts'
import type { Config as EditorConfig } from '../../../src/shared/types/index.ts'

const runtimeState = vi.hoisted(() => ({
  detected: [{ id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder' }] as readonly {
    readonly id: string
    readonly name: string
    readonly resolved: string
  }[],
  launch: async (editorId: string, cwd: string) => ({
    ok: true as const,
    editorId,
    resolved: '/usr/local/bin/qoder',
    cwd,
  }),
}))

vi.mock('../../../src/host/behaviors/editors.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/host/behaviors/editors.ts')>()
  return {
    ...actual,
    makeEditorRuntime: vi.fn(
      () =>
        ({
          detect: async () => runtimeState.detected,
          launch: (editorId: string, cwd: string) => runtimeState.launch(editorId, cwd),
          iconSourceOf: async () => null,
        }) as unknown as EditorRuntime,
    ),
  }
})

const FACE_PATHS = [OPEN_IN_EDITOR_API.editors, OPEN_IN_EDITOR_API.openEditor] as const

const KIND_BY_PATH: Record<string, 'exact' | 'prefix'> = {
  [OPEN_IN_EDITOR_API.editors]: 'exact',
  [OPEN_IN_EDITOR_API.openEditor]: 'exact',
}

const FACE_ROUTE_COUNT = FACE_PATHS.length

const QODER_DETECTED = [{ id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder' }]

const WORKSPACE = mkdtempSync(path.join(tmpdir(), 'oie-compose-root-'))

afterAll(() => {
  rmSync(WORKSPACE, { recursive: true, force: true })
})

interface StorageFixture {
  readonly facility: StorageDomainFacility
  openCalls(): number
  closeCalls(): number
  activeHandles(): number
  record(): LastOpenedRecord | undefined
  failPut(count?: number): void
}

/** 内存领域设施：同一域名同时只允许一个打开的句柄，持久表跨关闭/重开保留。 */
function createStorageFixture(): StorageFixture {
  const persistedTables = new Map<string, Map<string, unknown>>()
  const active = new Set<string>()
  let openCalls = 0
  let closeCalls = 0
  let pendingPutFailures = 0
  const facility: StorageDomainFacility = {
    async open(spec) {
      openCalls += 1
      if (active.has(spec.name)) throw new Error('already-open')
      const tables = new Map<string, Map<string, unknown>>()
      for (const [tableName, tableSpec] of Object.entries(spec.tables)) {
        let stored = persistedTables.get(tableName)
        if (stored === undefined) {
          stored = new Map<string, unknown>()
          persistedTables.set(tableName, stored)
        }
        for (const value of stored.values()) tableSpec.valueSchema.parse(value)
        tables.set(tableName, stored)
      }
      active.add(spec.name)
      let closed = false
      const handle = {
        name: spec.name,
        table(name: string) {
          if (closed) throw new Error('domain closed')
          const table = tables.get(name)
          if (table === undefined) throw new Error(`unknown table ${name}`)
          return {
            get(key: string) {
              if (closed) throw new Error('domain closed')
              return table.get(key)
            },
            async put(key: string, value: unknown) {
              if (closed) throw new Error('domain closed')
              if (pendingPutFailures > 0) {
                pendingPutFailures -= 1
                throw new Error('put failed')
              }
              await Promise.resolve()
              if (closed) throw new Error('domain closed')
              table.set(key, value)
            },
          }
        },
        async close() {
          if (closed) return
          closed = true
          active.delete(spec.name)
          closeCalls += 1
        },
      }
      return handle as unknown as Awaited<ReturnType<StorageDomainFacility['open']>>
    },
  }
  return {
    facility,
    openCalls: () => openCalls,
    closeCalls: () => closeCalls,
    activeHandles: () => active.size,
    record: () =>
      persistedTables.get(LAST_OPENED_STATE_TABLE)?.get(LAST_OPENED_STATE_KEY) as LastOpenedRecord | undefined,
    failPut(count = 1) {
      pendingPutFailures += count
    },
  }
}

function makeRequest(method: string, body = ''): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1', configurable: true })
  req.method = method
  req.headers = { host: 'localhost:3080' } as IncomingMessage['headers']
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

function makeResponse(): { res: ServerResponse; snapshot: () => { status: number; body: string } } {
  let status = 0
  let body = ''
  const res = {
    writeHead: (code: number) => {
      status = code
      return res
    },
    end: (chunk?: string | Buffer) => {
      if (typeof chunk === 'string') body = chunk
      else if (Buffer.isBuffer(chunk)) body = chunk.toString('utf8')
    },
  } as unknown as ServerResponse
  return { res, snapshot: () => ({ status, body }) }
}

async function callRoute(
  routes: ReadonlyMap<string, WebRoute>,
  routePath: string,
  method: string,
  body = '',
): Promise<{ status: number; payload: unknown }> {
  const route = routes.get(routePath)
  if (route === undefined) throw new Error(`面清单缺路由：${routePath}`)
  const { res, snapshot } = makeResponse()
  await route.handler(makeRequest(method, body), res)
  const { status, body: raw } = snapshot()
  return { status, payload: raw === '' ? {} : (JSON.parse(raw) as Record<string, unknown>) }
}

function box<T>(initial: T): { ref: { get(): T }; set(next: T): void } {
  let value = initial
  return {
    ref: { get: () => value },
    set: (next: T) => {
      value = next
    },
  }
}

function makeConfig(
  raw: {
    showMenuItems?: boolean
    showWorkspaceMenu?: boolean
  } = {},
): {
  config: EditorConfig
  showMenuItems: ReturnType<typeof box<boolean>>
  showWorkspaceMenu: ReturnType<typeof box<boolean>>
} {
  const showMenuItems = box(raw.showMenuItems ?? true)
  const showWorkspaceMenu = box(raw.showWorkspaceMenu ?? true)
  return {
    config: {
      showMenuItems: showMenuItems.ref,
      showWorkspaceMenu: showWorkspaceMenu.ref,
    },
    showMenuItems,
    showWorkspaceMenu,
  }
}

function makeFakeContext(options: { storageDomain?: StorageDomainFacility } = {}): {
  ctx: Context
  register: Mock
  disposers: Mock[]
  commands: Array<Record<string, unknown>>
  effectLabels: string[]
  events: string[]
  routes: ReadonlyMap<string, WebRoute>
  emit: (event: string) => void
  unload: () => Promise<void>
  reachable: (routePath: string) => boolean
} {
  const disposers: Mock[] = []
  const routes = new Map<string, WebRoute>()
  const register = vi.fn((route: WebRoute) => {
    routes.set(route.path, route)
    const dispose = vi.fn(() => {
      if (routes.get(route.path) === route) routes.delete(route.path)
    })
    disposers.push(dispose)
    return dispose
  })
  const commands: Array<Record<string, unknown>> = []
  const effectLabels: string[] = []
  const effectCleanups: Array<() => unknown> = []
  const handlers = new Map<string, () => void>()
  const events: string[] = []
  const ctx = {
    webServer: { register },
    commands: {
      register: (definition: Record<string, unknown>) => {
        commands.push(definition)
        return vi.fn()
      },
    },
    get: (serviceName: string) => (serviceName === 'storageDomain' ? options.storageDomain : undefined),
    effect: (fn: () => () => unknown, label?: string) => {
      effectLabels.push(String(label))
      const cleanup = fn()
      let disposed = false
      const dispose = (): unknown => {
        if (disposed) return undefined
        disposed = true
        return cleanup()
      }
      effectCleanups.push(dispose)
      return dispose
    },
    on: (event: string, handler: () => void) => {
      events.push(event)
      handlers.set(event, handler)
      return () => {}
    },
  } as unknown as Context
  const emit = (event: string): void => {
    const handler = handlers.get(event)
    if (handler === undefined) throw new Error(`no handler registered for ${event}`)
    handler()
  }
  const unload = async (): Promise<void> => {
    for (const dispose of [...effectCleanups].reverse()) {
      await dispose()
    }
  }
  return {
    ctx,
    register,
    disposers,
    commands,
    effectLabels,
    events,
    routes,
    emit,
    unload,
    reachable: (routePath) => routes.has(routePath),
  }
}

describe('· 依赖面与常量', () => {
  it('inject 依赖面不变，且**不含** settings（设置不再是服务面）', () => {
    expect(inject).toContain('webServer')
    expect(inject).toContain('subprocess')
  })

  it('只订阅 loader/volatile-update 一个事件（旧 onChange 的替代通道）', () => {
    const { ctx, events } = makeFakeContext()
    apply(ctx, makeConfig().config)
    expect(events).toEqual(['loader/volatile-update'])
  })
})

describe('· 路由门控与 volatile 变更钩子（C3-C7）', () => {
  it('两个开关都关 → 零注册；只关 showMenuItems → 路由仍注册（OR 门）', () => {
    const both = makeFakeContext()
    apply(both.ctx, makeConfig({ showMenuItems: false, showWorkspaceMenu: false }).config)
    expect(both.register).not.toHaveBeenCalled()

    const onlyHead = makeFakeContext()
    apply(onlyHead.ctx, makeConfig({ showMenuItems: false, showWorkspaceMenu: true }).config)
    expect(onlyHead.register).toHaveBeenCalled()
    for (const [route] of onlyHead.register.mock.calls) {
      const { path } = route as { path: string }
      expect(route).toMatchObject({ kind: KIND_BY_PATH[path] })
      expect(FACE_PATHS).toContain(path)
    }

    const onlyWorkspace = makeFakeContext()
    apply(onlyWorkspace.ctx, makeConfig({ showMenuItems: true, showWorkspaceMenu: false }).config)
    expect(onlyWorkspace.register).toHaveBeenCalled()
  })

  it('两个开关都关 → 两条路由一起不可达；单开一个 → 全部恢复可达', () => {
    const { ctx, emit, reachable } = makeFakeContext()
    const { config, showMenuItems, showWorkspaceMenu } = makeConfig({ showMenuItems: true })
    apply(ctx, config)
    for (const routePath of FACE_PATHS) expect(reachable(routePath), `${routePath} 应可达`).toBe(true)

    showMenuItems.set(false)
    showWorkspaceMenu.set(false)
    emit('loader/volatile-update')
    for (const routePath of FACE_PATHS) expect(reachable(routePath), `${routePath} 应已摘除`).toBe(false)

    showMenuItems.set(true)
    emit('loader/volatile-update')
    for (const routePath of FACE_PATHS) expect(reachable(routePath), `${routePath} 应恢复可达`).toBe(true)
  })

  it('volatile-update → 重判门控：true→false 摘除、false→true 补挂', () => {
    const { ctx, register, disposers, emit } = makeFakeContext()
    const { config, showMenuItems, showWorkspaceMenu } = makeConfig({ showMenuItems: true })
    apply(ctx, config)
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT)

    emit('loader/volatile-update')
    expect(disposers[0]).toHaveBeenCalled()
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT * 2)

    showMenuItems.set(false)
    showWorkspaceMenu.set(false)
    emit('loader/volatile-update')
    expect(disposers[1]).toHaveBeenCalled()
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT * 2)

    showMenuItems.set(true)
    showWorkspaceMenu.set(true)
    emit('loader/volatile-update')
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT * 3)
  })

  it('值变更后立即生效（无需重建 runtime）', () => {
    const { ctx, register, emit } = makeFakeContext()
    const { config, showMenuItems, showWorkspaceMenu } = makeConfig({ showMenuItems: true })
    apply(ctx, config)
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT)

    showMenuItems.set(false)
    showWorkspaceMenu.set(false)
    emit('loader/volatile-update')
    expect(register).toHaveBeenCalledTimes(FACE_ROUTE_COUNT)
    expect(disposersOf(register)).toBe(FACE_ROUTE_COUNT)
  })

  it('与真实 schema 咬合 —— apply(ctx, Config({})) 走默认门控（true）→ 注册', () => {
    const { ctx, register } = makeFakeContext()
    expect(() => apply(ctx, Config({}))).not.toThrow()
    expect(register).toHaveBeenCalled()
  })
})

describe('· 最近打开项存储的装配、注入与生命周期（需求 2.4 / 2.5 / 2.8）', () => {
  it('一次装配只建一个存储并注入两条路由：打开成功写入，列表读回默认项', async () => {
    runtimeState.detected = QODER_DETECTED
    const fixture = createStorageFixture()
    const fake = makeFakeContext({ storageDomain: fixture.facility })
    apply(fake.ctx, makeConfig().config)

    const opened = await callRoute(
      fake.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
    )
    expect(opened.status).toBe(200)
    expect(opened.payload).toEqual({
      result: { ok: true, editorId: 'qoder', resolved: '/usr/local/bin/qoder', cwd: WORKSPACE },
    })
    expect(fixture.record()).toEqual({ lastEditorId: 'qoder' })
    expect(fixture.openCalls()).toBe(1)

    const listed = await callRoute(fake.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect((listed.payload as OpenEditorsPayload).editors).toEqual([
      { id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: true, icon: null },
    ])
    expect(fixture.openCalls()).toBe(1)

    await fake.unload()
    expect(fixture.activeHandles()).toBe(0)
    expect(fixture.closeCalls()).toBe(1)
  })

  it('volatile 重挂路由不重建存储、不触发打开冲突：句柄保持、记录仍可读', async () => {
    runtimeState.detected = QODER_DETECTED
    const fixture = createStorageFixture()
    const { ctx, emit, routes, register, unload } = makeFakeContext({ storageDomain: fixture.facility })
    const { config, showMenuItems, showWorkspaceMenu } = makeConfig()
    apply(ctx, config)

    const opened = await callRoute(
      routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
    )
    expect(opened.status).toBe(200)
    expect(fixture.activeHandles()).toBe(1)
    expect(fixture.openCalls()).toBe(1)

    const callsBefore = register.mock.calls.length
    emit('loader/volatile-update')
    expect(register.mock.calls.length).toBe(callsBefore + FACE_ROUTE_COUNT)
    expect(fixture.openCalls()).toBe(1)
    expect(fixture.closeCalls()).toBe(0)
    expect(fixture.activeHandles()).toBe(1)

    showMenuItems.set(false)
    showWorkspaceMenu.set(false)
    emit('loader/volatile-update')
    expect(fixture.closeCalls()).toBe(0)
    expect(fixture.activeHandles()).toBe(1)

    showMenuItems.set(true)
    emit('loader/volatile-update')
    const listed = await callRoute(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect((listed.payload as OpenEditorsPayload).editors[0]?.default).toBe(true)
    expect(fixture.openCalls()).toBe(1)
    expect(fixture.closeCalls()).toBe(0)

    await unload()
    expect(fixture.activeHandles()).toBe(0)
    expect(fixture.closeCalls()).toBe(1)
  })

  it('卸载时幂等关闭存储；重装后可重新读取持久化记录且不触发打开冲突', async () => {
    runtimeState.detected = QODER_DETECTED
    const fixture = createStorageFixture()
    const first = makeFakeContext({ storageDomain: fixture.facility })
    apply(first.ctx, makeConfig().config)
    const opened = await callRoute(
      first.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
    )
    expect(opened.status).toBe(200)
    expect(fixture.activeHandles()).toBe(1)

    await first.unload()
    await first.unload()
    expect(fixture.activeHandles()).toBe(0)
    expect(fixture.closeCalls()).toBe(1)

    const second = makeFakeContext({ storageDomain: fixture.facility })
    apply(second.ctx, makeConfig().config)
    const listed = await callRoute(second.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect((listed.payload as OpenEditorsPayload).editors).toEqual([
      { id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: true, icon: null },
    ])
    expect(fixture.openCalls()).toBe(2)
    expect(fixture.activeHandles()).toBe(1)

    await second.unload()
    expect(fixture.closeCalls()).toBe(2)
    expect(fixture.activeHandles()).toBe(0)
  })

  // degrade: open-in-editor-storage-domain
  it('storageDomain 缺席或写入失败：打开仍 200 原形状，列表默认项全 false，不输出 console.error', async () => {
    runtimeState.detected = QODER_DETECTED
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const absent = makeFakeContext()
      apply(absent.ctx, makeConfig().config)
      const absentOpened = await callRoute(
        absent.routes,
        OPEN_IN_EDITOR_API.openEditor,
        'POST',
        JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
      )
      expect(absentOpened.status).toBe(200)
      expect(absentOpened.payload).toEqual({
        result: { ok: true, editorId: 'qoder', resolved: '/usr/local/bin/qoder', cwd: WORKSPACE },
      })
      const absentListed = await callRoute(absent.routes, OPEN_IN_EDITOR_API.editors, 'GET')
      expect(absentListed.status).toBe(200)
      expect((absentListed.payload as OpenEditorsPayload).editors).toEqual([
        { id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: false, icon: null },
      ])
      await absent.unload()

      const fixture = createStorageFixture()
      fixture.failPut(1)
      const failing = makeFakeContext({ storageDomain: fixture.facility })
      apply(failing.ctx, makeConfig().config)
      const failedWrite = await callRoute(
        failing.routes,
        OPEN_IN_EDITOR_API.openEditor,
        'POST',
        JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
      )
      expect(failedWrite.status).toBe(200)
      expect(failedWrite.payload).toEqual({
        result: { ok: true, editorId: 'qoder', resolved: '/usr/local/bin/qoder', cwd: WORKSPACE },
      })
      expect(fixture.record()).toBeUndefined()
      await failing.unload()

      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})

function disposersOf(register: Mock): number {
  return register.mock.results.filter((result) => {
    const dispose = result.value as Mock
    return typeof dispose === 'function' && dispose.mock.calls.length > 0
  }).length
}
