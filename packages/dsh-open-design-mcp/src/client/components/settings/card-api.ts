/**
 * 设置卡的 REST 通道（client 半区唯一出口）：路径一律引自 `shared/routes.ts` 的 `OPEN_DESIGN_MCP_ROUTES`，每次调用延迟取 `globalThis.fetch`；超时按路由分开（status 5s / detect 10s / test 20s），非 2xx 与响应体非 JSON 都抛错，只有 `400 draft-invalid` 落成带字典键的 {@link CardApiError}。测试前读取与保存前读取各自调用一次 `postDetect`，不新增路由。浏览器半区不得值 import 任何 `@deepseek-ai/*`。
 *
 * @module dsh-open-design-mcp/client/components/settings/card-api
 */
import { OPEN_DESIGN_MCP_ROUTES } from '../../../shared/routes.ts'
import type { DetectOutcome, ProbeOutcome, StatusView } from '../../../shared/server.ts'
import { KEY, type OpenDesignMcpKey } from '../../i18n/index.ts'

/** `GET /status` 的超时上限（毫秒）。 */
export const STATUS_TIMEOUT_MS = 5_000

/** `POST /detect` 的超时上限（毫秒；只读安装信息与候选 socket 的 `stat`）。 */
export const DETECT_TIMEOUT_MS = 10_000

/** `POST /test` 的超时上限（毫秒；服务端最长等 15s 握手）。 */
export const TEST_TIMEOUT_MS = 20_000

/** 设置卡的三条 REST 调用面。 */
export interface CardApi {
  getStatus(): Promise<StatusView>
  /** 读取最新安装信息并复算连接参数（测试与保存前读取共用；失败也由 `ok:false` 表达，不抛）。 */
  postDetect(): Promise<DetectOutcome>
  /** 以当次读取到的最新配置格式化体发起一次临时连接：请求体缺省保持空体，探测失败由 `ok: false` 表达不抛；`400 draft-invalid` 抛带字典键的 {@link CardApiError}。 */
  postTest(body?: string): Promise<ProbeOutcome>
}

/** `createCardApi` 选项（测试注入替身网络层用）。 */
export interface CardApiOptions {
  /** fetch 替身；缺省用 `globalThis.fetch`（每次调用延迟取）。 */
  fetchImpl?: typeof fetch
  statusTimeoutMs?: number
  detectTimeoutMs?: number
  testTimeoutMs?: number
}

/** 发一次请求并解出 JSON：到点 abort；`statusKeyOf` 命中的状态码抛可显示错误 {@link CardApiError}，其余非 2xx 抛带 URL 与状态码的原文错误。 */
async function requestJson<T>(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  statusKeyOf?: (status: number) => OpenDesignMcpKey | undefined,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal })
    if (!response.ok) {
      // 有专门错误面的状态码落成字典键（文案由卡翻译）；其余保持「URL → HTTP 状态码」原文。
      const key = statusKeyOf?.(response.status)
      throw key === undefined ? new Error(`${url} → HTTP ${response.status}`) : new CardApiError(key)
    }
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

/** 可显示错误：`key` 是 locale 键，文案由设置卡经注入的 `t()` 取（`message` 同置为该键，便于日志与测试识别）。 */
export class CardApiError extends Error {
  readonly key: OpenDesignMcpKey

  constructor(key: OpenDesignMcpKey) {
    super(key)
    this.name = 'CardApiError'
    this.key = key
  }
}

/** 取当前 fetch 实现（缺 fetch 时抛可显示错误，而不是 TypeError）。 */
function resolveFetch(options: CardApiOptions): typeof fetch {
  const impl = options.fetchImpl ?? globalThis.fetch
  if (typeof impl !== 'function') throw new CardApiError(KEY.fetchUnavailable)
  return impl
}

/** 建卡的 REST 通道：三条路由各一个方法。 */
export function createCardApi(options: CardApiOptions = {}): CardApi {
  return {
    getStatus: (): Promise<StatusView> =>
      requestJson<StatusView>(
        resolveFetch(options),
        OPEN_DESIGN_MCP_ROUTES.status,
        { headers: { accept: 'application/json' } },
        options.statusTimeoutMs ?? STATUS_TIMEOUT_MS,
      ),
    postDetect: (): Promise<DetectOutcome> =>
      requestJson<DetectOutcome>(
        resolveFetch(options),
        OPEN_DESIGN_MCP_ROUTES.detect,
        // 请求体不参与服务端判定，故不发 body。
        { method: 'POST', headers: { accept: 'application/json' } },
        options.detectTimeoutMs ?? DETECT_TIMEOUT_MS,
      ),
    postTest: (body?: string): Promise<ProbeOutcome> =>
      requestJson<ProbeOutcome>(
        resolveFetch(options),
        OPEN_DESIGN_MCP_ROUTES.test,
        // 最新配置格式化体作为请求体；没有内容时保持空体（既有契约）。
        body === undefined || body === ''
          ? { method: 'POST', headers: { accept: 'application/json' } }
          : {
              method: 'POST',
              headers: { accept: 'application/json', 'content-type': 'application/json' },
              body,
            },
        options.testTimeoutMs ?? TEST_TIMEOUT_MS,
        // 请求体不可解析是这条路由专属的错误面（`400 draft-invalid`）：映射成字典键，不把 URL 与状态码抛给用户。
        (status) => (status === 400 ? KEY.testDraftInvalid : undefined),
      ),
  }
}
