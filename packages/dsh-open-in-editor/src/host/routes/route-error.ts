/**
 * 路由面共用错误信封（跨动作共用助手的落点）。
 *
 * @module dsh-open-in-editor/host/routes/route-error
 */
import type { ServerResponse } from 'node:http'
import {
  createRouteErrorWriter,
  writeEmpty,
  type RouteErrorStatusTable,
  type RouteGuardOptions,
} from '@heavenzhen999/dsh-plugin-shared'
import type { OpenErrorCode } from '../../shared/protocol.ts'

/** 本面错误码 → HTTP 状态码满键表（键集 = `OpenErrorCode`，缺一即编译期报错）。 */
const STATUS_BY_CODE: RouteErrorStatusTable<OpenErrorCode> = {
  'loopback-denied': 403,
  'body-invalid': 400,
  'missing-fields': 400,
  'dir-missing': 400,
  'entry-not-found': 400,
  'command-not-found': 400,
  'spawn-failed': 500,
  'launch-failed': 502,
}

/** 失败响应不被缓存：403 与裸 405 都可能被浏览器启发式缓存，重装应用后不该沿用旧结果。 */
export const NO_STORE = { 'cache-control': 'no-store' } as const

/** 本面的错误信封写出器：`{ error: { code, detail? } }`，且失败响应带 `no-store`。 */
export const writeRouteError = createRouteErrorWriter(STATUS_BY_CODE, NO_STORE)

/** 打开路由的守卫选项：只做信任围栏。 */
export const ROUTE_GUARD: RouteGuardOptions<OpenErrorCode> = {
  loopbackDenied: 'loopback-denied',
}

/** 只读端点（`editors`）的守卫：信任围栏 + 方法（只接受 `GET`）。 */
export const GET_GUARD: RouteGuardOptions<OpenErrorCode> = {
  loopbackDenied: 'loopback-denied',
  methods: ['GET'],
  methodDenied: (res: ServerResponse): void => {
    writeEmpty(res, 405, { ...NO_STORE, allow: 'GET' })
  },
}
