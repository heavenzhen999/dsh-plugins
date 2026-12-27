/**
 * 面清单组合 + 组合根装配。
 *
 * @module dsh-open-in-editor/tests/host/routes/index
 */
import { afterAll, describe, expect, it, vi, type Mock } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { makeEditorRuntime, type EditorRuntime } from '../../../src/host/behaviors/editors.ts'
import type { LastOpenedStore } from '../../../src/host/behaviors/last-opened-store.ts'
import type { IconPayload, IconStore } from '../../../src/host/behaviors/icons.ts'
import type { LaunchOutcome } from '../../../src/host/behaviors/exec.ts'
import { isDirectoryPath } from '@heavenzhen999/dsh-plugin-shared'
import { makeRoutes, type RouteDeps } from '../../../src/host/routes/index.ts'
import { EDITOR_ORDER, PATH_TOKEN, editorSpecOf } from '../../../src/shared/editor-catalog.ts'
import {
  OPEN_IN_EDITOR_API,
  type OpenEditorResult,
  type OpenEditorsPayload,
  type OpenError,
} from '../../../src/shared/protocol.ts'

function makeRequest(method: string, body = '', url = ''): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1', configurable: true })
  req.method = method
  req.url = url
  req.headers = { host: 'localhost:3080' } as IncomingMessage['headers']
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

function makeResponse(): {
  res: ServerResponse
  snapshot: () => { status: number; headers: Record<string, unknown>; body: string; bytes: Buffer }
} {
  let status = 0
  let headers: Record<string, unknown> = {}
  let body = ''
  let bytes = Buffer.alloc(0)
  const res = {
    writeHead: (code: number, hdrs: Record<string, unknown> = {}) => {
      status = code
      headers = hdrs
      return res
    },
    end: (chunk?: string | Buffer) => {
      if (typeof chunk === 'string') body = chunk
      else if (Buffer.isBuffer(chunk)) {
        bytes = chunk
        body = chunk.toString('utf8')
      }
    },
  } as unknown as ServerResponse
  return { res, snapshot: () => ({ status, headers, body, bytes }) }
}

const WORKSPACE = mkdtempSync(path.join(tmpdir(), 'oie-compose-'))

afterAll(() => {
  rmSync(WORKSPACE, { recursive: true, force: true })
})

function makeRealRuntime(resolved: string | null = DEFAULT_RESOLVED): {
  runtime: EditorRuntime
  ctxResolve: Mock
  launch: Mock
} {
  const ctxResolve = vi.fn(async () => resolved)
  const launch = vi.fn(async (): Promise<LaunchOutcome> => ({ ok: true }))
  const ctx = { subprocess: { resolveExecutable: ctxResolve } } as unknown as Context
  const runtime = makeEditorRuntime(ctx, {
    launch,
    // SSH 判据与宿主的真实环境解耦（否则本机在 SSH 会话下启动用例会 502）。
    launchedThroughSsh: () => false,
    platform: 'linux',
    home: () => '/home/dsh',
    exists: () => false,
    readDir: async () => [],
    readFile: async () => '',
    run: async () => '',
  })
  return { runtime, ctxResolve, launch }
}

const DEFAULT_RESOLVED = '/usr/local/bin/qoder'

const SVG_BYTES = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>', 'utf8')

const LINUX_CHAIN_IDS = EDITOR_ORDER.filter((id) => (editorSpecOf(id)?.linux?.length ?? 0) > 0)
const LINUX_CLI_NAMES = EDITOR_ORDER.flatMap((id) =>
  (editorSpecOf(id)?.linux ?? []).flatMap((locator) => (locator.kind === 'cli' ? [locator.name] : [])),
)

function expandedArgsOf(id: string, cwd: string): string[] {
  return (editorSpecOf(id)?.args ?? []).map((arg) => arg.replaceAll(PATH_TOKEN, () => cwd))
}

/** 解析全部成功时的探测载荷：只含声明了 linux 链的项，顺序随名册，显示名取 id（host 不持文案）。 */
const ALL_RESOLVED = LINUX_CHAIN_IDS.map((id) => ({
  id,
  name: id,
  resolved: DEFAULT_RESOLVED,
  default: false,
  icon: null,
}))

const EMPTY_ICON_STORE: IconStore = { load: async () => null }

const EMPTY_LAST_OPENED_STORE: LastOpenedStore = {
  read: async () => null,
  write: async () => true,
  close: async () => {},
}

function makeDeps(editorRuntime: EditorRuntime, lastOpenedStore: LastOpenedStore = EMPTY_LAST_OPENED_STORE): RouteDeps {
  return { dirExists: isDirectoryPath, editorRuntime, iconStore: EMPTY_ICON_STORE, lastOpenedStore }
}

/** 按 path 取面清单里的路由（顺序无关；缺路由直接抛，避免 `undefined.handler` 的噪声）。 */
function routeOf(routes: readonly WebRoute[], routePath: string): WebRoute {
  const route = routes.find((candidate) => candidate.path === routePath)
  if (route === undefined) throw new Error(`面清单缺路由：${routePath}`)
  return route
}

async function call(
  routes: readonly WebRoute[],
  routePath: string,
  method: string,
  body = '',
): Promise<{ status: number; headers: Record<string, unknown>; payload: unknown }> {
  const { res, snapshot } = makeResponse()
  await routeOf(routes, routePath).handler(makeRequest(method, body), res)
  const { status, headers, body: raw } = snapshot()
  return { status, headers, payload: raw === '' ? {} : (JSON.parse(raw) as Record<string, unknown>) }
}

describe('· 面清单组合（一动作一文件）', () => {
  it('组合本面两条动作路由，顺序为列表在前、打开在后', () => {
    const { routes } = makeRoutes(makeDeps(makeRealRuntime().runtime))
    expect(routes.map((route) => route.path)).toEqual([OPEN_IN_EDITOR_API.editors, OPEN_IN_EDITOR_API.openEditor])
    expect(routes.map((route) => route.kind)).toEqual(['exact', 'exact'])
  })

  it('端点唯一：不存在两条路由争同一 path（重复注册会让后者覆盖前者）', () => {
    const { routes } = makeRoutes(makeDeps(makeRealRuntime().runtime))
    expect(new Set(routes.map((route) => route.path)).size).toBe(routes.length)
  })
})

describe('· 真实运行时 × 探测路由（探测不缓存，每请求现探）', () => {
  it('同一实例连续两次 GET → detect 每请求一次、解析按名册全量各走一遍，两次都回同一批条目', async () => {
    const { runtime, ctxResolve } = makeRealRuntime()
    const detect = vi.spyOn(runtime, 'detect')
    const { routes } = makeRoutes(makeDeps(runtime))

    const first = await call(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    const second = await call(routes, OPEN_IN_EDITOR_API.editors, 'GET')

    expect(detect).toHaveBeenCalledTimes(2)
    // 名册全量语义：一次探测 = 每个声明了 linux 链的项在链上 `cli` 处各问一次（前序定位器全部落空即过）。
    // 两次请求 = 同一批问询重复两遍——这正是「每请求现探、不缓存」的可观察形状；链上定位器含异步
    // 系统能力，跨项交错会使顺序漂移，故按多重集比对（条数仍精确）。
    const asked = ctxResolve.mock.calls.map(([command]) => command)
    const half = asked.length / 2
    expect(asked.length).toBe(LINUX_CLI_NAMES.length * 2)
    expect(Number.isInteger(half)).toBe(true)
    for (const pass of [asked.slice(0, half), asked.slice(half)]) {
      expect([...pass].sort()).toEqual([...LINUX_CLI_NAMES].sort())
    }
    for (const response of [first, second]) {
      expect(response.status).toBe(200)
      expect(response.headers['cache-control']).toBe('no-store')
      expect((response.payload as OpenEditorsPayload).editors).toEqual(ALL_RESOLVED)
    }
  })

  it('真实 ctx 下解析为 null（未装）→ 200 空表（fail-open，不 500）', async () => {
    const { runtime, ctxResolve } = makeRealRuntime(null)
    const { routes } = makeRoutes(makeDeps(runtime))
    const { status, payload } = await call(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(status).toBe(200)
    expect(payload).toEqual({ editors: [] })
    const asked = ctxResolve.mock.calls.map(([command]) => command)
    expect(asked.length).toBe(LINUX_CLI_NAMES.length)
    expect([...asked].sort()).toEqual([...LINUX_CLI_NAMES].sort())
  })
})

describe('· 真实运行时 × 打开路由（需求 3.4 与未知 id）', () => {
  it('未知 editorId → 400 entry-not-found，零探测、零 spawn', async () => {
    const { runtime, ctxResolve, launch } = makeRealRuntime()
    const { routes } = makeRoutes(makeDeps(runtime))

    const { status, payload } = await call(
      routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'vim', cwd: WORKSPACE }),
    )

    expect(status).toBe(400)
    expect((payload as { error: OpenError }).error).toEqual({ code: 'entry-not-found', detail: { name: 'vim' } })
    expect(ctxResolve).not.toHaveBeenCalled()
    expect(launch).not.toHaveBeenCalled()
  })

  it('已知 editorId → 200 { result }，解析一次、spawn 一次（两条新路由可达）', async () => {
    const { runtime, ctxResolve, launch } = makeRealRuntime()
    const { routes } = makeRoutes(makeDeps(runtime))

    const { status, payload } = await call(
      routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
    )

    expect(status).toBe(200)
    expect((payload as { result: OpenEditorResult }).result).toEqual({
      ok: true,
      editorId: 'qoder',
      resolved: '/usr/local/bin/qoder',
      cwd: WORKSPACE,
    })
    expect(ctxResolve).toHaveBeenCalledTimes(1)
    expect(launch).toHaveBeenCalledWith({
      command: DEFAULT_RESOLVED,
      args: expandedArgsOf('qoder', WORKSPACE),
      cwd: WORKSPACE,
    })
  })
})

describe('· 依赖面注入点：图标存储（组合根装配一次，注入即到达列表路由）', () => {
  it('注入的 iconStore 被列表路由取用：条目内联该存储给出的 data URI', async () => {
    const runtime = makeRealRuntime().runtime
    const load = vi.fn(async (): Promise<IconPayload> => ({ bytes: SVG_BYTES, contentType: 'image/svg+xml' }))
    const deps: RouteDeps = {
      dirExists: isDirectoryPath,
      editorRuntime: runtime,
      iconStore: { load },
      lastOpenedStore: EMPTY_LAST_OPENED_STORE,
    }
    const { routes } = makeRoutes(deps)

    const { status, payload } = await call(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(status).toBe(200)
    const editors = (payload as OpenEditorsPayload).editors
    const expected = `data:image/svg+xml;base64,${SVG_BYTES.toString('base64')}`
    expect(editors.length).toBeGreaterThan(0)
    expect(editors.every((editor) => editor.icon === expected)).toBe(true)
    expect(load).toHaveBeenCalledWith('qoder')
  })

  it('注入的 lastOpenedStore 同时到达打开与列表路由：打开写入、列表读回默认项', async () => {
    const write = vi.fn(async () => true)
    const read = vi.fn(async () => 'qoder')
    const store: LastOpenedStore = { read, write, close: vi.fn(async () => {}) }
    const { routes } = makeRoutes(makeDeps(makeRealRuntime().runtime, store))

    const opened = await call(
      routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE }),
    )
    expect(opened.status).toBe(200)
    expect(write).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledWith('qoder')

    const listed = await call(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    const editors = (listed.payload as OpenEditorsPayload).editors
    expect(editors.filter((editor) => editor.default).map((editor) => editor.id)).toEqual(['qoder'])
    expect(read).toHaveBeenCalledTimes(1)
  })
})
