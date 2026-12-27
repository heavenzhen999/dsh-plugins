/**
 * 路由面共用助手：错误码闭集、统一错误信封与守卫选项；信封形状与状态码取值由共享包的 `createRouteErrorWriter` 承担，本文件只做满键状态表接线（缺键由编译期报出，不用 `??` 兜底）。业务失败不走信封，而是 `200 + ok:false`。
 *
 * @module dsh-open-design-mcp/host/routes/route-face
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  JSON_BODY_MAX_BYTES,
  createRouteErrorWriter,
  type RouteErrorStatusTable,
  type RouteGuardOptions,
} from '@heavenzhen999/dsh-plugin-shared'

/** 路由错误码闭集（一码对应一个状态；业务失败不走信封）。 */
export type RouteErrorCode = 'loopback-denied' | 'method-not-allowed' | 'body-too-large' | 'draft-invalid' | 'internal'

/** 错误码 → HTTP 状态码的满键映射（缺键编译期报错，不做兜底）。 */
export const ROUTE_ERROR_STATUS: RouteErrorStatusTable<RouteErrorCode> = {
  'loopback-denied': 403,
  'method-not-allowed': 405,
  'body-too-large': 413,
  'draft-invalid': 400,
  internal: 500,
}

/** 写一个错误响应：状态码取自 {@link ROUTE_ERROR_STATUS}，信封形状以共享 writer 为准；detail 不含配置值与堆栈。 */
export const writeRouteError = createRouteErrorWriter(ROUTE_ERROR_STATUS)

/** 只做信任围栏的守卫（`status`：GET 无请求体，方法由宿主路由表分派，不在此校验）。 */
export const LOOPBACK_GUARD: RouteGuardOptions<RouteErrorCode> = {
  loopbackDenied: 'loopback-denied',
}

/** 围栏 + 方法校验的守卫（`test` / `detect` 只接受 POST；围栏先于方法判定）。 */
export const POST_GUARD: RouteGuardOptions<RouteErrorCode> = {
  ...LOOPBACK_GUARD,
  methods: ['POST'],
  methodNotAllowed: 'method-not-allowed',
}

/** 请求体上限说明（413 的 detail；不含配置值）。 */
const BODY_TOO_LARGE = '请求体超出上限'

/** 413 围栏：声明长度超上限即回包并排空请求体（`test` / `detect` 共用的唯一一份）。 */
export function rejectOversizeBody(req: IncomingMessage, res: ServerResponse): boolean {
  if (Number(req.headers['content-length'] ?? 0) <= JSON_BODY_MAX_BYTES) return false
  req.resume()
  writeRouteError(res, 'body-too-large', BODY_TOO_LARGE)
  return true
}
