/**
 * 路由面共用助手：错误信封、信任围栏 + 方法守卫、对象体读取；本模块收下这些不变量：调用方只提供闭集与满键状态表。
 *
 * @module dsh-plugin-shared/host/routes/route-face
 */
import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'
import { readJsonBody, writeJson } from './http.ts'
import { isTrustedRequest } from './loopback.ts'

/** 错误码 → HTTP 状态码的满键表（缺键由 `tsc` 在该声明处报出，运行期不做兜底）。 */
export type RouteErrorStatusTable<Code extends string> = Readonly<Record<Code, number>>

/** 错误响应器：状态码由闭集表决定，信封固定 `{ error: { code, detail? } }`。 */
export type RouteErrorWriter<Code extends string, Detail = unknown> = (
  res: ServerResponse,
  code: Code,
  detail?: Detail,
) => void

function hasDetail(detail: unknown): boolean {
  if (detail === undefined) return false
  if (typeof detail !== 'object' || detail === null || Array.isArray(detail)) return true
  return Object.keys(detail).length > 0
}

/** 写一个错误信封 `{ error: { code, detail? } }`，状态码由调用方给。 */
export function writeErrorEnvelope(
  res: ServerResponse,
  status: number,
  code: string,
  detail?: unknown,
  headers: OutgoingHttpHeaders = {},
): void {
  writeJson(res, status, hasDetail(detail) ? { error: { code, detail } } : { error: { code } }, headers)
}

/** 在一个错误码闭集上造错误响应器。 */
export function createRouteErrorWriter<Code extends string, Detail = unknown>(
  table: RouteErrorStatusTable<Code>,
  headers: OutgoingHttpHeaders = {},
): RouteErrorWriter<Code, Detail> {
  return (res, code, detail) => {
    writeErrorEnvelope(res, table[code], code, detail, headers)
  }
}

/** 每条路由都有的信任围栏位。 */
export interface RouteGuardBase<Code extends string> {
  readonly loopbackDenied: Code
  readonly isLoopback?: (req: IncomingMessage) => boolean
}

/** 守卫选项：只有声明了 `methods` 才需要方法拒绝出口，两种拒绝形态二选一—— 错误信封（`methodNotAllowed`）或调用方自写（`methodDenied`，如裸 405 + `allow` 头）。 */
export type RouteGuardOptions<Code extends string> =
  | RouteGuardBase<Code>
  | (RouteGuardBase<Code> & { readonly methods: readonly string[]; readonly methodNotAllowed: Code })
  | (RouteGuardBase<Code> & {
      readonly methods: readonly string[]
      readonly methodDenied: (res: ServerResponse) => void
    })

/** 路由前置守卫：信任围栏 → 方法校验；判定顺序即错误优先级（围栏先于方法）。 */
export function guardRoute<Code extends string>(
  req: IncomingMessage,
  res: ServerResponse,
  writeError: RouteErrorWriter<Code>,
  options: RouteGuardOptions<Code>,
): boolean {
  const loopback = options.isLoopback ?? isTrustedRequest
  if (!loopback(req)) {
    writeError(res, options.loopbackDenied)
    return false
  }
  if (!('methods' in options)) return true
  const methods = options.methods
  if (req.method !== undefined && methods.includes(req.method)) return true
  if ('methodDenied' in options) {
    options.methodDenied(res)
  } else {
    writeError(res, options.methodNotAllowed)
  }
  return false
}

/** 读一个有界 JSON 对象体；空 body / 非法 JSON / 非对象（数组与原始值）一律 `null`，调用方据此回自己的`body-invalid` 类错误码。 */
export async function readObjectBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  const body = await readJsonBody(req, { objectOnly: true })
  return body === null ? null : (body as Record<string, unknown>)
}
