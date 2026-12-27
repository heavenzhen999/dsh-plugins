/**
 * 宿主路由集成与回归：以真实路由清单、真实持久化存储与探测/启动/图标替身组合驱动
 * 列表与打开两条路由，覆盖默认项联动、内联图标、存储降级与既有错误契约。
 *
 * @module dsh-open-in-editor/tests/host/routes/host-integration
 */
import { afterAll, afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { EditorLaunchError, makeEditorRuntime, type EditorRuntime } from '../../../src/host/behaviors/editors.ts'
import type { LaunchOutcome } from '../../../src/host/behaviors/exec.ts'
import type { IconPayload, IconStore } from '../../../src/host/behaviors/icons.ts'
import {
  LAST_OPENED_STATE_KEY,
  LAST_OPENED_STATE_TABLE,
  makeLastOpenedStore,
  type LastOpenedRecord,
  type LastOpenedStore,
  type StorageDomainFacility,
} from '../../../src/host/behaviors/last-opened-store.ts'
import { makeRoutes } from '../../../src/host/routes/index.ts'
import { OPEN_IN_EDITOR_API, type OpenEditorResult, type OpenError } from '../../../src/shared/protocol.ts'

interface RequestOptions {
  readonly host?: string | null
}

function makeRequest(method: string, body = '', options: RequestOptions = {}): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'remoteAddress', { value: '127.0.0.1', configurable: true })
  Object.defineProperty(req.socket, 'localAddress', { value: '127.0.0.1', configurable: true })
  req.method = method
  req.url = ''
  const host = options.host === undefined ? 'localhost:3080' : options.host
  req.headers = (host === null ? {} : { host }) as IncomingMessage['headers']
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

interface Snapshot {
  readonly status: number
  readonly headers: Record<string, unknown>
  readonly body: string
}

function makeResponse(): { res: ServerResponse; snapshot: () => Snapshot } {
  let status = 0
  let headers: Record<string, unknown> = {}
  let body = ''
  const res = {
    writeHead: (code: number, hdrs: Record<string, unknown> = {}) => {
      status = code
      headers = hdrs
      return res
    },
    end: (chunk?: string | Buffer) => {
      if (typeof chunk === 'string') body = chunk
      else if (Buffer.isBuffer(chunk)) body = chunk.toString('utf8')
    },
  } as unknown as ServerResponse
  return { res, snapshot: () => ({ status, headers, body }) }
}

async function callRoute(
  routes: readonly WebRoute[],
  routePath: string,
  method: string,
  body = '',
  options: RequestOptions = {},
): Promise<{ status: number; headers: Record<string, unknown>; payload: unknown }> {
  const route = routes.find((candidate) => candidate.path === routePath)
  if (route === undefined) throw new Error(`面清单缺路由：${routePath}`)
  const { res, snapshot } = makeResponse()
  await route.handler(makeRequest(method, body, options), res)
  const { status, headers, body: raw } = snapshot()
  return { status, headers, payload: raw === '' ? {} : (JSON.parse(raw) as unknown) }
}

const WORKSPACE = mkdtempSync(path.join(tmpdir(), 'oie-host-integration-'))
const MISSING_DIR = path.join(WORKSPACE, 'missing-dir')
const OPEN_BODY = JSON.stringify({ editorId: 'qoder', cwd: WORKSPACE })

afterAll(() => {
  rmSync(WORKSPACE, { recursive: true, force: true })
})

let consoleErrorCount = 0

beforeEach(() => {
  consoleErrorCount = 0
  vi.spyOn(console, 'error').mockImplementation(() => {
    consoleErrorCount += 1
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  expect(consoleErrorCount).toBe(0)
})

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02])
const SVG_BYTES = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>', 'utf8')
const PNG_DATA_URI = `data:image/png;base64,${PNG_BYTES.toString('base64')}`
const SVG_DATA_URI = `data:image/svg+xml;base64,${SVG_BYTES.toString('base64')}`

interface DetectedEntry {
  readonly id: string
  readonly name: string
  readonly resolved: string
}

const DETECTED: readonly DetectedEntry[] = [
  { id: 'finder', name: 'finder', resolved: '/System/Library/CoreServices/Finder.app' },
  { id: 'cursor', name: 'cursor', resolved: '/Applications/Cursor.app' },
  { id: 'vscode', name: 'vscode', resolved: '/Applications/Visual Studio Code.app' },
  { id: 'qoder', name: 'qoder', resolved: '/Applications/Qoder.app' },
]

function expectedList(defaultId: string | null = null): Array<{
  id: string
  name: string
  resolved: string
  default: boolean
  icon: string | null
}> {
  return DETECTED.map((entry) => ({
    id: entry.id,
    name: entry.name,
    resolved: entry.resolved,
    default: entry.id === defaultId,
    icon: entry.id === 'cursor' ? PNG_DATA_URI : entry.id === 'vscode' ? SVG_DATA_URI : null,
  }))
}

type IconFixture = IconPayload | Error | null

interface IconStoreFixture {
  readonly iconStore: IconStore
  readonly load: Mock
}

function createIconStore(loads: Readonly<Record<string, IconFixture>>): IconStoreFixture {
  const load = vi.fn(async (editorId: string): Promise<IconPayload | null> => {
    const entry = loads[editorId]
    if (entry instanceof Error) throw entry
    return entry ?? null
  })
  return { iconStore: { load }, load }
}

function defaultIconLoads(): Readonly<Record<string, IconFixture>> {
  return {
    finder: new Error('icon extraction failed'),
    cursor: { bytes: PNG_BYTES, contentType: 'image/png' },
    vscode: { bytes: SVG_BYTES, contentType: 'image/svg+xml' },
    qoder: null,
  }
}

function okResult(editorId: string, cwd: string): OpenEditorResult {
  return {
    ok: true,
    editorId: editorId as OpenEditorResult['editorId'],
    resolved: `/usr/local/bin/${editorId}`,
    cwd,
  }
}

interface RuntimeFixture {
  readonly runtime: EditorRuntime
  readonly detect: Mock
  readonly launch: Mock
}

function makeRuntimeDouble(
  options: {
    detected?: readonly DetectedEntry[]
    detect?: () => Promise<readonly DetectedEntry[]>
    launch?: (editorId: string, cwd: string) => Promise<OpenEditorResult>
  } = {},
): RuntimeFixture {
  const detect = vi.fn(options.detect ?? (async () => options.detected ?? DETECTED))
  const launch = vi.fn(options.launch ?? (async (editorId: string, cwd: string) => okResult(editorId, cwd)))
  const runtime = { detect, launch, iconSourceOf: vi.fn(async () => null) } as unknown as EditorRuntime
  return { runtime, detect, launch }
}

interface StorageFixture {
  readonly facility: StorageDomainFacility
  openCalls(): number
  closeCalls(): number
  activeHandles(): number
  record(): LastOpenedRecord | undefined
  seed(editorId: string): void
  failPut(count?: number): void
  failOpen(count?: number): void
}

/** 内存领域设施：同一域名同时只允许一个打开的句柄，持久表跨关闭/重开保留。 */
function createStorageFixture(): StorageFixture {
  const persistedTables = new Map<string, Map<string, unknown>>()
  const active = new Set<string>()
  let openCalls = 0
  let closeCalls = 0
  let pendingPutFailures = 0
  let pendingOpenFailures = 0
  const facility: StorageDomainFacility = {
    async open(spec) {
      openCalls += 1
      if (pendingOpenFailures > 0) {
        pendingOpenFailures -= 1
        throw new Error('open failed')
      }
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
    seed(editorId: string) {
      let table = persistedTables.get(LAST_OPENED_STATE_TABLE)
      if (table === undefined) {
        table = new Map<string, unknown>()
        persistedTables.set(LAST_OPENED_STATE_TABLE, table)
      }
      table.set(LAST_OPENED_STATE_KEY, { lastEditorId: editorId })
    },
    failPut(count = 1) {
      pendingPutFailures += count
    },
    failOpen(count = 1) {
      pendingOpenFailures += count
    },
  }
}

interface TestStack {
  readonly fixture: StorageFixture
  readonly store: LastOpenedStore
  readonly runtime: RuntimeFixture
  readonly icons: IconStoreFixture
  readonly routes: readonly WebRoute[]
}

function createStack(
  options: {
    fixture?: StorageFixture
    storageAbsent?: boolean
    runtime?: RuntimeFixture
    icons?: IconStoreFixture
    dirExists?: (p: string) => boolean
  } = {},
): TestStack {
  const fixture = options.fixture ?? createStorageFixture()
  const store = makeLastOpenedStore({
    storageDomain: () => (options.storageAbsent === true ? undefined : fixture.facility),
  })
  const runtime = options.runtime ?? makeRuntimeDouble()
  const icons = options.icons ?? createIconStore(defaultIconLoads())
  const routes = makeRoutes({
    dirExists: options.dirExists ?? ((p) => p === WORKSPACE),
    editorRuntime: runtime.runtime,
    iconStore: icons.iconStore,
    lastOpenedStore: store,
  }).routes
  return { fixture, store, runtime, icons, routes }
}

interface ErrorCase {
  readonly label: string
  readonly status: number
  readonly expected: OpenError
  readonly body?: string
  readonly host?: string | null
  readonly launchError?: Error
}

const ERROR_CASES: readonly ErrorCase[] = [
  {
    label: 'Host 非本端',
    status: 403,
    expected: { code: 'loopback-denied' },
    body: OPEN_BODY,
    host: 'rebind.attacker.example:3080',
  },
  {
    label: '非法 JSON',
    status: 400,
    expected: { code: 'body-invalid' },
    body: '{',
  },
  {
    label: '缺字段',
    status: 400,
    expected: { code: 'missing-fields' },
    body: JSON.stringify({ editorId: 'qoder' }),
  },
  {
    label: '目录不存在',
    status: 400,
    expected: { code: 'dir-missing', detail: { cwd: MISSING_DIR } },
    body: JSON.stringify({ editorId: 'qoder', cwd: MISSING_DIR }),
  },
  {
    label: '未知编辑器',
    status: 400,
    expected: { code: 'entry-not-found', detail: { name: 'qoder' } },
    launchError: new EditorLaunchError('entry-not-found', { name: 'qoder' }),
  },
  {
    label: '定位失败',
    status: 400,
    expected: { code: 'command-not-found', detail: { tried: ['qoder'] } },
    launchError: new EditorLaunchError('command-not-found', { tried: ['qoder'] }),
  },
  {
    label: 'spawn 失败',
    status: 500,
    expected: { code: 'spawn-failed', detail: { reason: 'EPERM' } },
    launchError: new EditorLaunchError('spawn-failed', { reason: 'EPERM' }),
  },
  {
    label: 'SSH 会话拒绝',
    status: 502,
    expected: { code: 'launch-failed', detail: { reason: 'ssh-session' } },
    launchError: new EditorLaunchError('launch-failed', { reason: 'ssh-session' }),
  },
  {
    label: '非契约异常归一',
    status: 500,
    expected: { code: 'spawn-failed', detail: { reason: 'boom' } },
    launchError: new Error('boom'),
  },
]

describe('· 列表与打开端到端组合', () => {
  it('列表 → 打开 → 列表：PNG/SVG/null 图标内联，成功后仅命中项 default=true 并写入存储', async () => {
    const stack = createStack()

    const initial = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(initial.status).toBe(200)
    expect(initial.headers['cache-control']).toBe('no-store')
    expect(initial.payload).toEqual({ editors: expectedList() })
    expect(stack.icons.load).toHaveBeenCalledTimes(DETECTED.length)

    const opened = await callRoute(stack.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(200)
    expect(opened.payload).toEqual({ result: okResult('qoder', WORKSPACE) })
    expect(stack.runtime.launch).toHaveBeenCalledTimes(1)
    expect(stack.runtime.launch).toHaveBeenCalledWith('qoder', WORKSPACE)
    expect(stack.fixture.record()).toEqual({ lastEditorId: 'qoder' })

    const afterOpen = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(afterOpen.status).toBe(200)
    expect(afterOpen.payload).toEqual({ editors: expectedList('qoder') })
    expect(stack.icons.load).toHaveBeenCalledTimes(DETECTED.length * 2)

    const reOpened = await callRoute(
      stack.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'vscode', cwd: WORKSPACE }),
    )
    expect(reOpened.status).toBe(200)
    expect(reOpened.payload).toEqual({ result: okResult('vscode', WORKSPACE) })
    expect(stack.fixture.record()).toEqual({ lastEditorId: 'vscode' })

    const finalList = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(finalList.status).toBe(200)
    expect(finalList.payload).toEqual({ editors: expectedList('vscode') })
  })

  it('无记录或记录不在本次列表：全部 default=false，不回退把首项标为默认', async () => {
    const stack = createStack()

    const noRecord = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(noRecord.status).toBe(200)
    expect(noRecord.payload).toEqual({ editors: expectedList() })

    stack.fixture.seed('vscodeinsiders')
    const outside = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(outside.status).toBe(200)
    expect(outside.payload).toEqual({ editors: expectedList() })
  })

  it('持久化跨重启：关闭旧存储并重建路由后，列表仍标出此前成功打开的应用', async () => {
    const fixture = createStorageFixture()
    const first = createStack({ fixture })
    const opened = await callRoute(first.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(200)
    expect(fixture.record()).toEqual({ lastEditorId: 'qoder' })
    await first.store.close()
    expect(fixture.activeHandles()).toBe(0)

    const second = createStack({ fixture })
    const listed = await callRoute(second.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({ editors: expectedList('qoder') })
    expect(fixture.openCalls()).toBe(2)
    await second.store.close()
    expect(fixture.closeCalls()).toBe(2)
    expect(fixture.activeHandles()).toBe(0)
  })

  it('探测失败：列表 200 空表且无错误信封；探测恢复后打开与默认项联动照常', async () => {
    let attempts = 0
    const detect = async (): Promise<readonly DetectedEntry[]> => {
      attempts += 1
      if (attempts === 1) throw new Error('probe exploded')
      return DETECTED
    }
    const stack = createStack({ runtime: makeRuntimeDouble({ detect }) })

    const failed = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(failed.status).toBe(200)
    expect(failed.headers['cache-control']).toBe('no-store')
    expect(failed.payload).toEqual({ editors: [] })
    expect(stack.icons.load).not.toHaveBeenCalled()

    const opened = await callRoute(stack.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(200)
    expect(opened.payload).toEqual({ result: okResult('qoder', WORKSPACE) })

    const recovered = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(recovered.status).toBe(200)
    expect(recovered.payload).toEqual({ editors: expectedList('qoder') })
    expect(stack.runtime.detect).toHaveBeenCalledTimes(2)
  })

  it('存储服务缺席：打开仍为原 200 形状，列表全部 default=false 且图标仍内联', async () => {
    const stack = createStack({ storageAbsent: true })

    const opened = await callRoute(stack.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(200)
    expect(opened.payload).toEqual({ result: okResult('qoder', WORKSPACE) })
    expect(stack.fixture.openCalls()).toBe(0)

    const listed = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({ editors: expectedList() })
    expect(stack.fixture.openCalls()).toBe(0)
  })

  it('存储打开失败：先降级为不持久化，后续请求重试成功恢复写入与默认项', async () => {
    const fixture = createStorageFixture()
    fixture.failOpen(1)
    const stack = createStack({ fixture })

    const firstOpen = await callRoute(stack.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(firstOpen.status).toBe(200)
    expect(firstOpen.payload).toEqual({ result: okResult('qoder', WORKSPACE) })
    expect(fixture.record()).toBeUndefined()
    expect(fixture.openCalls()).toBe(1)

    const retried = await callRoute(
      stack.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'vscode', cwd: WORKSPACE }),
    )
    expect(retried.status).toBe(200)
    expect(fixture.record()).toEqual({ lastEditorId: 'vscode' })
    expect(fixture.openCalls()).toBe(2)

    const listed = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({ editors: expectedList('vscode') })
    expect(fixture.openCalls()).toBe(2)
  })

  it('存储写入失败：打开仍返回原 200 { result }，已有默认项保持不变', async () => {
    const fixture = createStorageFixture()
    const stack = createStack({ fixture })

    const seedOpen = await callRoute(
      stack.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      JSON.stringify({ editorId: 'vscode', cwd: WORKSPACE }),
    )
    expect(seedOpen.status).toBe(200)
    expect(fixture.record()).toEqual({ lastEditorId: 'vscode' })

    fixture.failPut(1)
    const failedWrite = await callRoute(stack.routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(failedWrite.status).toBe(200)
    expect(failedWrite.payload).toEqual({ result: okResult('qoder', WORKSPACE) })
    expect(fixture.record()).toEqual({ lastEditorId: 'vscode' })

    const listed = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({ editors: expectedList('vscode') })
  })

  it('列表路由既有围栏：非 GET 回 405 裸状态码与 allow 头，非本端 Host 回 403 且不探测', async () => {
    const stack = createStack()

    const deniedMethod = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'POST')
    expect(deniedMethod.status).toBe(405)
    expect(deniedMethod.headers.allow).toBe('GET')
    expect(deniedMethod.headers['cache-control']).toBe('no-store')
    expect(deniedMethod.payload).toEqual({})
    expect(stack.runtime.detect).not.toHaveBeenCalled()

    const deniedHost = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET', '', {
      host: 'rebind.attacker.example:3080',
    })
    expect(deniedHost.status).toBe(403)
    expect(deniedHost.headers['cache-control']).toBe('no-store')
    expect(deniedHost.payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(stack.runtime.detect).not.toHaveBeenCalled()
  })
})

describe('· 请求校验与既有错误码回归', () => {
  it.each(ERROR_CASES)('$label：返回原状态码与错误信封，不改变已存默认项', async (testCase) => {
    const fixture = createStorageFixture()
    fixture.seed('vscode')
    const launch =
      testCase.launchError === undefined
        ? undefined
        : async (): Promise<OpenEditorResult> => {
            throw testCase.launchError
          }
    const runtime = makeRuntimeDouble({ launch })
    const stack = createStack({ fixture, runtime })

    const response = await callRoute(
      stack.routes,
      OPEN_IN_EDITOR_API.openEditor,
      'POST',
      testCase.body ?? OPEN_BODY,
      testCase.host === undefined ? {} : { host: testCase.host },
    )
    expect(response.status).toBe(testCase.status)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.payload).toEqual({ error: testCase.expected })
    expect(fixture.record()).toEqual({ lastEditorId: 'vscode' })
    if (testCase.launchError === undefined) {
      expect(stack.runtime.launch).not.toHaveBeenCalled()
    } else {
      expect(stack.runtime.launch).toHaveBeenCalledTimes(1)
    }

    const listed = await callRoute(stack.routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({ editors: expectedList('vscode') })
  })
})

describe('· 真实运行时回归', () => {
  it('linux 命中命令行：探测列出条目，启动使用展开后的参数，成功后列表默认项同步', async () => {
    const launch = vi.fn(async (): Promise<LaunchOutcome> => ({ ok: true }))
    const resolveExecutable = vi.fn(async (command: string) => (command === 'qoder' ? '/usr/local/bin/qoder' : null))
    const runtime = makeEditorRuntime({ subprocess: { resolveExecutable } } as unknown as Context, {
      launch,
      launchedThroughSsh: () => false,
      platform: 'linux',
      home: () => '/home/dsh',
      exists: () => false,
      readDir: async () => [],
      readFile: async () => '',
      run: async () => '',
    })
    const fixture = createStorageFixture()
    const icons = createIconStore({})
    const store = makeLastOpenedStore({ storageDomain: () => fixture.facility })
    const routes = makeRoutes({
      dirExists: (p) => p === WORKSPACE,
      editorRuntime: runtime,
      iconStore: icons.iconStore,
      lastOpenedStore: store,
    }).routes

    const listed = await callRoute(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(listed.status).toBe(200)
    expect(listed.payload).toEqual({
      editors: [{ id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: false, icon: null }],
    })

    const opened = await callRoute(routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(200)
    expect(opened.payload).toEqual({
      result: { ok: true, editorId: 'qoder', resolved: '/usr/local/bin/qoder', cwd: WORKSPACE },
    })
    expect(launch).toHaveBeenCalledTimes(1)
    expect(launch).toHaveBeenCalledWith({ command: '/usr/local/bin/qoder', args: [WORKSPACE], cwd: WORKSPACE })
    expect(fixture.record()).toEqual({ lastEditorId: 'qoder' })

    const afterOpen = await callRoute(routes, OPEN_IN_EDITOR_API.editors, 'GET')
    expect(afterOpen.status).toBe(200)
    expect(afterOpen.payload).toEqual({
      editors: [{ id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: true, icon: null }],
    })
    await store.close()
  })

  it('SSH 会话拒绝：打开回 502 launch-failed + reason=ssh-session，零启动且不写入默认项', async () => {
    const launch = vi.fn(async (): Promise<LaunchOutcome> => ({ ok: true }))
    const resolveExecutable = vi.fn(async () => '/usr/local/bin/qoder')
    const runtime = makeEditorRuntime({} as Context, {
      launch,
      launchedThroughSsh: () => true,
      platform: 'linux',
      home: () => '/home/dsh',
      exists: () => false,
      readDir: async () => [],
      readFile: async () => '',
      run: async () => '',
      resolveExecutable,
    })
    const fixture = createStorageFixture()
    const store = makeLastOpenedStore({ storageDomain: () => fixture.facility })
    const routes = makeRoutes({
      dirExists: (p) => p === WORKSPACE,
      editorRuntime: runtime,
      iconStore: createIconStore({}).iconStore,
      lastOpenedStore: store,
    }).routes

    const opened = await callRoute(routes, OPEN_IN_EDITOR_API.openEditor, 'POST', OPEN_BODY)
    expect(opened.status).toBe(502)
    expect(opened.headers['cache-control']).toBe('no-store')
    expect(opened.payload).toEqual({ error: { code: 'launch-failed', detail: { reason: 'ssh-session' } } })
    expect(launch).not.toHaveBeenCalled()
    expect(resolveExecutable).not.toHaveBeenCalled()
    expect(fixture.record()).toBeUndefined()
    expect(fixture.openCalls()).toBe(0)
    await store.close()
  })
})
