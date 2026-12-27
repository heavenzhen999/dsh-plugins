/**
 * 浏览器侧额度路由封装：三条端点的路径 / 方法 / 请求体，宿主业务码经信封原样透传；传输层兜底只有 `http.ts` 一份实现，本文件不重测。
 *
 * @module dsh-cost-panel/tests/client/behaviors/route-api
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PATH_ROUTE,
  PATH_ROUTE_ENTRIES,
  PATH_ROUTE_LIMIT_MODE,
  createRouteApi,
} from '../../../src/client/behaviors/route-api.ts'
import type { RouteConfig, RouteVerdict } from '../../../src/shared/route.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

const CONFIG: RouteConfig = { entries: [], limitModeByInstance: {} }
const VERDICT: RouteVerdict = { tier: 'offPeak', entriesEmpty: true, skipped: [] }

const READ_BODY = {
  config: CONFIG,
  verdict: VERDICT,
  tier: 'offPeak' as const,
  models: [{ provider: 'deepseek' as const, model: 'deepseek-chat' }],
  instances: [{ id: 'inst-a', label: '主账号', sourceProviderId: 'deepseek' as const, kind: 'deepseek' as const }],
}

const WRITE_BODY = { config: CONFIG, verdict: VERDICT }

afterEach(() => {
  vi.useRealTimers()
})

describe('route-api · 读取配置与结论（GET /cost-panel/route）', () => {
  it('getRoute: GET PATH_ROUTE + accept json，返回配置 / 结论 / 档位 / 候选 / 实例', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(READ_BODY))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    const normalized = {
      ...READ_BODY,
      instances: READ_BODY.instances.map((option) => ({ ...option, broken: false })),
    }
    await expect(api.getRoute()).resolves.toEqual(normalized)

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_ROUTE)
    expect(init.method).toBe('GET')
    expect((init.headers as Record<string, string>).accept).toBe('application/json')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('getRoute: 候选与实例接受非预置通道标识；空通道标识的行丢弃', async () => {
    const body = {
      ...READ_BODY,
      models: [
        { provider: 'opencode-go-2', model: 'deepseek-v4.1-flash' },
        { provider: '', model: 'broken' },
      ],
      instances: [
        { id: 'inst-a', label: '自建', sourceProviderId: 'opencode-go-2', kind: 'opencode-go' },
        { id: 'inst-b', label: '空通道', sourceProviderId: '', kind: 'opencode-go' },
      ],
    }
    const fetchImpl = vi.fn(async () => jsonResponse(body))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    const result = await api.getRoute()

    expect(result.models).toStrictEqual([{ provider: 'opencode-go-2', model: 'deepseek-v4.1-flash' }])
    expect(result.instances.map((row) => row.id)).toEqual(['inst-a'])
  })

  it('getRoute: 成功体缺 config / verdict → invalid-response', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ tier: 'offPeak' }))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.getRoute()).rejects.toMatchObject({ code: 'invalid-response' })
  })

  it('getRoute: 顶层 tier = flat（无法判定峰谷）原样透传，不回落结论档位', async () => {
    const body = { ...READ_BODY, tier: 'flat', verdict: { ...VERDICT, tier: 'peak' } }
    const fetchImpl = vi.fn(async () => jsonResponse(body))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.getRoute()).resolves.toMatchObject({ tier: 'flat' })
  })

  it('getRoute: models / instances 非数组时降级为空数组（不抛、不崩）', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ config: CONFIG, verdict: VERDICT, tier: 'peak' }))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.getRoute()).resolves.toEqual({
      config: CONFIG,
      verdict: VERDICT,
      tier: 'peak',
      models: [],
      instances: [],
    })
  })
})

describe('route-api · 条目增删改序（POST /cost-panel/route/entries）', () => {
  it('postEntry(add): POST PATH_ROUTE_ENTRIES + `{ op, entry }`，返回配置 + 结论', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(WRITE_BODY))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    const entry = { instanceId: 'inst-a', model: 'deepseek-chat', window: 'offPeak' as const }
    await expect(api.postEntry({ op: 'add', entry })).resolves.toEqual(WRITE_BODY)

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_ROUTE_ENTRIES)
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json')
    expect(JSON.parse(String(init.body))).toEqual({ op: 'add', entry })
  })

  it('postEntry(move): 请求体带位移（顺序调整按 id 定位，不按下标）', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(WRITE_BODY))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await api.postEntry({ op: 'move', entry: { id: 'e-2', delta: -1 } })

    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(String(init.body))).toEqual({ op: 'move', entry: { id: 'e-2', delta: -1 } })
  })
})

describe('route-api · 限制模式写入（POST /cost-panel/route/limit-mode）', () => {
  it('postLimitMode: POST PATH_ROUTE_LIMIT_MODE + `{ instanceId, mode }`', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(WRITE_BODY))
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.postLimitMode({ instanceId: 'inst-a', mode: 'unavailable' })).resolves.toEqual(WRITE_BODY)

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_ROUTE_LIMIT_MODE)
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({ instanceId: 'inst-a', mode: 'unavailable' })
  })
})

describe('route-api · 错误信封统一解包（400 / 409）', () => {
  it('400 bad-request → ApiError{code, status}（detail 透传）', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 'bad-request', detail: 'entry.model must not be empty' } }, 400),
    )
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(
      api.postEntry({ op: 'add', entry: { instanceId: 'inst-a', model: '', window: 'both' } }),
    ).rejects.toMatchObject({ code: 'bad-request', detail: 'entry.model must not be empty', status: 400 })
  })

  it('409 实例不存在 → ApiError{code, status}（信封 code 原样透传，不改写）', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 'instance-not-found', detail: 'no instance with id ghost' } }, 409),
    )
    const api = createRouteApi({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(
      api.postEntry({ op: 'add', entry: { instanceId: 'ghost', model: 'deepseek-chat', window: 'both' } }),
    ).rejects.toMatchObject({ code: 'instance-not-found', status: 409 })
  })
})
