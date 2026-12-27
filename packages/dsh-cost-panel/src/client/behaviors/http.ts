/**
 * client 传输层：两个 REST 客户端共用的唯一一份取数实现。
 *
 * @module dsh-cost-panel/client/behaviors/http
 */
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import type { ApiErrorEnvelope } from '../../shared/protocol.ts'

/** 单次 REST 调用的超时上限（5s）。 */
export const FETCH_TIMEOUT_MS = 5000

/** 错误信封缺失/不可解码时使用的兜底 code。 */
const HTTP_ERROR_CODE = 'http-error'

/** 2xx 响应体无法解析为 JSON 时使用的 code。 */
export const INVALID_RESPONSE_CODE = 'invalid-response'

/** fetch 层网络失败时使用的 code。 */
const NETWORK_ERROR_CODE = 'network-error'

/** 超时（AbortController 触发）时使用的 code。 */
const TIMEOUT_ERROR_CODE = 'timeout'

/** REST 错误（host 错误信封解码结果）。 */
export class ApiError extends Error {
  /** 错误信封中的机器可读 code（或 fetch 层兜底 code）。 */
  readonly code: string
  /** 可选人类可读细节（错误信封的 detail / fetch 异常消息）。 */
  readonly detail: string | undefined
  /** HTTP 状态码；fetch 层失败（无响应）时为 0。 */
  readonly status: number

  constructor(code: string, options: { detail?: string; status?: number } = {}) {
    super(`dsh-cost-panel api: ${code}${options.detail === undefined ? '' : ` (${options.detail})`}`)
    this.name = 'ApiError'
    this.code = code
    this.detail = options.detail
    this.status = options.status ?? 0
  }
}

/** 传输注入面（两个客户端共用的两个缝）。 */
export interface TransportOptions {
  /** fetch 替身；缺省用 `globalThis.fetch`（每次调用延迟取，避免 unbound 绑定问题）。 */
  fetchImpl?: typeof fetch
  /** 超时毫秒；缺省 `FETCH_TIMEOUT_MS`。 */
  timeoutMs?: number
}

function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError'
}

async function readErrorEnvelope(response: Response): Promise<ApiErrorEnvelope | undefined> {
  try {
    const body: unknown = await response.json()
    if (typeof body !== 'object' || body === null) return undefined
    const error = (body as { error?: unknown }).error
    if (typeof error !== 'object' || error === null) return undefined
    const code = (error as { code?: unknown }).code
    if (typeof code !== 'string' || code.length === 0) return undefined
    const detail = (error as { detail?: unknown }).detail
    return {
      error: typeof detail === 'string' ? { code, detail } : { code },
    }
  } catch {
    return undefined
  }
}

/** 造一个绑定了注入 fetch 与超时的 `fetchJson`。 */
export function createFetchJson(options: TransportOptions = {}): <T>(path: string, init?: RequestInit) => Promise<T> {
  const timeoutMs = options.timeoutMs ?? FETCH_TIMEOUT_MS
  const doFetch: typeof fetch = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))

  return async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      controller.abort()
    }, timeoutMs)
    let response: Response
    try {
      response = await doFetch(path, {
        ...init,
        signal: controller.signal,
        headers: { accept: 'application/json', ...init?.headers },
      })
    } catch (error) {
      if (isAbortError(error)) {
        throw new ApiError(TIMEOUT_ERROR_CODE, { detail: `${path} exceeded ${timeoutMs}ms` })
      }
      throw new ApiError(NETWORK_ERROR_CODE, { detail: messageOf(error) })
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const envelope = await readErrorEnvelope(response)
      throw new ApiError(envelope?.error.code ?? HTTP_ERROR_CODE, {
        detail: envelope?.error.detail ?? `HTTP ${response.status}`,
        status: response.status,
      })
    }

    try {
      return (await response.json()) as T
    } catch (error) {
      throw new ApiError(INVALID_RESPONSE_CODE, {
        detail: `HTTP ${response.status}: ${messageOf(error)}`,
        status: response.status,
      })
    }
  }
}
