/**
 * 打开路由 `POST /api/dsh-open-in-editor/open-editor`：用内置编辑器打开指定工作区目录。
 *
 * @module dsh-open-in-editor/tests/host/routes/open-editor
 */
import { describe, expect, it, vi, type Mock } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import type { Context } from '@deepseek-ai/cordis'
import {
  EditorLaunchError,
  makeEditorRuntime,
  type EditorRuntime,
  type ResolvedEditor,
} from '../../../src/host/behaviors/editors.ts'
import { EDITOR_ORDER, editorSpecOf } from '../../../src/shared/editor-catalog.ts'
import { OPEN_IN_EDITOR_API, type OpenEditorResult, type OpenError } from '../../../src/shared/protocol.ts'
import type { LaunchOutcome } from '../../../src/host/behaviors/exec.ts'
import type { LastOpenedStore } from '../../../src/host/behaviors/last-opened-store.ts'
import { makeOpenEditorRoute, type OpenEditorRouteDeps } from '../../../src/host/routes/open-editor.ts'

function makeRequest(
  body: string,
  host: string | null = 'localhost:3080',
  localAddress = '127.0.0.1',
): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'localAddress', { value: localAddress, configurable: true })
  req.method = 'POST'
  req.headers = (host === null ? {} : { host }) as IncomingMessage['headers']
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

function makeResponse(): { res: ServerResponse; snapshot: () => { status: number; body: string } } {
  const calls: Array<{ status: number; body: string }> = []
  const res = {
    writeHead: (code: number) => {
      calls.push({ status: code, body: '' })
    },
    end: (chunk: string) => {
      if (calls.length === 0) calls.push({ status: 0, body: chunk })
      else calls[calls.length - 1]!.body = chunk
    },
  } as unknown as ServerResponse
  return { res, snapshot: () => ({ status: calls[0]?.status ?? 0, body: calls[0]?.body ?? '' }) }
}

function okResult(editorId: string, cwd: string): OpenEditorResult {
  return { ok: true, editorId: editorId as OpenEditorResult['editorId'], resolved: '/opt/qoder', cwd }
}

function makeLaunch(impl?: (editorId: string, cwd: string) => Promise<OpenEditorResult>): Mock {
  return vi.fn(impl ?? (async (editorId: string, cwd: string) => okResult(editorId, cwd)))
}

function makeStore(impl: Partial<LastOpenedStore> = {}): {
  store: LastOpenedStore
  write: Mock
  read: Mock
  close: Mock
} {
  const write = vi.fn(impl.write ?? (async () => true))
  const read = vi.fn(impl.read ?? (async () => null))
  const close = vi.fn(impl.close ?? (async () => {}))
  return { store: { read, write, close }, write, read, close }
}

function makeDeps(overrides: Partial<OpenEditorRouteDeps> = {}): OpenEditorRouteDeps {
  return {
    dirExists: (p: string) => p === '/ws/project',
    editorRuntime: {
      detect: vi.fn(async (): Promise<readonly ResolvedEditor[]> => []),
      launch: makeLaunch(),
    } as unknown as EditorRuntime,
    lastOpenedStore: makeStore().store,
    ...overrides,
  }
}

type Payload = { error?: OpenError; result?: OpenEditorResult }

async function invoke(
  body: string,
  deps: OpenEditorRouteDeps,
  host: string | null = 'localhost:3080',
  localAddress?: string,
): Promise<{ status: number; payload: Payload }> {
  const { res, snapshot } = makeResponse()
  await makeOpenEditorRoute(deps).handler(makeRequest(body, host, localAddress), res)
  const { status, body: raw } = snapshot()
  return { status, payload: raw === '' ? {} : (JSON.parse(raw) as Payload) }
}

const BODY = JSON.stringify({ editorId: 'qoder', cwd: '/ws/project' })

describe('· 路由形状（一动作一文件）', () => {
  it('恰一条 exact 路由，path 为共享常量的 openEditor 端点', () => {
    expect(makeOpenEditorRoute(makeDeps())).toMatchObject({ kind: 'exact', path: OPEN_IN_EDITOR_API.openEditor })
    expect(OPEN_IN_EDITOR_API.openEditor).toBe('/api/dsh-open-in-editor/open-editor')
  })
})

describe('· 200 成功（需求 3.1 / 3.2：用请求给定的工作区路径启动）', () => {
  it('合法请求 → 200 + { result }，launch 收到 (editorId, cwd) 且 cwd 原样回显', async () => {
    const launch = makeLaunch()
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(200)
    expect(payload.error).toBeUndefined()
    expect(payload.result).toEqual({ ok: true, editorId: 'qoder', resolved: '/opt/qoder', cwd: '/ws/project' })
    expect(launch).toHaveBeenCalledTimes(1)
    expect(launch).toHaveBeenCalledWith('qoder', '/ws/project')
  })
})

describe('· 403 信任围栏（第一段）', () => {
  it.each([['rebind.attacker.example:3080'], [null]])('Host %s → 403 loopback-denied，零启动', async (host) => {
    const launch = makeLaunch()
    const { status, payload } = await invoke(
      BODY,
      makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }),
      host,
    )
    expect(status).toBe(403)
    expect(payload.error).toEqual({ code: 'loopback-denied' })
    expect(launch).not.toHaveBeenCalled()
  })

  it('Host 指向别的内网地址（非本端）→ 403，零启动', async () => {
    const launch = makeLaunch()
    const { status } = await invoke(
      BODY,
      makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }),
      '10.1.2.3:3080',
      '192.168.31.181',
    )
    expect(status).toBe(403)
    expect(launch).not.toHaveBeenCalled()
  })

  it('Host = 本端监听地址（局域网 bind）→ 过围栏', async () => {
    const launch = makeLaunch()
    const { status } = await invoke(
      '',
      makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }),
      '192.168.31.181:3080',
      '192.168.31.181',
    )
    expect(status).toBe(400)
    expect(launch).not.toHaveBeenCalled()
  })

  it('围栏顺序：Host 非法 + 非法 JSON → 先 403（信任判定先于 body 解析）', async () => {
    const { status, payload } = await invoke('{', makeDeps(), 'rebind.attacker.example:3080')
    expect(status).toBe(403)
    expect(payload.error).toEqual({ code: 'loopback-denied' })
  })
})

describe('· 400 之一 body-invalid（第二段：JSON body）', () => {
  it.each([['{'], ['not-json'], ['[1,2]'], ['"str"'], ['null'], ['']])(
    'body=%j → 400 body-invalid，零启动',
    async (raw) => {
      const launch = makeLaunch()
      const { status, payload } = await invoke(raw, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
      expect(status).toBe(400)
      expect(payload.error).toEqual({ code: 'body-invalid' })
      expect(launch).not.toHaveBeenCalled()
    },
  )
})

describe('· 400 之二 missing-fields（第三段：两字段非空 string）', () => {
  const cases: Array<[string, string]> = [
    ['缺 editorId', JSON.stringify({ cwd: '/ws/project' })],
    ['缺 cwd（路径缺失）', JSON.stringify({ editorId: 'qoder' })],
    ['editorId 为空串', JSON.stringify({ editorId: '', cwd: '/ws/project' })],
    ['cwd 为空串', JSON.stringify({ editorId: 'qoder', cwd: '' })],
    ['editorId 类型错', JSON.stringify({ editorId: 42, cwd: '/ws/project' })],
    ['cwd 类型错', JSON.stringify({ editorId: 'qoder', cwd: ['/ws/project'] })],
    ['两字段皆缺', JSON.stringify({})],
  ]

  it.each(cases)('%s → 400 missing-fields，零启动', async (_label, raw) => {
    const launch = makeLaunch()
    const { status, payload } = await invoke(raw, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'missing-fields' })
    expect(launch).not.toHaveBeenCalled()
  })
})

describe('· 400 之三 dir-missing（第四段：目录存在性；design.md 错误处理表）', () => {
  it('dirExists=false → 400 dir-missing + detail.cwd，零启动', async () => {
    const launch = makeLaunch()
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: 'qoder', cwd: '/ws/gone' }),
      makeDeps({ dirExists: () => false, editorRuntime: { launch } as unknown as EditorRuntime }),
    )
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'dir-missing', detail: { cwd: '/ws/gone' } })
    expect(launch).not.toHaveBeenCalled()
  })

  it('顺序：字段非法 + 目录不存在 → 先 missing-fields（字段判定先于目录判定）', async () => {
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: '', cwd: '/ws/gone' }),
      makeDeps({ dirExists: () => false }),
    )
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'missing-fields' })
  })

  it('顺序：目录不存在 + 编辑器不在表内 → 先 dir-missing（目录判定先于表内判定）', async () => {
    const launch = makeLaunch()
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: 'cursor', cwd: '/ws/gone' }),
      makeDeps({ dirExists: () => false, editorRuntime: { launch } as unknown as EditorRuntime }),
    )
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'dir-missing', detail: { cwd: '/ws/gone' } })
    expect(launch).not.toHaveBeenCalled()
  })
})

describe('· 400 之四 entry-not-found（编辑器不在内置表内 / 解析失败）', () => {
  it('运行时抛 entry-not-found（未知编辑器）→ 400 + detail.name 原样透出', async () => {
    const launch = makeLaunch(async () => {
      throw new EditorLaunchError('entry-not-found', { name: 'cursor' })
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'entry-not-found', detail: { name: 'cursor' } })
  })

  it('运行时抛 command-not-found（已解析失败）→ 400 + detail.tried', async () => {
    const launch = makeLaunch(async () => {
      throw new EditorLaunchError('command-not-found', { tried: ['qoder'] })
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'command-not-found', detail: { tried: ['qoder'] } })
  })
})

describe('· 500 spawn-failed（design.md 错误处理表：spawn 失败）', () => {
  it('运行时抛 spawn-failed → 500 + detail.reason', async () => {
    const launch = makeLaunch(async () => {
      throw new EditorLaunchError('spawn-failed', { reason: 'EPERM' })
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(500)
    expect(payload.error).toEqual({ code: 'spawn-failed', detail: { reason: 'EPERM' } })
  })

  it('非契约异常（编程错误）→ 防御性归一为 500 spawn-failed，不落 502', async () => {
    const launch = makeLaunch(async () => {
      throw new Error('boom')
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(500)
    expect(payload.error).toMatchObject({ code: 'spawn-failed', detail: { reason: 'boom' } })
  })
})

describe('· 502 launch-failed（观察窗早退 / SSH 会话，需求 3.4）', () => {
  it('观察窗内非零退出 → 502 + detail.exitCode / stderr', async () => {
    const launch = makeLaunch(async () => {
      throw new EditorLaunchError('launch-failed', { exitCode: 3, stderr: 'qt.qpa.xcb failed' })
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(502)
    expect(payload.error).toEqual({ code: 'launch-failed', detail: { exitCode: 3, stderr: 'qt.qpa.xcb failed' } })
  })

  it('SSH 会话 → 502 launch-failed + detail.reason=ssh-session（不透露 resolved）', async () => {
    const launch = makeLaunch(async () => {
      throw new EditorLaunchError('launch-failed', { reason: 'ssh-session' })
    })
    const { status, payload } = await invoke(BODY, makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime }))
    expect(status).toBe(502)
    expect(payload.error).toEqual({ code: 'launch-failed', detail: { reason: 'ssh-session' } })
    expect(payload.result).toBeUndefined()
  })
})

describe('· 名册全量值域（真实运行时；值域由名册判定）', () => {
  function realRuntime(): { runtime: EditorRuntime; resolve: Mock; launch: Mock; exists: Mock } {
    const resolve = vi.fn(async () => '/usr/bin/editor')
    const launch = vi.fn(async () => ({ ok: true as const }))
    const exists = vi.fn(() => false)
    const runtime = makeEditorRuntime({} as Context, {
      resolveExecutable: resolve,
      launch,
      launchedThroughSsh: () => false,
      platform: 'linux',
      // 其余系统能力钉成空实现：名册值域与链顺序只由注入的解析面决定，不读本机磁盘。
      exists,
      home: () => '/home/dsh',
      readDir: async () => [],
      readFile: async () => '',
      run: async () => '',
    })
    return { runtime, resolve, launch, exists }
  }

  it('名册外 id（vim）→ 400 entry-not-found，零解析、零 spawn', async () => {
    const { runtime, resolve, launch } = realRuntime()
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: 'vim', cwd: '/ws/project' }),
      makeDeps({ editorRuntime: runtime }),
    )
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'entry-not-found', detail: { name: 'vim' } })
    expect(resolve).not.toHaveBeenCalled()
    expect(launch).not.toHaveBeenCalled()
  })

  it('名册全量逐项过校验（值域是名册全量，不抽样；未声明本平台链的行按解析全败）', async () => {
    const { runtime, launch } = realRuntime()
    const declared = EDITOR_ORDER.filter((id) => (editorSpecOf(id)?.linux?.length ?? 0) > 0)
    const undeclared = EDITOR_ORDER.filter((id) => (editorSpecOf(id)?.linux?.length ?? 0) === 0)
    expect(declared.length + undeclared.length).toBe(EDITOR_ORDER.length)
    expect(declared.length).toBeGreaterThan(0)
    expect(undeclared.length).toBeGreaterThan(0)

    for (const editorId of EDITOR_ORDER) {
      const { status, payload } = await invoke(
        JSON.stringify({ editorId, cwd: '/ws/project' }),
        makeDeps({ editorRuntime: runtime }),
      )
      expect(payload.error?.code, `${editorId} 不应被判为名册外`).not.toBe('entry-not-found')
      if (declared.includes(editorId)) {
        expect(status, `${editorId} 声明了 linux 链且可解析 → 应被接受`).toBe(200)
        expect((payload.result as OpenEditorResult).editorId).toBe(editorId)
      } else {
        expect(status, `${editorId} 未声明 linux 链 → 解析全败`).toBe(400)
        expect(payload.error?.code).toBe('command-not-found')
      }
    }
    expect(launch).toHaveBeenCalledTimes(declared.length)
  })
})

function launchDeps(options: {
  platform: NodeJS.Platform
  existingPaths?: readonly string[]
  resolve?: (command: string) => Promise<string | null>
}): { deps: OpenEditorRouteDeps; launch: Mock; resolve: Mock } {
  const existing = new Set(options.existingPaths ?? [])
  const resolve = vi.fn(options.resolve ?? (async () => null))
  const launch = vi.fn(async (): Promise<LaunchOutcome> => ({ ok: true }))
  const runtime = makeEditorRuntime({} as Context, {
    platform: options.platform,
    launch,
    launchedThroughSsh: () => false,
    exists: (path) => existing.has(path),
    resolveExecutable: resolve,
    home: () => '/home/dsh',
    readDir: async () => [],
    readFile: async () => '',
    run: async () => '',
  })
  return { deps: makeDeps({ editorRuntime: runtime }), launch, resolve }
}

describe('· 启动形态按平台（需求 5.1 / 5.2 / 5.3）', () => {
  it('darwin 命中应用包 → `open -a <bundle> <cwd>`（启动交给系统按包解析）', async () => {
    const bundle = '/Applications/Visual Studio Code.app'
    const { deps, launch } = launchDeps({ platform: 'darwin', existingPaths: [bundle] })
    const { status, payload } = await invoke(JSON.stringify({ editorId: 'vscode', cwd: '/ws/project' }), deps)
    expect(status).toBe(200)
    expect(launch).toHaveBeenCalledWith({
      command: 'open',
      args: ['-a', bundle, '/ws/project'],
      cwd: '/ws/project',
    })
    expect((payload.result as OpenEditorResult).resolved).toBe(bundle)
  })

  it('linux 命中可执行 → 直拉该绝对路径 + 名册 argv（不经 open）', async () => {
    const { deps, launch } = launchDeps({
      platform: 'linux',
      resolve: async (command) => (command === 'code' ? '/usr/local/bin/code' : null),
    })
    const { status } = await invoke(JSON.stringify({ editorId: 'vscode', cwd: '/ws/project' }), deps)
    expect(status).toBe(200)
    expect(launch).toHaveBeenCalledWith({
      command: '/usr/local/bin/code',
      args: ['/ws/project'],
      cwd: '/ws/project',
    })
  })

  it('win32 命中固定路径 → 直拉该可执行路径（同样不经 open）', async () => {
    const exe = 'C:/Program Files/Microsoft VS Code/Code.exe'
    const { deps, launch } = launchDeps({ platform: 'win32', existingPaths: [exe] })
    const { status } = await invoke(JSON.stringify({ editorId: 'vscode', cwd: '/ws/project' }), deps)
    expect(status).toBe(200)
    expect(launch).toHaveBeenCalledWith({ command: exe, args: ['/ws/project'], cwd: '/ws/project' })
  })
})

describe('· SSH 会话先于解析（需求 5.4 / 5.6：零探测调用）', () => {
  it('SSH 会话 → 502 launch-failed + reason=ssh-session，零解析、零存在判定、零 spawn', async () => {
    const resolve = vi.fn(async () => '/usr/local/bin/code')
    const exists = vi.fn(() => true)
    const launch = vi.fn(async (): Promise<LaunchOutcome> => ({ ok: true }))
    const runtime = makeEditorRuntime({} as Context, {
      platform: 'darwin',
      launch,
      launchedThroughSsh: () => true,
      exists,
      resolveExecutable: resolve,
    })
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: 'vscode', cwd: '/ws/project' }),
      makeDeps({ editorRuntime: runtime }),
    )
    expect(status).toBe(502)
    expect(payload.error).toEqual({ code: 'launch-failed', detail: { reason: 'ssh-session' } })
    expect(resolve).not.toHaveBeenCalled()
    expect(exists).not.toHaveBeenCalled()
    expect(launch).not.toHaveBeenCalled()
  })
})

describe('· 解析全败 → command-not-found + detail.tried（需求 5.6）', () => {
  it('linux 链全落空 → 400 command-not-found，detail.tried 非空且按链序', async () => {
    const { deps, launch } = launchDeps({ platform: 'linux' })
    const { status, payload } = await invoke(JSON.stringify({ editorId: 'vscode', cwd: '/ws/project' }), deps)
    expect(status).toBe(400)
    expect(payload.error).toEqual({ code: 'command-not-found', detail: { tried: ['code.desktop', 'code'] } })
    expect(payload.result).toBeUndefined()
    expect(launch).not.toHaveBeenCalled()
  })
})

describe('· 最近成功打开项写入（需求 2.4 / 2.5 / 2.8）', () => {
  it('启动成功 → 以结果中的实际 editorId 写入一次，响应仍为原有 200 { result }', async () => {
    const { store, write } = makeStore()
    const launch = makeLaunch(async (_editorId, cwd) => okResult('vscode', cwd))
    const { status, payload } = await invoke(
      JSON.stringify({ editorId: 'qoder', cwd: '/ws/project' }),
      makeDeps({ editorRuntime: { launch } as unknown as EditorRuntime, lastOpenedStore: store }),
    )
    expect(status).toBe(200)
    expect(payload).toEqual({ result: okResult('vscode', '/ws/project') })
    expect(write).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledWith('vscode')
  })

  it('写入返回 false → 仍为原成功响应（状态码/结果形状不变）', async () => {
    const { store } = makeStore({ write: async () => false })
    const { status, payload } = await invoke(BODY, makeDeps({ lastOpenedStore: store }))
    expect(status).toBe(200)
    expect(payload).toEqual({ result: okResult('qoder', '/ws/project') })
    expect(payload.error).toBeUndefined()
  })

  it('写入抛错 → 仍为原成功响应，不变成 5xx/错误信封', async () => {
    const { store } = makeStore({
      write: async () => {
        throw new Error('disk full')
      },
    })
    const { status, payload } = await invoke(BODY, makeDeps({ lastOpenedStore: store }))
    expect(status).toBe(200)
    expect(payload).toEqual({ result: okResult('qoder', '/ws/project') })
    expect(payload.error).toBeUndefined()
  })

  const failures: Array<{
    label: string
    status: number
    code: OpenError['code']
    request: (store: LastOpenedStore) => Promise<{ status: number; payload: Payload }>
  }> = [
    {
      label: '信任围栏拒绝',
      status: 403,
      code: 'loopback-denied',
      request: (store) => invoke(BODY, makeDeps({ lastOpenedStore: store }), 'rebind.attacker.example:3080'),
    },
    {
      label: 'body-invalid',
      status: 400,
      code: 'body-invalid',
      request: (store) => invoke('{', makeDeps({ lastOpenedStore: store })),
    },
    {
      label: 'missing-fields',
      status: 400,
      code: 'missing-fields',
      request: (store) =>
        invoke(JSON.stringify({ editorId: '', cwd: '/ws/project' }), makeDeps({ lastOpenedStore: store })),
    },
    {
      label: 'dir-missing',
      status: 400,
      code: 'dir-missing',
      request: (store) =>
        invoke(
          JSON.stringify({ editorId: 'qoder', cwd: '/ws/gone' }),
          makeDeps({ dirExists: () => false, lastOpenedStore: store }),
        ),
    },
    {
      label: 'entry-not-found',
      status: 400,
      code: 'entry-not-found',
      request: (store) =>
        invoke(
          BODY,
          makeDeps({
            lastOpenedStore: store,
            editorRuntime: {
              launch: makeLaunch(async () => {
                throw new EditorLaunchError('entry-not-found', { name: 'qoder' })
              }),
            } as unknown as EditorRuntime,
          }),
        ),
    },
    {
      label: 'command-not-found',
      status: 400,
      code: 'command-not-found',
      request: (store) =>
        invoke(
          BODY,
          makeDeps({
            lastOpenedStore: store,
            editorRuntime: {
              launch: makeLaunch(async () => {
                throw new EditorLaunchError('command-not-found', { tried: ['qoder'] })
              }),
            } as unknown as EditorRuntime,
          }),
        ),
    },
    {
      label: 'spawn-failed',
      status: 500,
      code: 'spawn-failed',
      request: (store) =>
        invoke(
          BODY,
          makeDeps({
            lastOpenedStore: store,
            editorRuntime: {
              launch: makeLaunch(async () => {
                throw new EditorLaunchError('spawn-failed', { reason: 'EPERM' })
              }),
            } as unknown as EditorRuntime,
          }),
        ),
    },
    {
      label: 'launch-failed（SSH 会话）',
      status: 502,
      code: 'launch-failed',
      request: (store) =>
        invoke(
          BODY,
          makeDeps({
            lastOpenedStore: store,
            editorRuntime: {
              launch: makeLaunch(async () => {
                throw new EditorLaunchError('launch-failed', { reason: 'ssh-session' })
              }),
            } as unknown as EditorRuntime,
          }),
        ),
    },
    {
      label: '非契约异常归一 spawn-failed',
      status: 500,
      code: 'spawn-failed',
      request: (store) =>
        invoke(
          BODY,
          makeDeps({
            lastOpenedStore: store,
            editorRuntime: {
              launch: makeLaunch(async () => {
                throw new Error('boom')
              }),
            } as unknown as EditorRuntime,
          }),
        ),
    },
  ]

  it.each(failures)('$label → 不调用写入', async ({ status: expectedStatus, code, request }) => {
    const { store, write } = makeStore()
    const { status, payload } = await request(store)
    expect(status).toBe(expectedStatus)
    expect(payload.error?.code).toBe(code)
    expect(write).not.toHaveBeenCalled()
  })
})
