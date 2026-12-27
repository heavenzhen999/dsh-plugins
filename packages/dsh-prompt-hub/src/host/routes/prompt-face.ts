/**
 * 路由面共用定义与助手（`dsh-prompt-hub`）：依赖面、body 形状的共同部分、服务错误到路由错误的翻译、同路径多方法分流。
 *
 * @module dsh-prompt-hub/host/routes/prompt-face
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { PromptDraft, PromptSource } from '../../shared/prompt-entry.ts'
import type { PromptError, PromptService } from '../behaviors/prompt-service.ts'
import type { PromptStore } from '../behaviors/store.ts'
import { routeError, type PromptHubRouteError, type PromptHubRouteLogError } from './route-face.ts'

/** 本面动作文件的依赖面：组合根注入（`packages/dsh-prompt-hub/src/host/routes/index.ts` 的清单取并集）。 */
export interface PromptsRouteDeps {
  /** 词库编排服务：四件事的业务语义都在这里，动作文件只做 HTTP 翻译。 */
  readonly promptService: PromptService
  /** 词库存储面：只为 `GET` 的降级分类（`missing` / `corrupt` + `path`）读一次`load`——`PromptService.list` 按设计只回条目、不表达降级。 */
  readonly store: PromptStore
  /** 未预期异常的宿主日志接缝（`packages/dsh-prompt-hub/src/host/routes/route-face.ts` 的 `PromptHubRouteLogError`）。 */
  readonly logError?: PromptHubRouteLogError
}

/** 标签输入：表单的一整行字符串，或已拆好的字符串数组（`normalizeEntry` 两种都收）。 */
export function isTagsInput(value: unknown): value is string | readonly string[] {
  if (typeof value === 'string') return true
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/** 来源标记：`{ role?, capturedAt }`；`capturedAt` 必填，`role` 缺省或两种角色之一。 */
export function isSource(value: unknown): value is PromptSource {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const source = value as { role?: unknown; capturedAt?: unknown }
  if (typeof source.capturedAt !== 'string') return false
  return source.role === undefined || source.role === 'user' || source.role === 'assistant'
}

/** 把已过形状校验的 body 收成草稿（`PATCH` 不收 `source`：更新面没有来源字段）。 */
export function toDraft(body: Record<string, unknown>): PromptDraft {
  return {
    ...(typeof body.title === 'string' ? { title: body.title } : {}),
    ...(typeof body.body === 'string' ? { body: body.body } : {}),
    ...(isTagsInput(body.tags) ? { tags: body.tags } : {}),
    ...(isSource(body.source) ? { source: body.source } : {}),
  }
}

/** 把 `PromptService` 的失败结果翻成路由层错误。 */
export function promptErrorToRoute(error: PromptError): PromptHubRouteError {
  switch (error.code) {
    case 'invalid-entry':
      return routeError('invalid-entry', { fields: error.details })
    case 'store-write-failed':
      return routeError('store-write-failed', { path: error.path, operation: error.operation })
    case 'not-found':
      return routeError('not-found')
  }
}

/** 同一条路径的多方法分流（见模块头「为什么 handler 里要按方法分流」）。 */
export function pickByMethod(table: Readonly<Record<string, WebRoute>>, fallback: WebRoute): WebRoute['handler'] {
  return (req: IncomingMessage, res: ServerResponse) => (table[req.method ?? ''] ?? fallback).handler(req, res)
}
