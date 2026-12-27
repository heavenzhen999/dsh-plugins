/**
 * 路由面共用助手（`dsh-prompt-hub`）：跨动作共用的**守卫流水线**与**错误信封**；顺序是硬约束：信任围栏 → JSON body 形状校验（400）→ 业务分派 →响应。
 *
 * @module dsh-prompt-hub/host/routes/route-face
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute, WebRouteKind } from '@deepseek-ai/dsh-host-webserver'
import {
  createRouteErrorWriter,
  guardRoute,
  readObjectBody,
  writeJson,
  type RouteGuardOptions,
} from '@heavenzhen999/dsh-plugin-shared'
import { PROMPT_HUB_STATUS_BY_CODE, type PromptHubErrorCode, type PromptHubErrorDetail } from '../../shared/protocol.ts'

/** 本包的信封写出器：状态码取自 `PROMPT_HUB_STATUS_BY_CODE` 满键表，形状固定 `{ error: { code, detail? } }`。 */
const writeEnvelope = createRouteErrorWriter(PROMPT_HUB_STATUS_BY_CODE)

/** 错误信封 helper：`{ error: { code, detail? } }`。 */
export function writePromptHubError(
  res: ServerResponse,
  code: PromptHubErrorCode,
  detail?: PromptHubErrorDetail,
): void {
  writeEnvelope(res, code, detail)
}

/** 业务层拒绝：把服务层的失败结果翻成路由层可识别的错误。 */
export class PromptHubRouteError extends Error {
  /** 封闭联合里的错误码（决定状态码）。 */
  readonly code: PromptHubErrorCode
  /** 结构化详情（可选；空对象不写进信封）。 */
  readonly detail?: PromptHubErrorDetail

  /** 造一个业务拒绝错误（`code` 决定状态码）。 */
  constructor(code: PromptHubErrorCode, detail?: PromptHubErrorDetail) {
    super(code)
    this.name = 'PromptHubRouteError'
    this.code = code
    if (detail !== undefined) this.detail = detail
  }
}

/** 造一个业务拒绝错误的简写：动作文件里写 `return routeError('not-found', { id })` 即可。 */
export function routeError(code: PromptHubErrorCode, detail?: PromptHubErrorDetail): PromptHubRouteError {
  return new PromptHubRouteError(code, detail)
}

/** 日志上下文：只放结构化字段（端点路径 + 失败阶段），不带请求体、模型名与凭据。 */
export interface PromptHubRouteLogContext {
  /** 出错端点的路径（取自路由 spec，不读请求）。 */
  readonly path: string
  /** 失败阶段（自由文本）：本面当前只有业务分派这一段会抛未预期异常（守卫段各自已写过响应）。 */
  readonly stage: string
}

/** 未预期异常的日志接缝；缺省不输出，宿主日志面由装配期从 `ctx.logger` 注入。 */
export type PromptHubRouteLogError = (message: string, context: PromptHubRouteLogContext) => void

/** 业务分派输入：已校验的 body（不需要 body 的端点为 `{}`）与解析后的请求 URL。 */
export interface GuardedDispatchInput {
  /** 已过形状校验的对象体；`body: 'none'` 或空 body 时为 `{}`。 */
  readonly body: Readonly<Record<string, unknown>>
  /** 请求 URL（base 取 Host 头，缺省 `localhost`）。 */
  readonly url: URL
  /** 请求期的中止信号：客户端断开即 abort。 */
  readonly signal: AbortSignal
}

/** 业务分派面：成功载荷即响应体（原样以 200 写出）。 */
export type GuardedDispatch<R extends object> = (input: GuardedDispatchInput) => Promise<R | PromptHubRouteError>

/** 单端点装配说明。 */
export interface GuardedRouteSpec<R extends object> {
  /** 路由路径：一律取自 `packages/dsh-prompt-hub/src/shared/protocol.ts` 常量或由常量派生。 */
  readonly path: string
  /** 路由匹配方式；缺省 `exact`（集合端点），带 id 段的前缀端点显式给 `prefix`。 */
  readonly kind?: WebRouteKind
  /** body 处理方式：`object`（缺省）= 解析有界 JSON **对象**体，空 / 坏 JSON / 非对象 → 400；`none` = 不读 body（`GET` 列表、`DELETE`），此时 body 恒为 `{}`。 */
  readonly body?: 'object' | 'none'
  /** body 形状校验（在 `readObjectBody` 之后执行）：返回 `false` → 400 `body-invalid`。 */
  readonly shape?: (body: Record<string, unknown>) => boolean
  /** 未预期异常的日志接缝（见 {@link PromptHubRouteLogError}）；缺省不输出；动作文件从注入的依赖面原样转交，本层不自己造日志器。 */
  readonly logError?: PromptHubRouteLogError
  readonly dispatch: GuardedDispatch<R>
}

/** 本面的守卫选项：只做信任围栏。 */
const ROUTE_GUARD: RouteGuardOptions<PromptHubErrorCode> = {
  loopbackDenied: 'loopback-denied',
}

/** 按 Host 头还原请求 URL；`req.url` 缺失或不可解析时退化到根路径（分发仍会拿到 URL 对象）。 */
function requestUrl(req: IncomingMessage): URL {
  const host = typeof req.headers.host === 'string' && req.headers.host !== '' ? req.headers.host : 'localhost'
  try {
    return new URL(req.url ?? '/', `http://${host}`)
  } catch {
    return new URL('http://localhost/')
  }
}

/** 装配一条受守卫的端点。 */
export function makeGuardedRoute<R extends object>(spec: GuardedRouteSpec<R>): WebRoute {
  const readsBody = (spec.body ?? 'object') === 'object'

  return {
    kind: spec.kind ?? 'exact',
    path: spec.path,
    handler: async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
      // 1. 信任围栏：必须是 handler 的第一段，先于任何 body / header 读取。
      // 守卫码都不带 detail，直接用共享 writer（本包的 `writePromptHubError` 收窄了 detail 类型）。
      if (!guardRoute(req, res, writeEnvelope, ROUTE_GUARD)) return

      // 请求中止信号：响应写出之前 `close` 才代表客户端断开（写完时 `writableEnded` 已置位）。
      const controller = new AbortController()
      const onClose = (): void => {
        if (!res.writableEnded) controller.abort()
      }
      // 能力探测：响应桩（单测里的最小响应对象）可能没有事件面，那就退化为「信号永不中止」。
      const events = res as unknown as {
        once?: (event: string, listener: () => void) => void
        removeListener?: (event: string, listener: () => void) => void
      }
      events.once?.call(res, 'close', onClose)

      try {
        // 2. body 形状校验（不需要 body 的端点整段跳过，空 body 不判 400）。
        let body: Record<string, unknown> = {}
        if (readsBody) {
          const parsed = await readObjectBody(req)
          if (parsed === null || (spec.shape !== undefined && !spec.shape(parsed))) {
            writePromptHubError(res, 'body-invalid')
            return
          }
          body = parsed
        }

        // 3. 业务分派 → 4. 成功响应。业务拒绝以值返回，就地写信封（不抛出）。
        const outcome = await spec.dispatch({ body, url: requestUrl(req), signal: controller.signal })
        if (outcome instanceof PromptHubRouteError) {
          writePromptHubError(res, outcome.code, outcome.detail)
          return
        }
        writeJson(res, 200, outcome)
      } catch (cause) {
        // 3'. 错误出口：业务拒绝按码映射；其余一律 internal，原文既不进响应也不进日志。
        if (cause instanceof PromptHubRouteError) {
          writePromptHubError(res, cause.code, cause.detail)
          return
        }
        // 未预期异常：响应只给 500 internal；日志只记端点 / 阶段 / 错误类名（原文两处都不进）。
        const kind = cause instanceof Error ? cause.name : typeof cause
        spec.logError?.(`dsh-prompt-hub 未预期异常 @ ${spec.path} stage=dispatch type=${kind} code=internal`, {
          path: spec.path,
          stage: 'dispatch',
        })
        writePromptHubError(res, 'internal')
      } finally {
        events.removeListener?.call(res, 'close', onClose)
      }
    },
  }
}
