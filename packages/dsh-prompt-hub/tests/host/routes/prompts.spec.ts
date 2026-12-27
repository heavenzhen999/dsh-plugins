/**
 * packages/dsh-prompt-hub/tests/host/routes/prompts.spec.ts —— 守卫流水线与错误信封。
 *
 * @module dsh-prompt-hub/tests/host/routes/prompts.spec
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { IncomingMessage, type ServerResponse } from 'node:http'
import net from 'node:net'
import { describe, expect, it, vi } from 'vitest'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import {
  PROMPT_HUB_API,
  PROMPT_HUB_STATUS_BY_CODE,
  promptByIdPath,
  type PromptHubErrorCode,
} from '../../../src/shared/protocol.ts'
import { PromptHubRouteError, makeGuardedRoute, type GuardedDispatch } from '../../../src/host/routes/route-face.ts'
import { chmod, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { makeRoutes, type PromptHubRoutesDeps } from '../../../src/host/routes/index.ts'
import { createPromptService } from '../../../src/host/behaviors/prompt-service.ts'
import { createPromptStore, type PromptStore, type StoreLoadResult } from '../../../src/host/behaviors/store.ts'
import type { PromptEntry } from '../../../src/shared/prompt-entry.ts'

const LOOPBACK_ADDRESS = '127.0.0.1'
const REBIND_HOST = 'rebind.attacker.example:3080'

function makeRequest(
  body: unknown,
  remoteAddress: string = LOOPBACK_ADDRESS,
  raw?: string,
  headers: Record<string, string> = {},
): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  Object.defineProperty(req.socket, 'remoteAddress', { value: remoteAddress })
  req.headers = { host: 'localhost:3080', ...headers }
  if (raw !== undefined) req.push(raw)
  else if (body !== null) req.push(JSON.stringify(body))
  req.push(null)
  return req
}

async function invokeAs(
  route: WebRoute,
  method: string,
  body: unknown,
  url?: string,
): Promise<{ status: number; payload: Payload }> {
  const req = makeRequest(body)
  req.method = method
  if (url !== undefined) req.url = url
  return invoke(route, req)
}

type ResponseStub = ServerResponse & {
  writeHead: ReturnType<typeof vi.fn>
  end: ReturnType<typeof vi.fn>
}

function makeResponse(): ResponseStub {
  return { writeHead: vi.fn(), end: vi.fn() } as unknown as ResponseStub
}

type Payload = Record<string, unknown> & {
  error?: { code?: string; detail?: Record<string, unknown> }
  entries?: unknown[]
  degraded?: string
  path?: string
  entry?: unknown
  removed?: boolean
}

async function invoke(route: WebRoute, req: IncomingMessage): Promise<{ status: number; payload: Payload }> {
  const res = makeResponse()
  await route.handler(req, res)
  const status = res.writeHead.mock.calls[0]?.[0] as number
  const text = res.end.mock.calls[0]?.[0] as string
  return { status, payload: JSON.parse(text) as Payload }
}

function makePromptsRoute(
  overrides: {
    readonly body?: 'object' | 'none'
    readonly shape?: (body: Record<string, unknown>) => boolean
    readonly dispatch?: GuardedDispatch<Record<string, unknown>>
    readonly logError?: (message: string, context: { path: string; stage: string }) => void
  } = {},
): { route: WebRoute; dispatch: ReturnType<typeof vi.fn> } {
  const dispatch = vi.fn(overrides.dispatch ?? (async () => ({ entries: [] })))
  const route = makeGuardedRoute({
    path: PROMPT_HUB_API.prompts,
    ...(overrides.body === undefined ? {} : { body: overrides.body }),
    ...(overrides.shape === undefined ? {} : { shape: overrides.shape }),
    ...(overrides.logError === undefined ? {} : { logError: overrides.logError }),
    dispatch,
  })
  return { route, dispatch }
}

describe('守卫流水线 · 信任围栏', () => {
  it('Host 指向非本端地址的请求打到 /api/dsh-prompt-hub/prompts 得 403 与 loopback-denied 信封', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status, payload } = await invoke(
      route,
      makeRequest({ body: 'hi' }, LOOPBACK_ADDRESS, undefined, { host: REBIND_HOST }),
    )

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('围栏先于 body：Host 指向非本端地址时请求体不被解析，坏 JSON 也不改变 403', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status } = await invoke(route, makeRequest(null, LOOPBACK_ADDRESS, '{ 坏 JSON', { host: REBIND_HOST }))

    expect(status).toBe(403)
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('loopback 地址但 sec-fetch-site: cross-site 的请求仍被围栏拒绝', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status, payload } = await invoke(
      route,
      makeRequest({ body: 'hi' }, LOOPBACK_ADDRESS, undefined, { 'sec-fetch-site': 'cross-site' }),
    )

    expect(status).toBe(403)
    expect(payload).toEqual({ error: { code: 'loopback-denied' } })
    expect(dispatch).not.toHaveBeenCalled()
  })
})

describe('守卫流水线 · JSON body 形状校验', () => {
  it('loopback 下空 body 得 400 body-invalid', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status, payload } = await invoke(route, makeRequest(null))

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('非法 JSON 得 400 body-invalid', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status, payload } = await invoke(route, makeRequest(null, LOOPBACK_ADDRESS, '{ not json'))

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('JSON 数组（非对象体）得 400 body-invalid', async () => {
    const { route, dispatch } = makePromptsRoute()

    const { status } = await invoke(route, makeRequest(['x']))

    expect(status).toBe(400)
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('形状校验不过得 400 body-invalid', async () => {
    const { route, dispatch } = makePromptsRoute({ shape: (body) => typeof body.text === 'string' })

    const { status, payload } = await invoke(route, makeRequest({ text: 42 }))

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('不需要 body 的端点（body: none）在空 body 下照常分派', async () => {
    const { route, dispatch } = makePromptsRoute({ body: 'none' })

    const { status, payload } = await invoke(route, makeRequest(null))

    expect(status).toBe(200)
    expect(payload).toEqual({ entries: [] })
    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch.mock.calls[0]?.[0]).toMatchObject({ body: {}, url: expect.any(URL) })
    const firstCall = dispatch.mock.calls[0]?.[0] as { readonly signal?: unknown } | undefined
    expect(firstCall).toBeDefined()
    expect(firstCall?.signal).toBeInstanceOf(AbortSignal)
  })
})

describe('守卫流水线 · 业务分派与错误信封', () => {
  it('合格请求把已校验 body 与 URL 交给业务，成功载荷按 200 写出', async () => {
    const dispatch = vi.fn(async (input: { body: Readonly<Record<string, unknown>> }) => ({
      entry: { id: 'e1', body: input.body.body },
    }))
    const { route } = makePromptsRoute({ dispatch })

    const { status, payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(status).toBe(200)
    expect(payload).toEqual({ entry: { id: 'e1', body: 'hello' } })
    expect(dispatch).toHaveBeenCalledTimes(1)
  })

  it('业务拒绝（not-found）经满键状态表映射为 404，detail 原样透传', async () => {
    const dispatch = vi.fn(async () => {
      throw new PromptHubRouteError('not-found', { path: '/tmp/prompts.json' })
    })
    const { route } = makePromptsRoute({ dispatch })

    const { status, payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(status).toBe(404)
    expect(payload).toEqual({ error: { code: 'not-found', detail: { path: '/tmp/prompts.json' } } })
  })

  it('业务拒绝（store-write-failed）映射为 500 且 detail 只带结构化字段', async () => {
    const dispatch = vi.fn(async () => {
      throw new PromptHubRouteError('store-write-failed', { path: '/tmp/prompts.json', operation: 'rename' })
    })
    const { route } = makePromptsRoute({ dispatch })

    const { status, payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(status).toBe(500)
    expect(payload.error?.code).toBe('store-write-failed')
    expect(payload.error?.detail).toEqual({ path: '/tmp/prompts.json', operation: 'rename' })
  })

  it('未知异常映射为 500 internal，且响应不含异常原文', async () => {
    const dispatch = vi.fn(async () => {
      throw new Error('provider deepseek/secret-model 抛出的内部细节')
    })
    const { route } = makePromptsRoute({ dispatch })

    const { status, payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(status).toBe(500)
    expect(payload).toEqual({ error: { code: 'internal' } })
    expect(JSON.stringify(payload)).not.toContain('secret-model')
  })

  it('未预期异常的日志只留结构化字段（path/stage/类名），原文既不进响应也不进日志', async () => {
    const logError = vi.fn()
    const dispatch = vi.fn(async () => {
      throw new Error('provider deepseek/secret-model 抛出的内部细节')
    })
    const { route } = makePromptsRoute({ dispatch, logError })

    const { status, payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(logError).toHaveBeenCalledTimes(1)
    expect(logError.mock.calls[0]?.[1]).toEqual({ path: PROMPT_HUB_API.prompts, stage: 'dispatch' })
    const logged = String(logError.mock.calls[0]?.[0])
    // 正向断言：消息必须真的带上端点 / 阶段 / 类名 / 兜底码——空串或半截消息也要红。
    expect(logged).toContain(PROMPT_HUB_API.prompts)
    expect(logged).toContain('stage=dispatch')
    expect(logged).toContain('type=Error')
    expect(logged).toContain('code=internal')
    expect(logged).not.toContain('provider deepseek/secret-model 抛出的内部细节')
    expect(logged).not.toContain('secret-model')
    expect(status).toBe(500)
    expect(payload.error?.code).toBe('internal')
    expect(payload.error?.detail).toBeUndefined()
    expect(JSON.stringify(payload)).not.toContain('secret-model')
  })

  it('detail 为空对象时不写进信封（信封形状固定为 code 或 code + 非空 detail）', async () => {
    const dispatch = vi.fn(async () => {
      throw new PromptHubRouteError('not-found', {})
    })
    const { route } = makePromptsRoute({ dispatch })

    const { payload } = await invoke(route, makeRequest({ body: 'hello' }))

    expect(payload).toEqual({ error: { code: 'not-found' } })
  })
})

describe('协议常量 · 路径与状态码表', () => {
  it('路径常量形态为 /api/dsh-prompt-hub/<action>，id 路径由常量派生而不手拼', () => {
    expect(PROMPT_HUB_API.prompts).toBe('/api/dsh-prompt-hub/prompts')
    expect(promptByIdPath('abc-123')).toBe('/api/dsh-prompt-hub/prompts/abc-123')
    expect(promptByIdPath('a b/c')).toBe('/api/dsh-prompt-hub/prompts/a%20b%2Fc')
  })

  it('状态码映射是满键表，且与设计的状态表逐码一致', () => {
    const expected: readonly (readonly [PromptHubErrorCode, number])[] = [
      ['loopback-denied', 403],
      ['body-invalid', 400],
      ['invalid-entry', 400],
      ['not-found', 404],
      ['store-write-failed', 500],
      ['network', 502],
      ['unknown', 500],
      ['internal', 500],
    ]
    expect(Object.keys(PROMPT_HUB_STATUS_BY_CODE).sort()).toEqual(expected.map(([code]) => code).sort())
    for (const [code, status] of expected) expect(PROMPT_HUB_STATUS_BY_CODE[code]).toBe(status)
  })

  it('src/ 内除 shared/protocol.ts 外不出现 /api/dsh-prompt-hub 字面量（client 与 handler 只引用常量）', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const pkgRoot = resolve(here, '..', '..', '..')
    const srcDir = join(pkgRoot, 'src')
    const allowed = join(srcDir, 'shared', 'protocol.ts')

    const offenders: string[] = []
    for (const file of listSourceFiles(srcDir)) {
      if (file === allowed) continue
      const text = stripComments(readFileSync(file, 'utf8'))
      if (text.includes('/api/dsh-prompt-hub')) offenders.push(relative(pkgRoot, file).split('\\').join('/'))
    }

    expect(offenders).toEqual([])
  })
})

describe('面落点 · 清单与共用助手', () => {
  // 拍平后助手与动作文件同处面根：按文件名排除（迁移前面内助手靠 `shared/` 子目录识别，2.1 起面内只允许文件）。
  const FACE_HELPERS = ['prompt-face.ts', 'route-face.ts'] as const

  it('host/routes/index.ts 只是清单：导出 makeRoutes，且清单导入集合恰等于动作文件集合', async () => {
    const manifest = (await import('../../../src/host/routes/index.ts')) as Record<string, unknown>

    expect(typeof manifest.makeRoutes).toBe('function')
    expect(manifest.makeGuardedRoute).toBeUndefined()
    expect(manifest.writePromptHubError).toBeUndefined()

    const here = dirname(fileURLToPath(import.meta.url))
    const routesDir = resolve(here, '..', '..', '..', 'src', 'host', 'routes')
    const actionFiles = readdirSync(routesDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.ts') && entry.name !== 'index.ts')
      .map((entry) => entry.name)
      .filter((name) => !(FACE_HELPERS as readonly string[]).includes(name))
      .sort()
    const manifestText = stripComments(readFileSync(join(routesDir, 'index.ts'), 'utf8'))
    const imported = [...manifestText.matchAll(/from\s+'\.\/([^']+)'/gu)]
      .map((match) => match[1] ?? '')
      .filter((item) => !(FACE_HELPERS as readonly string[]).includes(item))
      .sort()

    expect(imported).toEqual(actionFiles)
  })

  it('host/routes/ 面内平铺不建 barrel（面内助手落面根）', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const routesDir = resolve(here, '..', '..', '..', 'src', 'host', 'routes')

    expect(existsSync(join(routesDir, 'route-face.ts'))).toBe(true)
    expect(readdirSync(routesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())).toEqual([])
  })
})

function makeFakeStore(
  options: {
    readonly entries?: readonly PromptEntry[]
    readonly load?: StoreLoadResult
    readonly fail?: Error
  } = {},
): PromptStore & { readonly saved: () => readonly PromptEntry[]; readonly saveCalls: () => number } {
  let entries: readonly PromptEntry[] = [...(options.entries ?? [])]
  let saveCalls = 0
  return {
    filePath: '/tmp/dsh-prompt-hub-test/prompts.json',
    load: async () => options.load ?? { kind: 'ok', entries },
    save: async (next) => {
      if (options.fail !== undefined) throw options.fail
      saveCalls += 1
      entries = [...next]
    },
    saved: () => entries,
    saveCalls: () => saveCalls,
  }
}

function makeEntry(id: string, body: string, updatedAt: string, tags: readonly string[] = []): PromptEntry {
  return { id, title: id, body, tags, createdAt: updatedAt, updatedAt }
}

function makeDeps(store: PromptStore): PromptHubRoutesDeps {
  return { promptService: createPromptService({ store }), store }
}

function routeFor(deps: PromptHubRoutesDeps, kind: 'exact' | 'prefix'): WebRoute | undefined {
  return makeRoutes(deps).routes.find((route) => route.kind === kind && route.path === PROMPT_HUB_API.prompts)
}

describe('词库端点 · GET /prompts', () => {
  it('数据面正常时只回 entries（按 updatedAt 降序），不带 degraded / path', async () => {
    const store = makeFakeStore({
      entries: [makeEntry('old', '旧', '2026-11-13T10:00:00.000Z'), makeEntry('new', '新', '2026-11-13T11:00:00.000Z')],
    })
    const route = routeFor(makeDeps(store), 'exact')
    expect(route, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(route as WebRoute, 'GET', null)

    expect(status).toBe(200)
    expect((payload.entries ?? []).map((item) => (item as { id?: string }).id)).toEqual(['new', 'old'])
    expect(payload.degraded).toBeUndefined()
    expect(payload.path).toBeUndefined()
  })

  it('数据文件缺失时回 degraded: missing 与 path（需求 8.3）', async () => {
    const load: StoreLoadResult = { kind: 'missing', entries: [], path: '/tmp/dsh/prompt-hub/prompts.json' }
    const route = routeFor(makeDeps(makeFakeStore({ load })), 'exact')
    expect(route, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(route as WebRoute, 'GET', null)

    expect(status).toBe(200)
    expect(payload).toEqual({ entries: [], degraded: 'missing', path: '/tmp/dsh/prompt-hub/prompts.json' })
  })

  it('数据文件损坏时回 degraded: corrupt 与 path（需求 8.4）', async () => {
    const load: StoreLoadResult = { kind: 'corrupt', entries: [], path: '/tmp/dsh/prompt-hub/prompts.json' }
    const route = routeFor(makeDeps(makeFakeStore({ load })), 'exact')
    expect(route, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(route as WebRoute, 'GET', null)

    expect(status).toBe(200)
    expect(payload).toEqual({ entries: [], degraded: 'corrupt', path: '/tmp/dsh/prompt-hub/prompts.json' })
  })
})

describe('词库端点 · POST /prompts', () => {
  it('创建成功后 GET 能读到同一 id（需求 4.1、4.2）', async () => {
    const store = makeFakeStore()
    const collection = routeFor(makeDeps(store), 'exact')
    expect(collection, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    const created = await invokeAs(collection as WebRoute, 'POST', {
      title: '摘要',
      body: '第一行\n第二行',
      tags: '写作, 摘要',
    })
    expect(created.status).toBe(200)
    const entry = created.payload.entry as { id?: string; body?: string; tags?: readonly string[] }
    expect(typeof entry.id).toBe('string')
    expect(entry.tags).toEqual(['写作', '摘要'])

    const listed = await invokeAs(collection as WebRoute, 'GET', null)
    expect(listed.status).toBe(200)
    expect((listed.payload.entries ?? []).map((item) => (item as { id?: string }).id)).toEqual([entry.id])
    expect(store.saved().map((item) => item.id)).toEqual([entry.id])
  })

  it('body 形状非法（缺必填 body 字段）得 400 body-invalid，且不触发写入（需求 4.1）', async () => {
    const store = makeFakeStore()
    const collection = routeFor(makeDeps(store), 'exact')
    expect(collection, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(collection as WebRoute, 'POST', { title: '只有标题' })

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(store.saveCalls()).toBe(0)
  })

  it('写失败回 500 store-write-failed，且原文件内容仍在、响应不含用户正文（需求 8.6）', async () => {
    const sandbox = await mkdtemp(join(tmpdir(), 'dsh-prompt-hub-routes-'))
    const dataDir = join(sandbox, 'prompt-hub')
    const dataFile = join(dataDir, 'prompts.json')
    const store = createPromptStore({ filePath: dataFile })
    await store.save([makeEntry('kept', '原有内容', '2026-11-13T10:00:00.000Z')])
    const before = await readFile(dataFile, 'utf8')

    const collection = routeFor(makeDeps(store), 'exact')
    expect(collection, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()

    let status = 0
    let payload: Payload = {}
    // 只读目录让临时文件创建失败：写失败必须成为 500，而不是静默成功或覆盖旧文件。
    await chmod(dataDir, 0o500)
    try {
      const result = await invokeAs(collection as WebRoute, 'POST', { title: '新条目', body: '用户新正文-不许丢' })
      status = result.status
      payload = result.payload
    } finally {
      await chmod(dataDir, 0o700).catch(() => {})
    }

    expect(status).toBe(500)
    expect(payload.error?.code).toBe('store-write-failed')
    expect(payload.error?.detail?.path).toBe(dataFile)
    expect(JSON.stringify(payload)).not.toContain('用户新正文-不许丢')
    expect(await readFile(dataFile, 'utf8')).toBe(before)

    await rm(sandbox, { recursive: true, force: true })
  })
})

describe('词库端点 · PATCH /prompts/:id', () => {
  it('更新既有条目的正文与标签并刷新 updatedAt（需求 4.3）', async () => {
    const store = makeFakeStore({ entries: [makeEntry('e1', '旧正文', '2026-11-13T10:00:00.000Z', ['旧'])] })
    const item = routeFor(makeDeps(store), 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(
      item as WebRoute,
      'PATCH',
      { body: '新正文', tags: '新, 标签' },
      promptByIdPath('e1'),
    )

    expect(status).toBe(200)
    const entry = payload.entry as { id?: string; body?: string; tags?: readonly string[]; updatedAt?: string }
    expect(entry.id).toBe('e1')
    expect(entry.body).toBe('新正文')
    expect(entry.tags).toEqual(['新', '标签'])
    expect(Date.parse(entry.updatedAt ?? '')).toBeGreaterThan(Date.parse('2026-11-13T10:00:00.000Z'))
    expect(store.saved().find((candidate) => candidate.id === 'e1')?.body).toBe('新正文')
  })

  it('未知 id 得 404 not-found，且不落盘（更新不创建新条目）', async () => {
    const store = makeFakeStore()
    const item = routeFor(makeDeps(store), 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(
      item as WebRoute,
      'PATCH',
      { body: '任意正文' },
      promptByIdPath('does-not-exist'),
    )

    expect(status).toBe(404)
    expect(payload).toEqual({ error: { code: 'not-found' } })
    expect(store.saveCalls()).toBe(0)
  })

  it('body 形状非法（title 非字符串）得 400 body-invalid，且服务未被调用', async () => {
    const store = makeFakeStore({ entries: [makeEntry('e1', '旧正文', '2026-11-13T10:00:00.000Z')] })
    const item = routeFor(makeDeps(store), 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(item as WebRoute, 'PATCH', { title: 42 }, promptByIdPath('e1'))

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(store.saveCalls()).toBe(0)
  })
})

describe('词库端点 · DELETE /prompts/:id', () => {
  it('删除既有条目后回 { removed: true }，列表不再含该 id（需求 4.4）', async () => {
    const store = makeFakeStore({
      entries: [
        makeEntry('gone', '要删的', '2026-11-13T10:00:00.000Z'),
        makeEntry('kept', '保留的', '2026-11-13T09:00:00.000Z'),
      ],
    })
    const deps = makeDeps(store)
    const item = routeFor(deps, 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(item as WebRoute, 'DELETE', null, promptByIdPath('gone'))

    expect(status).toBe(200)
    expect(payload).toEqual({ removed: true })

    const collection = routeFor(deps, 'exact')
    expect(collection, 'GET/POST 集合端点（exact /prompts）未进 routes 清单').toBeDefined()
    const listed = await invokeAs(collection as WebRoute, 'GET', null)
    expect((listed.payload.entries ?? []).map((candidate) => (candidate as { id?: string }).id)).toEqual(['kept'])
  })

  it('未知 id 得 404 not-found（删除不可恢复，重复删除只能是 404）', async () => {
    const store = makeFakeStore()
    const item = routeFor(makeDeps(store), 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(item as WebRoute, 'DELETE', null, promptByIdPath('gone'))

    expect(status).toBe(404)
    expect(payload).toEqual({ error: { code: 'not-found' } })
    expect(store.saveCalls()).toBe(0)
  })
})

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const absolute = join(dir, entry.name)
    if (entry.isDirectory()) return listSourceFiles(absolute)
    return /\.(ts|tsx)$/u.test(entry.name) ? [absolute] : []
  })
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/(^|[^:])\/\/.*$/gmu, '$1')
}

describe('守卫流水线 · 补测：超限 body / none 端点 / 非法编码 id', () => {
  it('超过 64 KiB 的 JSON 体被拒为 400 body-invalid，业务分派不被调用（上限守卫兜住 413 语义）', async () => {
    const { route, dispatch } = makePromptsRoute()
    const oversized = JSON.stringify({ body: 'x'.repeat(70 * 1024) })
    const req = makeRequest(null, LOOPBACK_ADDRESS, oversized)
    req.method = 'POST'

    const { status, payload } = await invoke(route, req)

    expect(status).toBe(400)
    expect(payload).toEqual({ error: { code: 'body-invalid' } })
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('body: none 的端点在带坏 JSON body 时仍照常分派，body 恒为 {}', async () => {
    const { route, dispatch } = makePromptsRoute({ body: 'none' })
    const req = makeRequest(null, LOOPBACK_ADDRESS, '{ not json')
    req.method = 'DELETE'

    const { status } = await invoke(route, req)

    expect(status).toBe(200)
    expect(dispatch).toHaveBeenCalledOnce()
    expect(dispatch.mock.calls[0]?.[0]).toMatchObject({ body: {} })
  })

  it('id 段含非法百分号编码时按空 id 走「未知 id → 404 not-found」，路由层不另造错误码', async () => {
    const store = makeFakeStore()
    const item = routeFor(makeDeps(store), 'prefix')
    expect(item, 'PATCH/DELETE 单条端点（prefix /prompts/:id）未进 routes 清单').toBeDefined()

    const { status, payload } = await invokeAs(
      item as WebRoute,
      'PATCH',
      { body: '任意正文' },
      `${PROMPT_HUB_API.prompts}/%E0%A4%A`,
    )

    expect(status).toBe(404)
    expect(payload).toEqual({ error: { code: 'not-found' } })
    expect(store.saveCalls()).toBe(0)
  })
})
