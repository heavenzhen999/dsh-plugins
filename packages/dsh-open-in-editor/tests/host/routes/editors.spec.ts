/**
 * 探测路由 `GET /api/dsh-open-in-editor/editors`：只读列出本机已装的内置编辑器。
 *
 * @module dsh-open-in-editor/tests/host/routes/editors
 */
import { describe, expect, it, vi, type Mock } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import type { EditorRuntime, ResolvedEditor } from '../../../src/host/behaviors/editors.ts'
import type { IconPayload, IconStore } from '../../../src/host/behaviors/icons.ts'
import type { LastOpenedStore } from '../../../src/host/behaviors/last-opened-store.ts'
import {
  OPEN_IN_EDITOR_API,
  type BuiltinEditorStatus,
  type OpenError,
  type OpenEditorsPayload,
} from '../../../src/shared/protocol.ts'
import { makeEditorsRoute, type EditorsRouteDeps } from '../../../src/host/routes/editors.ts'
import { EDITOR_ORDER, PATH_TOKEN } from '../../../src/shared/editor-catalog.ts'
import type { Context } from '@deepseek-ai/cordis'
import { makeEditorRuntime } from '../../../src/host/behaviors/editors.ts'

function makeRequest(
  method: string,
  host: string | null = 'localhost:3080',
  localAddress = '127.0.0.1',
): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'localAddress', { value: localAddress, configurable: true })
  req.method = method
  req.headers = (host === null ? {} : { host }) as IncomingMessage['headers']
  return req
}

function makeResponse(): {
  res: ServerResponse
  snapshot: () => { status: number; headers: Record<string, unknown>; body: string }
} {
  let status = 0
  let headers: Record<string, unknown> = {}
  let body = ''
  const res = {
    writeHead: (code: number, hdrs: Record<string, unknown> = {}) => {
      status = code
      headers = hdrs
      return res
    },
    end: (chunk?: string) => {
      if (typeof chunk === 'string') body = chunk
    },
  } as unknown as ServerResponse
  return { res, snapshot: () => ({ status, headers, body }) }
}

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02])
const SVG_BYTES = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>', 'utf8')
const PNG_DATA_URI = `data:image/png;base64,${PNG_BYTES.toString('base64')}`
const SVG_DATA_URI = `data:image/svg+xml;base64,${SVG_BYTES.toString('base64')}`

/** 探测返回的内部形状里路由只消费这三项（launch / icon 来源不上线）。 */
type DetectedEditor = Pick<ResolvedEditor, 'id' | 'name' | 'resolved'>

const INSTALLED: readonly DetectedEditor[] = [{ id: 'qoder', name: 'Qoder', resolved: '/usr/local/bin/qoder' }]

/** 名册全量已装的探测夹具：顺序即名册顺序，显示名恒等于 id（host 不持文案）。 */
const ALL_INSTALLED: readonly DetectedEditor[] = EDITOR_ORDER.map((id) => ({
  id,
  name: id,
  resolved: `/opt/editors/${id}`,
}))

const EMPTY_ICON_STORE: IconStore = { load: async () => null }
const EMPTY_LAST_OPENED_STORE: LastOpenedStore = {
  read: async () => null,
  write: async () => false,
  close: async () => {},
}

function makeDeps(
  detect: (() => Promise<readonly DetectedEditor[]>) | Mock = dynamicEmpty(),
  overrides: Partial<EditorsRouteDeps> = {},
): EditorsRouteDeps {
  return {
    editorRuntime: { detect, launch: vi.fn() } as unknown as EditorRuntime,
    iconStore: EMPTY_ICON_STORE,
    lastOpenedStore: EMPTY_LAST_OPENED_STORE,
    ...overrides,
  }
}

function dynamicEmpty(): () => Promise<readonly DetectedEditor[]> {
  return async () => []
}

type Payload = { error?: OpenError } & Partial<OpenEditorsPayload>

async function invoke(
  method: string,
  deps: EditorsRouteDeps,
  host: string | null = 'localhost:3080',
  localAddress?: string,
): Promise<{ status: number; headers: Record<string, unknown>; payload: Payload }> {
  const { res, snapshot } = makeResponse()
  await makeEditorsRoute(deps).handler(makeRequest(method, host, localAddress), res)
  const { status, headers, body } = snapshot()
  return { status, headers, payload: body === '' ? {} : (JSON.parse(body) as Payload) }
}

describe('· 路由形状（一动作一文件）', () => {
  it('恰一条 exact 路由，path 为共享常量的 editors 端点', () => {
    expect(makeEditorsRoute(makeDeps())).toMatchObject({ kind: 'exact', path: OPEN_IN_EDITOR_API.editors })
    expect(OPEN_IN_EDITOR_API.editors).toBe('/api/dsh-open-in-editor/editors')
  })
})

describe('· 200 两类响应（需求 1.3：未装则不出现，空表合法）', () => {
  it('未装任何内置编辑器 → 200 + 空表，且 cache-control: no-store', async () => {
    const detect = vi.fn(dynamicEmpty())
    const { status, headers, payload } = await invoke('GET', makeDeps(detect))
    expect(status).toBe(200)
    expect(payload).toEqual({ editors: [] })
    expect(payload.error).toBeUndefined()
    expect(headers['cache-control']).toBe('no-store')
    expect(detect).toHaveBeenCalledTimes(1)
  })

  it('装了 Qoder → 200 + 该条目全量五字段透出（id/name/resolved/default/icon 不缺字段）', async () => {
    const detect = vi.fn(async () => INSTALLED)
    const { status, payload } = await invoke('GET', makeDeps(detect))
    expect(status).toBe(200)
    expect(payload as OpenEditorsPayload).toEqual({
      editors: [{ id: 'qoder', name: 'Qoder', resolved: '/usr/local/bin/qoder', default: false, icon: null }],
    })
  })

  it('装了名册全量 → 200 + 35 项按名册顺序逐项透出（载荷上限 35，不再是「至多 1 项」）', async () => {
    const { status, payload } = await invoke('GET', makeDeps(vi.fn(async () => ALL_INSTALLED)))
    expect(status).toBe(200)
    expect(payload).toEqual({
      editors: ALL_INSTALLED.map((entry) => ({ ...entry, default: false, icon: null })),
    })
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.id)).toEqual([...EDITOR_ORDER])
  })

  it('部分已装 → 只出现已解析项，未装项缺席、顺序仍随名册', async () => {
    const installed = new Set(['finder', 'cursor', 'qoder'])
    const partial = ALL_INSTALLED.filter((entry) => installed.has(entry.id))
    const { status, payload } = await invoke('GET', makeDeps(vi.fn(async () => partial)))
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.id)).toEqual(['finder', 'cursor', 'qoder'])
  })

  it('内部形状的 launch / icon 来源不上线：条目恰为五字段，图标只取图标存储结果', async () => {
    const internal = [
      {
        id: 'qoder',
        name: 'qoder',
        resolved: '/usr/local/bin/qoder',
        launch: { command: '/usr/local/bin/qoder', args: [PATH_TOKEN] },
        icon: { kind: 'executable', path: '/usr/local/bin/qoder' },
      },
    ]
    const load = vi.fn(async (): Promise<IconPayload | null> => ({
      bytes: SVG_BYTES,
      contentType: 'image/svg+xml',
    }))
    const detect = vi.fn(async () => internal)
    const { status, payload } = await invoke('GET', makeDeps(detect as unknown as Mock, { iconStore: { load } }))
    expect(status).toBe(200)
    expect(payload).toEqual({
      editors: [{ id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder', default: false, icon: SVG_DATA_URI }],
    })
    // 键集即契约：多一个 launch / icon 来源就是内部形状漏上线。
    expect(Object.keys((payload as OpenEditorsPayload).editors[0] ?? {}).sort()).toEqual([
      'default',
      'icon',
      'id',
      'name',
      'resolved',
    ])
    expect(load).toHaveBeenCalledWith('qoder')
  })

  it('探测抛错 → 空表 200（fail-open，不 500，不落错误信封、不取图）', async () => {
    const detect = vi.fn(async () => {
      throw new Error('resolveExecutable exploded')
    })
    const load = vi.fn(async (): Promise<IconPayload | null> => null)
    const { status, payload } = await invoke('GET', makeDeps(detect, { iconStore: { load } }))
    expect(status).toBe(200)
    expect(payload).toEqual({ editors: [] })
    expect(payload.error).toBeUndefined()
    expect(load).not.toHaveBeenCalled()
  })
})

describe('· 默认项精确匹配（需求 2.1 / 2.2 / 2.3 / 2.8）', () => {
  const THREE: readonly DetectedEditor[] = [
    { id: 'qoder', name: 'qoder', resolved: '/opt/qoder' },
    { id: 'vscode', name: 'vscode', resolved: '/opt/vscode' },
    { id: 'cursor', name: 'cursor', resolved: '/opt/cursor' },
  ]

  it('最近打开标识命中条目 → 仅该条目 default=true，其余 false，条目含全量五字段', async () => {
    const read = vi.fn(async () => 'vscode')
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => THREE, { lastOpenedStore: { ...EMPTY_LAST_OPENED_STORE, read } }),
    )
    expect(status).toBe(200)
    const editors = (payload as OpenEditorsPayload).editors
    expect(editors).toEqual([
      { id: 'qoder', name: 'qoder', resolved: '/opt/qoder', default: false, icon: null },
      { id: 'vscode', name: 'vscode', resolved: '/opt/vscode', default: true, icon: null },
      { id: 'cursor', name: 'cursor', resolved: '/opt/cursor', default: false, icon: null },
    ])
    expect(editors.map((entry) => entry.default)).toEqual([false, true, false])
    expect(Object.keys(editors[0] ?? {}).sort()).toEqual(['default', 'icon', 'id', 'name', 'resolved'])
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('无记录 → 全部 default=false，不回退把首项标为默认', async () => {
    const read = vi.fn(async () => null)
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => THREE, { lastOpenedStore: { ...EMPTY_LAST_OPENED_STORE, read } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.default)).toEqual([false, false, false])
  })

  it('记录不在本次列表 → 全部 default=false', async () => {
    const read = vi.fn(async () => 'zed')
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => THREE, { lastOpenedStore: { ...EMPTY_LAST_OPENED_STORE, read } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.default)).toEqual([false, false, false])
  })

  it('最近打开记录读取抛错 → 降级为无记录（200、全 false、不 5xx、无错误信封）', async () => {
    const read = vi.fn(async () => {
      throw new Error('storage read failed')
    })
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => THREE, { lastOpenedStore: { ...EMPTY_LAST_OPENED_STORE, read } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.default)).toEqual([false, false, false])
    expect(payload.error).toBeUndefined()
  })
})

describe('· 图标内联 data URI（需求 3.1 / 3.2 / 2.8）', () => {
  const TWO: readonly DetectedEditor[] = [
    { id: 'finder', name: 'finder', resolved: '/System/Library/CoreServices/Finder.app' },
    { id: 'qoder', name: 'qoder', resolved: '/Applications/Qoder.app' },
  ]

  it('PNG 与 SVG 图标分别转为 base64 data URI，并逐条目调用图标存储', async () => {
    const load = vi.fn(async (editorId: string): Promise<IconPayload | null> => {
      if (editorId === 'finder') return { bytes: PNG_BYTES, contentType: 'image/png' }
      if (editorId === 'qoder') return { bytes: SVG_BYTES, contentType: 'image/svg+xml' }
      return null
    })
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => TWO, { iconStore: { load } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors).toEqual([
      {
        id: 'finder',
        name: 'finder',
        resolved: '/System/Library/CoreServices/Finder.app',
        default: false,
        icon: PNG_DATA_URI,
      },
      { id: 'qoder', name: 'qoder', resolved: '/Applications/Qoder.app', default: false, icon: SVG_DATA_URI },
    ])
    expect(PNG_DATA_URI.startsWith('data:image/png;base64,')).toBe(true)
    expect(SVG_DATA_URI.startsWith('data:image/svg+xml;base64,')).toBe(true)
    expect(load).toHaveBeenCalledTimes(2)
    expect(load).toHaveBeenCalledWith('finder')
    expect(load).toHaveBeenCalledWith('qoder')
  })

  it('部分条目不可得（null）→ 该条目 icon=null，其余仍内联，200 不 5xx', async () => {
    const load = vi.fn(async (editorId: string): Promise<IconPayload | null> =>
      editorId === 'finder' ? { bytes: PNG_BYTES, contentType: 'image/png' } : null,
    )
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => TWO, { iconStore: { load } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.icon)).toEqual([PNG_DATA_URI, null])
  })

  it('单个图标提取抛错 → 仅该条目 icon=null，其余不受影响，200 无错误信封', async () => {
    const load = vi.fn(async (editorId: string): Promise<IconPayload | null> => {
      if (editorId === 'finder') throw new Error('sips exploded')
      return { bytes: SVG_BYTES, contentType: 'image/svg+xml' }
    })
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => TWO, { iconStore: { load } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.icon)).toEqual([null, SVG_DATA_URI])
    expect(payload.error).toBeUndefined()
  })

  it('图标存储同步抛出异常 → 降级为全部 icon=null，不 5xx', async () => {
    const load = vi.fn((): Promise<IconPayload | null> => {
      throw new Error('sync explode')
    })
    const { status, payload } = await invoke(
      'GET',
      makeDeps(async () => TWO, { iconStore: { load } }),
    )
    expect(status).toBe(200)
    expect((payload as OpenEditorsPayload).editors.map((entry) => entry.icon)).toEqual([null, null])
  })

  it('图标取图按条目并行发起：首项未返回前后项已开始', async () => {
    const started: string[] = []
    let releaseGate!: () => void
    let releasedWithStarts = 0
    const gate = new Promise<void>((resolve) => {
      releaseGate = resolve
    })
    const release = (): void => {
      if (releasedWithStarts === 0) {
        releasedWithStarts = started.length
        releaseGate()
      }
    }
    const load = vi.fn(async (editorId: string): Promise<IconPayload | null> => {
      started.push(editorId)
      if (started.length === TWO.length) release()
      await gate
      return null
    })
    const timer = setTimeout(release, 50)
    const { status } = await invoke(
      'GET',
      makeDeps(async () => TWO, { iconStore: { load } }),
    )
    clearTimeout(timer)
    expect(status).toBe(200)
    expect(releasedWithStarts).toBe(TWO.length)
    expect(started).toHaveLength(TWO.length)
  })
})

describe('· 方法围栏（只接受 GET：其余 405 + allow 头）', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])(
    '%s → 405 + allow: GET，且不触发探测',
    async (method) => {
      const detect = vi.fn(async () => INSTALLED)
      const { status, headers } = await invoke(method, makeDeps(detect))
      expect(status).toBe(405)
      expect(headers.allow).toBe('GET')
      expect(detect).not.toHaveBeenCalled()
    },
  )
})

describe('· 请求信任围栏（Host 非本部署 403）', () => {
  it.each([['rebind.attacker.example:3080'], [null]])('Host %s → 403 loopback-denied，且不触发探测', async (host) => {
    const detect = vi.fn(async () => INSTALLED)
    const { status, payload } = await invoke('GET', makeDeps(detect), host)
    expect(status).toBe(403)
    expect(payload.error).toMatchObject({ code: 'loopback-denied' })
    expect(payload.editors).toBeUndefined()
    expect(detect).not.toHaveBeenCalled()
  })

  it('Host 指向别的内网地址（非本端）→ 403', async () => {
    const { status } = await invoke('GET', makeDeps(), '10.1.2.3:3080', '192.168.31.181')
    expect(status).toBe(403)
  })

  it('Host = 本端监听地址（局域网 bind）→ 200', async () => {
    const { status, payload } = await invoke('GET', makeDeps(), '192.168.31.181:3080', '192.168.31.181')
    expect(status).toBe(200)
    expect(payload).toEqual({ editors: [] })
  })

  it('IPv6 本端地址与 IPv4-mapped 形式同一把尺', async () => {
    const mapped = await invoke('GET', makeDeps(), '192.168.31.181:3080', '::ffff:192.168.31.181')
    expect(mapped.status).toBe(200)
  })

  it('围栏顺序：Host 非法 + 非 GET → 先 403（信任判定先于方法判定）', async () => {
    const { status, payload } = await invoke('POST', makeDeps(), 'rebind.attacker.example:3080')
    expect(status).toBe(403)
    expect(payload.error).toMatchObject({ code: 'loopback-denied' })
  })
})

interface RuntimeOptions {
  existingPaths?: readonly string[]
  developerDirectory?: string | null
  resolve?: (command: string) => Promise<string | null>
  platform?: NodeJS.Platform
}

function makeRealDeps(options: RuntimeOptions = {}): EditorsRouteDeps {
  const existing = new Set(options.existingPaths ?? [])
  return {
    editorRuntime: makeEditorRuntime({} as Context, {
      platform: options.platform ?? 'darwin',
      exists: (path) => existing.has(path),
      developerDirectory: () => options.developerDirectory ?? null,
      resolveExecutable: options.resolve ?? (async () => null),
      home: () => '/home/dsh',
      readDir: async () => [],
      readFile: async () => '',
      run: async () => '',
    }),
    iconStore: EMPTY_ICON_STORE,
    lastOpenedStore: EMPTY_LAST_OPENED_STORE,
  }
}

/** 载荷里的已装 id 列表（顺序即名册顺序）。 */
function editorIdsOf(payload: Payload): string[] {
  return ((payload as OpenEditorsPayload).editors ?? []).map((entry) => String(entry.id))
}

function editorOf(payload: Payload, id: string): BuiltinEditorStatus | undefined {
  return ((payload as OpenEditorsPayload).editors ?? []).find((entry) => String(entry.id) === id)
}

describe('· 已装判定按应用（需求 1.1 / 1.2：命令行可解析也不算已装）', () => {
  it('darwin 只装命令行、未装应用 → 该行不出现在载荷里（`code` 可解析也不算已装）', async () => {
    const { status, payload } = await invoke(
      'GET',
      makeRealDeps({
        platform: 'darwin',
        // 正控：Finder 的系统级应用根命中 → 载荷非空，下面的缺席断言不是「整表空」造成的假通过。
        existingPaths: ['/System/Library/CoreServices/Finder.app'],
        resolve: async (command) => (command === 'code' ? '/usr/local/bin/code' : null),
      }),
    )
    expect(status).toBe(200)
    expect(editorIdsOf(payload)).toContain('finder')
    expect(editorIdsOf(payload)).not.toContain('vscode')
  })

  it('开发者目录指向命令行工具（不以 .app 结尾）→ xcode 不出现在载荷里', async () => {
    const developerDir = '/Library/Developer/CommandLineTools'
    const { status, payload } = await invoke(
      'GET',
      makeRealDeps({
        platform: 'darwin',
        developerDirectory: developerDir,
        existingPaths: [developerDir],
        resolve: async (command) => (command === '/usr/bin/xed' ? command : null),
      }),
    )
    expect(status).toBe(200)
    expect(editorIdsOf(payload)).not.toContain('xcode')
  })
})

describe('· 三平台载荷（需求 1.4 / 5.1：`resolved` 语义按平台）', () => {
  it('darwin 命中应用包 → `resolved` 就是该 bundle 路径（命令行可解析也不改判）', async () => {
    const bundle = '/Applications/Visual Studio Code.app'
    const { status, payload } = await invoke(
      'GET',
      makeRealDeps({
        platform: 'darwin',
        existingPaths: [bundle],
        resolve: async (command) => (command === 'code' ? '/usr/local/bin/code' : null),
      }),
    )
    expect(status).toBe(200)
    expect(editorOf(payload, 'vscode')?.resolved).toBe(bundle)
    expect(editorIdsOf(payload)).not.toContain('explorer')
    expect(editorIdsOf(payload)).not.toContain('filemanager')
  })

  it('win32 命中固定路径 → `resolved` 是可执行路径（不带 `.app` 语义）', async () => {
    const exe = 'C:/Program Files/Microsoft VS Code/Code.exe'
    const { status, payload } = await invoke('GET', makeRealDeps({ platform: 'win32', existingPaths: [exe] }))
    expect(status).toBe(200)
    expect(editorOf(payload, 'vscode')?.resolved).toBe(exe)
    expect(editorIdsOf(payload)).not.toContain('finder')
    expect(editorIdsOf(payload)).not.toContain('iterm')
    expect(editorIdsOf(payload)).not.toContain('filemanager')
  })

  it('linux 命令名解析命中 → `resolved` 是可执行绝对路径', async () => {
    const { status, payload } = await invoke(
      'GET',
      makeRealDeps({
        platform: 'linux',
        resolve: async (command) => (command === 'code' ? '/usr/local/bin/code' : null),
      }),
    )
    expect(status).toBe(200)
    expect(editorOf(payload, 'vscode')?.resolved).toBe('/usr/local/bin/code')
    expect(editorIdsOf(payload)).not.toContain('explorer')
    expect(editorIdsOf(payload)).not.toContain('finder')
  })

  it('载荷条目的键集恒为五字段 {id, name, resolved, default, icon}（线字段不随平台变）', async () => {
    const cases: readonly EditorsRouteDeps[] = [
      makeRealDeps({ platform: 'darwin', existingPaths: ['/Applications/Visual Studio Code.app'] }),
      makeRealDeps({ platform: 'win32', existingPaths: ['C:/Program Files/Microsoft VS Code/Code.exe'] }),
      makeRealDeps({
        platform: 'linux',
        resolve: async (command) => (command === 'code' ? '/usr/local/bin/code' : null),
      }),
    ]
    for (const deps of cases) {
      const { payload } = await invoke('GET', deps)
      const editors = (payload as OpenEditorsPayload).editors
      expect(editors.length).toBeGreaterThan(0)
      for (const entry of editors) {
        expect(Object.keys(entry).sort()).toEqual(['default', 'icon', 'id', 'name', 'resolved'])
        expect(typeof entry.default).toBe('boolean')
        expect(entry.default).toBe(false)
        expect(entry.icon).toBeNull()
      }
    }
  })
})
