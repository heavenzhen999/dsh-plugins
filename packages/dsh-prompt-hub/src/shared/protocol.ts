/**
 * dsh-prompt-hub — 跨半区线协议契约（唯一真源）。
 *
 * @module dsh-prompt-hub/shared/protocol
 */
import type { PromptEntry, PromptFieldError, PromptSource } from './prompt-entry.ts'

/** 路由族常量：本包路径常量的唯一落点；集合端点用常量直连；带 id 的端点由 {@link promptByIdPath} 派生，调用方不手拼路径。 */
export const PROMPT_HUB_API = {
  /** 词库集合：`GET` 列表、`POST` 新增（前缀也承接 `/prompts/<id>` 的 `PATCH` / `DELETE`）。 */
  prompts: '/api/dsh-prompt-hub/prompts',
} as const

/** 派生单条条目的路径：`/api/dsh-prompt-hub/prompts/<id>`。 */
export function promptByIdPath(id: string): string {
  return `${PROMPT_HUB_API.prompts}/${encodeURIComponent(id)}`
}

/** 路由面错误码封闭联合。 */
export type PromptHubErrorCode =
  | 'loopback-denied'
  | 'body-invalid'
  | 'invalid-entry'
  | 'not-found'
  | 'store-write-failed'
  | 'network'
  | 'unknown'
  | 'internal'

/** 错误详情：只放结构化字段。 */
export type PromptHubErrorDetail = Readonly<Record<string, string | number | boolean | readonly PromptFieldError[]>>

/** 错误信封（`{ error: { code, detail? } }`）：`detail` 只在有键时出现，不写空对象。 */
export interface PromptHubErrorEnvelope {
  readonly error: {
    readonly code: PromptHubErrorCode
    readonly detail?: PromptHubErrorDetail
  }
}

/** 错误码 → HTTP 状态码满键映射；用 `Readonly<Record<PromptHubErrorCode, number>>` 而非 `switch` 或 `?? 500`：新增或改名错误码会在编译期缺键报错，杜绝映射漂移。 */
export const PROMPT_HUB_STATUS_BY_CODE: Readonly<Record<PromptHubErrorCode, number>> = {
  'loopback-denied': 403,
  'body-invalid': 400,
  'invalid-entry': 400,
  'not-found': 404,
  'store-write-failed': 500,
  network: 502,
  unknown: 500,
  internal: 500,
}

/** 降级分类。 */
export type PromptDegradeReason = 'missing' | 'corrupt'

/** `GET /prompts` 响应；`degraded` 只在数据面降级时出现：`missing`（文件不存在，以空词库启动）、`corrupt`（文件损坏，原文件保留不覆盖）；两者都带 `path` 供用户按路径修复。 */
export interface ListPromptsResponse {
  readonly entries: readonly PromptEntry[]
  readonly degraded?: PromptDegradeReason
  readonly path?: string
}

/** `POST /prompts` 请求体：标题可缺省（显示兜底在 client 侧），正文必填。 */
export interface CreatePromptRequest {
  readonly title?: string
  readonly body: string
  readonly tags?: string | readonly string[]
  readonly source?: PromptSource
}

/** `PATCH /prompts/:id` 请求体：字段缺省 = 不修改，显式空串 = 清空该字段。 */
export interface UpdatePromptRequest {
  readonly title?: string
  readonly body?: string
  readonly tags?: string | readonly string[]
}

/** 新增 / 更新响应（同一形状：回整条条目）。 */
export interface PromptEntryResponse {
  readonly entry: PromptEntry
}

/** `DELETE /prompts/:id` 响应：只回移除事实，不提供恢复入口。 */
export interface DeletePromptResponse {
  readonly removed: true
}
