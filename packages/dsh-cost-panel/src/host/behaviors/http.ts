/**
 * 余额通道 HTTP 小工具：Bearer 鉴权 GET、超时与失败归一，错误对象绝不携带 API Key。
 *
 * @module dsh-cost-panel/host/behaviors/http
 */
import type { ChannelCode } from '../../shared/types/index.ts'

/** 默认超时 10s。 */
export const DEFAULT_TIMEOUT_MS = 10_000

/** 本模块可产生的失败状态（其余状态由 registry 层决定）。 */
export type HttpFailureStatus = Extract<ChannelCode, 'unauthorized' | 'error'>

/** 归一化后的通道请求失败。message 只含 HTTP 状态/原因，不含凭据。 */
export class BalanceHttpError extends Error {
  readonly status: HttpFailureStatus
  readonly reason: string
  readonly httpStatus?: number

  constructor(status: HttpFailureStatus, reason: string, message: string, httpStatus?: number) {
    super(message)
    this.name = 'BalanceHttpError'
    this.status = status
    this.reason = reason
    if (httpStatus !== undefined) this.httpStatus = httpStatus
  }
}

/** `getJson` 的可注入依赖（测试用 `vi.stubGlobal('fetch', …)` 或直接传 fetchImpl）。 */
export interface GetJsonOptions {
  apiKey: string
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

/** GET `url` 并解析 JSON。- 401/403 → `unauthorized` - 其余非 2xx（含 5xx）→ `error`（reason `http-<status>`） - 超时 → `error`（reason `timeout`） - 网络拒绝 → `error`（reason `network-error`） - 响应体非 JSON → `error`（reason `invalid-json`） */
export async function getJson(url: string, options: GetJsonOptions): Promise<unknown> {
  const { apiKey, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    })
  } catch {
    if (controller.signal.aborted) {
      throw new BalanceHttpError('error', 'timeout', `request timed out after ${timeoutMs}ms`)
    }
    throw new BalanceHttpError('error', 'network-error', 'network request failed')
  } finally {
    clearTimeout(timer)
  }

  if (response.status === 401 || response.status === 403) {
    throw new BalanceHttpError('unauthorized', 'unauthorized', `HTTP ${response.status}`, response.status)
  }
  if (!response.ok) {
    throw new BalanceHttpError('error', `http-${response.status}`, `HTTP ${response.status}`, response.status)
  }

  try {
    return await response.json()
  } catch {
    throw new BalanceHttpError('error', 'invalid-json', 'response body is not valid JSON')
  }
}
