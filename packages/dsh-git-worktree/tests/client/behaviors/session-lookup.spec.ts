// @vitest-environment jsdom
/**
 * session-lookup.spec.ts —— client `worktreeSessionLookup` 服务：契约、装配与替身纪律。
 * 本文件**不得**出现 `rejects` 断言（恒 resolve、绝不 reject）。
 */
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { SettingsFormScope, SettingsFormScopeSnapshot } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  WORKTREE_SESSION_LOOKUP_SERVICE,
  createWorktreeSessionLookup,
  fetchLookupPath,
  type WorktreeSessionLookupFace,
} from '../../../src/client/behaviors/session-lookup.ts'
import { GIT_WORKTREE_API } from '../../../src/shared/protocol.ts'
import { apply, type WorktreeClientContext } from '../../../src/client/index.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function rawResponse(text: string, status = 200): Response {
  return new Response(text, { status, headers: { 'content-type': 'text/plain' } })
}

function installFetch(
  impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(impl)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function initOf(fetchMock: ReturnType<typeof vi.fn>): RequestInit {
  return fetchMock.mock.calls[0]![1] as RequestInit
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('06 · session-lookup · 契约类断言', () => {
  it('exposes the frozen service name literal', () => {
    expect(WORKTREE_SESSION_LOOKUP_SERVICE).toBe('worktreeSessionLookup')
  })

  it('face has exactly one pathOf function member', () => {
    const face = createWorktreeSessionLookup()
    expect(Object.keys(face)).toEqual(['pathOf'])
    expect(typeof face.pathOf).toBe('function')
  })

  it('createWorktreeSessionLookup returns a fresh object each call (no module state)', () => {
    expect(createWorktreeSessionLookup()).not.toBe(createWorktreeSessionLookup())
  })
})

describe('session-lookup · 命令类断言（场景表）', () => {
  it('S1 POSTs the lookup route with the exact body and resolves the path', async () => {
    const fetchMock = installFetch(async () =>
      jsonResponse({
        result: { isWorktree: true, path: '/repo/.dsh/worktree/login' },
      }),
    )

    await expect(createWorktreeSessionLookup().pathOf('sess-1')).resolves.toBe('/repo/.dsh/worktree/login')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBe(GIT_WORKTREE_API.lookup)
    const init = initOf(fetchMock)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json' })
    expect(init.body).toBe('{"sessionId":"sess-1"}')
  })

  it('S2 isWorktree:false + path:null → resolves null', async () => {
    installFetch(async () => jsonResponse({ result: { isWorktree: false, path: null } }))
    await expect(fetchLookupPath('sess-2')).resolves.toBeNull()
  })

  it.each([
    ['empty path', { result: { isWorktree: true, path: '' } }],
    ['blank path', { result: { isWorktree: true, path: '   ' } }],
    ['path missing', { result: { isWorktree: true } }],
    ['path not a string', { result: { isWorktree: true, path: 42 } }],
  ])('S3 %s → resolves null', async (_name, body) => {
    installFetch(async () => jsonResponse(body))
    await expect(fetchLookupPath('sess-3')).resolves.toBeNull()
  })

  it.each([
    ['{}', {}],
    ['{result:null}', { result: null }],
    ['{result:{}}', { result: {} }],
    ['{result:{isWorktree:false}}', { result: { isWorktree: false } }],
  ])('S4 body %s → resolves null', async (_name, body) => {
    installFetch(async () => jsonResponse(body))
    await expect(fetchLookupPath('sess-4')).resolves.toBeNull()
  })

  it('S5 unparseable JSON body → resolves null (json() rejects)', async () => {
    installFetch(async () => rawResponse('<html>not json</html>'))
    await expect(fetchLookupPath('sess-5')).resolves.toBeNull()
  })

  it.each([500, 404])('S6 status %i → resolves null without parsing the error envelope', async (status) => {
    installFetch(async () => jsonResponse({ error: { code: 'INTERNAL' } }, status))
    await expect(fetchLookupPath('sess-6')).resolves.toBeNull()
  })

  it.each([
    ['TypeError', new TypeError('Failed to fetch')],
    ['AbortError', Object.assign(new Error('aborted'), { name: 'AbortError' })],
    ['plain Error', new Error('boom')],
  ])('S7 fetch rejects with %s → resolves null', async (_name, err) => {
    installFetch(async () => {
      throw err
    })
    await expect(fetchLookupPath('sess-7')).resolves.toBeNull()
  })

  it.each([
    ['empty string', ''],
    ['undefined', undefined],
    ['null', null],
    ['number', 123],
    ['object', { sessionId: 'x' }],
  ])('S8 non-string sessionId (%s) → resolves null and never calls fetch', async (_name, input) => {
    const fetchMock = installFetch(async () => jsonResponse({ result: { isWorktree: true, path: '/x' } }))
    await expect(createWorktreeSessionLookup().pathOf(input as unknown as string)).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('S9 failures are never cached: three calls → three real requests', async () => {
    const fetchMock = installFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    const face = createWorktreeSessionLookup()
    await expect(face.pathOf('sess-9')).resolves.toBeNull()
    await expect(face.pathOf('sess-9')).resolves.toBeNull()
    await expect(face.pathOf('sess-9')).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('S9b successes are never cached either: three calls → three real requests', async () => {
    const fetchMock = installFetch(async () => jsonResponse({ result: { isWorktree: true, path: '/once' } }))
    const face = createWorktreeSessionLookup()
    await expect(face.pathOf('sess-9b')).resolves.toBe('/once')
    await expect(face.pathOf('sess-9b')).resolves.toBe('/once')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('S11 lookup route absent (404 from an unwired host) → resolves null', async () => {
    installFetch(async () => new Response('Not Found', { status: 404 }))
    await expect(fetchLookupPath('sess-11')).resolves.toBeNull()
  })

  it('S12 可选取消信号透传到请求 init', async () => {
    const controller = new AbortController()
    const fetchMock = installFetch(async () =>
      jsonResponse({ result: { isWorktree: true, path: '/repo/.dsh/worktree/login' } }),
    )
    await expect(fetchLookupPath('sess-12', controller.signal)).resolves.toBe('/repo/.dsh/worktree/login')
    expect(initOf(fetchMock).signal).toBe(controller.signal)
  })

  it('S13 请求在途时取消不再等待结果，解析为 null 且信号可按取消检查', async () => {
    const controller = new AbortController()
    installFetch(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal
          if (signal === undefined || signal === null) return
          signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
        }),
    )
    const pending = fetchLookupPath('sess-13', controller.signal)
    controller.abort()
    const raced = await Promise.race([
      pending.then((value) => ({ status: 'resolved' as const, value })),
      new Promise<{ status: 'timeout' }>((resolve) => {
        setTimeout(() => {
          resolve({ status: 'timeout' })
        }, 50)
      }),
    ])
    expect(raced).toEqual({ status: 'resolved', value: null })
    expect(() => controller.signal.throwIfAborted()).toThrow()
  })

  it('S14 已取消的信号解析为 null', async () => {
    const controller = new AbortController()
    controller.abort()
    installFetch((_input, init) => {
      if (init?.signal?.aborted === true) {
        return Promise.reject(new DOMException('Aborted', 'AbortError'))
      }
      return Promise.resolve(jsonResponse({ result: { isWorktree: true, path: '/late' } }))
    })
    await expect(fetchLookupPath('sess-14', controller.signal)).resolves.toBeNull()
  })

  it('S15 响应返回前取消仍解析为 null', async () => {
    const controller = new AbortController()
    installFetch(async () => jsonResponse({ result: { isWorktree: true, path: '/late' } }))
    const pending = fetchLookupPath('sess-15', controller.signal)
    controller.abort()
    await expect(pending).resolves.toBeNull()
  })

  it('never writes to console on any failure path (fail-open discipline)', async () => {
    const spies = [
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ]
    installFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(fetchLookupPath('sess-quiet')).resolves.toBeNull()
    installFetch(async () => jsonResponse({ result: { isWorktree: true, path: '' } }))
    await expect(fetchLookupPath('sess-quiet')).resolves.toBeNull()
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })
})

function fakeSlots(): WorktreeClientContext['slots'] {
  return {
    spec: () => undefined,
    inject: () => () => {},
    register: () => () => {},
  }
}

function fakeLocale(): WorktreeClientContext['locale'] {
  return { register: () => () => {}, bind: () => (key: string) => key }
}

function fakeSessions(): WorktreeClientContext['sessions'] {
  return {
    list: { getSnapshot: () => ({ ids: [], byId: {} }) },
    binding: () => ({ session: { command: async () => ({ ok: true, value: { matched: false } }) } }),
    fork: async () => '',
  }
}

function fakeUiWorkspace(): WorktreeClientContext['uiWorkspace'] {
  return { openWorkspace: async () => {}, openSession: () => {} }
}

function fakeWorkspaces(): WorktreeClientContext['workspaces'] {
  return { list: { getSnapshot: () => ({ items: [] }) } }
}

/** `configForms` 替身：`get` 恒交回同一实例；类型面收在 `SettingsFormScope<never>`（`never` 可赋给任何 `T | undefined`），
 * 写成 `Record<string, unknown>` 会撞 TS2322。 */
function fakeConfigForms(): NonNullable<WorktreeClientContext['configForms']> {
  const scope: SettingsFormScope<never> = {
    getSnapshot: () => {
      const snapshot: SettingsFormScopeSnapshot<never> = {
        status: 'ready',
        base: undefined,
        user: undefined,
        writable: true,
        revision: 1,
        value: undefined,
      }
      return Object.assign(snapshot, { value: {} })
    },
    subscribe: () => () => {},
    mutate: async () => true,
  }
  return { get: () => scope }
}

function clientFaceOf(
  ctx: Context,
  services: Pick<WorktreeClientContext, 'locale' | 'slots' | 'sessions' | 'workspaces' | 'configForms' | 'uiWorkspace'>,
): WorktreeClientContext {
  return {
    effect: ctx.effect.bind(ctx),
    get: ctx.get.bind(ctx),
    provide: ctx.provide.bind(ctx),
    ...services,
  }
}

async function mountClient(): Promise<{ root: Context; fiber: ReturnType<Context['plugin']> }> {
  const root = new Context()
  const slots = fakeSlots()
  const locale = fakeLocale()
  const sessions = fakeSessions()
  const workspaces = fakeWorkspaces()
  const configForms = fakeConfigForms()
  const uiWorkspace = fakeUiWorkspace()
  await root.plugin({ name: 'fake-slots', inject: [], apply: (ctx: Context) => ctx.provide('slots', slots) })
  await root.plugin({ name: 'fake-locale', inject: [], apply: (ctx: Context) => ctx.provide('locale', locale) })
  await root.plugin({ name: 'fake-sessions', inject: [], apply: (ctx: Context) => ctx.provide('sessions', sessions) })
  await root.plugin({
    name: 'fake-workspaces',
    inject: [],
    apply: (ctx: Context) => ctx.provide('workspaces', workspaces),
  })
  await root.plugin({
    name: 'fake-settings',
    inject: [],
    apply: (ctx: Context) => ctx.provide('configForms', configForms),
  })
  await root.plugin({
    name: 'fake-ui-workspace',
    inject: [],
    apply: (ctx: Context) => ctx.provide('uiWorkspace', uiWorkspace),
  })
  const fiber = root.plugin({
    name: 'dsh-git-worktree',
    inject: ['slots', 'locale', 'sessions', 'workspaces', 'configForms', 'uiWorkspace'],
    apply: (ctx: Context) =>
      apply(clientFaceOf(ctx, { slots, locale, sessions, workspaces, configForms, uiWorkspace })),
  })
  return { root, fiber }
}

async function mountConsumer(
  root: Context,
  observed: { face?: unknown; threw?: unknown },
): Promise<ReturnType<Context['plugin']>> {
  const fiber = root.plugin({
    name: 'fake-consumer',
    inject: [WORKTREE_SESSION_LOOKUP_SERVICE],
    apply: (ctx: Context) => {
      try {
        observed.face = ctx.get(WORKTREE_SESSION_LOOKUP_SERVICE)
      } catch (error) {
        observed.threw = error
      }
    },
  })
  return fiber
}

describe('06 · session-lookup · 装配类断言（真 cordis 树跨 fiber）', () => {
  it('fiber A apply → 对端 fiber ctx.get resolves the face with a callable pathOf', async () => {
    const { root } = await mountClient()
    const observed: { face?: unknown; threw?: unknown } = {}
    await mountConsumer(root, observed)

    expect(observed.threw).toBeUndefined()
    const face = observed.face as WorktreeSessionLookupFace | undefined
    expect(face).toBeDefined()
    expect(typeof face!.pathOf).toBe('function')

    const fetchMock = installFetch(async () =>
      jsonResponse({ result: { isWorktree: true, path: '/repo/.dsh/worktree/login' } }),
    )
    await expect(face!.pathOf('sess-a')).resolves.toBe('/repo/.dsh/worktree/login')
    expect(fetchMock.mock.calls[0]![0]).toBe(GIT_WORKTREE_API.lookup)

    await root.fiber.dispose()
  })

  it('service provider absent → consumer ctx.get returns undefined and nothing throws (fail-open)', async () => {
    const root = new Context()
    const observed: { face?: unknown; threw?: unknown } = {}
    await mountConsumer(root, observed)

    expect(observed.threw).toBeUndefined()
    expect(observed.face).toBeUndefined()

    await root.fiber.dispose()
  })

  it('apply 只 provide 不 get：装配期不解析对端，服务仍可被对端 fiber 取到', async () => {
    const { root } = await mountClient()
    const observed: { face?: unknown; threw?: unknown } = {}
    await mountConsumer(root, observed)

    expect(observed.threw).toBeUndefined()
    const face = observed.face as WorktreeSessionLookupFace | undefined
    expect(face).toBeDefined()
    expect(typeof face!.pathOf).toBe('function')

    await root.fiber.dispose()
  })
})
