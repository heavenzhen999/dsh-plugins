/**
 * REST client 契约（mock fetch）：相对路径常量引用、方法、5s 超时、非 2xx 信封解码 → `ApiError{code}`、网络失败。
 *
 * @module dsh-cost-panel/tests/client/behaviors/api
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApiClient } from '../../../src/client/behaviors/api.ts'
import { ApiError, FETCH_TIMEOUT_MS } from '../../../src/client/behaviors/http.ts'
import { PATH_INSTANCES, PATH_REFRESH, PATH_STATE, instancePath } from '../../../src/shared/protocol.ts'
import type { StateView } from '../../../src/shared/types/index.ts'
import type { InstanceStateView } from '../../../src/shared/protocol.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function brokenResponse(status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      throw new SyntaxError('Unexpected token')
    },
  } as unknown as Response
}

const STATE: StateView = {
  balances: [],
  members: ['deepseek'],
  refreshMs: 300000,
  activeHarnessRoutes: ['deepseek/deepseek-chat'],
  dataAsOf: 1,
  instances: [],
  providerCandidates: [],
  providerUnavailable: [],
  quickAddSuggestions: [],
  activeChannels: [],
  providers: [],
  presets: [],
}

afterEach(() => {
  vi.useRealTimers()
})

describe('06 · api.ts REST client', () => {
  it('getState: GET 相对路径 + accept json，返回 StateView 原样', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(STATE))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.getState()).resolves.toEqual(STATE)

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_STATE)
    expect(path.startsWith('/api/dsh-cost-panel')).toBe(true)
    expect(init.method).toBe('GET')
    expect((init.headers as Record<string, string>).accept).toBe('application/json')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('postRefresh: POST + { ok:true, balances } 原样返回', async () => {
    const body = { ok: true as const, balances: [] }
    const fetchImpl = vi.fn(async () => jsonResponse(body))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.postRefresh()).resolves.toEqual(body)
    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_REFRESH)
    expect(init.method).toBe('POST')
  })

  it('postRefresh: ok!==true 的成功体 → invalid-response', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ balances: [] }))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.postRefresh()).rejects.toMatchObject({ code: 'invalid-response' })
  })

  it('postRefresh(providerId): URL 带 ?provider=<id>（卡片刷新按钮的单家语义）', async () => {
    const body = { ok: true as const, balances: [] }
    const fetchImpl = vi.fn(async () => jsonResponse(body))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await api.postRefresh('deepseek')

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(`${PATH_REFRESH}?provider=deepseek`)
    expect(init.method).toBe('POST')
  })

  it('非 2xx：解码错误信封 → ApiError{code,detail,status}', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: { code: 'loopback-denied' } }, 403))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    const error = await api.getState().catch((err: unknown) => err)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 'loopback-denied', status: 403 })
    expect((error as ApiError).detail).toBe('HTTP 403')
  })

  it('非 2xx：信封带 detail 时透传', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: { code: 'internal-error', detail: 'boom' } }, 500))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.getState()).rejects.toMatchObject({ code: 'internal-error', detail: 'boom', status: 500 })
  })

  it('非 2xx：信封不可解码 → 回落 http-error', async () => {
    const fetchImpl = vi.fn(async () => brokenResponse(502))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.getState()).rejects.toMatchObject({ code: 'http-error', status: 502 })
  })

  it('2xx 但响应体非 JSON → invalid-response', async () => {
    const fetchImpl = vi.fn(async () => brokenResponse(200))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.getState()).rejects.toMatchObject({ code: 'invalid-response', status: 200 })
  })

  it('fetch 拒绝 → network-error（不泄漏原始异常名）', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to parse URL')
    })
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.getState()).rejects.toMatchObject({
      code: 'network-error',
      detail: 'Failed to parse URL',
    })
  })

  it('超时：AbortController 到点 abort → ApiError{code:timeout}', async () => {
    vi.useFakeTimers()
    const fetchImpl = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const error = new Error('aborted')
            error.name = 'AbortError'
            reject(error)
          })
        }),
    )
    const api = createApiClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 50,
    })

    const pending = api.getState()
    const assertion = expect(pending).rejects.toMatchObject({ code: 'timeout' })
    await vi.advanceTimersByTimeAsync(50)
    await assertion
    expect(FETCH_TIMEOUT_MS).toBe(5000)
  })
})

describe('06 · 数据桥 v0.3.0：cardConfig / tier 穿透与降级', () => {
  it('下发值原样保留；缺失/非法 → 默认（0 / 30 / rolling）与 flat', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        providers: [
          {
            providerId: 'opencode-go',
            credential: { configured: true, writable: true, masked: null, ref: '' },
            cardConfig: { warnThreshold: 9, lowThresholdPercent: 12, progress: { dimension: 'weekly' } },
            tier: 'offPeak',
          },
          {
            providerId: 'deepseek',
            tier: 'bogus',
            cardConfig: { warnThreshold: -1, lowThresholdPercent: 300, progress: { dimension: 'nope' } },
          },
        ],
      }),
    )
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    const state = await api.getState()

    expect(state.providers[0]?.cardConfig).toEqual({
      warnThreshold: 9,
      lowThresholdPercent: 12,
      progress: { dimension: 'weekly' },
    })
    expect(state.providers[0]?.tier).toBe('offPeak')
    expect(state.providers[1]?.cardConfig).toEqual({
      warnThreshold: 0,
      lowThresholdPercent: 30,
      progress: { dimension: 'rolling' },
    })
    expect(state.providers[1]?.tier).toBe('flat')
  })
})

function instanceRow(id: string): InstanceStateView {
  return {
    id,
    label: `实例 ${id}`,
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
  }
}

describe('4.1 · api.ts 实例管理方法', () => {
  it('createInstance: POST PATH_INSTANCES + JSON 体，返回 instances', async () => {
    const list = { instances: [instanceRow('inst-new')] }
    const fetchImpl = vi.fn(async () => jsonResponse(list))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(
      api.createInstance({ sourceProviderId: 'deepseek', kind: 'deepseek', label: '主账号' }),
    ).resolves.toEqual(list)

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(PATH_INSTANCES)
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json')
    expect(JSON.parse(String(init.body))).toEqual({
      sourceProviderId: 'deepseek',
      kind: 'deepseek',
      label: '主账号',
    })
  })

  it('updateInstance: PATCH instancePath(id)（id 逐段编码），返回 instances', async () => {
    const list = { instances: [instanceRow('inst-a')] }
    const fetchImpl = vi.fn(async () => jsonResponse(list))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.updateInstance('inst/1', { label: '改名' })).resolves.toEqual(list)

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(instancePath('inst/1'))
    expect(path).toBe(`${PATH_INSTANCES}/inst%2F1`)
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(String(init.body))).toEqual({ label: '改名' })
  })

  it('removeInstance: DELETE instancePath(id)，不带请求体', async () => {
    const list = { instances: [] }
    const fetchImpl = vi.fn(async () => jsonResponse(list))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.removeInstance('inst-a')).resolves.toEqual(list)

    const [path, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe(instancePath('inst-a'))
    expect(path).toBe(`${PATH_INSTANCES}/inst-a`)
    expect(init.method).toBe('DELETE')
    expect(init.body).toBeUndefined()
  })

  it('createInstance: 400 incompatible-kind → ApiError{code,status}', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 'incompatible-kind', detail: 'openrouter does not belong to deepseek' } }, 400),
    )
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.createInstance({ sourceProviderId: 'deepseek', kind: 'openrouter' })).rejects.toMatchObject({
      code: 'incompatible-kind',
      detail: 'openrouter does not belong to deepseek',
      status: 400,
    })
  })

  it('updateInstance: 400 immutable-field → ApiError{code}', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        { error: { code: 'immutable-field', detail: 'sourceProviderId cannot be changed after creation' } },
        400,
      ),
    )
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.updateInstance('inst-a', { label: 'x' })).rejects.toMatchObject({
      code: 'immutable-field',
      status: 400,
    })
  })

  it('removeInstance: 404 instance-not-found → ApiError{code,status}', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 'instance-not-found', detail: 'no instance with id ghost' } }, 404),
    )
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })

    await expect(api.removeInstance('ghost')).rejects.toMatchObject({
      code: 'instance-not-found',
      status: 404,
    })
  })

  it('2xx 但成功体缺 instances 数组 → invalid-response（三方法同一口径）', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }))
    const api = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch })
    await expect(api.createInstance({ sourceProviderId: 'deepseek', kind: 'deepseek' })).rejects.toMatchObject({
      code: 'invalid-response',
    })
  })
})

/** 快速添加建议行的原始形状（`unknown` 载荷，故意不按 DTO 注解）。 */
function suggestionRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { providerId: 'deepseek', label: 'DeepSeek', kind: 'deepseek', ...over }
}

async function stateOf(body: unknown): Promise<StateView> {
  const fetchImpl = vi.fn(async () => jsonResponse(body))
  return createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch }).getState()
}

describe('快速添加建议：/state 载荷归一', () => {
  it('旧 host 不下发该键 → 空列表（不是 undefined）', async () => {
    const state = await stateOf({ providers: [], presets: [], refreshMs: 30000 })
    expect(state.quickAddSuggestions).toEqual([])
  })

  it('字段非数组（脏载荷）→ 空列表，不崩', async () => {
    const state = await stateOf({ quickAddSuggestions: 'nope' })
    expect(state.quickAddSuggestions).toEqual([])
  })

  it('合法载荷逐项往返：通道、展示名、读数方案原样保留，且只带这三项', async () => {
    const state = await stateOf({
      quickAddSuggestions: [
        suggestionRow(),
        suggestionRow({ providerId: 'zai', label: 'ZAI 自建', kind: 'openrouter' }),
      ],
    })
    expect(state.quickAddSuggestions).toEqual([
      { providerId: 'deepseek', label: 'DeepSeek', kind: 'deepseek' },
      { providerId: 'zai', label: 'ZAI 自建', kind: 'openrouter' },
    ])
    // 键集全集断言：除通道、展示名、读数方案外不夹带任何字段。
    const [first] = state.quickAddSuggestions ?? []
    expect(Object.keys(first as object).sort()).toEqual(['kind', 'label', 'providerId'])
  })

  it('脏项逐条丢弃：空/非字符串通道、非字符串标签、越界方案、缺字段与非对象', async () => {
    const state = await stateOf({
      quickAddSuggestions: [
        suggestionRow(),
        suggestionRow({ providerId: '' }), // 空通道 → 丢弃
        suggestionRow({ providerId: 7 }), // 通道非字符串 → 丢弃
        suggestionRow({ label: 42 }), // 标签非字符串 → 丢弃
        suggestionRow({ kind: 'bogus' }), // 越界方案 → 丢弃
        { providerId: 'openrouter', label: 'OpenRouter' }, // 缺方案 → 丢弃
        'junk',
        null,
      ],
    })
    expect(state.quickAddSuggestions).toEqual([{ providerId: 'deepseek', label: 'DeepSeek', kind: 'deepseek' }])
  })
})
