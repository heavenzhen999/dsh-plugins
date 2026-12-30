/**
 * `editors-api` 契约类断言：列表载荷校验、非空缓存、强制刷新探测与打开成功后的默认标记同步。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OPEN_IN_EDITOR_API } from '../../../../src/shared/protocol.ts'
import {
  listInstalledEditors,
  openEditor,
  refreshInstalledEditors,
  resetEditorsApiCache,
} from '../../../../src/client/components/menu/editors-api.ts'

function okEditors(editors: unknown[]): Response {
  return { ok: true, status: 200, json: async () => ({ editors }) } as unknown as Response
}

function okOpen(): Response {
  return { ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response
}

function nonOk(status: number, body: unknown = {}): Response {
  return { ok: false, status, json: async () => body } as unknown as Response
}

function stubFetch(
  responses: Array<Response | (() => Promise<Response>)>,
): Array<{ url: string; init: RequestInit | undefined }> {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string | URL, init?: RequestInit) => {
      calls.push({ url: String(url), init })
      const next = responses.shift()
      if (next === undefined) throw new Error('unexpected fetch call')
      return Promise.resolve(typeof next === 'function' ? next() : next)
    }),
  )
  return calls
}

interface EditorEntry {
  id: string
  name: string
  resolved: string
  default: boolean
  icon: string | null
}

function entry(id: string, overrides: Partial<EditorEntry> = {}): EditorEntry {
  return {
    id,
    name: id,
    resolved: `/usr/local/bin/${id}`,
    default: false,
    icon: null,
    ...overrides,
  }
}

const DATA_URI = 'data:image/png;base64,iVBORw0KGgo='

beforeEach(() => {
  resetEditorsApiCache()
  vi.unstubAllGlobals()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('5.1 · menu/editors-api · 本包两条路由（契约类）', () => {
  it('探测与打开分别钉本包两条路径字面量', () => {
    expect(OPEN_IN_EDITOR_API.editors).toBe('/api/dsh-open-in-editor/editors')
    expect(OPEN_IN_EDITOR_API.openEditor).toBe('/api/dsh-open-in-editor/open-editor')
  })

  it('data 面仅探测与打开两条路由：各发一次，路径全部落在本包两条路径', async () => {
    const calls = stubFetch([okEditors([entry('qoder')]), okOpen()])
    await listInstalledEditors()
    await openEditor('qoder', '/ws/a')
    expect(calls.map((call) => call.url)).toEqual([OPEN_IN_EDITOR_API.editors, OPEN_IN_EDITOR_API.openEditor])
  })
})

describe('2.1–2.3 · menu/editors-api · listInstalledEditors 载荷校验', () => {
  it('合法条目保留新字段：字符串名称/启动目标、布尔 default、字符串或 null 的 icon', async () => {
    const payload = [
      entry('qoder'),
      entry('vscode', { default: true, icon: DATA_URI }),
      entry('cursor', { name: 'Cursor', resolved: '/Applications/Cursor.app', default: false, icon: null }),
      entry('zed', { icon: 'data:image/svg+xml;base64,PHN2Zz4=' }),
    ]
    stubFetch([okEditors(payload)])
    await expect(listInstalledEditors()).resolves.toEqual(payload)
  })

  it('非法条目丢弃：未知 id、字段类型不符、default 非布尔、icon 非 string|null', async () => {
    const valid = entry('qoder', { default: true, icon: DATA_URI })
    stubFetch([
      okEditors([
        valid,
        { ...entry('vscode'), default: 'true' },
        { ...entry('cursor'), default: undefined },
        { ...entry('zed'), icon: 42 },
        { ...entry('ghostty'), icon: { src: DATA_URI } },
        { ...entry('kitty'), name: 7 },
        { ...entry('terminal'), resolved: null },
        { id: 'not-in-roster', name: 'x', resolved: '/x', default: false, icon: null },
        { id: 'qoder', name: 'qoder', resolved: '/usr/local/bin/qoder' },
        7,
      ]),
    ])
    await expect(listInstalledEditors()).resolves.toEqual([valid])
  })

  it('非法条目过滤后全空按空表处理：返回 [] 且不写缓存', async () => {
    const calls = stubFetch([
      okEditors([
        { ...entry('qoder'), default: 'false' },
        { id: 'not-in-roster', name: 'x', resolved: '/x', default: false, icon: null },
      ]),
      okEditors([entry('qoder', { default: true, icon: DATA_URI })]),
    ])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder', { default: true, icon: DATA_URI })])
    expect(calls).toHaveLength(2)
  })

  it('过滤后的非空结果写入缓存：再次调用不再发请求并保留过滤结果', async () => {
    const calls = stubFetch([
      okEditors([entry('qoder'), entry('vscode', { default: true, icon: DATA_URI }), { ...entry('zed'), icon: 1 }]),
    ])
    const expected = [entry('qoder'), entry('vscode', { default: true, icon: DATA_URI })]
    await expect(listInstalledEditors()).resolves.toEqual(expected)
    await expect(listInstalledEditors()).resolves.toEqual(expected)
    expect(calls).toHaveLength(1)
  })

  it('失败（非 2xx / 网络错 / 非法 JSON）返回 [] 且不写缓存（可重试）', async () => {
    stubFetch([
      nonOk(500),
      () => Promise.reject(new Error('network down')),
      {
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('not json')
        },
      } as unknown as Response,
      okEditors([entry('qoder')]),
    ])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
  })
})

describe('5.1 · menu/editors-api · listInstalledEditors', () => {
  it('成功：GET 探测路由带 accept: application/json，返回编辑器数组', async () => {
    const calls = stubFetch([okEditors([entry('qoder'), entry('vscode')])])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('vscode')])
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe(OPEN_IN_EDITOR_API.editors)
    expect(calls[0]!.init?.headers).toEqual({ accept: 'application/json' })
  })

  it('名册外 id / 非字符串字段按口径丢弃，空表是合法值', async () => {
    stubFetch([
      okEditors([
        entry('qoder'),
        { id: 'not-in-roster', name: 'x', resolved: '/x', default: false, icon: null },
        { id: 'vscode' },
        7,
      ]),
    ])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    resetEditorsApiCache()
    stubFetch([okEditors([])])
    await expect(listInstalledEditors()).resolves.toEqual([])
  })

  it('非数组载荷（形状不符）按空表处理', async () => {
    stubFetch([{ ok: true, status: 200, json: async () => ({ editors: 'nope' }) } as unknown as Response])
    await expect(listInstalledEditors()).resolves.toEqual([])
  })

  it('全败返回空表 → 不写缓存，下一次调用重新发请求（需求 4.2）', async () => {
    const calls = stubFetch([nonOk(500), () => Promise.reject(new Error('network down'))])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([])
    expect(calls).toHaveLength(2)
  })

  it('成功但空表 → 同样不写缓存，下一次调用重新发请求', async () => {
    const calls = stubFetch([okEditors([]), okEditors([entry('qoder')])])
    await expect(listInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('非空结果 → 第二次调用不再发请求', async () => {
    const calls = stubFetch([okEditors([entry('qoder')])])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(1)
  })

  it('卸载某编辑器后刷新（缓存重置）→ 该行不再出现', async () => {
    const calls = stubFetch([okEditors([entry('qoder'), entry('cursor')]), okEditors([entry('qoder')])])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    resetEditorsApiCache() // 刷新页面：模块级缓存清空，下次打开菜单重新探测
    const after = await listInstalledEditors()
    expect(after.map((editor) => editor.id)).not.toContain('cursor')
    expect(after).toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('并发调用共享同一次请求（单飞）', async () => {
    const calls = stubFetch([okEditors([entry('qoder')])])
    const [a, b] = await Promise.all([listInstalledEditors(), listInstalledEditors()])
    expect(a).toEqual([entry('qoder')])
    expect(b).toEqual([entry('qoder')])
    expect(calls).toHaveLength(1)
  })

  it('调用方 signal 只作用于本次等待：abort → 本次得 []，不取消共享请求、不污染缓存', async () => {
    let release: ((value: Response) => void) | undefined
    stubFetch([
      () =>
        new Promise<Response>((resolve) => {
          release = resolve
        }),
    ])
    const controller = new AbortController()
    const pending = listInstalledEditors(controller.signal)
    const shared = listInstalledEditors()
    controller.abort()
    await expect(pending).resolves.toEqual([])
    release?.(okEditors([entry('qoder')]))
    await expect(shared).resolves.toEqual([entry('qoder')])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
  })

  it('已 aborted 的 signal 直接得 []，不发也不等', async () => {
    const controller = new AbortController()
    controller.abort()
    stubFetch([okEditors([entry('qoder')])])
    await expect(listInstalledEditors(controller.signal)).resolves.toEqual([])
  })

  it('resetEditorsApiCache 后重新探测', async () => {
    const calls = stubFetch([okEditors([entry('qoder')]), okEditors([entry('qoder'), entry('cursor')])])
    await listInstalledEditors()
    resetEditorsApiCache()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    expect(calls).toHaveLength(2)
  })
})

describe('2.4–2.6 · menu/editors-api · openEditor 默认标记同步', () => {
  it('无缓存时打开成功返回 null 且不写缓存', async () => {
    const calls = stubFetch([okOpen(), okEditors([entry('qoder', { default: true }), entry('vscode')])])
    await expect(openEditor('qoder', '/ws/a')).resolves.toBeNull()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder', { default: true }), entry('vscode')])
    expect(calls.map((call) => call.url)).toEqual([OPEN_IN_EDITOR_API.openEditor, OPEN_IN_EDITOR_API.editors])
  })

  it('有缓存时打开成功后重写默认标记为仅本次应用，并返回更新后的新列表', async () => {
    const initial = [entry('qoder'), entry('vscode', { default: true, icon: DATA_URI }), entry('cursor')]
    const calls = stubFetch([okEditors(initial), okOpen()])
    const before = await listInstalledEditors()
    expect(before).toEqual(initial)

    const updated = await openEditor('qoder', '/ws/a')
    const expected = [
      entry('qoder', { default: true }),
      entry('vscode', { default: false, icon: DATA_URI }),
      entry('cursor'),
    ]
    expect(updated).toEqual(expected)
    expect(updated).not.toBe(before)
    await expect(listInstalledEditors()).resolves.toEqual(expected)
    expect(calls.map((call) => call.url)).toEqual([OPEN_IN_EDITOR_API.editors, OPEN_IN_EDITOR_API.openEditor])
  })

  it('成功后再次打开另一应用：默认标记改为仅命中新的应用', async () => {
    const calls = stubFetch([okEditors([entry('qoder'), entry('vscode'), entry('cursor')]), okOpen(), okOpen()])
    await listInstalledEditors()
    await openEditor('qoder', '/ws/a')
    const updated = await openEditor('cursor', '/ws/b')
    expect(updated).toEqual([entry('qoder'), entry('vscode'), entry('cursor', { default: true })])
    await expect(listInstalledEditors()).resolves.toEqual([
      entry('qoder'),
      entry('vscode'),
      entry('cursor', { default: true }),
    ])
    expect(calls).toHaveLength(3)
  })

  it('打开失败（非 2xx）抛错且不修改缓存', async () => {
    const calls = stubFetch([
      okEditors([entry('qoder'), entry('vscode', { default: true })]),
      nonOk(400, { error: { code: 'entry-not-found', detail: { name: 'nope' } } }),
    ])
    await listInstalledEditors()
    const error = await openEditor('nope', '/ws/a').catch((cause: unknown) => cause)
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toContain('entry-not-found')
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('vscode', { default: true })])
    expect(calls).toHaveLength(2)
  })

  it('打开中止（AbortError）抛错且不修改缓存', async () => {
    const calls = stubFetch([
      okEditors([entry('qoder'), entry('vscode')]),
      () => Promise.reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    ])
    await listInstalledEditors()
    const controller = new AbortController()
    await expect(openEditor('qoder', '/ws/a', controller.signal)).rejects.toThrow('aborted')
    expect(calls[1]!.init?.signal).toBe(controller.signal)
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('vscode')])
    expect(calls).toHaveLength(2)
  })

  it('resetEditorsApiCache 清空重写后的默认标记缓存，下一次重新探测', async () => {
    const server = [entry('qoder'), entry('vscode', { default: true })]
    const calls = stubFetch([okEditors(server), okOpen(), okEditors(server)])
    await listInstalledEditors()
    await openEditor('qoder', '/ws/a')
    resetEditorsApiCache()
    await expect(listInstalledEditors()).resolves.toEqual(server)
    expect(calls).toHaveLength(3)
  })
})

describe('5.1 · menu/editors-api · openEditor', () => {
  it('POST 本包打开路由 + JSON body {editorId, cwd}', async () => {
    const calls = stubFetch([okOpen()])
    await openEditor('qoder', '/ws/a')
    expect(calls[0]!.url).toBe(OPEN_IN_EDITOR_API.openEditor)
    expect(calls[0]!.init?.method).toBe('POST')
    expect(calls[0]!.init?.headers).toEqual({ 'content-type': 'application/json' })
    expect(JSON.parse(String(calls[0]!.init?.body))).toEqual({ editorId: 'qoder', cwd: '/ws/a' })
  })

  it('非 2xx → 抛带状态码与错误码（含 detail 摘要）的 Error', async () => {
    stubFetch([nonOk(400, { error: { code: 'entry-not-found', detail: { name: 'nope' } } })])
    const error = await openEditor('nope', '/ws/a').catch((cause: unknown) => cause)
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toContain('400')
    expect((error as Error).message).toContain('entry-not-found')
  })

  it('非 2xx 且响应体非 JSON → 仍抛错且只带状态码', async () => {
    stubFetch([
      {
        ok: false,
        status: 502,
        json: async () => {
          throw new Error('not json')
        },
      } as unknown as Response,
    ])
    await expect(openEditor('qoder', '/ws/a')).rejects.toThrow('502')
  })

  it('signal 被透传给 fetch（abort 语义按 fetch 原样）', async () => {
    const calls = stubFetch([okOpen()])
    const controller = new AbortController()
    await openEditor('qoder', '/ws/a', controller.signal)
    expect(calls[0]!.init?.signal).toBe(controller.signal)
  })
})

describe('3.7–3.8, 6.1 · menu/editors-api · refreshInstalledEditors 强制刷新', () => {
  it('缓存已命中仍发新请求：绕过缓存拿最新列表并刷新缓存', async () => {
    const calls = stubFetch([okEditors([entry('qoder')]), okEditors([entry('qoder'), entry('cursor')])])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    await expect(refreshInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    expect(calls.map((call) => call.url)).toEqual([OPEN_IN_EDITOR_API.editors, OPEN_IN_EDITOR_API.editors])
  })

  it('请求面：GET 本包探测路由 + accept 头，signal 透传给 fetch', async () => {
    const calls = stubFetch([okEditors([entry('qoder')])])
    const controller = new AbortController()
    await expect(refreshInstalledEditors(controller.signal)).resolves.toEqual([entry('qoder')])
    expect(calls[0]!.url).toBe(OPEN_IN_EDITOR_API.editors)
    expect(calls[0]!.init?.headers).toEqual({ accept: 'application/json' })
    expect(calls[0]!.init?.signal).toBe(controller.signal)
  })

  it('成功但空表 → 返回 []（成功标记），不清空已有缓存', async () => {
    const calls = stubFetch([okEditors([entry('qoder')]), okEditors([])])
    await listInstalledEditors()
    await expect(refreshInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('失败（非 2xx / 网络错 / 非法 JSON）返回 null 且不清空已有缓存', async () => {
    const calls = stubFetch([
      okEditors([entry('qoder')]),
      nonOk(500),
      () => Promise.reject(new Error('network down')),
      {
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('not json')
        },
      } as unknown as Response,
    ])
    await listInstalledEditors()
    await expect(refreshInstalledEditors()).resolves.toBeNull()
    await expect(refreshInstalledEditors()).resolves.toBeNull()
    await expect(refreshInstalledEditors()).resolves.toBeNull()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(4)
  })

  it('无缓存时失败返回 null 且不写入缓存：其后读取仍重新探测', async () => {
    const calls = stubFetch([nonOk(500), okEditors([entry('qoder')])])
    await expect(refreshInstalledEditors()).resolves.toBeNull()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('非法条目过滤后写缓存：名册外 id 与类型不符条目一律丢弃', async () => {
    const valid = entry('qoder', { default: true, icon: DATA_URI })
    stubFetch([
      okEditors([
        valid,
        { ...entry('vscode'), default: 'true' },
        { ...entry('cursor'), icon: 42 },
        { id: 'not-in-roster', name: 'x', resolved: '/x', default: false, icon: null },
        7,
      ]),
    ])
    await expect(refreshInstalledEditors()).resolves.toEqual([valid])
    await expect(listInstalledEditors()).resolves.toEqual([valid])
  })

  it('过滤后全空按成功空表处理：返回 [] 且不写缓存', async () => {
    const calls = stubFetch([okEditors([{ ...entry('qoder'), default: 'false' }]), okEditors([entry('qoder')])])
    await expect(refreshInstalledEditors()).resolves.toEqual([])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('卸载中止：signal abort → 本次得 null，缓存不变且不抛错', async () => {
    let call = 0
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string | URL, init?: RequestInit) => {
        call += 1
        if (call === 1) return Promise.resolve(okEditors([entry('qoder')]))
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => {
              reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
            },
            { once: true },
          )
        })
      }),
    )
    await listInstalledEditors()
    const controller = new AbortController()
    const pending = refreshInstalledEditors(controller.signal)
    controller.abort()
    await expect(pending).resolves.toBeNull()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
  })

  it('结果已到达但调用已中止：仍返回 null 且不写缓存', async () => {
    let release: ((value: Response) => void) | undefined
    const calls = stubFetch([
      okEditors([entry('qoder')]),
      () =>
        new Promise<Response>((resolve) => {
          release = resolve
        }),
    ])
    await listInstalledEditors()
    const controller = new AbortController()
    const pending = refreshInstalledEditors(controller.signal)
    controller.abort()
    release?.(okEditors([entry('cursor')]))
    await expect(pending).resolves.toBeNull()
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder')])
    expect(calls).toHaveLength(2)
  })

  it('已 aborted 的 signal：直接返回 null，不发请求', async () => {
    const calls = stubFetch([okEditors([entry('qoder')])])
    const controller = new AbortController()
    controller.abort()
    await expect(refreshInstalledEditors(controller.signal)).resolves.toBeNull()
    expect(calls).toHaveLength(0)
  })

  it('刷新得到的缓存不被更早的在途读取覆盖（旧响应晚到）', async () => {
    let releaseStale: ((value: Response) => void) | undefined
    const calls = stubFetch([
      () =>
        new Promise<Response>((resolve) => {
          releaseStale = resolve
        }),
      okEditors([entry('qoder'), entry('cursor')]),
    ])
    const stale = listInstalledEditors()
    await expect(refreshInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    releaseStale?.(okEditors([entry('qoder')]))
    await expect(stale).resolves.toEqual([entry('qoder')])
    await expect(listInstalledEditors()).resolves.toEqual([entry('qoder'), entry('cursor')])
    expect(calls).toHaveLength(2)
  })
})
