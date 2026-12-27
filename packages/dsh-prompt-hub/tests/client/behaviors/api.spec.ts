import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PROMPT_HUB_API, promptByIdPath } from '../../../src/shared/protocol.ts'
import { KEY } from '../../../src/client/i18n/index.ts'
import {
  createPromptHubApi,
  type PromptHubApiError,
  type PromptHubApiResult,
} from '../../../src/client/behaviors/api.ts'
import type { PromptEntry } from '../../../src/shared/prompt-entry.ts'

const ENTRY: PromptEntry = {
  id: 'e1',
  title: '开场白',
  body: '请用中文回答',
  tags: ['中文'],
  createdAt: '2026-11-14T00:00:00.000Z',
  updatedAt: '2026-11-14T00:00:00.000Z',
}

interface Call {
  readonly url: string
  readonly init: RequestInit | undefined
}

let calls: Call[]

beforeEach(() => {
  calls = []
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function textResponse(status: number, body: string): Response {
  return new Response(body, { status, headers: { 'content-type': 'text/plain' } })
}

function stubFetch(respond: (url: string) => Response): void {
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : String(input)
    calls.push({ url, init })
    return Promise.resolve(respond(url))
  })
}

function stubFetchThrows(): void {
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: typeof input === 'string' ? input : String(input), init })
    throw new TypeError('Failed to fetch')
  })
}

/** 收窄失败分支：成功即让用例失败（判据是归一结果，不是状态码）。 */
function failureOf<T>(result: PromptHubApiResult<T>): PromptHubApiError {
  if (result.ok) throw new Error('期望失败分支，实际成功了')
  return result.error
}

describe('取数 · 四个端点走同源相对路径', () => {
  it('列表：GET 集合端点，条目原样回，数据面正常时 degraded 为 null', async () => {
    stubFetch(() => jsonResponse(200, { entries: [ENTRY] }))

    const result = await createPromptHubApi().list()

    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(PROMPT_HUB_API.prompts)
    expect(calls[0]?.init?.method).toBe('GET')
    expect(result).toEqual({ ok: true, value: [ENTRY], degraded: null })
  })

  it('新增：POST 集合端点，JSON 体带草稿', async () => {
    stubFetch(() => jsonResponse(200, { entry: ENTRY }))

    const result = await createPromptHubApi().create({ title: '开场白', body: '请用中文回答', tags: ['中文'] })

    expect(calls[0]?.url).toBe(PROMPT_HUB_API.prompts)
    expect(calls[0]?.init?.method).toBe('POST')
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ title: '开场白', body: '请用中文回答', tags: ['中文'] })
    expect(result).toEqual({ ok: true, value: ENTRY })
  })

  it('更新：PATCH 单条路径，id 经编码后进路径段', async () => {
    stubFetch(() => jsonResponse(200, { entry: ENTRY }))

    const result = await createPromptHubApi().update('a b/c', { body: '改过的正文' })

    expect(calls[0]?.url).toBe(promptByIdPath('a b/c'))
    expect(calls[0]?.init?.method).toBe('PATCH')
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ body: '改过的正文' })
    expect(result).toEqual({ ok: true, value: ENTRY })
  })

  it('删除：DELETE 单条路径，回移除事实', async () => {
    stubFetch(() => jsonResponse(200, { removed: true }))

    const result = await createPromptHubApi().remove('e1')

    expect(calls[0]?.url).toBe(promptByIdPath('e1'))
    expect(calls[0]?.init?.method).toBe('DELETE')
    expect(result).toEqual({ ok: true, value: { removed: true } })
  })
})

describe('归一 · 六类响应各自落族', () => {
  it('200：成功分支，没有错误', async () => {
    stubFetch(() => jsonResponse(200, { entries: [] }))

    const result = await createPromptHubApi().list()

    expect(result.ok).toBe(true)
  })

  it('400 body-invalid：守卫族，文案取 error.bodyInvalid', async () => {
    stubFetch(() => jsonResponse(400, { error: { code: 'body-invalid' } }))

    const error = failureOf(await createPromptHubApi().create({ body: '' }))

    expect(error.kind).toBe('guard')
    expect(error.key).toBe(KEY.errorBodyInvalid)
    expect(error.code).toBe('body-invalid')
  })

  it('403 loopback-denied：守卫族，文案取 error.loopbackDenied', async () => {
    stubFetch(() => jsonResponse(403, { error: { code: 'loopback-denied' } }))

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('guard')
    expect(error.key).toBe(KEY.errorLoopbackDenied)
  })

  it('404 not-found：未知条目族，文案取 error.notFound', async () => {
    stubFetch(() => jsonResponse(404, { error: { code: 'not-found' } }))

    const error = failureOf(await createPromptHubApi().remove('missing-id'))

    expect(error.kind).toBe('not-found')
    expect(error.key).toBe(KEY.errorNotFound)
  })

  it('500 store-write-failed：写失败族，文案取 error.storeWriteFailed', async () => {
    stubFetch(() => jsonResponse(500, { error: { code: 'store-write-failed' } }))

    const error = failureOf(await createPromptHubApi().create({ body: '正文' }))

    expect(error.kind).toBe('write-failed')
    expect(error.key).toBe(KEY.errorStoreWriteFailed)
  })

  it('500 internal：兜底族，文案取 error.internal', async () => {
    stubFetch(() => jsonResponse(500, { error: { code: 'internal' } }))

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('failed')
    expect(error.key).toBe(KEY.errorInternal)
  })

  it('网络异常：网络族，文案取 error.network', async () => {
    stubFetchThrows()

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('network')
    expect(error.key).toBe(KEY.errorNetwork)
  })

  it('归一结果只有族、码、文案键三个字段——状态码没有位置可透传', async () => {
    stubFetch(() => jsonResponse(403, { error: { code: 'loopback-denied' } }))

    const error = failureOf(await createPromptHubApi().list())

    expect(Object.keys(error).sort()).toEqual(['code', 'key', 'kind'])
  })
})

describe('降级 · 缺文件与损坏原样透到上层', () => {
  it('missing：给引导态文案键，带上文件路径', async () => {
    stubFetch(() =>
      jsonResponse(200, { entries: [], degraded: 'missing', path: '/home/u/.dsh/prompt-hub/prompts.json' }),
    )

    const result = await createPromptHubApi().list()

    expect(result).toEqual({
      ok: true,
      value: [],
      degraded: {
        kind: 'degraded',
        reason: 'missing',
        path: '/home/u/.dsh/prompt-hub/prompts.json',
        key: KEY.emptyMissing,
      },
    })
  })

  it('corrupt：给只读提示文案键（带路径占位），带上文件路径', async () => {
    stubFetch(() =>
      jsonResponse(200, { entries: [], degraded: 'corrupt', path: '/home/u/.dsh/prompt-hub/prompts.json' }),
    )

    const result = await createPromptHubApi().list()

    const degraded = result.ok ? result.degraded : null
    expect(degraded?.reason).toBe('corrupt')
    expect(degraded?.key).toBe(KEY.emptyCorrupt)
    expect(degraded?.path).toBe('/home/u/.dsh/prompt-hub/prompts.json')
  })

  it('正常文件：degraded 为 null', async () => {
    stubFetch(() => jsonResponse(200, { entries: [ENTRY] }))

    const result = await createPromptHubApi().list()

    expect(result.ok && result.degraded).toBeNull()
  })

  it('不认识的降级标记不当降级：degraded 仍为 null', async () => {
    stubFetch(() => jsonResponse(200, { entries: [], degraded: 'weird' }))

    const result = await createPromptHubApi().list()

    expect(result.ok && result.degraded).toBeNull()
  })

  it('降级但宿主没给路径：保留降级与原因，路径给空串', async () => {
    stubFetch(() => jsonResponse(200, { entries: [], degraded: 'corrupt' }))

    const result = await createPromptHubApi().list()

    const degraded = result.ok ? result.degraded : null
    expect(degraded?.reason).toBe('corrupt')
    expect(degraded?.path).toBe('')
  })
})

describe('兜底 · 解不出契约不伪造成功', () => {
  it('200 但响应体不合列表形状 → 兜底族', async () => {
    stubFetch(() => jsonResponse(200, { notEntries: true }))

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('failed')
    expect(error.key).toBe(KEY.errorUnknown)
  })

  it('500 且响应体不是 JSON → 兜底族', async () => {
    stubFetch(() => textResponse(500, 'boom'))

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('failed')
    expect(error.key).toBe(KEY.errorUnknown)
  })

  it('403 且响应体不是 JSON → 仍按状态码落守卫族', async () => {
    stubFetch(() => textResponse(403, 'forbidden'))

    const error = failureOf(await createPromptHubApi().list())

    expect(error.kind).toBe('guard')
    expect(error.key).toBe(KEY.errorLoopbackDenied)
  })

  it('200 但某行缺 id → 整份归契约失败（不静默丢行）', async () => {
    stubFetch(() => jsonResponse(200, { entries: [{ title: '没有 id' }, ENTRY] }))

    const result = await createPromptHubApi().list()

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatchObject({ kind: 'failed', code: 'unknown' })
  })
})

describe('列表：任何一行不合契约都不伪造成功（9.1 评审 S2）', () => {
  it('entries 非空但全部缺字段：归为契约失败，而不是「空词库 + 引导态」', async () => {
    stubFetch(() => jsonResponse(200, { entries: [{ id: 1 }, { body: 'x' }] }))

    const result = await createPromptHubApi().list()

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatchObject({ kind: 'failed', code: 'unknown' })
  })

  it('部分行非法同样失败：丢行会让已保存的条目在列表里凭空消失', async () => {
    stubFetch(() => jsonResponse(200, { entries: [ENTRY, { id: 7 }] }))

    const result = await createPromptHubApi().list()

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatchObject({ kind: 'failed', code: 'unknown' })
  })

  it('空数组仍是正常空词库：引导态不是失败（不过度收紧）', async () => {
    stubFetch(() => jsonResponse(200, { entries: [] }))

    const result = await createPromptHubApi().list()

    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value).toEqual([])
  })
})

describe('invalid 与 guard 是两个族（6.7 评审的互斥边）', () => {
  it('invalid-entry（条目语义不合格）归 invalid，不归 guard', async () => {
    stubFetch(() => jsonResponse(400, { error: { code: 'invalid-entry' } }))

    const result = await createPromptHubApi().create({ body: '   ' })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toEqual({ kind: 'invalid', code: 'invalid-entry', key: KEY.errorInvalidEntry })
    }
  })

  it('body-invalid（请求形状不合格）归 guard，与 invalid 分开', async () => {
    stubFetch(() => jsonResponse(400, { error: { code: 'body-invalid' } }))

    const result = await createPromptHubApi().create({ body: '正文' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toEqual({ kind: 'guard', code: 'body-invalid', key: KEY.errorBodyInvalid })
  })
})
